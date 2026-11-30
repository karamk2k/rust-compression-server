import { computed, onScopeDispose, ref } from 'vue'
import { defineStore } from 'pinia'
import { useFoldersStore } from '@/features/folders/folders.store'
import { useBusyStore } from '@/shared/stores/busy.store'
import { useToastStore } from '@/shared/stores/toasts.store'
import { fileKind, type FileKind } from '@/shared/utils/fileKind'
import type {
  FileItem,
  FileSearchParams,
  FileShare,
  FileSummary,
  PaginatedFilesResponse,
} from '@/types/api'
import { useSelectionStore } from './selection.store'
import {
  createFileShare,
  deleteFilesBatch,
  getFileSummary,
  listFiles,
  moveFilesBatch,
  searchFiles,
} from './files.api'

export type SortMode = 'newest' | 'oldest' | 'name_asc' | 'name_desc' | 'size_desc' | 'size_asc'
export type ViewMode = 'grid' | 'list'
export type KindFilter = FileKind | 'all'

/** A cross-folder view of files (Home collections, "largest", "recent"). */
export interface FileCollectionScope {
  key: string
  label: string
  params: FileSearchParams
}

/** Server search parameters for each collection key the UI can open. */
export const COLLECTION_PARAMS: Record<string, FileSearchParams> = {
  image: { all_folders: true, kind: 'image' },
  video: { all_folders: true, kind: 'video' },
  doc: { all_folders: true, kind: 'doc' },
  audio: { all_folders: true, kind: 'audio' },
  screenshots: { all_folders: true, q: 'screenshot' },
  shared: { all_folders: true, shared: true },
  week: { all_folders: true, created_within_days: 7 },
  recent: { all_folders: true, sort: 'newest' },
  largest: { all_folders: true, sort: 'largest' },
}

const PAGE_SIZE = 30
const SELECT_ALL_PAGE_SIZE = 100
const REFRESH_DEBOUNCE_MS = 180

function matchesFilters(file: FileItem, query: string, kind: KindFilter) {
  if (query && !file.original_name.toLowerCase().includes(query)) return false
  if (kind !== 'all' && fileKind(file.original_name) !== kind) return false
  return true
}

const SORTERS: Record<SortMode, (a: FileItem, b: FileItem) => number> = {
  newest: (a, b) => b.id - a.id,
  oldest: (a, b) => a.id - b.id,
  name_asc: (a, b) => a.original_name.localeCompare(b.original_name),
  name_desc: (a, b) => b.original_name.localeCompare(a.original_name),
  size_desc: (a, b) => b.compressed_size - a.compressed_size,
  size_asc: (a, b) => a.compressed_size - b.compressed_size,
}

/** Files of the current folder: paging, filters, summary and file actions. */
export const useFilesStore = defineStore('files', () => {
  const folders = useFoldersStore()
  const selection = useSelectionStore()
  const busy = useBusyStore()
  const toasts = useToastStore()

  const files = ref<FileItem[]>([])
  const summary = ref<FileSummary>({ total_files: 0, total_original_size: 0, total_stored_size: 0 })
  const nextCursor = ref<number | null>(null)
  const nextOffset = ref<number | null>(null)
  const hasMore = ref(false)
  /** When set, the grid shows this cross-folder collection instead of the current folder. */
  const collection = ref<FileCollectionScope | null>(null)
  const loading = ref(false)
  const loadingMore = ref(false)
  const selectingAll = ref(false)
  const sharingFileId = ref<number | null>(null)

  const search = ref('')
  const kindFilter = ref<KindFilter>('all')
  const sortMode = ref<SortMode>('newest')
  const viewMode = ref<ViewMode>('grid')

  const filesById = computed(() => new Map(files.value.map((file) => [file.id, file])))

  const activeFile = computed(() =>
    selection.activeFileId === null ? null : (filesById.value.get(selection.activeFileId) ?? null),
  )

  const filteredFiles = computed(() => {
    const query = search.value.trim().toLowerCase()
    return files.value
      .filter((file) => matchesFilters(file, query, kindFilter.value))
      .sort(SORTERS[sortMode.value])
  })

  const visibleOriginalSize = computed(() =>
    filteredFiles.value.reduce((sum, file) => sum + (Number(file.original_size) || 0), 0),
  )
  const visibleStoredSize = computed(() =>
    filteredFiles.value.reduce((sum, file) => sum + (Number(file.compressed_size) || 0), 0),
  )

  /** One page of whatever the grid is showing (a folder or a collection). */
  function requestPage(
    scope: FileCollectionScope | null,
    folderId: number | null,
    cursor: number | null,
    offset: number,
    limit: number,
  ): Promise<PaginatedFilesResponse> {
    if (scope) return searchFiles({ ...scope.params, limit, offset })
    return listFiles(folderId, cursor, limit)
  }

  async function fetchPage(reset: boolean) {
    if (reset) {
      loading.value = true
      files.value = []
      nextCursor.value = null
      nextOffset.value = null
      hasMore.value = false
      selection.clear()
    } else {
      loadingMore.value = true
    }

    try {
      const cursor = reset ? null : nextCursor.value
      const offset = reset ? 0 : (nextOffset.value ?? 0)
      const page = await requestPage(
        collection.value,
        folders.currentFolderId,
        cursor,
        offset,
        PAGE_SIZE,
      )
      files.value = reset ? page.items : [...files.value, ...page.items]
      nextCursor.value = page.next_cursor
      nextOffset.value = page.next_offset ?? null
      hasMore.value = page.has_more

      if (selection.activeFileId !== null && !filesById.value.has(selection.activeFileId)) {
        selection.setActive(null)
      }
    } finally {
      loading.value = false
      loadingMore.value = false
    }
  }

  /** Reloads the current folder from the first page (clears the selection). */
  function reload() {
    return fetchPage(true)
  }

  /** Shows a cross-folder collection in the grid (e.g. all videos). */
  function openCollection(key: string, label: string) {
    const params = COLLECTION_PARAMS[key]
    if (!params) return Promise.resolve()
    collection.value = { key, label, params }
    kindFilter.value = 'all'
    if (key === 'largest') sortMode.value = 'size_desc'
    else if (sortMode.value === 'size_desc') sortMode.value = 'newest'
    return reload()
  }

  /** Leaves collection mode; the caller then opens a folder. */
  function clearCollection() {
    collection.value = null
  }

  async function loadMore() {
    if (!hasMore.value || loadingMore.value) return
    await fetchPage(false)
  }

  async function refreshSummary() {
    summary.value = await getFileSummary()
  }

  /** Reloads files, folder counts and the summary together. */
  async function refreshAll() {
    await Promise.all([reload(), folders.refresh(), refreshSummary()])
  }

  // Realtime events arrive in bursts; coalesce them into a single refresh.
  let refreshTimer: ReturnType<typeof setTimeout> | null = null
  function scheduleRefresh() {
    if (refreshTimer) clearTimeout(refreshTimer)
    refreshTimer = setTimeout(() => {
      refreshTimer = null
      refreshAll().catch((error) =>
        console.error('Failed to reconcile realtime drive state', error),
      )
    }, REFRESH_DEBOUNCE_MS)
  }
  onScopeDispose(() => {
    if (refreshTimer) clearTimeout(refreshTimer)
  })

  /**
   * Selects every file in the folder that matches the filters, fetching all
   * pages from the server. If they are all selected already, unselects them.
   */
  async function toggleSelectAll() {
    if (selectingAll.value) return
    selectingAll.value = true
    const folderId = folders.currentFolderId
    const scope = collection.value
    const query = search.value.trim().toLowerCase()
    const kind = kindFilter.value
    const matchingIds: number[] = []

    try {
      let cursor: number | null = null
      let offset = 0
      let more = true
      while (more) {
        const page = await requestPage(scope, folderId, cursor, offset, SELECT_ALL_PAGE_SIZE)
        for (const file of page.items) {
          if (matchesFilters(file, query, kind)) matchingIds.push(file.id)
        }
        cursor = page.next_cursor
        offset = page.next_offset ?? offset + page.items.length
        more = page.has_more
      }

      const selected = new Set(selection.selectedIds)
      const allMatchingSelected =
        matchingIds.length > 0 && matchingIds.every((id) => selected.has(id))
      if (allMatchingSelected) {
        const matching = new Set(matchingIds)
        selection.replace(
          selection.selectedIds.filter((id) => !matching.has(id)),
          false,
        )
      } else {
        for (const id of matchingIds) selected.add(id)
        selection.replace([...selected], matchingIds.length > 0)
      }
    } catch (error) {
      toasts.error(error)
    } finally {
      selectingAll.value = false
    }
  }

  function uniqueIds(ids: number[]) {
    return [...new Set(ids)].filter((id) => id > 0)
  }

  function moveFiles(ids: number[], folderId: number | null) {
    const unique = uniqueIds(ids)
    if (unique.length === 0) return Promise.resolve(false)
    return busy.run(async () => {
      const result = await moveFilesBatch(unique, folderId)
      if (result.failed.length > 0) {
        toasts.error(`Moved ${result.moved_ids.length}, failed ${result.failed.length}`)
      } else {
        toasts.success(`Moved ${result.moved_ids.length} file(s)`)
      }
      await refreshAll()
    })
  }

  /** Resolves to true only when every file was deleted. */
  function deleteFiles(ids: number[]) {
    const unique = uniqueIds(ids)
    if (unique.length === 0) return Promise.resolve(false)
    return busy.run(async () => {
      const result = await deleteFilesBatch(unique)
      if (result.failed.length > 0) {
        toasts.error(`Deleted ${result.deleted_ids.length}, failed ${result.failed.length}`)
      } else {
        toasts.success(`Deleted ${result.deleted_ids.length} file(s)`)
      }
      await refreshAll()
      return result.failed.length === 0
    })
  }

  /** Creates an expiring share link; returns it with an absolute URL. */
  async function createShare(
    fileId: number,
    expiresInHours: number,
    allowDownload = true,
  ): Promise<FileShare | null> {
    sharingFileId.value = fileId
    try {
      const share = await createFileShare(fileId, expiresInHours, allowDownload)
      toasts.success('Share link created')
      return { ...share, url: new URL(share.url, window.location.origin).toString() }
    } catch (error) {
      toasts.error(error)
      return null
    } finally {
      sharingFileId.value = null
    }
  }

  return {
    files,
    summary,
    collection,
    openCollection,
    clearCollection,
    hasMore,
    loading,
    loadingMore,
    selectingAll,
    sharingFileId,
    search,
    kindFilter,
    sortMode,
    viewMode,
    activeFile,
    filteredFiles,
    visibleOriginalSize,
    visibleStoredSize,
    reload,
    loadMore,
    refreshSummary,
    refreshAll,
    scheduleRefresh,
    toggleSelectAll,
    moveFiles,
    deleteFiles,
    createShare,
  }
})

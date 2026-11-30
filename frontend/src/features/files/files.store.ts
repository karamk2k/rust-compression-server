import { computed, onScopeDispose, ref } from 'vue'
import { defineStore } from 'pinia'
import { useFoldersStore } from '@/features/folders/folders.store'
import { useBusyStore } from '@/shared/stores/busy.store'
import { useToastStore } from '@/shared/stores/toasts.store'
import { fileKind, type FileKind } from '@/shared/utils/fileKind'
import type { FileItem, FileShare, FileSummary } from '@/types/api'
import { useSelectionStore } from './selection.store'
import {
  createFileShare,
  deleteFilesBatch,
  getFileSummary,
  listFiles,
  moveFilesBatch,
} from './files.api'

export type SortMode = 'newest' | 'oldest' | 'name_asc' | 'name_desc' | 'size_desc' | 'size_asc'
export type ViewMode = 'grid' | 'list'
export type KindFilter = FileKind | 'all'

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
  const hasMore = ref(false)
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

  async function fetchPage(reset: boolean) {
    if (reset) {
      loading.value = true
      files.value = []
      nextCursor.value = null
      hasMore.value = false
      selection.clear()
    } else {
      loadingMore.value = true
    }

    try {
      const cursor = reset ? null : nextCursor.value
      const page = await listFiles(folders.currentFolderId, cursor, PAGE_SIZE)
      files.value = reset ? page.items : [...files.value, ...page.items]
      nextCursor.value = page.next_cursor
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
    const query = search.value.trim().toLowerCase()
    const kind = kindFilter.value
    const matchingIds: number[] = []

    try {
      let cursor: number | null = null
      let more = true
      while (more) {
        const page = await listFiles(folderId, cursor, SELECT_ALL_PAGE_SIZE)
        for (const file of page.items) {
          if (matchesFilters(file, query, kind)) matchingIds.push(file.id)
        }
        cursor = page.next_cursor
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
  async function createShare(fileId: number, expiresInHours: number): Promise<FileShare | null> {
    sharingFileId.value = fileId
    try {
      const share = await createFileShare(fileId, expiresInHours)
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

import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useBusyStore } from '@/shared/stores/busy.store'
import { useToastStore } from '@/shared/stores/toasts.store'
import type { FolderItem, FolderPathItem } from '@/types/api'
import {
  createFolder,
  deleteFolder,
  getFolderPath,
  getFolderTree,
  moveFolder,
  renameFolder,
} from './folders.api'

export interface Crumb {
  id: number | null
  name: string
}

/**
 * Folder tree and the folder currently open. To *navigate* (which also reloads
 * the file list) use `useFolderNavigation().openFolder` instead of setting
 * `currentFolderId` directly.
 */
export const useFoldersStore = defineStore('folders', () => {
  const busy = useBusyStore()
  const toasts = useToastStore()

  const folders = ref<FolderItem[]>([])
  const folderPath = ref<FolderPathItem[]>([])
  const currentFolderId = ref<number | null>(null)

  const folderMap = computed(() => new Map(folders.value.map((folder) => [folder.id, folder])))

  const currentFolder = computed(() =>
    currentFolderId.value === null ? null : (folderMap.value.get(currentFolderId.value) ?? null),
  )

  const currentFolderLabel = computed(() => {
    if (currentFolderId.value === null) return 'Root'
    return currentFolder.value?.name || 'Folder'
  })

  const breadcrumbs = computed<Crumb[]>(() => [
    { id: null, name: 'Root' },
    ...folderPath.value.map(({ id, name }) => ({ id, name })),
  ])

  async function refresh() {
    folders.value = await getFolderTree()
  }

  async function refreshPath() {
    folderPath.value = await getFolderPath(currentFolderId.value)
  }

  function create(name: string, parentId: number | null) {
    return busy.run(async () => {
      await createFolder(name, parentId)
      toasts.success('Folder created')
      await refresh()
    })
  }

  function rename(folderId: number, name: string) {
    return busy.run(async () => {
      await renameFolder(folderId, name)
      toasts.success('Folder renamed')
      await Promise.all([refresh(), refreshPath()])
    })
  }

  function move(folderId: number, parentId: number | null) {
    return busy.run(async () => {
      await moveFolder(folderId, parentId)
      toasts.success('Folder moved')
      await Promise.all([refresh(), refreshPath()])
    })
  }

  /** Deletes an (empty) folder. The caller navigates away afterwards. */
  function remove(folderId: number) {
    return busy.run(async () => {
      await deleteFolder(folderId)
      toasts.success('Folder deleted')
      await refresh()
    })
  }

  return {
    folders,
    folderMap,
    currentFolderId,
    currentFolder,
    currentFolderLabel,
    breadcrumbs,
    refresh,
    refreshPath,
    create,
    rename,
    move,
    remove,
  }
})

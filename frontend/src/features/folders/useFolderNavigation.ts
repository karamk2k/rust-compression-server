import { useFilesStore } from '@/features/files/files.store'
import { useFoldersStore } from './folders.store'

/** Opening a folder updates the folder store and reloads its files. */
export function useFolderNavigation() {
  const folders = useFoldersStore()
  const files = useFilesStore()

  async function openFolder(folderId: number | null) {
    files.clearCollection()
    folders.currentFolderId = folderId
    await Promise.all([files.reload(), folders.refreshPath()])
  }

  return { openFolder }
}

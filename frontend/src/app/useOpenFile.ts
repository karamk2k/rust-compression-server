import { useFilesStore } from '@/features/files/files.store'
import { useSelectionStore } from '@/features/files/selection.store'
import { useFolderNavigation } from '@/features/folders/useFolderNavigation'
import type { FileItem } from '@/types/api'
import { useViewStore } from './view.store'

/** Jumps to the Files view with a file, folder or collection open. */
export function useOpenFile() {
  const viewStore = useViewStore()
  const files = useFilesStore()
  const selection = useSelectionStore()
  const { openFolder } = useFolderNavigation()

  /** Opens the file's folder and shows the file in the details drawer. */
  async function openFile(file: Pick<FileItem, 'id' | 'folder_id'>) {
    viewStore.go('files')
    await openFolder(file.folder_id)
    selection.setActive(file.id)
  }

  async function openFolderView(folderId: number | null) {
    viewStore.go('files')
    await openFolder(folderId)
  }

  async function openCollection(key: string, label: string) {
    viewStore.go('files')
    await files.openCollection(key, label)
  }

  return { openFile, openFolderView, openCollection }
}

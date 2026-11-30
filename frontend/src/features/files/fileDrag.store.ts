import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useFilesStore } from './files.store'
import { useSelectionStore } from './selection.store'

/** Where a file card is being dragged: `'root'`, a folder id, or nowhere. */
export type DropTarget = number | 'root' | null

/** Dragging file cards onto folders in the sidebar to move them. */
export const useFileDragStore = defineStore('fileDrag', () => {
  const files = useFilesStore()
  const selection = useSelectionStore()

  const draggedFileId = ref<number | null>(null)
  const dropTarget = ref<DropTarget>(null)

  function start(fileId: number, event: DragEvent) {
    draggedFileId.value = fileId
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', String(fileId))
    }
  }

  function end() {
    draggedFileId.value = null
    dropTarget.value = null
  }

  function enter(target: Exclude<DropTarget, null>) {
    dropTarget.value = target
  }

  function leave(target: Exclude<DropTarget, null>) {
    if (dropTarget.value === target) dropTarget.value = null
  }

  /** Dragging a selected card moves the whole selection; otherwise just that card. */
  function draggedIds(): number[] {
    const id = draggedFileId.value
    if (id === null) return []
    if (selection.isSelected(id) && selection.count > 1) return [...selection.selectedIds]
    return [id]
  }

  async function drop(target: Exclude<DropTarget, null>) {
    const ids = draggedIds()
    end()
    if (ids.length === 0) return
    await files.moveFiles(ids, target === 'root' ? null : target)
  }

  return { draggedFileId, dropTarget, start, end, enter, leave, drop }
})

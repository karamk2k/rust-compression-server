import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

/** Which files are checked, and which one is open in the preview panel. */
export const useSelectionStore = defineStore('selection', () => {
  const selectedIds = ref<number[]>([])
  /** True right after "Select All" picked every file matching the filters. */
  const allSelected = ref(false)
  const activeFileId = ref<number | null>(null)

  const count = computed(() => selectedIds.value.length)

  function isSelected(id: number) {
    return selectedIds.value.includes(id)
  }

  function toggle(id: number) {
    allSelected.value = false
    selectedIds.value = isSelected(id)
      ? selectedIds.value.filter((item) => item !== id)
      : [...selectedIds.value, id]
  }

  function replace(ids: number[], all: boolean) {
    selectedIds.value = ids
    allSelected.value = all
  }

  function clear() {
    replace([], false)
  }

  function setActive(id: number | null) {
    activeFileId.value = id
  }

  return {
    selectedIds,
    allSelected,
    activeFileId,
    count,
    isSelected,
    toggle,
    replace,
    clear,
    setActive,
  }
})

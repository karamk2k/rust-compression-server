import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { fileKind, isMediaKind } from '@/shared/utils/fileKind'
import { useFilesStore } from './files.store'
import { useSelectionStore } from './selection.store'

/** Full-screen viewer that steps through the visible images and videos. */
export const useLightboxStore = defineStore('lightbox', () => {
  const files = useFilesStore()
  const selection = useSelectionStore()

  const isOpen = ref(false)

  const mediaFiles = computed(() =>
    files.filteredFiles.filter((file) => isMediaKind(fileKind(file.original_name))),
  )

  const index = computed(() =>
    mediaFiles.value.findIndex((file) => file.id === selection.activeFileId),
  )

  const current = computed(() => mediaFiles.value[index.value] ?? null)

  function open(fileId: number) {
    selection.setActive(fileId)
    isOpen.value = true
  }

  function close() {
    isOpen.value = false
  }

  function step(delta: 1 | -1) {
    const list = mediaFiles.value
    if (list.length === 0) return
    const target =
      index.value < 0 ? list[0] : list[(index.value + delta + list.length) % list.length]
    if (target) selection.setActive(target.id)
  }

  return {
    isOpen,
    current,
    open,
    close,
    next: () => step(1),
    prev: () => step(-1),
  }
})

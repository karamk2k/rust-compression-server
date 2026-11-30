import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useUploadsStore } from './uploads.store'

/** True when the drag carries files from the OS (not a file card being moved). */
function isExternalFileDrag(event: DragEvent) {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files')
}

/**
 * Drop zone for uploading files dragged in from the desktop. Bind the returned
 * handlers on the zone element. Also stops the browser from opening a file
 * dropped anywhere else on the page.
 */
export function useFileDrop() {
  const uploads = useUploadsStore()
  const active = ref(false)
  // dragenter/dragleave fire for every child element; count depth to know when we really left.
  let depth = 0

  function onDragEnter(event: DragEvent) {
    if (!isExternalFileDrag(event)) return
    event.preventDefault()
    depth += 1
    active.value = true
  }

  function onDragOver(event: DragEvent) {
    if (!isExternalFileDrag(event)) return
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
    active.value = true
  }

  function onDragLeave(event: DragEvent) {
    if (!isExternalFileDrag(event)) return
    depth = Math.max(0, depth - 1)
    if (depth === 0) active.value = false
  }

  async function onDrop(event: DragEvent) {
    if (!isExternalFileDrag(event)) return
    event.preventDefault()
    event.stopPropagation()
    depth = 0
    active.value = false
    const files = event.dataTransfer?.files
    if (files && files.length > 0) await uploads.uploadFiles(files)
  }

  function preventBrowserOpen(event: DragEvent) {
    if (isExternalFileDrag(event)) event.preventDefault()
  }

  onMounted(() => {
    window.addEventListener('dragover', preventBrowserOpen)
    window.addEventListener('drop', preventBrowserOpen)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('dragover', preventBrowserOpen)
    window.removeEventListener('drop', preventBrowserOpen)
  })

  return {
    active,
    handlers: {
      dragenter: onDragEnter,
      dragover: onDragOver,
      dragleave: onDragLeave,
      drop: onDrop,
    },
  }
}

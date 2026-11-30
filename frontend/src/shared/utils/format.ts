const KB = 1024
const MB = KB * 1024
const GB = MB * 1024

export function formatBytes(bytes: number): string {
  if (bytes < KB) return `${bytes} B`
  if (bytes < MB) return `${(bytes / KB).toFixed(1)} KB`
  if (bytes < GB) return `${(bytes / MB).toFixed(1)} MB`
  return `${(bytes / GB).toFixed(1)} GB`
}

/** Stored size as a percentage of the original size, e.g. "42.0%". */
export function compressionRatio(originalSize: number, storedSize: number): string {
  if (!originalSize) return '0.0%'
  return `${((storedSize / originalSize) * 100).toFixed(1)}%`
}

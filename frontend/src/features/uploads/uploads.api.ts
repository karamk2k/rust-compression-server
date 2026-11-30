import { request } from '@/shared/api/client'
import type { UploadJobStatus, UploadQueuedResponse } from '@/types/api'

const LOGIN_PATH = '/admin/login'

/**
 * Uploads the file; the server compresses it in a background job.
 * Uses XMLHttpRequest (not fetch) so we can report upload progress (0..1).
 */
export function enqueueUpload(
  file: File,
  folderId: number | null,
  onProgress?: (fraction: number) => void,
) {
  const body = new FormData()
  if (folderId !== null) body.append('folder_id', String(folderId))
  body.append('file', file)

  return new Promise<UploadQueuedResponse>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/upload')
    xhr.responseType = 'json'
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) onProgress(event.loaded / event.total)
    }
    xhr.onload = () => {
      if (xhr.status === 401) {
        window.location.href = LOGIN_PATH
        reject(new Error('Unauthorized'))
        return
      }
      const data = xhr.response ?? {}
      if (xhr.status < 200 || xhr.status >= 300) {
        const message = Array.isArray(data.error)
          ? data.error.join('; ')
          : data.error || `Upload failed (${xhr.status})`
        reject(new Error(message))
        return
      }
      onProgress?.(1)
      resolve(data as UploadQueuedResponse)
    }
    xhr.onerror = () => reject(new Error('Network error during upload'))
    xhr.onabort = () => reject(new Error('Upload cancelled'))
    xhr.send(body)
  })
}

export function getUploadJob(jobId: number) {
  return request<UploadJobStatus>(`/api/jobs/${jobId}`)
}

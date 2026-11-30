import { request } from '@/shared/api/client'
import type { UploadJobStatus, UploadQueuedResponse } from '@/types/api'

/** Uploads the file; the server compresses it in a background job. */
export function enqueueUpload(file: File, folderId: number | null) {
  const body = new FormData()
  if (folderId !== null) body.append('folder_id', String(folderId))
  body.append('file', file)
  return request<UploadQueuedResponse>('/api/upload', { method: 'POST', body })
}

export function getUploadJob(jobId: number) {
  return request<UploadJobStatus>(`/api/jobs/${jobId}`)
}

import { request, sendJson } from '@/shared/api/client'
import type {
  ActiveShare,
  DeleteFilesResult,
  FileCollection,
  FileSearchParams,
  FileShare,
  FileSummary,
  MoveFilesResult,
  PaginatedFilesResponse,
} from '@/types/api'

export function listFiles(folderId: number | null, cursor: number | null, limit: number) {
  const params = new URLSearchParams({ limit: String(limit) })
  if (folderId !== null) params.set('folder_id', String(folderId))
  if (cursor !== null) params.set('cursor', String(cursor))
  return request<PaginatedFilesResponse>(`/api/files?${params}`)
}

/** Cross-folder search (Home tiles, collections, command palette). */
export function searchFiles(search: FileSearchParams) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(search)) {
    if (value === undefined || value === null || value === '') continue
    params.set(key, String(value))
  }
  return request<PaginatedFilesResponse>(`/api/files?${params}`)
}

export function getFileSummary() {
  return request<FileSummary>('/api/files/summary')
}

export function getCollections() {
  return request<FileCollection[]>('/api/files/collections')
}

export function moveFilesBatch(ids: number[], folderId: number | null) {
  return sendJson<MoveFilesResult>('PATCH', '/api/files/move-batch', { ids, folder_id: folderId })
}

export function deleteFilesBatch(ids: number[]) {
  return sendJson<DeleteFilesResult>('POST', '/api/files/delete-batch', { ids })
}

export function createFileShare(fileId: number, expiresInHours: number, allowDownload: boolean) {
  return sendJson<FileShare>('POST', `/api/files/${fileId}/share`, {
    expires_in_hours: expiresInHours,
    allow_download: allowDownload,
  })
}

export function listShares() {
  return request<ActiveShare[]>('/api/shares')
}

export function revokeShare(uuid: string) {
  return request<{ revoked: boolean }>(`/api/shares/${encodeURIComponent(uuid)}`, {
    method: 'DELETE',
  })
}

/** URLs the browser loads directly (img/video src, download links). */
export const fileUrl = {
  view: (fileId: number) => `/api/files/${fileId}/view`,
  download: (fileId: number) => `/api/files/${fileId}/download`,
  thumbnail: (fileId: number) => `/api/files/${fileId}/thumb`,
}

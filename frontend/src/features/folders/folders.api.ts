import { request, sendJson } from '@/shared/api/client'
import type { FolderItem, FolderPathItem } from '@/types/api'

export function getFolderTree() {
  return request<FolderItem[]>('/api/folders/tree')
}

export async function getFolderPath(folderId: number | null) {
  if (folderId === null) return []
  return request<FolderPathItem[]>(`/api/folders/path?folder_id=${folderId}`)
}

export function createFolder(name: string, parentId: number | null) {
  return sendJson<FolderItem>('POST', '/api/folders', { name, parent_id: parentId })
}

export function renameFolder(folderId: number, name: string) {
  return sendJson<FolderItem>('PATCH', `/api/folders/${folderId}`, { name })
}

export function moveFolder(folderId: number, parentId: number | null) {
  return sendJson<FolderItem>('PATCH', `/api/folders/${folderId}`, { parent_id: parentId })
}

export function deleteFolder(folderId: number) {
  return request<{ deleted: boolean; id: number }>(`/api/folders/${folderId}`, {
    method: 'DELETE',
  })
}

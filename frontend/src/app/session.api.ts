import { request } from '@/shared/api/client'
import type { MeResponse } from '@/types/api'

export function getMe() {
  return request<MeResponse>('/api/me')
}

export function clearLogs() {
  return request<{ cleared: boolean }>('/admin/logs/clear', { method: 'POST' })
}

export async function logout() {
  await fetch('/admin/logout', { method: 'POST' })
}

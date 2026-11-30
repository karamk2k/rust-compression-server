import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useRealtimeStore } from '@/shared/realtime/realtime.store'
import { useToastStore } from '@/shared/stores/toasts.store'
import { clearLogs as clearLogsRequest, getMe, logout as logoutRequest } from './session.api'

export const useSessionStore = defineStore('session', () => {
  const realtime = useRealtimeStore()
  const toasts = useToastStore()

  const username = ref('admin')

  async function refreshMe() {
    username.value = (await getMe()).username
  }

  async function clearLogs() {
    try {
      await clearLogsRequest()
      toasts.success('Logs cleared')
    } catch (error) {
      toasts.error(error)
    }
  }

  async function logout() {
    realtime.disconnect()
    await logoutRequest()
    window.location.href = '/admin/login'
  }

  return { username, refreshMe, clearLogs, logout }
})

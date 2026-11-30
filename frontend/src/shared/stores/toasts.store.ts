import { onScopeDispose, ref } from 'vue'
import { defineStore } from 'pinia'
import { errorMessage } from '@/shared/utils/errors'

export type ToastType = 'ok' | 'error' | 'info'

export interface Toast {
  id: number
  type: ToastType
  title: string
  message: string
  timeoutMs: number
}

const DEFAULT_TITLE: Record<ToastType, string> = { ok: 'Success', error: 'Error', info: 'Notice' }
const DEFAULT_TIMEOUT_MS: Record<ToastType, number> = { ok: 3600, error: 5200, info: 3600 }

export const useToastStore = defineStore('toasts', () => {
  const toasts = ref<Toast[]>([])
  const timers = new Map<number, ReturnType<typeof setTimeout>>()
  let nextId = 0

  function dismiss(id: number) {
    clearTimeout(timers.get(id))
    timers.delete(id)
    toasts.value = toasts.value.filter((toast) => toast.id !== id)
  }

  function show(type: ToastType, message: string, title?: string, timeoutMs?: number) {
    const id = ++nextId
    const timeout = timeoutMs ?? DEFAULT_TIMEOUT_MS[type]
    toasts.value = [
      ...toasts.value,
      { id, type, title: title ?? DEFAULT_TITLE[type], message, timeoutMs: timeout },
    ]
    timers.set(
      id,
      setTimeout(() => dismiss(id), timeout),
    )
  }

  function success(message: string) {
    show('ok', message)
  }

  /** Shows an error toast for a thrown value or a plain message. */
  function error(errorOrMessage: unknown) {
    show('error', errorMessage(errorOrMessage))
  }

  onScopeDispose(() => {
    for (const timer of timers.values()) clearTimeout(timer)
    timers.clear()
  })

  return { toasts, show, success, error, dismiss }
})

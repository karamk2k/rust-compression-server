import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useToastStore } from './toasts.store'

/**
 * One app-wide "an action is running" flag. Buttons that start a mutating
 * action are disabled while it is set, so two actions never overlap.
 */
export const useBusyStore = defineStore('busy', () => {
  const busy = ref(false)
  const toasts = useToastStore()

  /**
   * Runs `task` with the busy flag set. A thrown error becomes an error toast.
   * Resolves to false when the task threw or returned false, true otherwise.
   */
  async function run(task: () => Promise<boolean | void>): Promise<boolean> {
    busy.value = true
    try {
      return (await task()) !== false
    } catch (error) {
      toasts.error(error)
      return false
    } finally {
      busy.value = false
    }
  }

  return { busy, run }
})

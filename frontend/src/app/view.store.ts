import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import type { FileItem } from '@/types/api'

export type AppView = 'home' | 'files' | 'shared'

const VIEWS: readonly AppView[] = ['home', 'files', 'shared']

function viewFromHash(): AppView {
  const raw = window.location.hash.replace(/^#\/?/, '')
  return (VIEWS as readonly string[]).includes(raw) ? (raw as AppView) : 'home'
}

/**
 * Which top-level screen is showing. Kept in the URL hash (#/files) so the
 * browser back button and reloads work without a router dependency.
 */
export const useViewStore = defineStore('view', () => {
  const view = ref<AppView>(viewFromHash())
  const paletteOpen = ref(false)
  /** File whose share sheet is open (mounted once in App.vue). */
  const shareTarget = ref<FileItem | null>(null)

  watch(view, (next) => {
    const hash = `#/${next}`
    if (window.location.hash !== hash) history.pushState(null, '', hash)
  })

  window.addEventListener('popstate', () => {
    view.value = viewFromHash()
  })

  function go(next: AppView) {
    view.value = next
    window.scrollTo({ top: 0 })
  }

  return { view, go, paletteOpen, shareTarget }
})

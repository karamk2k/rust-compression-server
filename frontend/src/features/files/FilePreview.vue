<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useViewStore } from '@/app/view.store'
import { fileKind, isMediaKind } from '@/shared/utils/fileKind'
import { compressionRatio, formatBytes, savedPercent } from '@/shared/utils/format'
import { fileUrl } from './files.api'
import { useFilesStore } from './files.store'
import { useLightboxStore } from './lightbox.store'
import { useSelectionStore } from './selection.store'

/** Slide-in drawer with the active file's preview, savings and actions. */
const files = useFilesStore()
const selection = useSelectionStore()
const lightbox = useLightboxStore()
const viewStore = useViewStore()

const loading = ref(false)
const failed = ref(false)
const retry = ref(0)
const closeButton = ref<HTMLButtonElement | null>(null)

const file = computed(() => files.activeFile)
const kind = computed(() => (file.value ? fileKind(file.value.original_name) : 'other'))

const storedPct = computed(() => {
  const f = file.value
  if (!f || !f.original_size) return 100
  return Math.min(100, Math.max(0, (f.compressed_size / f.original_size) * 100))
})
const savedPct = computed(() =>
  file.value ? savedPercent(file.value.original_size, file.value.compressed_size) : 0,
)

const uploadedAt = computed(() => {
  if (!file.value) return ''
  const raw = file.value.created_at
  const date = new Date(raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`)
  return Number.isNaN(date.getTime()) ? raw : date.toLocaleString()
})

const mediaUrl = computed(() => {
  if (!file.value) return ''
  const url = fileUrl.view(file.value.id)
  // A query param forces the browser to re-request after a failure.
  return retry.value ? `${url}?retry=${retry.value}` : url
})

watch(
  () => file.value?.id,
  (id, previous) => {
    failed.value = false
    // Only images and videos load anything; other kinds show a placeholder.
    loading.value = isMediaKind(kind.value)
    retry.value = 0
    if (id !== undefined && previous === undefined) {
      setTimeout(() => closeButton.value?.focus({ preventScroll: true }), 50)
    }
  },
)

function close() {
  selection.setActive(null)
}

function onLoaded() {
  loading.value = false
  failed.value = false
}

function onFailed() {
  loading.value = false
  failed.value = true
}

function retryLoad() {
  failed.value = false
  loading.value = true
  retry.value += 1
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !file.value) return
  // Let the lightbox, palette and dialogs handle their own Escape first.
  if (lightbox.isOpen || viewStore.paletteOpen || viewStore.shareTarget) return
  if (document.querySelector('.dialog-backdrop')) return
  close()
}

onMounted(() => document.addEventListener('keydown', onKeyDown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeyDown))
</script>

<template>
  <Transition name="drawer">
    <aside v-if="file" class="drawer" aria-label="File details">
      <div class="head">
        <span>Details</span>
        <button ref="closeButton" class="x" aria-label="Close details" @click="close">✕</button>
      </div>

      <div class="media">
        <div v-if="loading && !failed" class="media-status" role="status">Loading preview…</div>
        <img
          v-if="kind === 'image' && !failed"
          :src="mediaUrl"
          :alt="file.original_name"
          @load="onLoaded"
          @error="onFailed"
          @click="lightbox.open(file.id)"
        />
        <video
          v-else-if="kind === 'video' && !failed"
          :key="`${file.id}-${retry}`"
          :src="mediaUrl"
          controls
          preload="metadata"
          playsinline
          @loadstart="loading = true"
          @loadedmetadata="onLoaded"
          @error="onFailed"
        />
        <div v-else-if="failed" class="media-error" role="alert">
          <strong>Preview unavailable</strong>
          <span>The browser couldn't decode this file, or the request failed.</span>
          <div class="media-error-actions">
            <button class="ghost" type="button" @click="retryLoad">Retry</button>
            <a class="ghost-link" :href="fileUrl.download(file.id)">Download original</a>
          </div>
        </div>
        <div v-else class="fallback large">{{ kind.toUpperCase() }}</div>
      </div>

      <div>
        <h3 class="file-name">{{ file.original_name }}</h3>
        <div class="date">Uploaded {{ uploadedAt }}</div>
      </div>

      <div class="saving">
        <div class="saving-head">
          <span>Compressed</span>
          <strong class="mono">{{ savedPct > 0 ? `−${savedPct}%` : 'no change' }}</strong>
        </div>
        <div
          class="bar"
          role="img"
          :aria-label="`Stored size is ${compressionRatio(file.original_size, file.compressed_size)} of the original`"
        >
          <span :style="{ width: `${storedPct}%` }"></span>
        </div>
        <div class="saving-foot mono">
          <span>{{ formatBytes(file.original_size) }} original</span>
          <span>{{ formatBytes(file.compressed_size) }} stored</span>
        </div>
      </div>

      <div class="actions">
        <button class="ghost" :disabled="!isMediaKind(kind)" @click="lightbox.open(file.id)">
          Open
        </button>
        <button class="ghost" @click="viewStore.shareTarget = file">Share</button>
        <a class="ghost-link" :href="fileUrl.download(file.id)">Download</a>
      </div>

      <p class="tip">Right-click a file for more. Ctrl-click to select several.</p>
    </aside>
  </Transition>
</template>

<style scoped>
.drawer {
  position: fixed;
  top: 12px;
  right: 12px;
  bottom: 12px;
  z-index: 46;
  width: min(380px, calc(100vw - 24px));
  overflow: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  border-radius: var(--radius-lg);
  background: var(--surface-2);
  border: 1px solid var(--hairline-strong);
  box-shadow: var(--shadow-float);
}

.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: var(--text-2);
}

.x {
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: 10px;
  background: var(--hover);
  color: var(--text);
}

.media {
  flex: none;
  min-height: 220px;
  background: var(--surface-3);
  border: 1px solid var(--hairline);
  border-radius: var(--radius);
  display: grid;
  place-items: center;
  overflow: hidden;
}

.media img,
.media video {
  width: 100%;
  max-height: 320px;
  object-fit: contain;
  background: #000;
}

.media img {
  cursor: zoom-in;
}

.media-status,
.media-error {
  display: grid;
  place-content: center;
  gap: 0.65rem;
  min-height: 220px;
  padding: 1.25rem;
  text-align: center;
  color: var(--muted);
}

.media-error strong {
  color: var(--text);
}

.media-error-actions {
  display: flex;
  justify-content: center;
  gap: 0.65rem;
  margin-top: 0.35rem;
}

.file-name {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  word-break: break-all;
}

.date {
  margin-top: 4px;
  font-size: 13px;
  color: var(--text-2);
}

.saving {
  padding: 14px;
  border-radius: var(--radius);
  background: rgba(155, 240, 181, 0.06);
  border: 1px solid rgba(155, 240, 181, 0.14);
}

.saving-head {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: var(--saved);
}

.bar {
  height: 8px;
  margin: 10px 0 8px;
  border-radius: 4px;
  background: rgba(155, 240, 181, 0.12);
  overflow: hidden;
}

.bar span {
  display: block;
  height: 100%;
  border-radius: 4px;
  background: var(--saved);
  transition: width 0.5s ease;
}

.saving-foot {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--text-2);
}

.actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.actions > * {
  height: 40px;
}

.tip {
  margin: auto 0 0;
  font-size: 12px;
  color: var(--text-3);
}

.drawer-enter-active,
.drawer-leave-active {
  transition:
    transform 0.22s ease,
    opacity 0.22s ease;
}

.drawer-enter-from,
.drawer-leave-to {
  transform: translateX(24px);
  opacity: 0;
}

@media (max-width: 640px) {
  .drawer {
    top: auto;
    left: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    max-height: 88dvh;
    border-radius: 24px 24px 0 0;
    padding-bottom: calc(20px + env(safe-area-inset-bottom));
  }

  .drawer-enter-from,
  .drawer-leave-to {
    transform: translateY(40px);
  }

  .tip {
    display: none;
  }
}
</style>

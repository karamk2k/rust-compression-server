<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { fileKind, isMediaKind } from '@/shared/utils/fileKind'
import { compressionRatio, formatBytes } from '@/shared/utils/format'
import type { FileItem } from '@/types/api'
import { fileUrl } from './files.api'
import { useFilesStore } from './files.store'
import { useLightboxStore } from './lightbox.store'
import ShareDialog from './ShareDialog.vue'

/** Right-hand panel: media preview and details of the active file. */
const files = useFilesStore()
const lightbox = useLightboxStore()

const loading = ref(false)
const failed = ref(false)
const retry = ref(0)
const shareTarget = ref<FileItem | null>(null)

const file = computed(() => files.activeFile)
const kind = computed(() => (file.value ? fileKind(file.value.original_name) : 'other'))

const storedPct = computed(() => {
  const f = file.value
  if (!f || !f.original_size) return 100
  return Math.min(100, Math.max(0, (f.compressed_size / f.original_size) * 100))
})
const savedPct = computed(() => Math.round(100 - storedPct.value))

const mediaUrl = computed(() => {
  if (!file.value) return ''
  const url = fileUrl.view(file.value.id)
  // A query param forces the browser to re-request after a failure.
  return retry.value ? `${url}?retry=${retry.value}` : url
})

watch(
  () => file.value?.id,
  () => {
    failed.value = false
    // Only images and videos load anything; other kinds show a placeholder.
    loading.value = isMediaKind(kind.value)
    retry.value = 0
  },
)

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
</script>

<template>
  <aside class="preview card">
    <template v-if="file">
      <div class="preview-head">
        <span>Details</span>
      </div>

      <div class="preview-media">
        <div v-if="loading && !failed" class="media-status" role="status">Loading preview…</div>
        <img
          v-if="kind === 'image' && !failed"
          :src="mediaUrl"
          :alt="file.original_name"
          @load="onLoaded"
          @error="onFailed"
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
          <span>The browser could not decode this file or the media request failed.</span>
          <div class="media-error-actions">
            <button class="ghost" type="button" @click="retryLoad">Retry</button>
            <a class="ghost-link" :href="fileUrl.download(file.id)">Download original</a>
          </div>
        </div>
        <div v-else class="fallback large">{{ kind.toUpperCase() }}</div>
      </div>

      <div class="meta">
        <h3 class="file-name">{{ file.original_name }}</h3>
        <div class="date">Uploaded {{ file.created_at }}</div>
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
        <button class="ghost" @click="lightbox.open(file.id)">Open</button>
        <button class="ghost" @click="shareTarget = file">Share</button>
        <a class="ghost-link" :href="fileUrl.download(file.id)">Download</a>
      </div>
    </template>

    <div v-else class="empty small">
      Select a file to see its preview and how much space it saved.
    </div>

    <ShareDialog v-if="shareTarget" :file="shareTarget" @close="shareTarget = null" />
  </aside>
</template>

<style scoped>
.preview {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.preview-head {
  font-size: 13px;
  color: var(--text-2);
}

.preview-media {
  min-height: 220px;
  background: var(--surface-3);
  border: 1px solid var(--hairline);
  border-radius: var(--radius);
  display: grid;
  place-items: center;
  overflow: hidden;
}

.preview-media img,
.preview-media video {
  width: 100%;
  height: 100%;
  object-fit: cover;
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
  font-size: 12px;
  color: var(--text-2);
}

.actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
</style>

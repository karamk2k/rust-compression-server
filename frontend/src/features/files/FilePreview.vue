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
        <h3>Preview</h3>
        <button class="ghost" @click="lightbox.open(file.id)">Open Viewer</button>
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
        <p>
          <strong>{{ file.original_name }}</strong>
        </p>
        <p>Original: {{ formatBytes(file.original_size) }}</p>
        <p>Stored: {{ formatBytes(file.compressed_size) }}</p>
        <p>Ratio: {{ compressionRatio(file.original_size, file.compressed_size) }}</p>
        <p>Date: {{ file.created_at }}</p>
        <button class="ghost" @click="shareTarget = file">Share</button>
        <a class="ghost-link" :href="fileUrl.download(file.id)">Download</a>
      </div>
    </template>

    <div v-else class="empty small">Select a file to see preview and metadata.</div>

    <ShareDialog v-if="shareTarget" :file="shareTarget" @close="shareTarget = null" />
  </aside>
</template>

<style scoped>
.preview {
  padding: 12px;
}

.preview-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.preview-head h3 {
  margin: 0;
  font-size: 16px;
}

.preview-media {
  min-height: 220px;
  background: #e9f1ff;
  border: 1px solid var(--line);
  border-radius: 10px;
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

.meta {
  margin-top: 10px;
  font-size: 13px;
  color: #334155;
}

.meta p {
  margin: 6px 0;
}
</style>

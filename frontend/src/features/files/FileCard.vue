<script setup lang="ts">
import { computed } from 'vue'
import { fileKind } from '@/shared/utils/fileKind'
import { compressionRatio, formatBytes } from '@/shared/utils/format'
import type { FileItem } from '@/types/api'
import { fileUrl } from './files.api'
import { useFileDragStore } from './fileDrag.store'
import { useFilesStore, type ViewMode } from './files.store'
import { useLightboxStore } from './lightbox.store'
import { useSelectionStore } from './selection.store'

const props = defineProps<{ file: FileItem; layout: ViewMode }>()
const emit = defineEmits<{ share: [file: FileItem] }>()

const files = useFilesStore()
const selection = useSelectionStore()
const lightbox = useLightboxStore()
const drag = useFileDragStore()

const kind = computed(() => fileKind(props.file.original_name))

/** Plain click opens the preview; Ctrl/Cmd/Shift+click toggles the checkbox. */
function onClick(event: MouseEvent) {
  if (event.shiftKey || event.ctrlKey || event.metaKey) selection.toggle(props.file.id)
  else selection.setActive(props.file.id)
}

function onThumbnailError(event: Event) {
  const image = event.currentTarget as HTMLImageElement
  image.onerror = null
  image.classList.add('thumbnail-missing')
  image.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACw='
}
</script>

<template>
  <article
    class="file-card"
    :class="{
      list: props.layout === 'list',
      selected: selection.isSelected(props.file.id),
      active: selection.activeFileId === props.file.id,
    }"
    draggable="true"
    @dragstart="drag.start(props.file.id, $event)"
    @dragend="drag.end"
    @click="onClick"
  >
    <div class="file-thumb" @dblclick.stop="lightbox.open(props.file.id)">
      <img
        v-if="kind === 'image' || kind === 'video'"
        :src="fileUrl.thumbnail(props.file.id)"
        :alt="
          kind === 'video'
            ? `Video thumbnail: ${props.file.original_name}`
            : props.file.original_name
        "
        loading="lazy"
        decoding="async"
        @error="onThumbnailError"
      />
      <div v-else class="fallback">{{ kind.toUpperCase() }}</div>
    </div>

    <div class="file-body">
      <label class="checkline" @click.stop>
        <input
          type="checkbox"
          :checked="selection.isSelected(props.file.id)"
          @change="selection.toggle(props.file.id)"
        />
        <span>{{ props.file.original_name }}</span>
      </label>

      <p>Original: {{ formatBytes(props.file.original_size) }}</p>
      <p>Stored: {{ formatBytes(props.file.compressed_size) }}</p>
      <p>Ratio: {{ compressionRatio(props.file.original_size, props.file.compressed_size) }}</p>
      <p>Uploaded: {{ props.file.created_at }}</p>

      <div class="row-actions" @click.stop>
        <button class="ghost" @click="selection.setActive(props.file.id)">Preview</button>
        <button class="ghost" @click="lightbox.open(props.file.id)">Viewer</button>
        <button
          class="ghost"
          :disabled="files.sharingFileId === props.file.id"
          @click="emit('share', props.file)"
        >
          {{ files.sharingFileId === props.file.id ? 'Sharing...' : 'Share' }}
        </button>
        <a class="ghost-link" :href="fileUrl.download(props.file.id)">Download</a>
      </div>
    </div>
  </article>
</template>

<style scoped>
.file-card {
  border: 1px solid var(--line);
  border-radius: 12px;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 6px 16px rgba(29, 78, 216, 0.08);
}

.file-card.selected {
  border-color: #7aa6ff;
  box-shadow: 0 0 0 2px rgba(58, 120, 252, 0.2);
}

.file-card.active {
  border-color: #2b6af1;
}

.file-thumb {
  min-height: 170px;
  background: #e9f1ff;
  display: grid;
  place-items: center;
}

.file-thumb img {
  width: 100%;
  height: 100%;
  min-height: 170px;
  object-fit: cover;
}

.thumbnail-missing {
  background: linear-gradient(145deg, #172033, #0f172a);
  color: transparent;
}

.file-card.list {
  display: grid;
  grid-template-columns: 140px 1fr;
}

.file-card.list .file-thumb {
  min-height: 120px;
}

.file-body {
  padding: 10px;
  font-size: 12px;
  color: #475569;
}

.file-body p {
  margin: 4px 0;
}

.checkline {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 13px;
  color: #0f172a;
  margin-bottom: 6px;
}

.checkline span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row-actions {
  margin-top: 8px;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

@media (max-width: 900px) {
  .file-card.list {
    grid-template-columns: 1fr;
  }
}
</style>

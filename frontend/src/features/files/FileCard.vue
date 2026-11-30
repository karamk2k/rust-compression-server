<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { fileKind } from '@/shared/utils/fileKind'
import { formatBytes } from '@/shared/utils/format'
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
const ext = computed(() => {
  const dot = props.file.original_name.lastIndexOf('.')
  return dot > 0
    ? props.file.original_name
        .slice(dot + 1)
        .toUpperCase()
        .slice(0, 4)
    : kind.value.toUpperCase()
})
const savedPct = computed(() => {
  const { original_size: o, compressed_size: c } = props.file
  if (!o) return 0
  return Math.max(0, Math.round((1 - c / o) * 100))
})

const menuOpen = ref(false)
const root = ref<HTMLElement | null>(null)

/** Plain click opens the preview; Ctrl/Cmd/Shift+click toggles selection. */
function onClick(event: MouseEvent) {
  if (event.shiftKey || event.ctrlKey || event.metaKey) selection.toggle(props.file.id)
  else selection.setActive(props.file.id)
}

function onContextMenu(event: MouseEvent) {
  event.preventDefault()
  menuOpen.value = true
}

function run(action: () => void) {
  menuOpen.value = false
  action()
}

function onDocClick(event: MouseEvent) {
  if (menuOpen.value && root.value && !root.value.contains(event.target as Node))
    menuOpen.value = false
}

function onThumbnailError(event: Event) {
  const image = event.currentTarget as HTMLImageElement
  image.onerror = null
  image.classList.add('thumbnail-missing')
  image.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACw='
}

onMounted(() => document.addEventListener('click', onDocClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocClick))
</script>

<template>
  <article
    ref="root"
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
    @contextmenu="onContextMenu"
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
      <div v-else class="fallback">{{ ext }}</div>

      <span v-if="kind === 'video'" class="play" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z" /></svg>
      </span>

      <label class="check" :class="{ on: selection.isSelected(props.file.id) }" @click.stop>
        <input
          type="checkbox"
          :aria-label="`Select ${props.file.original_name}`"
          :checked="selection.isSelected(props.file.id)"
          @change="selection.toggle(props.file.id)"
        />
      </label>
    </div>

    <div class="file-body">
      <div class="name" :title="props.file.original_name">{{ props.file.original_name }}</div>
      <div class="sub">
        <span class="mono">{{ formatBytes(props.file.compressed_size) }}</span>
        <span v-if="savedPct > 0" class="saved mono">−{{ savedPct }}%</span>
      </div>
      <button
        class="more"
        :aria-label="`Actions for ${props.file.original_name}`"
        aria-haspopup="menu"
        :aria-expanded="menuOpen"
        @click.stop="menuOpen = !menuOpen"
      >
        ···
      </button>
    </div>

    <div v-if="menuOpen" class="menu" role="menu" @click.stop>
      <button role="menuitem" @click="run(() => lightbox.open(props.file.id))">Open</button>
      <button
        role="menuitem"
        :disabled="files.sharingFileId === props.file.id"
        @click="run(() => emit('share', props.file))"
      >
        {{ files.sharingFileId === props.file.id ? 'Sharing…' : 'Share link' }}
      </button>
      <a role="menuitem" :href="fileUrl.download(props.file.id)" @click="menuOpen = false"
        >Download</a
      >
      <button role="menuitem" @click="run(() => selection.toggle(props.file.id))">
        {{ selection.isSelected(props.file.id) ? 'Unselect' : 'Select' }}
      </button>
    </div>
  </article>
</template>

<style scoped>
.file-card {
  position: relative;
  border: 1px solid var(--hairline);
  border-radius: 16px;
  background: var(--surface-2);
  cursor: pointer;
  transition:
    border-color 0.15s,
    transform 0.15s;
}

.file-card:hover {
  border-color: var(--hairline-strong);
  transform: translateY(-2px);
}

.file-card.active {
  border-color: rgba(124, 109, 255, 0.6);
}

.file-card.selected {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent);
}

.file-thumb {
  position: relative;
  aspect-ratio: 4 / 3;
  background: var(--surface-3);
  display: grid;
  place-items: center;
  border-radius: 15px 15px 0 0;
  overflow: hidden;
}

.file-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.thumbnail-missing {
  background: linear-gradient(150deg, #1c2340, #111113);
}

.play {
  position: absolute;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(9, 9, 11, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.2);
  display: grid;
  place-items: center;
}

.check {
  position: absolute;
  top: 10px;
  left: 10px;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background: rgba(9, 9, 11, 0.6);
  display: grid;
  place-items: center;
  opacity: 0;
  transition: opacity 0.15s;
}

.file-card:hover .check,
.check.on,
.check:focus-within {
  opacity: 1;
}

.file-body {
  position: relative;
  padding: 10px 40px 12px 12px;
}

.name {
  font-size: 14px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sub {
  margin-top: 4px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--text-2);
}

.saved {
  color: var(--saved);
}

.more {
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  width: 30px;
  height: 30px;
  padding: 0;
  border-radius: 9px;
  color: var(--text-2);
  font-size: 15px;
  letter-spacing: 1px;
}

.more:hover {
  background: var(--hover);
  color: var(--text);
}

.menu {
  position: absolute;
  right: 6px;
  bottom: 48px;
  z-index: 10;
  min-width: 170px;
  padding: 6px;
  border-radius: var(--radius);
  background: var(--surface-2);
  border: 1px solid var(--hairline-strong);
  box-shadow: var(--shadow-float);
  display: flex;
  flex-direction: column;
}

.menu button,
.menu a {
  justify-content: flex-start;
  width: 100%;
  padding: 8px 12px;
  border: 0;
  border-radius: var(--radius-sm);
  font-size: 14px;
  font-weight: 400;
  color: var(--text);
  text-decoration: none;
  display: flex;
}

.menu button:hover:not(:disabled),
.menu a:hover {
  background: var(--hover);
}

/* List layout: thumbnail left, text right */
.file-card.list {
  display: grid;
  grid-template-columns: 96px 1fr;
  align-items: center;
}

.file-card.list:hover {
  transform: none;
}

.file-card.list .file-thumb {
  aspect-ratio: 4 / 3;
  border-radius: 15px 0 0 15px;
}

.file-card.list .fallback {
  width: 44px;
  height: 52px;
  font-size: 10px;
}

.file-card.list .menu {
  bottom: auto;
  top: 100%;
}
</style>

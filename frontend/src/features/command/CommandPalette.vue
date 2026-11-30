<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useOpenFile } from '@/app/useOpenFile'
import { useViewStore } from '@/app/view.store'
import { fileUrl, searchFiles } from '@/features/files/files.api'
import { useFilesStore } from '@/features/files/files.store'
import { useSelectionStore } from '@/features/files/selection.store'
import { useFolderTree } from '@/features/folders/useFolderTree'
import { useUploadsStore } from '@/features/uploads/uploads.store'
import { useBusyStore } from '@/shared/stores/busy.store'
import ConfirmDialog from '@/shared/ui/ConfirmDialog.vue'
import { fileKind } from '@/shared/utils/fileKind'
import { savedPercent } from '@/shared/utils/format'
import type { FileItem } from '@/types/api'

/**
 * Ctrl/Cmd+K palette: actions on the selected files, cross-folder file
 * search, and navigation. "Move to…" switches the list to a folder picker.
 */
type Tone = 'accent' | 'danger' | 'neutral' | 'image' | 'video' | 'doc'
interface Item {
  id: string
  group: string
  label: string
  sub?: string
  hint?: string
  glyph: string
  tone: Tone
  run: () => void | Promise<void>
}

const viewStore = useViewStore()
const files = useFilesStore()
const selection = useSelectionStore()
const uploads = useUploadsStore()
const busy = useBusyStore()
const { options: folderOptions } = useFolderTree()
const { openFile, openFolderView } = useOpenFile()

const query = ref('')
const mode = ref<'main' | 'move'>('main')
const highlighted = ref(0)
const fileResults = ref<FileItem[]>([])
const searching = ref(false)
const confirmDelete = ref(false)
const input = ref<HTMLInputElement | null>(null)
const listEl = ref<HTMLElement | null>(null)

const selectedFiles = computed(() =>
  files.files.filter((file) => selection.selectedIds.includes(file.id)),
)
const count = computed(() => selection.count)

function close() {
  viewStore.paletteOpen = false
}

function matches(text: string) {
  const q = query.value.trim().toLowerCase()
  return !q || text.toLowerCase().includes(q)
}

function kindTone(name: string): Tone {
  const kind = fileKind(name)
  return kind === 'image'
    ? 'image'
    : kind === 'video'
      ? 'video'
      : kind === 'doc'
        ? 'doc'
        : 'neutral'
}

const items = computed<Item[]>(() => {
  if (mode.value === 'move') {
    const targets = [{ id: null as number | null, label: 'Root' }, ...folderOptions.value]
    return targets
      .filter((t) => matches(t.label))
      .map((t) => ({
        id: `move-${t.id ?? 'root'}`,
        group: `Move ${count.value} file${count.value === 1 ? '' : 's'} to`,
        label: t.label,
        glyph: '▢',
        tone: 'neutral' as Tone,
        run: async () => {
          close()
          await files.moveFiles(selection.selectedIds, t.id)
        },
      }))
  }

  const list: Item[] = []
  const n = count.value
  if (n > 0) {
    const plural = n === 1 ? 'file' : 'files'
    const actions: Item[] = [
      {
        id: 'move',
        group: 'Actions',
        label: `Move ${n} ${plural} to…`,
        hint: 'M',
        glyph: '→',
        tone: 'accent',
        run: () => {
          mode.value = 'move'
          query.value = ''
          highlighted.value = 0
        },
      },
    ]
    if (n === 1 && selectedFiles.value[0]) {
      const file = selectedFiles.value[0]
      actions.push(
        {
          id: 'share',
          group: 'Actions',
          label: `Share ${file.original_name}`,
          hint: 'S',
          glyph: '⤴',
          tone: 'accent',
          run: () => {
            close()
            viewStore.shareTarget = file
          },
        },
        {
          id: 'download',
          group: 'Actions',
          label: `Download ${file.original_name}`,
          hint: 'D',
          glyph: '↓',
          tone: 'accent',
          run: () => {
            close()
            window.location.href = fileUrl.download(file.id)
          },
        },
      )
    }
    actions.push({
      id: 'delete',
      group: 'Actions',
      label: `Delete ${n} ${plural}`,
      glyph: '✕',
      tone: 'danger',
      run: () => {
        confirmDelete.value = true
      },
    })
    list.push(...actions.filter((a) => matches(a.label)))
  }

  for (const file of fileResults.value) {
    list.push({
      id: `file-${file.id}`,
      group: 'Files',
      label: file.original_name,
      sub: savedLabel(file),
      glyph: glyphFor(file.original_name),
      tone: kindTone(file.original_name),
      run: async () => {
        close()
        await openFile(file)
      },
    })
  }

  const nav: Item[] = [
    {
      id: 'go-home',
      group: 'Go to',
      label: 'Home',
      hint: 'G H',
      glyph: '⌂',
      tone: 'neutral',
      run: () => go('home'),
    },
    {
      id: 'go-files',
      group: 'Go to',
      label: 'All files',
      hint: 'G F',
      glyph: '▤',
      tone: 'neutral',
      run: () => go('files'),
    },
    {
      id: 'go-shared',
      group: 'Go to',
      label: 'Shared links',
      glyph: '⤴',
      tone: 'neutral',
      run: () => go('shared'),
    },
    {
      id: 'upload',
      group: 'Go to',
      label: 'Upload files',
      hint: 'U',
      glyph: '↑',
      tone: 'accent',
      run: () => {
        close()
        uploads.pickAndUpload()
      },
    },
    {
      id: 'live',
      group: 'Go to',
      label: 'Live streams',
      glyph: '◉',
      tone: 'neutral',
      run: () => {
        window.location.href = '/admin/streams'
      },
    },
    {
      id: 'logs',
      group: 'Go to',
      label: 'Server logs',
      glyph: '≡',
      tone: 'neutral',
      run: () => {
        close()
        window.open('/admin/logs/view', '_blank', 'noopener')
      },
    },
  ]
  list.push(...nav.filter((item) => matches(item.label)))

  for (const folder of folderOptions.value) {
    if (!query.value.trim() || !matches(folder.label)) continue
    list.push({
      id: `folder-${folder.id}`,
      group: 'Folders',
      label: folder.label,
      glyph: '▢',
      tone: 'neutral',
      run: async () => {
        close()
        await openFolderView(folder.id)
      },
    })
  }
  return list
})

/** Items with a group header flag, for rendering. */
const rows = computed(() =>
  items.value.map((item, index) => ({
    item,
    index,
    header: index === 0 || items.value[index - 1]?.group !== item.group ? item.group : null,
  })),
)

function go(view: 'home' | 'files' | 'shared') {
  close()
  if (view === 'files') void openFolderView(null)
  else viewStore.go(view)
}

function savedLabel(file: FileItem) {
  const pct = savedPercent(file.original_size, file.compressed_size)
  return pct > 0 ? `−${pct}%` : ''
}

function glyphFor(name: string) {
  const kind = fileKind(name)
  return kind === 'image' ? '◧' : kind === 'video' ? '▶' : kind === 'audio' ? '♪' : '▤'
}

let searchTimer: ReturnType<typeof setTimeout> | null = null
let searchSeq = 0
watch(query, (value) => {
  highlighted.value = 0
  if (mode.value !== 'main') return
  if (searchTimer) clearTimeout(searchTimer)
  const q = value.trim()
  if (q.length < 2) {
    fileResults.value = []
    return
  }
  searchTimer = setTimeout(async () => {
    const seq = ++searchSeq
    searching.value = true
    try {
      const page = await searchFiles({ all_folders: true, q, limit: 6 })
      if (seq === searchSeq) fileResults.value = page.items
    } catch {
      if (seq === searchSeq) fileResults.value = []
    } finally {
      if (seq === searchSeq) searching.value = false
    }
  }, 160)
})

function scrollHighlightedIntoView() {
  void nextTick(() => {
    listEl.value
      ?.querySelector<HTMLElement>(`[data-index="${highlighted.value}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  })
}

function onKeyDown(event: KeyboardEvent) {
  const total = items.value.length
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (total) highlighted.value = (highlighted.value + 1) % total
    scrollHighlightedIntoView()
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    if (total) highlighted.value = (highlighted.value - 1 + total) % total
    scrollHighlightedIntoView()
  } else if (event.key === 'Enter') {
    event.preventDefault()
    void items.value[highlighted.value]?.run()
  } else if (event.key === 'Escape') {
    event.preventDefault()
    if (mode.value === 'move') {
      mode.value = 'main'
      query.value = ''
    } else {
      close()
    }
  } else if (event.key === 'Backspace' && mode.value === 'move' && query.value === '') {
    mode.value = 'main'
  }
}

async function deleteSelected() {
  const ok = await files.deleteFiles([...selection.selectedIds])
  if (ok) {
    confirmDelete.value = false
    close()
  }
}

watch(
  () => viewStore.paletteOpen,
  (open) => {
    if (!open) return
    query.value = ''
    mode.value = 'main'
    highlighted.value = 0
    fileResults.value = []
    void nextTick(() => input.value?.focus())
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})
</script>

<template>
  <Teleport to="body">
    <div v-if="viewStore.paletteOpen" class="backdrop" @click.self="close">
      <div class="palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <div class="search">
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            ref="input"
            v-model="query"
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            :aria-activedescendant="
              items[highlighted] ? `pal-${items[highlighted]!.id}` : undefined
            "
            :placeholder="mode === 'move' ? 'Find a folder' : 'Search files, folders, or actions'"
            autocomplete="off"
            spellcheck="false"
            @keydown="onKeyDown"
          />
          <span v-if="mode === 'move'" class="badge">Move to…</span>
          <span v-else-if="count > 0" class="badge">{{ count }} selected</span>
          <span v-if="searching" class="spinner" aria-hidden="true"></span>
        </div>

        <div id="palette-list" ref="listEl" class="list" role="listbox">
          <template v-for="row in rows" :key="row.item.id">
            <div v-if="row.header" class="group">{{ row.header }}</div>
            <button
              :id="`pal-${row.item.id}`"
              class="row"
              :class="{ on: row.index === highlighted }"
              role="option"
              :aria-selected="row.index === highlighted"
              :data-index="row.index"
              tabindex="-1"
              @mouseenter="highlighted = row.index"
              @click="row.item.run()"
            >
              <span class="glyph" :class="row.item.tone" aria-hidden="true">{{
                row.item.glyph
              }}</span>
              <span class="label">
                {{ row.item.label }}
                <span v-if="row.item.sub" class="sub">{{ row.item.sub }}</span>
              </span>
              <span v-if="row.item.hint" class="hint mono">{{ row.item.hint }}</span>
            </button>
          </template>
          <div v-if="items.length === 0" class="empty-note">
            Nothing matches “{{ query }}”. Try a file name or an action like “share”.
          </div>
        </div>

        <div class="foot">
          <span><kbd>↑</kbd> <kbd>↓</kbd> move</span>
          <span><kbd>Enter</kbd> run</span>
          <span class="spacer"></span>
          <span><kbd>Esc</kbd> {{ mode === 'move' ? 'back' : 'close' }}</span>
        </div>
      </div>
    </div>

    <ConfirmDialog
      v-if="confirmDelete"
      title="Delete files"
      :message="`Delete ${count} selected file(s)? This can't be undone.`"
      action-label="Delete"
      danger
      :busy="busy.busy"
      @confirm="deleteSelected"
      @close="confirmDelete = false"
    />
  </Teleport>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(3px);
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 12vh 16px 16px;
}

.palette {
  width: 100%;
  max-width: 640px;
  border-radius: 20px;
  background: var(--surface-2);
  border: 1px solid var(--hairline-strong);
  box-shadow:
    0 40px 100px rgba(0, 0, 0, 0.7),
    0 0 0 1px rgba(124, 109, 255, 0.08);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  max-height: 76vh;
}

.search {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 18px;
  border-bottom: 1px solid var(--hairline);
  color: var(--text-2);
}

.search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--text);
  font-size: 17px;
}

.badge {
  flex: none;
  font-size: 12px;
  padding: 4px 10px;
  border-radius: var(--radius-pill);
  background: var(--accent-soft);
  color: var(--accent-text);
  border: 1px solid rgba(124, 109, 255, 0.3);
}

.spinner {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid var(--accent);
  border-right-color: transparent;
  animation: spin 0.8s linear infinite;
}

.list {
  padding: 6px 8px 8px;
  overflow: auto;
}

.group {
  padding: 12px 12px 6px;
  font-size: 12px;
  color: var(--text-3);
}

.row {
  width: 100%;
  justify-content: flex-start;
  gap: 12px;
  padding: 10px 12px;
  border: 0;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 400;
  text-align: left;
}

.row.on {
  background: rgba(255, 255, 255, 0.07);
  box-shadow: inset 2px 0 0 var(--accent);
}

.glyph {
  flex: none;
  width: 30px;
  height: 30px;
  border-radius: 9px;
  display: grid;
  place-items: center;
  font-size: 14px;
  background: rgba(255, 255, 255, 0.07);
  color: #d4d4d8;
}

.glyph.accent {
  background: var(--accent-soft);
  color: var(--accent-text);
}

.glyph.danger {
  background: var(--danger-soft);
  color: var(--danger);
}

.glyph.image {
  background: rgba(96, 165, 250, 0.16);
  color: #93c5fd;
}

.glyph.video {
  background: rgba(251, 146, 60, 0.16);
  color: var(--warn);
}

.glyph.doc {
  background: var(--danger-soft);
  color: var(--danger);
}

.label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sub {
  margin-left: 6px;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--saved);
}

.hint {
  font-size: 12px;
  padding: 2px 7px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.06);
  color: var(--text-2);
}

.empty-note {
  padding: 36px 20px;
  text-align: center;
  font-size: 14px;
  color: var(--text-2);
}

.foot {
  display: flex;
  gap: 18px;
  padding: 10px 18px;
  border-top: 1px solid var(--hairline);
  background: var(--surface-1);
  font-size: 12px;
  color: var(--text-2);
}

.spacer {
  flex: 1;
}

kbd {
  font-family: var(--font-mono);
  padding: 2px 6px;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.08);
  color: #e4e4e7;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 640px) {
  .backdrop {
    padding: 12px;
    align-items: flex-start;
  }

  .palette {
    max-height: calc(100dvh - 24px);
  }

  .foot {
    display: none;
  }
}
</style>

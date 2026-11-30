<script setup lang="ts">
import { computed, ref } from 'vue'
import { useFoldersStore } from '@/features/folders/folders.store'
import { formatBytes, savedPercent } from '@/shared/utils/format'
import { useUploadsStore, type UploadTask } from './uploads.store'

/** Floating panel: per-file upload → compress → done, with the space saved. */
const uploads = useUploadsStore()
const folders = useFoldersStore()
const minimised = ref(false)

const doneCount = computed(() => uploads.tasks.filter((t) => t.status === 'done').length)
const activeCount = computed(
  () => uploads.tasks.filter((t) => t.status !== 'done' && t.status !== 'failed').length,
)
const savedSoFar = computed(() =>
  uploads.tasks.reduce(
    (sum, t) =>
      t.status === 'done' && t.storedSize !== undefined
        ? sum + Math.max(0, t.originalSize - t.storedSize)
        : sum,
    0,
  ),
)

function savedPct(task: UploadTask) {
  if (task.storedSize === undefined) return 0
  return savedPercent(task.originalSize, task.storedSize)
}

/** Bar width: upload progress, then full while compressing, then the stored fraction. */
function barWidth(task: UploadTask) {
  if (task.status === 'uploading' || task.status === 'queued')
    return `${Math.round(task.progress * 100)}%`
  if (task.status === 'done') {
    if (task.storedSize === undefined || !task.originalSize) return '100%'
    return `${Math.max(4, Math.min(100, (task.storedSize / task.originalSize) * 100))}%`
  }
  return '100%'
}

function label(task: UploadTask) {
  switch (task.status) {
    case 'queued':
      return 'Waiting'
    case 'uploading':
      return `Uploading ${Math.round(task.progress * 100)}%`
    case 'processing':
      return task.compressing ? 'Compressing' : 'Queued for compression'
    case 'done':
      return savedPct(task) > 0 ? `Done · ${savedPct(task)}% smaller` : 'Done'
    default:
      return 'Failed'
  }
}
</script>

<template>
  <section v-if="uploads.tasks.length > 0" class="upload-panel" aria-label="Uploads">
    <header>
      <div>
        <h2>
          {{
            activeCount > 0
              ? `Uploading ${activeCount} file${activeCount === 1 ? '' : 's'}`
              : 'Uploads finished'
          }}
        </h2>
        <span class="sub">to {{ folders.currentFolderLabel }} · you can keep working</span>
      </div>
      <button
        class="min"
        :aria-label="minimised ? 'Expand uploads' : 'Minimise uploads'"
        :aria-expanded="!minimised"
        @click="minimised = !minimised"
      >
        {{ minimised ? '+' : '–' }}
      </button>
    </header>

    <ul v-if="!minimised" class="list">
      <li
        v-for="task in uploads.tasks"
        :key="task.localId"
        class="item"
        :class="[task.status, { compressing: task.compressing }]"
      >
        <div class="row">
          <span class="icon" aria-hidden="true">
            <template v-if="task.status === 'done'">✓</template>
            <template v-else-if="task.status === 'failed'">!</template>
            <template v-else-if="task.status === 'uploading'">↑</template>
            <template v-else-if="task.status === 'queued'">·</template>
          </span>
          <span class="name" :title="task.name">{{ task.name }}</span>
          <span class="size mono">
            <template v-if="task.status === 'done' && task.storedSize !== undefined">
              {{ formatBytes(task.originalSize) }} → {{ formatBytes(task.storedSize) }}
            </template>
            <template v-else>{{ formatBytes(task.originalSize) }}</template>
          </span>
        </div>
        <div
          class="bar"
          role="progressbar"
          :aria-valuenow="task.status === 'uploading' ? Math.round(task.progress * 100) : undefined"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-label="`${task.name}: ${label(task)}`"
        >
          <span :style="{ width: barWidth(task) }"></span>
        </div>
        <div class="status">
          {{ label(task) }}
          <button
            v-if="task.status === 'failed'"
            class="link"
            @click="uploads.dismiss(task.localId)"
          >
            Dismiss
          </button>
        </div>
        <div v-if="task.error" class="error">{{ task.error }}</div>
      </li>
    </ul>

    <footer v-if="!minimised && savedSoFar > 0">
      <span>{{ doneCount }} of {{ uploads.tasks.length }} done</span>
      <span class="saved mono">{{ formatBytes(savedSoFar) }} saved</span>
    </footer>
  </section>
</template>

<style scoped>
.upload-panel {
  position: fixed;
  right: 20px;
  bottom: 96px;
  z-index: 40;
  width: min(380px, calc(100vw - 24px));
  max-height: 60vh;
  overflow: auto;
  padding: 18px;
  border-radius: 20px;
  background: var(--surface-1);
  border: 1px solid var(--hairline-strong);
  box-shadow: var(--shadow-float);
}

header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.sub {
  font-size: 12px;
  color: var(--text-2);
}

.min {
  flex: none;
  width: 30px;
  height: 30px;
  padding: 0;
  border-radius: 9px;
  border-color: var(--hairline-strong);
}

.min:hover {
  background: var(--hover);
}

.list {
  list-style: none;
  margin: 16px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.icon {
  flex: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 11px;
  background: rgba(255, 255, 255, 0.08);
  color: var(--text-2);
}

.processing .icon {
  background: transparent;
  border: 2px solid var(--accent);
  border-right-color: transparent;
  animation: spin 0.8s linear infinite;
}

.done .icon {
  background: rgba(74, 222, 128, 0.16);
  color: var(--ok);
}

.failed .icon {
  background: var(--danger-soft);
  color: var(--danger);
}

.name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.size {
  font-size: 12px;
  color: var(--text-2);
}

.done .size {
  color: var(--saved);
}

.bar {
  margin-top: 8px;
  height: 6px;
  border-radius: 3px;
  background: #1f1f23;
  overflow: hidden;
}

.bar span {
  display: block;
  height: 100%;
  border-radius: 3px;
  background: var(--text);
  transition: width 0.6s ease;
}

.processing .bar span {
  background: var(--accent);
  opacity: 0.5;
}

.processing.compressing .bar span {
  opacity: 1;
  animation: pulse 1.4s ease-in-out infinite;
}

.done .bar span {
  background: var(--saved);
}

.failed .bar {
  background: var(--danger-soft);
}

.failed .bar span {
  width: 0 !important;
}

.status {
  margin-top: 6px;
  display: flex;
  gap: 10px;
  font-size: 12px;
  color: var(--text-2);
}

.processing .status {
  color: var(--accent-text);
}

.done .status {
  color: var(--saved);
}

.failed .status {
  color: var(--danger);
}

.link {
  padding: 0;
  border: 0;
  font-size: 12px;
  color: var(--text);
  text-decoration: underline;
}

.error {
  margin-top: 4px;
  font-size: 12px;
  color: var(--danger);
}

footer {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--hairline);
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--text-2);
}

.saved {
  color: var(--saved);
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.45;
  }
}

@media (max-width: 640px) {
  .upload-panel {
    left: 12px;
    right: 12px;
    width: auto;
    bottom: 84px;
  }
}
</style>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useUploadsStore, type UploadStatus } from './uploads.store'

const uploads = useUploadsStore()
const minimised = ref(false)

const STATUS_LABEL: Record<UploadStatus, string> = {
  queued: 'Waiting',
  uploading: 'Uploading',
  processing: 'Compressing',
  done: 'Done',
  failed: 'Failed',
}

const doneCount = computed(() => uploads.tasks.filter((t) => t.status === 'done').length)
const activeCount = computed(
  () => uploads.tasks.filter((t) => t.status !== 'done' && t.status !== 'failed').length,
)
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
        <span class="sub">{{ doneCount }} of {{ uploads.tasks.length }} done</span>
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
      <li v-for="task in uploads.tasks" :key="task.localId" class="item" :class="task.status">
        <div class="row">
          <span class="icon" aria-hidden="true">
            <template v-if="task.status === 'done'">✓</template>
            <template v-else-if="task.status === 'failed'">!</template>
            <template v-else-if="task.status === 'uploading'">↑</template>
            <template v-else-if="task.status === 'queued'">·</template>
          </span>
          <span class="name" :title="task.name">{{ task.name }}</span>
          <span class="status">{{ STATUS_LABEL[task.status] }}</span>
        </div>
        <div class="bar"><span></span></div>
        <div v-if="task.error" class="error">{{ task.error }}</div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.upload-panel {
  position: fixed;
  right: 20px;
  bottom: 20px;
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
  gap: 14px;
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

.status {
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
  width: 0;
  border-radius: 3px;
}

.uploading .bar span {
  width: 40%;
  background: var(--text);
  animation: slide 1.2s ease-in-out infinite;
}

.processing .bar span {
  width: 100%;
  background: var(--accent);
  animation: pulse 1.4s ease-in-out infinite;
}

.done .bar span {
  width: 100%;
  background: var(--saved);
}

.failed .bar {
  background: var(--danger-soft);
}

.error {
  margin-top: 6px;
  font-size: 12px;
  color: var(--danger);
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes slide {
  from {
    transform: translateX(-100%);
  }
  to {
    transform: translateX(250%);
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
</style>

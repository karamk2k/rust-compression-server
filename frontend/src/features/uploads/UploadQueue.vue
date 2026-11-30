<script setup lang="ts">
import { useUploadsStore, type UploadStatus } from './uploads.store'

const uploads = useUploadsStore()

const STATUS_LABEL: Record<UploadStatus, string> = {
  queued: 'Queued',
  uploading: 'Uploading',
  processing: 'Processing',
  done: 'Done',
  failed: 'Failed',
}
</script>

<template>
  <div v-if="uploads.tasks.length > 0" class="upload-stack">
    <div v-for="task in uploads.tasks" :key="task.localId" class="upload-item" :class="task.status">
      <div class="upload-name">{{ task.name }}</div>
      <div class="upload-status">{{ STATUS_LABEL[task.status] }}</div>
      <div v-if="task.error" class="upload-error">{{ task.error }}</div>
    </div>
  </div>
</template>

<style scoped>
.upload-stack {
  position: fixed;
  right: 14px;
  bottom: 14px;
  width: min(360px, calc(100vw - 24px));
  display: grid;
  gap: 8px;
  z-index: 40;
}

.upload-item {
  border-radius: 10px;
  border: 1px solid var(--line);
  background: #fff;
  box-shadow: var(--shadow);
  padding: 8px 10px;
}

.upload-item.uploading,
.upload-item.processing {
  border-color: #bfdbfe;
  background: #eff6ff;
}

.upload-item.done {
  border-color: #a7f3d0;
  background: #ecfdf5;
}

.upload-item.failed {
  border-color: #fecaca;
  background: #fef2f2;
}

.upload-name {
  font-size: 13px;
  color: #0f172a;
  font-weight: 600;
}

.upload-status {
  margin-top: 3px;
  font-size: 12px;
  color: #334155;
}

.upload-error {
  margin-top: 2px;
  font-size: 12px;
  color: #b91c1c;
}
</style>

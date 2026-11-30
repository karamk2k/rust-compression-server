<script setup lang="ts">
import FolderActions from '@/features/folders/FolderActions.vue'
import FolderBreadcrumbs from '@/features/folders/FolderBreadcrumbs.vue'
import { useFoldersStore } from '@/features/folders/folders.store'
import UploadButton from '@/features/uploads/UploadButton.vue'
import { useFileDrop } from '@/features/uploads/useFileDrop'
import BatchBar from './BatchBar.vue'
import FileFilters from './FileFilters.vue'
import FileGrid from './FileGrid.vue'
import FileStats from './FileStats.vue'

/** Centre panel: path, title, filters and the file grid. Drop files anywhere on it. */
const folders = useFoldersStore()
const { active: dropActive, handlers: dropHandlers } = useFileDrop()
</script>

<template>
  <section class="main card" :class="{ 'drop-active': dropActive }" v-on="dropHandlers">
    <div class="toolbar">
      <FolderBreadcrumbs />
      <div class="toolbar-actions">
        <FolderActions />
        <UploadButton />
      </div>
    </div>

    <FileStats />
    <FileFilters />
    <BatchBar />
    <FileGrid />

    <div v-if="dropActive" class="drop-overlay" aria-live="polite">
      <div class="drop-inner">
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          aria-hidden="true"
        >
          <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
        </svg>
        <strong>Drop to upload</strong>
        <span>into {{ folders.currentFolderLabel }} · files compress as they upload</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.main {
  position: relative;
  padding: 20px 24px 28px;
  overflow: auto;
  min-width: 0;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.drop-overlay {
  position: absolute;
  inset: 8px;
  z-index: 5;
  display: grid;
  place-items: center;
  border-radius: calc(var(--radius-lg) - 6px);
  border: 2px dashed var(--accent);
  background: rgba(17, 17, 19, 0.88);
  pointer-events: none;
}

.drop-inner {
  display: grid;
  justify-items: center;
  gap: 8px;
  color: var(--accent-text);
  text-align: center;
}

.drop-inner strong {
  font-size: 18px;
  color: var(--text);
}

.drop-inner span {
  font-size: 13px;
  color: var(--text-2);
}
</style>

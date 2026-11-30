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

/** Centre panel: toolbar, upload drop zone, filters and the file grid. */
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

    <div class="drop-zone" :class="{ active: dropActive }">
      Drag files from desktop and drop here to upload into
      <strong>{{ folders.currentFolderLabel }}</strong>.
    </div>

    <FileFilters />
    <FileStats />
    <BatchBar />
    <FileGrid />
  </section>
</template>

<style scoped>
.main {
  position: relative;
  padding: 12px;
  overflow: auto;
}

.main.drop-active {
  border-color: #7aa6ff;
  box-shadow:
    0 0 0 2px rgba(43, 106, 241, 0.24),
    var(--shadow);
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.drop-zone {
  border: 1px dashed #9ab4e5;
  border-radius: 10px;
  padding: 10px 12px;
  margin-bottom: 10px;
  background: #f8faff;
  color: #475569;
  font-size: 13px;
}

.drop-zone.active {
  border-color: #2563eb;
  background: #eaf2ff;
  color: #1d4ed8;
}
</style>

<script setup lang="ts">
import { useFoldersStore } from '@/features/folders/folders.store'
import { formatBytes } from '@/shared/utils/format'
import { useFilesStore } from './files.store'

const files = useFilesStore()
const folders = useFoldersStore()
</script>

<template>
  <div class="stats-row">
    <span class="chip">Visible: {{ files.filteredFiles.length }}</span>
    <span class="chip">Folder: {{ folders.currentFolderLabel }}</span>
    <span class="chip">Original: {{ formatBytes(files.visibleOriginalSize) }}</span>
    <span class="chip">Stored: {{ formatBytes(files.visibleStoredSize) }}</span>
    <span class="chip">All Files: {{ files.summary.total_files }}</span>
  </div>
</template>

<style scoped>
.stats-row {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.chip {
  font-size: 12px;
  border-radius: 999px;
  background: #eef2ff;
  color: #334155;
  padding: 4px 10px;
}
</style>

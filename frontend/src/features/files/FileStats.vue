<script setup lang="ts">
import { computed } from 'vue'
import { useFoldersStore } from '@/features/folders/folders.store'
import { formatBytes } from '@/shared/utils/format'
import { useFilesStore } from './files.store'

/** One quiet line under the folder title: count, sizes and space saved. */
const files = useFilesStore()
const folders = useFoldersStore()

const savedPct = computed(() => {
  const orig = files.visibleOriginalSize
  if (!orig) return 0
  return Math.max(0, Math.round((1 - files.visibleStoredSize / orig) * 100))
})
</script>

<template>
  <div class="stats-row">
    <h1>{{ folders.currentFolderLabel }}</h1>
    <span class="meta">
      {{ files.filteredFiles.length }} files ·
      <span class="mono">{{ formatBytes(files.visibleOriginalSize) }}</span> →
      <span class="mono">{{ formatBytes(files.visibleStoredSize) }}</span>
      <span v-if="savedPct > 0" class="saved mono">−{{ savedPct }}%</span>
    </span>
  </div>
</template>

<style scoped>
.stats-row {
  display: flex;
  align-items: baseline;
  gap: 14px;
  flex-wrap: wrap;
  margin: 4px 0 16px;
}

h1 {
  margin: 0;
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -1px;
}

.meta {
  font-size: 13px;
  color: var(--text-2);
}

.saved {
  margin-left: 6px;
  padding: 2px 8px;
  border-radius: var(--radius-pill);
  color: var(--saved);
  background: rgba(155, 240, 181, 0.08);
}
</style>

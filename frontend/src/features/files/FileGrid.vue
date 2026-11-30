<script setup lang="ts">
import { ref } from 'vue'
import type { FileItem } from '@/types/api'
import FileCard from './FileCard.vue'
import { useFilesStore } from './files.store'
import ShareDialog from './ShareDialog.vue'

const files = useFilesStore()
const shareTarget = ref<FileItem | null>(null)
</script>

<template>
  <div v-if="files.loading" class="empty">Loading files...</div>
  <div v-else-if="files.filteredFiles.length === 0" class="empty">No files in this folder.</div>

  <div v-else :class="files.viewMode === 'grid' ? 'file-grid' : 'file-list'">
    <FileCard
      v-for="file in files.filteredFiles"
      :key="file.id"
      :file="file"
      :layout="files.viewMode"
      @share="shareTarget = $event"
    />
  </div>

  <div v-if="files.hasMore" class="more-row">
    <button class="ghost" :disabled="files.loadingMore" @click="files.loadMore">
      {{ files.loadingMore ? 'Loading...' : 'Load More' }}
    </button>
  </div>

  <ShareDialog v-if="shareTarget" :file="shareTarget" @close="shareTarget = null" />
</template>

<style scoped>
.file-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(235px, 1fr));
  gap: 12px;
}

.file-list {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
}

.more-row {
  margin-top: 12px;
  text-align: center;
}
</style>

<script setup lang="ts">
import { useViewStore } from '@/app/view.store'
import FileCard from './FileCard.vue'
import { useFilesStore } from './files.store'

const files = useFilesStore()
const viewStore = useViewStore()
</script>

<template>
  <div v-if="files.loading" class="file-grid" aria-busy="true" aria-label="Loading files">
    <div v-for="n in 8" :key="n" class="skeleton"></div>
  </div>
  <div v-else-if="files.filteredFiles.length === 0" class="empty">
    {{
      files.collection
        ? 'Nothing in this collection yet.'
        : 'This folder is empty. Drop files here or use Upload.'
    }}
  </div>

  <div v-else :class="files.viewMode === 'grid' ? 'file-grid' : 'file-list'">
    <FileCard
      v-for="file in files.filteredFiles"
      :key="file.id"
      :file="file"
      :layout="files.viewMode"
      @share="viewStore.shareTarget = $event"
    />
  </div>

  <div v-if="files.hasMore" class="more-row">
    <button class="ghost" :disabled="files.loadingMore" @click="files.loadMore">
      {{ files.loadingMore ? 'Loading…' : 'Load more' }}
    </button>
  </div>
</template>

<style scoped>
.file-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: 16px;
}

.file-list {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
}

.skeleton {
  aspect-ratio: 4 / 3.9;
  border-radius: 16px;
  background: linear-gradient(90deg, #141416 0%, #1c1c20 50%, #141416 100%);
  background-size: 200% 100%;
  animation: shimmer 1.4s ease-in-out infinite;
}

.more-row {
  margin-top: 20px;
  text-align: center;
}

@keyframes shimmer {
  from {
    background-position: 200% 0;
  }
  to {
    background-position: -200% 0;
  }
}

@media (max-width: 640px) {
  .file-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
}
</style>

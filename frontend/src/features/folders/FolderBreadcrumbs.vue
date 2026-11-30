<script setup lang="ts">
import { useFoldersStore } from './folders.store'
import { useFolderNavigation } from './useFolderNavigation'

const folders = useFoldersStore()
const { openFolder } = useFolderNavigation()
</script>

<template>
  <nav class="breadcrumbs" aria-label="Folder path">
    <button
      v-for="crumb in folders.breadcrumbs"
      :key="crumb.id ?? 'root'"
      class="crumb"
      :class="{ active: crumb.id === folders.currentFolderId }"
      @click="openFolder(crumb.id)"
    >
      {{ crumb.name }}
    </button>
  </nav>
</template>

<style scoped>
.breadcrumbs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.crumb {
  border: 0;
  border-radius: 999px;
  padding: 6px 10px;
  font-size: 12px;
  background: #eef2ff;
  color: #1f2937;
  cursor: pointer;
}

.crumb.active {
  background: #dbeafe;
  color: #1d4ed8;
  font-weight: 700;
}
</style>

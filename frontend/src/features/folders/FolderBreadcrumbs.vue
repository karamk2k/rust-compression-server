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
  align-items: center;
  gap: 2px;
}

.crumb {
  border: 0;
  border-radius: 8px;
  padding: 4px 8px;
  font-size: 13px;
  font-weight: 400;
  color: var(--text-2);
  cursor: pointer;
}

.crumb:hover {
  background: var(--hover);
  color: var(--text);
}

.crumb + .crumb::before {
  content: '/';
  margin-right: 10px;
  color: var(--text-3);
}

.crumb.active {
  color: var(--text);
}
</style>

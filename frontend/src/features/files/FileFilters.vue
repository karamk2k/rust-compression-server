<script setup lang="ts">
import { useFilesStore, type KindFilter, type SortMode } from './files.store'

const files = useFilesStore()

const KIND_OPTIONS: Array<[KindFilter, string]> = [
  ['all', 'All Types'],
  ['image', 'Images'],
  ['video', 'Videos'],
  ['audio', 'Audio'],
  ['doc', 'Docs'],
  ['other', 'Other'],
]

const SORT_OPTIONS: Array<[SortMode, string]> = [
  ['newest', 'Newest'],
  ['oldest', 'Oldest'],
  ['name_asc', 'Name A-Z'],
  ['name_desc', 'Name Z-A'],
  ['size_desc', 'Size High-Low'],
  ['size_asc', 'Size Low-High'],
]

function toggleView() {
  files.viewMode = files.viewMode === 'grid' ? 'list' : 'grid'
}
</script>

<template>
  <div class="filter-row">
    <input v-model="files.search" class="search" type="text" placeholder="Search files" />
    <select v-model="files.kindFilter" class="select" aria-label="File type">
      <option v-for="[value, label] in KIND_OPTIONS" :key="value" :value="value">
        {{ label }}
      </option>
    </select>
    <select v-model="files.sortMode" class="select" aria-label="Sort by">
      <option v-for="[value, label] in SORT_OPTIONS" :key="value" :value="value">
        {{ label }}
      </option>
    </select>
    <button class="ghost" @click="toggleView">
      {{ files.viewMode === 'grid' ? 'List View' : 'Grid View' }}
    </button>
  </div>
</template>

<style scoped>
.filter-row {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.search {
  flex: 1 1 280px;
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 9px 10px;
  background: #fff;
}
</style>

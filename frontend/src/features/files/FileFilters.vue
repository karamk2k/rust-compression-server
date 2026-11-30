<script setup lang="ts">
import { useFilesStore, type KindFilter, type SortMode } from './files.store'
import { useSelectionStore } from './selection.store'

const files = useFilesStore()
const selection = useSelectionStore()

const KIND_OPTIONS: Array<[KindFilter, string]> = [
  ['all', 'All'],
  ['image', 'Images'],
  ['video', 'Videos'],
  ['audio', 'Audio'],
  ['doc', 'Docs'],
  ['other', 'Other'],
]

const SORT_OPTIONS: Array<[SortMode, string]> = [
  ['newest', 'Newest'],
  ['oldest', 'Oldest'],
  ['name_asc', 'Name A–Z'],
  ['name_desc', 'Name Z–A'],
  ['size_desc', 'Largest'],
  ['size_asc', 'Smallest'],
]

function toggleView() {
  files.viewMode = files.viewMode === 'grid' ? 'list' : 'grid'
}
</script>

<template>
  <div class="filter-row">
    <div class="pills" role="group" aria-label="File type">
      <button
        v-for="[value, label] in KIND_OPTIONS"
        :key="value"
        class="pill"
        :class="{ on: files.kindFilter === value }"
        :aria-pressed="files.kindFilter === value"
        @click="files.kindFilter = value"
      >
        {{ label }}
      </button>
    </div>
    <div class="spacer"></div>
    <button
      v-if="selection.count === 0 && files.filteredFiles.length > 0"
      class="ghost"
      :disabled="files.selectingAll"
      @click="files.toggleSelectAll"
    >
      {{ files.selectingAll ? 'Selecting…' : 'Select all' }}
    </button>
    <select v-model="files.sortMode" class="select" aria-label="Sort by">
      <option v-for="[value, label] in SORT_OPTIONS" :key="value" :value="value">
        {{ label }}
      </option>
    </select>
    <button
      class="ghost"
      :aria-label="files.viewMode === 'grid' ? 'Switch to list view' : 'Switch to grid view'"
      @click="toggleView"
    >
      {{ files.viewMode === 'grid' ? 'List' : 'Grid' }}
    </button>
  </div>
</template>

<style scoped>
.filter-row {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.pills {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.pill {
  height: 34px;
  padding: 0 14px;
  border: 1px solid var(--hairline-strong);
  color: var(--text-2);
}

.pill:hover {
  background: var(--hover);
  color: var(--text);
}

.pill.on {
  background: var(--text);
  border-color: var(--text);
  color: var(--bg);
}

.spacer {
  flex: 1;
}

.select {
  min-width: 120px;
  height: 34px;
  padding: 0 12px;
}

.ghost {
  height: 34px;
}
</style>

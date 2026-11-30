<script setup lang="ts">
import { ref } from 'vue'
import FolderPicker from '@/features/folders/FolderPicker.vue'
import { useBusyStore } from '@/shared/stores/busy.store'
import ConfirmDialog from '@/shared/ui/ConfirmDialog.vue'
import { useFilesStore } from './files.store'
import { useSelectionStore } from './selection.store'

/** Bulk actions for the checked files (select all, move, delete). */
const files = useFilesStore()
const selection = useSelectionStore()
const busy = useBusyStore()

const moveTarget = ref<number | null>(null)
const confirmDelete = ref(false)

async function deleteSelected() {
  if (await files.deleteFiles([...selection.selectedIds])) confirmDelete.value = false
}
</script>

<template>
  <div v-if="selection.count > 0" class="batch-bar">
    <span>{{ selection.count }} selected</span>
    <button
      class="ghost"
      :disabled="files.selectingAll || busy.busy"
      @click="files.toggleSelectAll"
    >
      {{
        files.selectingAll ? 'Selecting...' : selection.allSelected ? 'Unselect All' : 'Select All'
      }}
    </button>
    <FolderPicker v-model="moveTarget" aria-label="Move selected files to" />
    <button
      class="ghost"
      :disabled="busy.busy"
      @click="files.moveFiles(selection.selectedIds, moveTarget)"
    >
      Move
    </button>
    <button class="danger" :disabled="busy.busy" @click="confirmDelete = true">
      Delete Selected
    </button>
    <button class="ghost" @click="selection.clear">Clear</button>

    <ConfirmDialog
      v-if="confirmDelete"
      title="Delete Files"
      :message="`Delete ${selection.count} selected file(s)? This action cannot be undone.`"
      action-label="Delete"
      danger
      :busy="busy.busy"
      @confirm="deleteSelected"
      @close="confirmDelete = false"
    />
  </div>

  <div v-else-if="files.filteredFiles.length > 0" class="batch-bar">
    <span>Select files to move or delete.</span>
    <button
      class="ghost"
      :disabled="files.selectingAll || busy.busy"
      @click="files.toggleSelectAll"
    >
      {{ files.selectingAll ? 'Selecting...' : 'Select All' }}
    </button>
  </div>
</template>

<style scoped>
.batch-bar {
  margin: 12px 0;
  border: 1px solid #bfd9ff;
  background: #eff6ff;
  border-radius: 10px;
  padding: 8px;
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
</style>

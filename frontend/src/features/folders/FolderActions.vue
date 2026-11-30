<script setup lang="ts">
import { ref } from 'vue'
import { useBusyStore } from '@/shared/stores/busy.store'
import ConfirmDialog from '@/shared/ui/ConfirmDialog.vue'
import MoveFolderDialog from './MoveFolderDialog.vue'
import RenameFolderDialog from './RenameFolderDialog.vue'
import { useFoldersStore } from './folders.store'
import { useFolderNavigation } from './useFolderNavigation'

/** Rename / Move / Delete buttons for the open folder, with their dialogs. */
const folders = useFoldersStore()
const busy = useBusyStore()
const { openFolder } = useFolderNavigation()

const openDialog = ref<'rename' | 'move' | 'delete' | null>(null)

async function confirmDelete() {
  const folder = folders.currentFolder
  if (!folder) return
  if (await folders.remove(folder.id)) {
    openDialog.value = null
    await openFolder(folder.parent_id)
  }
}
</script>

<template>
  <button class="ghost" :disabled="!folders.currentFolder" @click="openDialog = 'rename'">
    Rename
  </button>
  <button class="ghost" :disabled="!folders.currentFolder" @click="openDialog = 'move'">
    Move
  </button>
  <button class="danger" :disabled="!folders.currentFolder" @click="openDialog = 'delete'">
    Delete
  </button>

  <template v-if="folders.currentFolder">
    <RenameFolderDialog
      v-if="openDialog === 'rename'"
      :folder="folders.currentFolder"
      @close="openDialog = null"
    />
    <MoveFolderDialog
      v-if="openDialog === 'move'"
      :folder="folders.currentFolder"
      @close="openDialog = null"
    />
    <ConfirmDialog
      v-if="openDialog === 'delete'"
      title="Delete Folder"
      :message="`Delete folder “${folders.currentFolder.name}”? It must be empty first.`"
      action-label="Delete"
      danger
      :busy="busy.busy"
      @confirm="confirmDelete"
      @close="openDialog = null"
    />
  </template>
</template>

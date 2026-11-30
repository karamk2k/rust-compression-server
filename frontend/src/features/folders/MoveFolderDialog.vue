<script setup lang="ts">
import { ref } from 'vue'
import { useBusyStore } from '@/shared/stores/busy.store'
import BaseDialog from '@/shared/ui/BaseDialog.vue'
import type { FolderItem } from '@/types/api'
import FolderPicker from './FolderPicker.vue'
import { useFoldersStore } from './folders.store'

const props = defineProps<{ folder: FolderItem }>()
const emit = defineEmits<{ close: [] }>()

const folders = useFoldersStore()
const busy = useBusyStore()

const parentId = ref<number | null>(props.folder.parent_id)

function close() {
  if (!busy.busy) emit('close')
}

async function submit() {
  if (parentId.value === props.folder.parent_id) {
    emit('close')
    return
  }
  if (await folders.move(props.folder.id, parentId.value)) emit('close')
}
</script>

<template>
  <BaseDialog :title="`Move “${props.folder.name}”`" @close="close">
    <label class="field-label" for="move-folder-parent">Move into</label>
    <FolderPicker
      id="move-folder-parent"
      v-model="parentId"
      class="dialog-input"
      :exclude-subtree-of="props.folder.id"
    />

    <template #actions>
      <button class="ghost" :disabled="busy.busy" @click="close">Cancel</button>
      <button class="primary" :disabled="busy.busy" @click="submit">Move</button>
    </template>
  </BaseDialog>
</template>

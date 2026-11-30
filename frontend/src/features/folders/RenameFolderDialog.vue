<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useBusyStore } from '@/shared/stores/busy.store'
import BaseDialog from '@/shared/ui/BaseDialog.vue'
import type { FolderItem } from '@/types/api'
import { useFoldersStore } from './folders.store'

const props = defineProps<{ folder: FolderItem }>()
const emit = defineEmits<{ close: [] }>()

const folders = useFoldersStore()
const busy = useBusyStore()

const name = ref(props.folder.name)
const error = ref('')
const input = ref<HTMLInputElement | null>(null)

onMounted(() => {
  input.value?.focus()
  input.value?.select()
})

function close() {
  if (!busy.busy) emit('close')
}

async function submit() {
  const trimmed = name.value.trim()
  if (!trimmed) {
    error.value = 'Folder name is required'
    return
  }
  error.value = ''
  if (trimmed === props.folder.name || (await folders.rename(props.folder.id, trimmed))) {
    emit('close')
  }
}
</script>

<template>
  <BaseDialog title="Rename Folder" @close="close">
    <label class="field-label" for="rename-folder-name">New folder name</label>
    <input
      id="rename-folder-name"
      ref="input"
      v-model="name"
      class="dialog-input"
      type="text"
      maxlength="120"
      @keydown.enter.prevent="submit"
    />
    <p v-if="error" class="field-error">{{ error }}</p>

    <template #actions>
      <button class="ghost" :disabled="busy.busy" @click="close">Cancel</button>
      <button class="primary" :disabled="busy.busy" @click="submit">Save</button>
    </template>
  </BaseDialog>
</template>

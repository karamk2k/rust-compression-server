<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useBusyStore } from '@/shared/stores/busy.store'
import BaseDialog from '@/shared/ui/BaseDialog.vue'
import { useFoldersStore } from './folders.store'

const emit = defineEmits<{ close: [] }>()

const folders = useFoldersStore()
const busy = useBusyStore()

const name = ref('')
const error = ref('')
const input = ref<HTMLInputElement | null>(null)

onMounted(() => input.value?.focus())

function close() {
  if (!busy.busy) emit('close')
}

async function submit() {
  const trimmed = name.value.trim()
  if (!trimmed) {
    error.value = 'Folder name is required'
    input.value?.focus()
    return
  }
  error.value = ''
  if (await folders.create(trimmed, folders.currentFolderId)) emit('close')
}
</script>

<template>
  <BaseDialog title="Create Folder" @close="close">
    <label class="field-label" for="new-folder-name">Folder name</label>
    <input
      id="new-folder-name"
      ref="input"
      v-model="name"
      class="dialog-input"
      type="text"
      maxlength="120"
      placeholder="e.g. Photos 2026"
      @keydown.enter.prevent="submit"
    />
    <p v-if="error" class="field-error">{{ error }}</p>

    <template #actions>
      <button class="ghost" :disabled="busy.busy" @click="close">Cancel</button>
      <button class="primary" :disabled="busy.busy" @click="submit">Create</button>
    </template>
  </BaseDialog>
</template>

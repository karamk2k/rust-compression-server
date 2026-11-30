<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { useToastStore } from '@/shared/stores/toasts.store'
import BaseDialog from '@/shared/ui/BaseDialog.vue'
import type { FileItem } from '@/types/api'
import { useFilesStore } from './files.store'

const MIN_HOURS = 1
const MAX_HOURS = 720

const props = defineProps<{ file: FileItem }>()
const emit = defineEmits<{ close: [] }>()

const files = useFilesStore()
const toasts = useToastStore()

const hours = ref(24)
const link = ref('')
const error = ref('')
const linkInput = ref<HTMLInputElement | null>(null)
const creating = computed(() => files.sharingFileId !== null)

function close() {
  if (!creating.value) emit('close')
}

function selectLink() {
  linkInput.value?.focus()
  linkInput.value?.select()
}

async function submit() {
  const value = Number(hours.value)
  if (!Number.isFinite(value) || value < MIN_HOURS || value > MAX_HOURS) {
    error.value = 'Expiration must be between 1 hour and 30 days.'
    return
  }
  error.value = ''
  const share = await files.createShare(props.file.id, Math.trunc(value))
  if (!share) return
  link.value = share.url
  await nextTick()
  selectLink()
}

async function copy() {
  try {
    await navigator.clipboard.writeText(link.value)
    toasts.success('Share link copied')
  } catch {
    // Clipboard API unavailable (e.g. plain HTTP): leave the link selected for Ctrl+C.
    selectLink()
  }
}
</script>

<template>
  <BaseDialog title="Share File" @close="close">
    <p class="confirm-message">{{ props.file.original_name }}</p>

    <label class="field-label" for="share-expiry-hours">Expires in hours</label>
    <input
      id="share-expiry-hours"
      v-model.number="hours"
      class="dialog-input"
      type="number"
      :min="MIN_HOURS"
      :max="MAX_HOURS"
      step="1"
      :disabled="creating"
      @keydown.enter.prevent="submit"
    />
    <p class="field-hint">1 to 720 hours.</p>
    <p v-if="error" class="field-error">{{ error }}</p>

    <template v-if="link">
      <label class="field-label" for="share-link">Share link</label>
      <input
        id="share-link"
        ref="linkInput"
        class="dialog-input"
        type="text"
        readonly
        :value="link"
      />
    </template>

    <template #actions>
      <button class="ghost" :disabled="creating" @click="close">Close</button>
      <button v-if="link" class="ghost" @click="copy">Copy</button>
      <button class="primary" :disabled="creating" @click="submit">
        {{ link ? 'Create New' : creating ? 'Creating...' : 'Create Link' }}
      </button>
    </template>
  </BaseDialog>
</template>

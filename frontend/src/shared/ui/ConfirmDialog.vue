<script setup lang="ts">
import BaseDialog from './BaseDialog.vue'

const props = withDefaults(
  defineProps<{
    title: string
    message: string
    actionLabel?: string
    danger?: boolean
    busy?: boolean
  }>(),
  { actionLabel: 'Confirm', danger: false, busy: false },
)

const emit = defineEmits<{ confirm: []; close: [] }>()

function close() {
  if (!props.busy) emit('close')
}
</script>

<template>
  <BaseDialog :title="props.title" @close="close">
    <p class="confirm-message">{{ props.message }}</p>
    <template #actions>
      <button class="ghost" :disabled="props.busy" @click="close">Cancel</button>
      <button
        :class="props.danger ? 'danger' : 'primary'"
        :disabled="props.busy"
        @click="emit('confirm')"
      >
        {{ props.actionLabel }}
      </button>
    </template>
  </BaseDialog>
</template>

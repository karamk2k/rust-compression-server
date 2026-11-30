<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'

/**
 * Modal shell: backdrop, title, body slot and an `actions` slot.
 * Emits `close` on Escape or a backdrop click; the parent decides whether to
 * actually close (e.g. not while a request is running).
 */
const props = defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  event.preventDefault()
  emit('close')
}

onMounted(() => document.addEventListener('keydown', onKeyDown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeyDown))
</script>

<template>
  <Teleport to="body">
    <div class="dialog-backdrop" @click.self="emit('close')">
      <div class="dialog card" role="dialog" aria-modal="true" :aria-label="props.title">
        <h3>{{ props.title }}</h3>
        <slot />
        <div class="dialog-actions">
          <slot name="actions" />
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.dialog-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(2, 6, 23, 0.6);
  display: grid;
  place-items: center;
  z-index: 65;
  padding: 18px;
}

.dialog {
  width: min(520px, calc(100vw - 24px));
  padding: 18px;
  border-radius: 14px;
}

.dialog h3 {
  margin: 0 0 12px;
  font-size: 20px;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 14px;
}
</style>

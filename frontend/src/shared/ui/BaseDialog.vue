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
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(3px);
  display: grid;
  place-items: center;
  z-index: 65;
  padding: 18px;
}

.dialog {
  width: min(480px, calc(100vw - 24px));
  padding: 24px;
  border-radius: 20px;
  background: var(--surface-2);
  border-color: var(--hairline-strong);
  box-shadow: var(--shadow-float);
}

.dialog h3 {
  margin: 0 0 16px;
  font-size: 19px;
  font-weight: 600;
  letter-spacing: -0.3px;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 20px;
}
</style>

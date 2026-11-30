<script setup lang="ts">
import { useToastStore } from '@/shared/stores/toasts.store'

const toasts = useToastStore()
</script>

<template>
  <div v-if="toasts.toasts.length > 0" class="toast-stack">
    <div v-for="toast in toasts.toasts" :key="toast.id" class="toast-card" :class="toast.type">
      <div class="toast-head">
        <strong>{{ toast.title }}</strong>
        <button class="toast-close" aria-label="Dismiss" @click="toasts.dismiss(toast.id)">
          ✕
        </button>
      </div>
      <p class="toast-message">{{ toast.message }}</p>
      <span class="toast-progress" :style="{ animationDuration: `${toast.timeoutMs}ms` }"></span>
    </div>
  </div>
</template>

<style scoped>
.toast-stack {
  position: fixed;
  right: 14px;
  top: 14px;
  width: min(360px, calc(100vw - 20px));
  display: grid;
  gap: 8px;
  z-index: 62;
}

.toast-card {
  border-radius: var(--radius);
  border: 1px solid var(--hairline-strong);
  background: var(--surface-2);
  box-shadow: var(--shadow-float);
  padding: 12px 14px 14px;
  position: relative;
  overflow: hidden;
  --tone: var(--accent);
}

.toast-card.ok {
  --tone: var(--ok);
}

.toast-card.error {
  --tone: #f87171;
}

.toast-card.info {
  --tone: var(--accent);
}

.toast-head strong::before {
  content: '';
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-right: 8px;
  border-radius: 50%;
  background: var(--tone);
  vertical-align: 1px;
}

.toast-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.toast-head strong {
  font-size: 13px;
  font-weight: 600;
  color: var(--text);
}

.toast-message {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--text-2);
}

.toast-close {
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: var(--hover);
  color: var(--text-2);
  font-size: 11px;
  padding: 0;
}

.toast-progress {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 3px;
  width: 100%;
  background: var(--tone);
  opacity: 0.5;
  transform-origin: left center;
  animation: toast-progress linear forwards;
}

@keyframes toast-progress {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}
</style>

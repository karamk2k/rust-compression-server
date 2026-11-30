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
  border-radius: 12px;
  border: 1px solid var(--line);
  background: #fff;
  box-shadow: var(--shadow);
  padding: 10px 12px 12px;
  position: relative;
  overflow: hidden;
}

.toast-card.ok {
  border-color: #86efac;
  background: #f0fdf4;
}

.toast-card.error {
  border-color: #fca5a5;
  background: #fef2f2;
}

.toast-card.info {
  border-color: #93c5fd;
  background: #eff6ff;
}

.toast-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.toast-head strong {
  font-size: 13px;
  color: #0f172a;
}

.toast-message {
  margin: 6px 0 0;
  font-size: 13px;
  color: #1f2937;
}

.toast-close {
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.08);
  color: #334155;
  font-size: 12px;
  padding: 0;
}

.toast-progress {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 3px;
  width: 100%;
  background: rgba(37, 99, 235, 0.4);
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

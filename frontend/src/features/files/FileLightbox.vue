<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { fileKind } from '@/shared/utils/fileKind'
import { fileUrl } from './files.api'
import { useLightboxStore } from './lightbox.store'

const lightbox = useLightboxStore()
const file = computed(() => (lightbox.isOpen ? lightbox.current : null))

const KEY_ACTIONS: Record<string, () => void> = {
  Escape: () => lightbox.close(),
  ArrowRight: () => lightbox.next(),
  ArrowLeft: () => lightbox.prev(),
}

function onKeyDown(event: KeyboardEvent) {
  if (!lightbox.isOpen) return
  const action = KEY_ACTIONS[event.key]
  if (!action) return
  event.preventDefault()
  action()
}

onMounted(() => document.addEventListener('keydown', onKeyDown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeyDown))
</script>

<template>
  <div v-if="file" class="lightbox" @click.self="lightbox.close">
    <button class="nav" aria-label="Previous" @click="lightbox.prev">‹</button>
    <div class="lightbox-content">
      <img
        v-if="fileKind(file.original_name) === 'image'"
        :src="fileUrl.view(file.id)"
        :alt="file.original_name"
      />
      <video
        v-else
        :key="file.id"
        :src="fileUrl.view(file.id)"
        controls
        autoplay
        playsinline
        preload="metadata"
      />
      <div class="caption">{{ file.original_name }}</div>
    </div>
    <button class="nav" aria-label="Next" @click="lightbox.next">›</button>
    <button class="close" aria-label="Close" @click="lightbox.close">✕</button>
  </div>
</template>

<style scoped>
.lightbox {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.9);
  backdrop-filter: blur(6px);
  display: grid;
  grid-template-columns: 70px minmax(0, 1fr) 70px;
  align-items: center;
  z-index: 70;
}

.lightbox-content {
  display: grid;
  justify-items: center;
  gap: 12px;
  padding: 20px;
}

.lightbox-content img,
.lightbox-content video {
  max-width: min(96vw, 1200px);
  max-height: 78vh;
  border-radius: 12px;
  background: #000;
}

.caption {
  color: var(--text-2);
  font-size: 14px;
}

.nav,
.close {
  border: 1px solid var(--hairline-strong);
  padding: 0;
  background: rgba(24, 24, 27, 0.8);
  color: #fff;
  width: 48px;
  height: 48px;
  border-radius: 999px;
  font-size: 30px;
  cursor: pointer;
  margin: 0 auto;
}

.close {
  position: absolute;
  top: 14px;
  right: 14px;
  font-size: 22px;
}
</style>

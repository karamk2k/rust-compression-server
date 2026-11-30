<script setup lang="ts">
import { useUploadsStore } from '@/features/uploads/uploads.store'
import { useViewStore, type AppView } from './view.store'

/** Floating navigation pill at the bottom of the screen. */
const viewStore = useViewStore()
const uploads = useUploadsStore()

const ITEMS: Array<{ view: AppView; label: string; icon: string }> = [
  {
    view: 'home',
    label: 'Home',
    icon: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  },
  {
    view: 'files',
    label: 'Files',
    icon: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  },
  {
    view: 'shared',
    label: 'Shared',
    icon: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  },
]
const LIVE_ICON =
  'M12 12h.01M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8'
</script>

<template>
  <nav class="dock" aria-label="Main">
    <button
      v-for="item in ITEMS"
      :key="item.view"
      class="item"
      :class="{ on: viewStore.view === item.view }"
      :aria-current="viewStore.view === item.view ? 'page' : undefined"
      @click="viewStore.go(item.view)"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path :d="item.icon" />
      </svg>
      <span class="label">{{ item.label }}</span>
    </button>
    <a class="item" href="/admin/streams">
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path :d="LIVE_ICON" />
      </svg>
      <span class="label">Live</span>
    </a>
    <button class="item upload" @click="uploads.pickAndUpload">
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
      </svg>
      <span class="label">Upload</span>
    </button>
  </nav>
</template>

<style scoped>
.dock {
  position: fixed;
  left: 50%;
  bottom: 24px;
  transform: translateX(-50%);
  z-index: 44;
  display: flex;
  gap: 2px;
  padding: 6px;
  border-radius: var(--radius-pill);
  background: rgba(24, 24, 27, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
}

.item {
  height: 44px;
  padding: 0 16px;
  border: 0;
  border-radius: var(--radius-pill);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-2);
  text-decoration: none;
}

.item:hover {
  background: var(--hover);
  color: var(--text);
}

.item.on {
  background: rgba(255, 255, 255, 0.12);
  color: var(--text);
}

.item.upload {
  margin-left: 6px;
  background: var(--accent);
  color: #fff;
}

.item.upload:hover {
  background: #8b7eff;
}

@media (max-width: 640px) {
  .dock {
    bottom: 12px;
    left: 12px;
    right: 12px;
    transform: none;
    justify-content: space-between;
  }

  .item {
    flex: 1;
    flex-direction: column;
    justify-content: center;
    gap: 2px;
    height: 52px;
    padding: 0 4px;
    border-radius: 18px;
    font-size: 11px;
  }

  .item.upload {
    margin-left: 0;
  }
}
</style>

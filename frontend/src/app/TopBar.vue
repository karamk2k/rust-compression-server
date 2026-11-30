<script setup lang="ts">
import { computed } from 'vue'
import { useRealtimeStore } from '@/shared/realtime/realtime.store'
import AccountMenu from './AccountMenu.vue'
import { useViewStore } from './view.store'

const realtime = useRealtimeStore()
const viewStore = useViewStore()

const shortcut = computed(() =>
  /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘K' : 'Ctrl K',
)
</script>

<template>
  <header class="topbar">
    <button class="brand" aria-label="K2K Drive home" @click="viewStore.go('home')">
      <span class="mark" aria-hidden="true">K</span>
      <span>k2k</span>
    </button>

    <button class="search" aria-haspopup="dialog" @click="viewStore.paletteOpen = true">
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </svg>
      <span class="placeholder">Search files or type a command</span>
      <span class="kbd mono">{{ shortcut }}</span>
    </button>

    <div class="right">
      <span
        class="sync"
        :class="realtime.status"
        :title="`Realtime: ${realtime.status}`"
        role="status"
      >
        <span class="dot" aria-hidden="true"></span>
        <span class="sync-label">{{
          realtime.status === 'connected' ? 'Synced' : 'Reconnecting'
        }}</span>
      </span>
      <AccountMenu />
    </div>
  </header>
</template>

<style scoped>
.topbar {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 18px 0 22px;
}

.brand {
  padding: 0;
  border: 0;
  gap: 10px;
  font-weight: 700;
  font-size: 18px;
  letter-spacing: -0.4px;
}

.mark {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: var(--accent);
  color: #fff;
  display: grid;
  place-items: center;
  font-size: 13px;
}

.search {
  flex: 1 1 280px;
  max-width: 560px;
  margin: 0 auto;
  height: 46px;
  justify-content: flex-start;
  gap: 10px;
  padding: 0 8px 0 18px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--hairline);
  background: rgba(255, 255, 255, 0.04);
  color: var(--text-2);
  font-size: 15px;
  font-weight: 400;
}

.search:hover {
  border-color: var(--hairline-strong);
  background: rgba(255, 255, 255, 0.06);
}

.placeholder {
  flex: 1;
  min-width: 0;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.kbd {
  flex: none;
  font-size: 12px;
  padding: 5px 9px;
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.07);
  color: #d4d4d8;
}

.right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.sync {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  padding: 6px 12px;
  border-radius: var(--radius-pill);
  color: var(--warn);
  background: rgba(253, 186, 116, 0.08);
  border: 1px solid rgba(253, 186, 116, 0.16);
}

.sync .dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}

.sync.connected {
  color: var(--saved);
  background: rgba(155, 240, 181, 0.08);
  border-color: rgba(155, 240, 181, 0.16);
}

.sync.connected .dot {
  background: var(--ok);
  box-shadow: 0 0 0 3px rgba(74, 222, 128, 0.18);
}

@media (max-width: 640px) {
  .topbar {
    gap: 10px;
    padding: 14px 0 16px;
  }

  .brand > span:last-child {
    display: none;
  }

  .search {
    flex: 1 1 0;
    min-width: 0;
    height: 42px;
    padding-left: 14px;
    font-size: 14px;
  }

  .right {
    flex: none;
    gap: 8px;
  }

  .kbd {
    display: none;
  }

  .sync {
    padding: 6px;
  }

  .sync-label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }
}
</style>

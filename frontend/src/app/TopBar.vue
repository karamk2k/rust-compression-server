<script setup lang="ts">
import { useFilesStore } from '@/features/files/files.store'
import { useRealtimeStore } from '@/shared/realtime/realtime.store'
import AccountMenu from './AccountMenu.vue'

const realtime = useRealtimeStore()
const files = useFilesStore()
</script>

<template>
  <header class="topbar">
    <div class="brand">
      <span class="mark" aria-hidden="true">K</span>
      <span>k2k</span>
    </div>

    <label class="search">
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
      <input
        v-model="files.search"
        type="search"
        placeholder="Search files"
        aria-label="Search files"
      />
    </label>

    <div class="right">
      <span class="sync" :class="realtime.status" :title="`Realtime: ${realtime.status}`">
        <span class="dot" aria-hidden="true"></span>
        {{ realtime.status === 'connected' ? 'Synced' : 'Reconnecting' }}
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
  padding: 18px 8px 22px;
  flex-wrap: wrap;
}

.brand {
  display: flex;
  align-items: center;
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
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 18px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--hairline);
  background: rgba(255, 255, 255, 0.04);
  color: var(--text-2);
  transition: border-color 0.15s;
}

.search:focus-within {
  border-color: var(--accent);
}

.search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--text);
  font-size: 15px;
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
</style>

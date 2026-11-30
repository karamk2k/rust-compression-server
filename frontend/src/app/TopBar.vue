<script setup lang="ts">
import { useRealtimeStore } from '@/shared/realtime/realtime.store'
import { useSessionStore } from './session.store'

const session = useSessionStore()
const realtime = useRealtimeStore()
</script>

<template>
  <header class="topbar card">
    <div>
      <h1>K2K Drive</h1>
      <p>
        Signed in as <strong>{{ session.username }}</strong>
        <span
          class="realtime-state"
          :class="realtime.status"
          :title="`Realtime: ${realtime.status}`"
        >
          <span aria-hidden="true"></span>
          {{ realtime.status === 'connected' ? 'Live' : 'Reconnecting' }}
        </span>
      </p>
    </div>
    <div class="top-actions">
      <a class="ghost-link" href="/admin/streams">Live Streams</a>
      <button class="ghost" @click="session.clearLogs">Clear Logs</button>
      <a class="ghost-link" href="/admin/logs/view" target="_blank" rel="noopener">View Logs</a>
      <a class="ghost-link" href="/admin/logs/download">Download Logs</a>
      <button class="danger" @click="session.logout">Logout</button>
    </div>
  </header>
</template>

<style scoped>
.topbar {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  padding: 16px;
  margin-bottom: 12px;
}

.topbar h1 {
  margin: 0;
  font-size: 30px;
  letter-spacing: -0.4px;
}

.topbar p {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: 14px;
}

.realtime-state {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin-left: 0.65rem;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--muted);
}

.realtime-state > span {
  width: 0.48rem;
  height: 0.48rem;
  border-radius: 999px;
  background: #f59e0b;
}

.realtime-state.connected > span {
  background: #22c55e;
  box-shadow: 0 0 0 3px rgb(34 197 94 / 14%);
}

.top-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
</style>

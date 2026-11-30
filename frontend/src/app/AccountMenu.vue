<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useSessionStore } from './session.store'

/** Avatar button with the admin links (logs, live streams) and log out. */
const session = useSessionStore()
const open = ref(false)
const root = ref<HTMLElement | null>(null)

const initial = computed(() => (session.username || '?').charAt(0).toUpperCase())

function onDocClick(event: MouseEvent) {
  if (open.value && root.value && !root.value.contains(event.target as Node)) open.value = false
}

function onKeyDown(event: KeyboardEvent) {
  if (open.value && event.key === 'Escape') open.value = false
}

async function clearLogs() {
  open.value = false
  await session.clearLogs()
}

onMounted(() => {
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onKeyDown)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onKeyDown)
})
</script>

<template>
  <div ref="root" class="account">
    <button
      class="avatar"
      aria-haspopup="menu"
      :aria-expanded="open"
      aria-label="Account menu"
      @click="open = !open"
    >
      {{ initial }}
    </button>

    <div v-if="open" class="menu" role="menu">
      <div class="who">
        Signed in as <strong>{{ session.username }}</strong>
      </div>
      <a role="menuitem" href="/admin/streams">Live streams</a>
      <a role="menuitem" href="/admin/logs/view" target="_blank" rel="noopener">View logs</a>
      <a role="menuitem" href="/admin/logs/download">Download logs</a>
      <button role="menuitem" @click="clearLogs">Clear logs</button>
      <div class="sep"></div>
      <button role="menuitem" class="out" @click="session.logout">Log out</button>
    </div>
  </div>
</template>

<style scoped>
.account {
  position: relative;
}

.avatar {
  width: 40px;
  height: 40px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid var(--hairline-strong);
  background: var(--surface-3);
  font-weight: 600;
  font-size: 14px;
}

.avatar:hover {
  border-color: var(--accent);
}

.menu {
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
  min-width: 220px;
  padding: 6px;
  border-radius: var(--radius);
  background: var(--surface-2);
  border: 1px solid var(--hairline-strong);
  box-shadow: var(--shadow-float);
  display: flex;
  flex-direction: column;
  z-index: 50;
}

.who {
  padding: 10px 12px;
  font-size: 12px;
  color: var(--text-3);
}

.who strong {
  color: var(--text);
  font-weight: 500;
}

.menu a,
.menu button {
  justify-content: flex-start;
  width: 100%;
  padding: 9px 12px;
  border: 0;
  border-radius: var(--radius-sm);
  color: var(--text);
  font-size: 14px;
  font-weight: 400;
  text-decoration: none;
  display: flex;
}

.menu a:hover,
.menu button:hover {
  background: var(--hover);
}

.sep {
  height: 1px;
  margin: 6px 4px;
  background: var(--hairline);
}

.menu .out {
  color: var(--danger);
}
</style>

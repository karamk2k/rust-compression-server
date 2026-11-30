<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useOpenFile } from '@/app/useOpenFile'
import { listShares, revokeShare } from '@/features/files/files.api'
import { useToastStore } from '@/shared/stores/toasts.store'
import ConfirmDialog from '@/shared/ui/ConfirmDialog.vue'
import type { ActiveShare } from '@/types/api'

/** Every active share link, with copy and revoke. */
const toasts = useToastStore()
const { openFile } = useOpenFile()

const shares = ref<ActiveShare[]>([])
const loading = ref(true)
const revoking = ref<ActiveShare | null>(null)
const busy = ref(false)
const copied = ref<string | null>(null)

async function load() {
  loading.value = true
  try {
    shares.value = await listShares()
  } catch (error) {
    toasts.error(error)
  } finally {
    loading.value = false
  }
}

function absolute(url: string) {
  return new URL(url, window.location.origin).toString()
}

async function copy(share: ActiveShare) {
  try {
    await navigator.clipboard.writeText(absolute(share.url))
    copied.value = share.uuid
    setTimeout(() => {
      if (copied.value === share.uuid) copied.value = null
    }, 1800)
  } catch {
    toasts.error('Copy failed. Open the link and copy it from the address bar.')
  }
}

async function confirmRevoke() {
  const share = revoking.value
  if (!share) return
  busy.value = true
  try {
    await revokeShare(share.uuid)
    shares.value = shares.value.filter((s) => s.uuid !== share.uuid)
    toasts.success('Link revoked')
    revoking.value = null
  } catch (error) {
    toasts.error(error)
  } finally {
    busy.value = false
  }
}

function expiresLabel(expiresAt: string) {
  const date = new Date(expiresAt)
  const ms = date.getTime() - Date.now()
  const hours = Math.floor(ms / 3_600_000)
  const left =
    hours < 1
      ? `${Math.max(1, Math.round(ms / 60_000))} min`
      : hours < 48
        ? `${hours} h`
        : `${Math.floor(hours / 24)} days`
  return { left, soon: ms < 24 * 3_600_000, when: date.toLocaleString() }
}

onMounted(load)
</script>

<template>
  <main class="shared">
    <div class="head">
      <div>
        <div class="eyebrow">Shared</div>
        <h1>Active links</h1>
      </div>
      <button class="ghost" :disabled="loading" @click="load">Refresh</button>
    </div>

    <div v-if="loading" class="empty">Loading links…</div>
    <div v-else-if="shares.length === 0" class="empty">
      No active links. Open a file's menu and choose “Share link” to make one.
    </div>

    <ul v-else class="list">
      <li v-for="share in shares" :key="share.uuid" class="row">
        <button class="name" @click="openFile({ id: share.file_id, folder_id: share.folder_id })">
          {{ share.original_name }}
        </button>
        <div class="meta">
          <span
            class="mono expiry"
            :class="{ soon: expiresLabel(share.expires_at).soon }"
            :title="`Expires ${expiresLabel(share.expires_at).when}`"
          >
            {{ expiresLabel(share.expires_at).left }} left
          </span>
          <span class="tag" :class="{ off: !share.allow_download }">
            {{ share.allow_download ? 'Download allowed' : 'View only' }}
          </span>
        </div>
        <div class="actions">
          <button class="ghost" :class="{ ok: copied === share.uuid }" @click="copy(share)">
            {{ copied === share.uuid ? 'Copied ✓' : 'Copy link' }}
          </button>
          <a class="ghost-link" :href="share.url" target="_blank" rel="noopener">Open</a>
          <button class="danger" @click="revoking = share">Revoke</button>
        </div>
      </li>
    </ul>

    <ConfirmDialog
      v-if="revoking"
      title="Revoke link"
      :message="`People with the link to “${revoking.original_name}” won't be able to open it anymore.`"
      action-label="Revoke"
      danger
      :busy="busy"
      @confirm="confirmRevoke"
      @close="revoking = null"
    />
  </main>
</template>

<style scoped>
.shared {
  max-width: 960px;
  margin: 0 auto;
  padding: 8px 0 140px;
}

.head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 12px;
  margin-bottom: 24px;
}

.eyebrow {
  font-size: 14px;
  color: var(--text-2);
}

h1 {
  margin: 6px 0 0;
  font-size: clamp(28px, 5vw, 36px);
  font-weight: 700;
  letter-spacing: -1.2px;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
}

.row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 16px;
  padding: 14px 16px;
  border-radius: var(--radius);
  background: var(--surface-1);
  border: 1px solid var(--hairline);
}

.name {
  justify-content: flex-start;
  padding: 0;
  border: 0;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 15px;
  font-weight: 500;
  display: block;
  text-align: left;
}

.name:hover {
  color: var(--accent-text);
}

.meta {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
}

.expiry {
  color: var(--accent-text);
}

.expiry.soon {
  color: var(--warn);
}

.tag {
  padding: 3px 9px;
  border-radius: var(--radius-pill);
  background: rgba(155, 240, 181, 0.08);
  color: var(--saved);
}

.tag.off {
  background: rgba(255, 255, 255, 0.06);
  color: var(--text-2);
}

.actions {
  display: flex;
  gap: 6px;
}

.actions .ok {
  border-color: var(--ok);
  color: var(--ok);
}

@media (max-width: 760px) {
  .row {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }

  .actions > * {
    flex: 1;
  }
}
</style>

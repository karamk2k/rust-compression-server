<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useOpenFile } from '@/app/useOpenFile'
import { useViewStore } from '@/app/view.store'
import { fileUrl, getCollections, listShares, searchFiles } from '@/features/files/files.api'
import { useFilesStore } from '@/features/files/files.store'
import { useUploadsStore } from '@/features/uploads/uploads.store'
import { useRealtimeStore } from '@/shared/realtime/realtime.store'
import { fileKind } from '@/shared/utils/fileKind'
import { formatBytes, savedPercent } from '@/shared/utils/format'
import type { ActiveShare, FileCollection, FileItem } from '@/types/api'

/** Landing screen: recent files, space saved, share links, largest files, collections. */
const files = useFilesStore()
const uploads = useUploadsStore()
const realtime = useRealtimeStore()
const viewStore = useViewStore()
const { openFile, openCollection } = useOpenFile()

const recent = ref<FileItem[]>([])
const largest = ref<FileItem[]>([])
const shares = ref<ActiveShare[]>([])
const collections = ref<FileCollection[]>([])
const loaded = ref(false)

const RING_RADIUS = 48
const RING_LENGTH = 2 * Math.PI * RING_RADIUS

const savedBytes = computed(() =>
  Math.max(0, files.summary.total_original_size - files.summary.total_stored_size),
)
const savedPct = computed(() => {
  const orig = files.summary.total_original_size
  return orig ? Math.max(0, Math.round((savedBytes.value / orig) * 100)) : 0
})
const ringDash = computed(() => {
  const filled = (savedPct.value / 100) * RING_LENGTH
  return `${filled} ${RING_LENGTH - filled}`
})
const largestMax = computed(() => Math.max(1, ...largest.value.map((f) => f.original_size)))

async function load() {
  const results = await Promise.allSettled([
    searchFiles({ all_folders: true, sort: 'newest', limit: 5 }),
    searchFiles({ all_folders: true, sort: 'largest', limit: 3 }),
    listShares(),
    getCollections(),
    files.refreshSummary(),
  ])
  if (results[0].status === 'fulfilled') recent.value = results[0].value.items
  if (results[1].status === 'fulfilled') largest.value = results[1].value.items
  if (results[2].status === 'fulfilled') shares.value = results[2].value
  if (results[3].status === 'fulfilled') collections.value = results[3].value
  loaded.value = true
}

function savedOf(file: FileItem) {
  return savedPercent(file.original_size, file.compressed_size)
}

function timeLeft(expiresAt: string) {
  const ms = new Date(expiresAt).getTime() - Date.now()
  if (ms <= 0) return 'expired'
  const hours = Math.floor(ms / 3_600_000)
  if (hours < 1) return `${Math.max(1, Math.round(ms / 60_000))}m left`
  if (hours < 48) return `${hours}h left`
  return `${Math.floor(hours / 24)}d left`
}

function expiresSoon(expiresAt: string) {
  return new Date(expiresAt).getTime() - Date.now() < 24 * 3_600_000
}

const THUMB_TINTS = [
  'linear-gradient(150deg,#3b4a7a 0%,#1c2340 100%)',
  'linear-gradient(150deg,#7a4b2e 0%,#2e1c12 100%)',
  'linear-gradient(150deg,#2f5a40 0%,#14261b 100%)',
  'linear-gradient(150deg,#5a3f78 0%,#221730 100%)',
  'linear-gradient(150deg,#6e6230 0%,#2a2512 100%)',
]

let reloadTimer: ReturnType<typeof setTimeout> | null = null
function scheduleLoad() {
  if (reloadTimer) clearTimeout(reloadTimer)
  reloadTimer = setTimeout(() => {
    if (viewStore.view === 'home') void load()
  }, 400)
}

onMounted(() => {
  void load()
  for (const event of ['file.created', 'file.deleted', 'file.moved'])
    realtime.on(event, scheduleLoad)
})
</script>

<template>
  <main class="home">
    <div class="hero">
      <div>
        <div class="eyebrow">Your drive</div>
        <h1>Everything, <span class="saved-text">smaller.</span></h1>
      </div>
      <div class="hero-actions">
        <button class="ghost" @click="viewStore.go('files')">Browse files</button>
        <button class="primary" @click="uploads.pickAndUpload">
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            aria-hidden="true"
          >
            <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
          </svg>
          Upload files
        </button>
      </div>
    </div>

    <div class="bento">
      <!-- Recent -->
      <section class="tile recent">
        <div class="tile-head">
          <h2>Recent</h2>
          <button class="link" @click="openCollection('recent', 'Recent')">See all →</button>
        </div>
        <div v-if="recent.length" class="recent-grid">
          <button
            v-for="(file, index) in recent"
            :key="file.id"
            class="thumb"
            :class="{ big: index === 0 }"
            :style="{ background: THUMB_TINTS[index % THUMB_TINTS.length] }"
            :aria-label="`Open ${file.original_name}`"
            @click="openFile(file)"
          >
            <img
              v-if="['image', 'video'].includes(fileKind(file.original_name))"
              :src="fileUrl.thumbnail(file.id)"
              alt=""
              loading="lazy"
              @error="($event.target as HTMLImageElement).style.display = 'none'"
            />
            <span v-if="fileKind(file.original_name) === 'video'" class="play" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#fff">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
            <span class="thumb-meta">
              <span class="pill name">{{ file.original_name }}</span>
              <span v-if="savedOf(file) > 0" class="pill saved mono">−{{ savedOf(file) }}%</span>
            </span>
          </button>
        </div>
        <div v-else class="empty-note">
          {{ loaded ? 'Nothing uploaded yet. Drop files anywhere to start.' : 'Loading…' }}
        </div>
      </section>

      <!-- Saved ring -->
      <section class="tile ring-tile">
        <div class="tile-label">Saved by compression</div>
        <div class="ring">
          <svg
            width="180"
            height="180"
            viewBox="0 0 120 120"
            role="img"
            :aria-label="`${savedPct}% smaller than the originals`"
          >
            <circle
              cx="60"
              cy="60"
              :r="RING_RADIUS"
              fill="none"
              stroke="#1f1f23"
              stroke-width="11"
            />
            <circle
              cx="60"
              cy="60"
              :r="RING_RADIUS"
              fill="none"
              stroke="var(--saved)"
              stroke-width="11"
              stroke-linecap="round"
              :stroke-dasharray="ringDash"
              transform="rotate(-90 60 60)"
            />
          </svg>
          <div class="ring-label">
            <strong>{{ savedPct }}%</strong>
            <span>smaller</span>
          </div>
        </div>
        <dl class="ring-stats">
          <div>
            <dt>Files</dt>
            <dd class="mono">{{ files.summary.total_files }}</dd>
          </div>
          <div>
            <dt>Original</dt>
            <dd class="mono">{{ formatBytes(files.summary.total_original_size) }}</dd>
          </div>
          <div>
            <dt>Stored</dt>
            <dd class="mono">{{ formatBytes(files.summary.total_stored_size) }}</dd>
          </div>
          <div class="freed">
            <dt>Freed</dt>
            <dd class="mono">{{ formatBytes(savedBytes) }}</dd>
          </div>
        </dl>
      </section>

      <!-- Shared links -->
      <section class="tile shares">
        <div class="tile-head">
          <h2>Shared links</h2>
          <button class="link" @click="viewStore.go('shared')">
            {{ shares.length ? `${shares.length} active` : 'Manage' }}
          </button>
        </div>
        <ul v-if="shares.length" class="share-list">
          <li v-for="share in shares.slice(0, 3)" :key="share.uuid">
            <span class="ellipsis">{{ share.original_name }}</span>
            <span class="mono" :class="{ soon: expiresSoon(share.expires_at) }">
              {{ timeLeft(share.expires_at) }}
            </span>
          </li>
        </ul>
        <div v-else class="empty-note">No active links. Share a file from its menu.</div>
      </section>

      <!-- Largest -->
      <section class="tile largest">
        <div class="tile-head">
          <h2>Largest files</h2>
          <button class="link" @click="openCollection('largest', 'Largest files')">Review</button>
        </div>
        <ul v-if="largest.length" class="largest-list">
          <li v-for="file in largest" :key="file.id">
            <button class="largest-row" @click="openFile(file)">
              <span class="ellipsis">{{ file.original_name }}</span>
              <span class="mono size">{{ formatBytes(file.original_size) }}</span>
              <span class="size-bar" aria-hidden="true">
                <span :style="{ width: `${(file.original_size / largestMax) * 100}%` }"></span>
              </span>
            </button>
          </li>
        </ul>
        <div v-else class="empty-note">{{ loaded ? 'No files yet.' : 'Loading…' }}</div>
      </section>

      <!-- Collections -->
      <section class="tile collections">
        <h2>Smart collections</h2>
        <div class="chips">
          <button
            v-for="c in collections"
            :key="c.key"
            class="chip"
            @click="openCollection(c.key, c.label)"
          >
            {{ c.label }}
            <span class="mono count">{{ c.count }}</span>
          </button>
        </div>
      </section>

      <!-- Drop tile -->
      <button class="tile drop" @click="uploads.pickAndUpload">
        <span class="drop-icon" aria-hidden="true">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
          >
            <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
          </svg>
        </span>
        <span>Drop files anywhere</span>
        <span class="drop-sub">They compress as they upload</span>
      </button>
    </div>
  </main>
</template>

<style scoped>
.home {
  max-width: 1240px;
  margin: 0 auto;
  padding: 8px 0 140px;
}

.hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 26px;
}

.eyebrow {
  font-size: 14px;
  color: var(--text-2);
}

h1 {
  margin: 6px 0 0;
  font-size: clamp(32px, 6vw, 44px);
  font-weight: 700;
  letter-spacing: -1.6px;
  line-height: 1.02;
}

.saved-text {
  color: var(--saved);
}

.hero-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.hero-actions button {
  height: 42px;
  padding: 0 18px;
  font-size: 14px;
}

.bento {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-auto-rows: minmax(190px, auto);
  gap: 16px;
}

.tile {
  border-radius: var(--radius-lg);
  background: var(--surface-1);
  border: 1px solid var(--hairline);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  transition: border-color 0.2s;
}

.tile:hover {
  border-color: var(--hairline-strong);
}

.tile-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.link {
  padding: 0;
  border: 0;
  font-size: 13px;
  font-weight: 400;
  color: var(--accent-text);
}

.link:hover {
  text-decoration: underline;
}

.empty-note {
  flex: 1;
  display: grid;
  place-items: center;
  text-align: center;
  font-size: 13px;
  color: var(--text-3);
}

/* Recent */
.recent {
  grid-column: span 2;
  grid-row: span 2;
}

.recent-grid {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(120px, 1fr));
  gap: 10px;
}

.thumb {
  position: relative;
  padding: 0;
  border-radius: 16px;
  border: 1px solid var(--hairline);
  overflow: hidden;
  min-height: 120px;
  transition: transform 0.2s;
}

.thumb:hover {
  transform: translateY(-2px);
}

.thumb.big {
  grid-row: span 2;
}

.thumb img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.play {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(9, 9, 11, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.2);
  display: grid;
  place-items: center;
}

.thumb-meta {
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 8px;
  display: flex;
  justify-content: space-between;
  gap: 6px;
}

.pill {
  padding: 4px 9px;
  border-radius: var(--radius-pill);
  background: rgba(9, 9, 11, 0.65);
  font-size: 12px;
  font-weight: 400;
  color: var(--text);
}

.pill.name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pill.saved {
  flex: none;
  color: var(--saved);
}

/* Ring */
.ring-tile {
  grid-row: span 2;
  justify-content: space-between;
}

.tile-label {
  font-size: 14px;
  color: var(--text-2);
}

.ring {
  position: relative;
  display: grid;
  place-items: center;
}

.ring circle:last-child {
  transition: stroke-dasharray 0.8s ease;
}

.ring-label {
  position: absolute;
  display: grid;
  text-align: center;
}

.ring-label strong {
  font-size: 32px;
  font-weight: 700;
  letter-spacing: -1px;
}

.ring-label span {
  font-size: 12px;
  color: var(--text-2);
}

.ring-stats {
  margin: 0;
  display: grid;
  gap: 8px;
  font-size: 13px;
}

.ring-stats div {
  display: flex;
  justify-content: space-between;
}

.ring-stats dt {
  color: var(--text-2);
}

.ring-stats dd {
  margin: 0;
}

.ring-stats .freed {
  padding-top: 8px;
  border-top: 1px solid var(--hairline);
  color: var(--saved);
}

.ring-stats .freed dt {
  color: var(--saved);
}

/* Shares */
.shares {
  background: #15132a;
  border-color: rgba(124, 109, 255, 0.22);
}

.share-list,
.largest-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 9px;
  font-size: 13px;
}

.share-list li {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  color: #d6d1ff;
}

.share-list .mono {
  flex: none;
  color: var(--accent-text);
}

.share-list .soon {
  color: var(--warn);
}

.ellipsis {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Largest */
.largest-row {
  width: 100%;
  padding: 4px 0;
  border: 0;
  border-radius: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 4px 10px;
  text-align: left;
  font-size: 13px;
  font-weight: 400;
}

.largest-row:hover .ellipsis {
  color: var(--accent-text);
}

.size {
  color: var(--text-2);
  font-size: 12px;
}

.size-bar {
  grid-column: 1 / -1;
  height: 5px;
  border-radius: 3px;
  background: #1f1f23;
  overflow: hidden;
}

.size-bar span {
  display: block;
  height: 100%;
  background: #a1a1aa;
  border-radius: 3px;
}

/* Collections */
.collections {
  grid-column: span 3;
}

.chips {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.chip {
  height: 40px;
  padding: 0 14px;
  border: 1px solid var(--hairline-strong);
  font-size: 14px;
  font-weight: 400;
}

.chip:hover {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.count {
  font-size: 12px;
  color: var(--text-3);
}

/* Drop tile */
.drop {
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 8px;
  background: transparent;
  border: 1.5px dashed rgba(255, 255, 255, 0.16);
  font-size: 14px;
  font-weight: 400;
  color: var(--text);
}

.drop:hover {
  border-color: var(--accent);
}

.drop-icon {
  width: 44px;
  height: 44px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.06);
  display: grid;
  place-items: center;
}

.drop-sub {
  font-size: 12px;
  color: var(--text-3);
}

/* Responsive */
@media (max-width: 1100px) {
  .bento {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .collections {
    grid-column: span 2;
  }
}

@media (max-width: 640px) {
  .home {
    padding-bottom: 120px;
  }

  .hero-actions {
    width: 100%;
  }

  .hero-actions button {
    flex: 1;
  }

  .bento {
    grid-template-columns: minmax(0, 1fr);
    grid-auto-rows: auto;
  }

  .recent,
  .collections {
    grid-column: auto;
    grid-row: auto;
  }

  .ring-tile {
    grid-row: auto;
  }

  .recent-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: 170px repeat(2, 120px);
  }

  .thumb.big {
    grid-row: auto;
    grid-column: span 2;
  }

  .drop {
    min-height: 140px;
  }
}
</style>

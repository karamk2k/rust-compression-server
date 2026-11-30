<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { fileKind } from '@/shared/utils/fileKind'
import { formatBytes, savedPercent } from '@/shared/utils/format'
import type { FileItem } from '@/types/api'
import { fileUrl } from './files.api'
import { useFilesStore } from './files.store'

/** Share sheet: preview, expiry presets, view-only switch, copy link. */
const props = defineProps<{ file: FileItem }>()
const emit = defineEmits<{ close: [] }>()

const files = useFilesStore()

const EXPIRY: Array<{ hours: number; label: string }> = [
  { hours: 1, label: '1 hour' },
  { hours: 24, label: '24 hours' },
  { hours: 24 * 7, label: '7 days' },
  { hours: 24 * 30, label: '30 days' },
]

const hours = ref(24)
const allowDownload = ref(true)
const link = ref('')
const expiresAt = ref<Date | null>(null)
const copied = ref(false)
const linkInput = ref<HTMLInputElement | null>(null)
const creating = computed(() => files.sharingFileId !== null)
const kind = computed(() => fileKind(props.file.original_name))
const savedPct = computed(() => {
  return savedPercent(props.file.original_size, props.file.compressed_size)
})

// Changing an option makes the shown link stale until a new one is created.
watch([hours, allowDownload], () => {
  link.value = ''
  copied.value = false
})

function close() {
  if (!creating.value) emit('close')
}

async function create() {
  const share = await files.createShare(props.file.id, hours.value, allowDownload.value)
  if (!share) return
  link.value = share.url
  expiresAt.value = new Date(share.expires_at)
  copied.value = false
  await nextTick()
  linkInput.value?.select()
}

async function copy() {
  try {
    await navigator.clipboard.writeText(link.value)
    copied.value = true
  } catch {
    // Clipboard API unavailable (e.g. plain HTTP): leave the link selected for Ctrl+C.
    linkInput.value?.focus()
    linkInput.value?.select()
  }
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
  }
}

onMounted(() => document.addEventListener('keydown', onKeyDown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeyDown))
</script>

<template>
  <Teleport to="body">
    <div class="backdrop" @click.self="close">
      <section
        class="sheet"
        role="dialog"
        aria-modal="true"
        :aria-label="`Share ${props.file.original_name}`"
      >
        <div class="hero">
          <img
            v-if="kind === 'image' || kind === 'video'"
            :src="fileUrl.thumbnail(props.file.id)"
            alt=""
            @error="($event.target as HTMLImageElement).style.display = 'none'"
          />
          <button class="x" aria-label="Close" :disabled="creating" @click="close">✕</button>
        </div>

        <div class="body">
          <div>
            <h2>{{ props.file.original_name }}</h2>
            <div class="sub">
              <span class="mono">{{ formatBytes(props.file.compressed_size) }}</span> stored
              <template v-if="savedPct > 0">
                · <span class="saved">{{ savedPct }}% smaller</span> than the original
              </template>
            </div>
          </div>

          <fieldset class="group">
            <legend>Link expires in</legend>
            <div class="chips">
              <button
                v-for="option in EXPIRY"
                :key="option.hours"
                type="button"
                class="chip"
                :class="{ on: hours === option.hours }"
                :aria-pressed="hours === option.hours"
                :disabled="creating"
                @click="hours = option.hours"
              >
                {{ option.label }}
              </button>
            </div>
          </fieldset>

          <div class="switch-row">
            <span>
              Allow download of the original
              <span class="hint">Off = view in the browser only</span>
            </span>
            <button
              type="button"
              role="switch"
              class="switch"
              :class="{ on: allowDownload }"
              :aria-checked="allowDownload"
              aria-label="Allow download"
              :disabled="creating"
              @click="allowDownload = !allowDownload"
            >
              <span></span>
            </button>
          </div>

          <div v-if="link" class="link-row">
            <input
              ref="linkInput"
              class="link-input mono"
              type="text"
              readonly
              :value="link"
              aria-label="Share link"
              @focus="($event.target as HTMLInputElement).select()"
            />
            <button class="copy" :class="{ done: copied }" @click="copy">
              {{ copied ? 'Copied ✓' : 'Copy link' }}
            </button>
          </div>
          <button v-else class="primary create" :disabled="creating" @click="create">
            {{ creating ? 'Creating…' : 'Create link' }}
          </button>

          <p class="note">
            <template v-if="link && expiresAt">
              Anyone with the link can open it until {{ expiresAt.toLocaleString() }}.
            </template>
            <template v-else>Anyone with the link can open it until it expires.</template>
          </p>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 75;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(3px);
  display: grid;
  place-items: center;
  padding: 16px;
}

.sheet {
  width: min(480px, 100%);
  max-height: calc(100dvh - 32px);
  overflow: auto;
  border-radius: 24px;
  background: var(--surface-2);
  border: 1px solid var(--hairline-strong);
  box-shadow: var(--shadow-float);
}

.hero {
  position: relative;
  height: 190px;
  background: linear-gradient(150deg, #3b4a7a 0%, #1c2340 100%);
}

.hero img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.x {
  position: absolute;
  right: 14px;
  top: 14px;
  width: 34px;
  height: 34px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid var(--hairline-strong);
  background: rgba(9, 9, 11, 0.6);
}

.body {
  padding: 22px 24px 24px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.3px;
  word-break: break-all;
}

.sub {
  margin-top: 4px;
  font-size: 13px;
  color: var(--text-2);
}

.saved {
  color: var(--saved);
}

.group {
  margin: 0;
  padding: 0;
  border: 0;
}

legend {
  margin-bottom: 8px;
  font-size: 13px;
  color: var(--text-2);
}

.chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.chip {
  height: 40px;
  padding: 0 16px;
  border: 1px solid var(--hairline-strong);
  font-size: 14px;
  font-weight: 400;
  color: #d4d4d8;
}

.chip:hover:not(:disabled) {
  background: var(--hover);
}

.chip.on {
  border-color: var(--accent);
  background: rgba(124, 109, 255, 0.18);
  color: #e4e0ff;
  font-weight: 600;
}

.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--hairline);
  font-size: 14px;
}

.hint {
  display: block;
  font-size: 12px;
  color: var(--text-2);
}

.switch {
  flex: none;
  width: 46px;
  height: 28px;
  padding: 3px;
  border: 0;
  border-radius: var(--radius-pill);
  background: #3f3f46;
  justify-content: flex-start;
}

.switch span {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #fff;
  transition: transform 0.18s;
}

.switch.on {
  background: var(--accent);
}

.switch.on span {
  transform: translateX(18px);
}

.link-row {
  display: flex;
  gap: 8px;
}

.link-input {
  flex: 1;
  min-width: 0;
  height: 46px;
  padding: 0 14px;
  border-radius: 12px;
  border: 1px solid var(--hairline-strong);
  background: #0c0c0e;
  color: var(--text);
  font-size: 13px;
}

.copy {
  flex: none;
  height: 46px;
  min-width: 112px;
  border-radius: 12px;
  background: var(--text);
  color: var(--bg);
  font-size: 14px;
  font-weight: 600;
}

.copy.done {
  background: var(--ok);
  color: #052e16;
}

.create {
  height: 46px;
  border-radius: 12px;
  font-size: 14px;
}

.note {
  margin: 0;
  font-size: 12px;
  color: var(--text-2);
}

@media (max-width: 640px) {
  .backdrop {
    place-items: end stretch;
    padding: 0;
  }

  .sheet {
    width: 100%;
    max-height: 92dvh;
    border-radius: 24px 24px 0 0;
  }

  .hero {
    height: 150px;
  }
}
</style>

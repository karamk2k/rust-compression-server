<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import AppDock from '@/app/AppDock.vue'
import TopBar from '@/app/TopBar.vue'
import { useDriveBootstrap } from '@/app/useDriveBootstrap'
import { useViewStore } from '@/app/view.store'
import CommandPalette from '@/features/command/CommandPalette.vue'
import BatchBar from '@/features/files/BatchBar.vue'
import FileBrowser from '@/features/files/FileBrowser.vue'
import FileLightbox from '@/features/files/FileLightbox.vue'
import FilePreview from '@/features/files/FilePreview.vue'
import ShareDialog from '@/features/files/ShareDialog.vue'
import FolderSidebar from '@/features/folders/FolderSidebar.vue'
import HomeView from '@/features/home/HomeView.vue'
import SharedView from '@/features/shares/SharedView.vue'
import UploadQueue from '@/features/uploads/UploadQueue.vue'
import { useFileDrop } from '@/features/uploads/useFileDrop'
import { useToastStore } from '@/shared/stores/toasts.store'
import { errorMessage } from '@/shared/utils/errors'
import ToastStack from '@/shared/ui/ToastStack.vue'

const toasts = useToastStore()
const viewStore = useViewStore()
const { start } = useDriveBootstrap()
// Home and Shared accept file drops anywhere; the Files view has its own zone.
const { active: pageDropActive, handlers: pageDropHandlers } = useFileDrop()

function onGlobalKeyDown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    viewStore.paletteOpen = !viewStore.paletteOpen
  }
}

onMounted(async () => {
  document.addEventListener('keydown', onGlobalKeyDown)
  try {
    await start()
  } catch (error) {
    toasts.show('error', errorMessage(error, 'Initialization failed'))
  }
})

onBeforeUnmount(() => document.removeEventListener('keydown', onGlobalKeyDown))
</script>

<template>
  <div class="layout">
    <TopBar />

    <div v-if="viewStore.view === 'files'" class="workspace">
      <FolderSidebar />
      <FileBrowser />
    </div>
    <div v-else class="page" :class="{ dropping: pageDropActive }" v-on="pageDropHandlers">
      <HomeView v-if="viewStore.view === 'home'" />
      <SharedView v-else-if="viewStore.view === 'shared'" />
      <div v-if="pageDropActive" class="page-drop" aria-live="polite">Drop to upload</div>
    </div>

    <FilePreview v-if="viewStore.view === 'files'" />
    <BatchBar v-if="viewStore.view === 'files'" />
    <AppDock />
    <UploadQueue />
    <ToastStack />
    <FileLightbox />
    <CommandPalette />
    <ShareDialog
      v-if="viewStore.shareTarget"
      :file="viewStore.shareTarget"
      @close="viewStore.shareTarget = null"
    />
  </div>
</template>

<style scoped>
.layout {
  position: relative;
  max-width: 1520px;
  margin: 0 auto;
  padding: 0 24px;
}

/* Soft accent glow behind the header */
.layout::before {
  content: '';
  position: fixed;
  top: -280px;
  left: 50%;
  width: 900px;
  max-width: 100vw;
  height: 520px;
  transform: translateX(-50%);
  border-radius: 50%;
  background: var(--accent);
  opacity: 0.09;
  filter: blur(120px);
  pointer-events: none;
  z-index: -1;
}

/* Two columns: folders | files (details open as a drawer) */
.workspace {
  display: grid;
  grid-template-columns: 250px minmax(0, 1fr);
  gap: 16px;
  padding-bottom: 120px;
}

.workspace > * {
  min-height: 74vh;
}

.page {
  position: relative;
  min-height: 70vh;
}

.page-drop {
  position: fixed;
  inset: 12px;
  z-index: 60;
  display: grid;
  place-items: center;
  border-radius: var(--radius-lg);
  border: 2px dashed var(--accent);
  background: rgba(9, 9, 11, 0.85);
  color: var(--text);
  font-size: 20px;
  font-weight: 600;
  pointer-events: none;
}

@media (max-width: 900px) {
  .workspace {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }

  .workspace > * {
    min-height: auto;
  }
}

@media (max-width: 640px) {
  .layout {
    padding: 0 12px;
  }

  .workspace {
    padding-bottom: 100px;
  }
}
</style>

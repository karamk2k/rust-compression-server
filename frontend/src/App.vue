<script setup lang="ts">
import { onMounted } from 'vue'
import TopBar from '@/app/TopBar.vue'
import { useDriveBootstrap } from '@/app/useDriveBootstrap'
import FileBrowser from '@/features/files/FileBrowser.vue'
import FileLightbox from '@/features/files/FileLightbox.vue'
import FilePreview from '@/features/files/FilePreview.vue'
import FolderSidebar from '@/features/folders/FolderSidebar.vue'
import UploadQueue from '@/features/uploads/UploadQueue.vue'
import { useToastStore } from '@/shared/stores/toasts.store'
import { errorMessage } from '@/shared/utils/errors'
import ToastStack from '@/shared/ui/ToastStack.vue'

const toasts = useToastStore()
const { start } = useDriveBootstrap()

onMounted(async () => {
  try {
    await start()
  } catch (error) {
    toasts.show('error', errorMessage(error, 'Initialization failed'))
  }
})
</script>

<template>
  <div class="layout">
    <TopBar />
    <div class="workspace">
      <FolderSidebar />
      <FileBrowser />
      <FilePreview />
    </div>
    <UploadQueue />
    <ToastStack />
    <FileLightbox />
  </div>
</template>

<style scoped>
.layout {
  max-width: 1480px;
  margin: 14px auto 20px;
  padding: 0 14px;
}

/* Three columns: folders | files | preview */
.workspace {
  display: grid;
  grid-template-columns: 280px minmax(520px, 1fr) 320px;
  gap: 12px;
}

.workspace > * {
  min-height: 78vh;
}

@media (max-width: 1240px) {
  .workspace {
    grid-template-columns: 250px minmax(0, 1fr);
  }

  /* Preview drops below as a full-width row */
  .workspace > :last-child {
    grid-column: 1 / -1;
    min-height: auto;
  }
}

@media (max-width: 900px) {
  .workspace {
    grid-template-columns: 1fr;
  }

  .workspace > * {
    min-height: auto;
  }
}
</style>

<script setup lang="ts">
import { ref } from 'vue'
import FolderPicker from '@/features/folders/FolderPicker.vue'
import { useBusyStore } from '@/shared/stores/busy.store'
import ConfirmDialog from '@/shared/ui/ConfirmDialog.vue'
import { useFilesStore } from './files.store'
import { useSelectionStore } from './selection.store'

/** Floating bar at the bottom of the screen while files are selected. */
const files = useFilesStore()
const selection = useSelectionStore()
const busy = useBusyStore()

const moveTarget = ref<number | null>(null)
const confirmDelete = ref(false)

async function deleteSelected() {
  if (await files.deleteFiles([...selection.selectedIds])) confirmDelete.value = false
}
</script>

<template>
  <Teleport to="body">
    <Transition name="rise">
      <div v-if="selection.count > 0" class="batch-bar" role="toolbar" aria-label="Selected files">
        <span class="count">{{ selection.count }} selected</span>
        <button
          class="bar-btn"
          :disabled="files.selectingAll || busy.busy"
          @click="files.toggleSelectAll"
        >
          {{
            files.selectingAll
              ? 'Selecting…'
              : selection.allSelected
                ? 'Unselect all'
                : 'Select all'
          }}
        </button>
        <span class="move">
          <FolderPicker v-model="moveTarget" aria-label="Move selected files to" />
          <button
            class="bar-btn"
            :disabled="busy.busy"
            @click="files.moveFiles(selection.selectedIds, moveTarget)"
          >
            Move
          </button>
        </span>
        <button class="bar-btn del" :disabled="busy.busy" @click="confirmDelete = true">
          Delete
        </button>
        <button class="bar-btn x" aria-label="Clear selection" @click="selection.clear">✕</button>
      </div>
    </Transition>
  </Teleport>

  <ConfirmDialog
    v-if="confirmDelete"
    title="Delete files"
    :message="`Delete ${selection.count} selected file(s)? This can't be undone.`"
    action-label="Delete"
    danger
    :busy="busy.busy"
    @confirm="deleteSelected"
    @close="confirmDelete = false"
  />
</template>

<style scoped>
.batch-bar {
  position: fixed;
  left: 50%;
  bottom: 92px;
  transform: translateX(-50%);
  z-index: 45;
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  justify-content: center;
  max-width: calc(100vw - 24px);
  padding: 6px 6px 6px 18px;
  border-radius: 20px;
  background: rgba(24, 24, 27, 0.9);
  border: 1px solid var(--hairline-strong);
  backdrop-filter: blur(16px);
  box-shadow: var(--shadow-float);
}

.count {
  font-size: 14px;
  font-weight: 500;
  margin-right: 8px;
}

.move {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.move :deep(select) {
  height: 38px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.06);
  border: 0;
  color: var(--text);
  padding: 0 10px;
}

.bar-btn {
  height: 38px;
  padding: 0 14px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.06);
  font-size: 13px;
}

.bar-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.12);
}

.bar-btn.del {
  color: var(--danger);
  background: var(--danger-soft);
}

.bar-btn.x {
  width: 38px;
  padding: 0;
  background: transparent;
  color: var(--text-2);
}

@media (max-width: 640px) {
  .batch-bar {
    bottom: 80px;
    left: 12px;
    right: 12px;
    transform: none;
    max-width: none;
    padding: 6px 6px 6px 14px;
    border-radius: 18px;
  }

  .move :deep(select) {
    max-width: 110px;
  }

  .rise-enter-from,
  .rise-leave-to {
    transform: translateY(12px) !important;
  }
}

.rise-enter-active,
.rise-leave-active {
  transition:
    opacity 0.18s,
    transform 0.18s;
}

.rise-enter-from,
.rise-leave-to {
  opacity: 0;
  transform: translate(-50%, 12px);
}
</style>

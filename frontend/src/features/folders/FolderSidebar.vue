<script setup lang="ts">
import { ref } from 'vue'
import { useFileDragStore } from '@/features/files/fileDrag.store'
import { useFilesStore } from '@/features/files/files.store'
import { useBusyStore } from '@/shared/stores/busy.store'
import CreateFolderDialog from './CreateFolderDialog.vue'
import FolderRow from './FolderRow.vue'
import FolderTreeNode from './FolderTreeNode.vue'
import { useFoldersStore } from './folders.store'
import { useFolderNavigation } from './useFolderNavigation'
import { useFolderTree } from './useFolderTree'

const folders = useFoldersStore()
const drag = useFileDragStore()
const files = useFilesStore()
const busy = useBusyStore()
const { openFolder } = useFolderNavigation()
const { tree } = useFolderTree()

const createOpen = ref(false)
/** Phones only: the folder list is collapsed behind a toggle. */
const mobileOpen = ref(false)

async function open(folderId: number | null) {
  mobileOpen.value = false
  await openFolder(folderId)
}
</script>

<template>
  <aside class="sidebar card" :class="{ 'mobile-open': mobileOpen }">
    <button
      class="mobile-toggle"
      :aria-expanded="mobileOpen"
      aria-controls="folder-tree"
      @click="mobileOpen = !mobileOpen"
    >
      <span>
        <span class="toggle-label">Folder</span>
        {{ folders.currentFolderLabel }}
      </span>
      <span class="chev" aria-hidden="true">▾</span>
    </button>

    <div class="sidebar-head">
      <h2>Folders</h2>
      <button
        class="add"
        aria-label="New folder"
        title="New folder"
        :disabled="busy.busy"
        @click="createOpen = true"
      >
        +
      </button>
    </div>

    <FolderRow
      label="Root"
      :active="folders.currentFolderId === null && !files.collection"
      :drop-target="drag.dropTarget === 'root'"
      @click="open(null)"
      @dragover.prevent="drag.enter('root')"
      @dragleave="drag.leave('root')"
      @drop.prevent="drag.drop('root')"
    />

    <ul id="folder-tree" class="tree-list" @click="mobileOpen = false">
      <FolderTreeNode v-for="node in tree" :key="node.id" :node="node" />
    </ul>

    <CreateFolderDialog v-if="createOpen" @close="createOpen = false" />
  </aside>
</template>

<style scoped>
.sidebar {
  padding: 16px 12px;
  overflow: auto;
}

.sidebar-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 0 4px 10px 10px;
}

.sidebar-head h2 {
  margin: 0;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-3);
  letter-spacing: 0.3px;
}

.add {
  width: 28px;
  height: 28px;
  padding: 0;
  border-radius: 8px;
  font-size: 18px;
  color: var(--text-2);
}

.add:hover:not(:disabled) {
  background: var(--hover);
  color: var(--text);
}

.tree-list {
  list-style: none;
  margin: 2px 0 0;
  padding: 0;
}

.mobile-toggle {
  display: none;
}

@media (max-width: 900px) {
  .sidebar {
    padding: 6px;
    border-radius: 18px;
  }

  .mobile-toggle {
    display: flex;
    width: 100%;
    justify-content: space-between;
    padding: 10px 12px;
    border: 0;
    border-radius: 12px;
    font-size: 15px;
    font-weight: 500;
  }

  .toggle-label {
    margin-right: 8px;
    font-size: 12px;
    font-weight: 400;
    color: var(--text-3);
  }

  .chev {
    color: var(--text-2);
    transition: transform 0.15s;
  }

  .mobile-open .chev {
    transform: rotate(180deg);
  }

  .sidebar-head,
  .sidebar > .folder-row,
  .tree-list {
    display: none;
  }

  .mobile-open .sidebar-head {
    display: flex;
    margin-top: 8px;
  }

  .mobile-open > .folder-row,
  .mobile-open .tree-list {
    display: block;
  }

  .mobile-open > .folder-row {
    display: flex;
  }

  .mobile-open .tree-list {
    max-height: 50vh;
    overflow: auto;
    padding: 0 4px 6px;
  }
}
</style>

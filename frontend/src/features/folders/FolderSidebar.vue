<script setup lang="ts">
import { ref } from 'vue'
import { useFileDragStore } from '@/features/files/fileDrag.store'
import { useBusyStore } from '@/shared/stores/busy.store'
import CreateFolderDialog from './CreateFolderDialog.vue'
import FolderRow from './FolderRow.vue'
import FolderTreeNode from './FolderTreeNode.vue'
import { useFoldersStore } from './folders.store'
import { useFolderNavigation } from './useFolderNavigation'
import { useFolderTree } from './useFolderTree'

const folders = useFoldersStore()
const drag = useFileDragStore()
const busy = useBusyStore()
const { openFolder } = useFolderNavigation()
const { tree } = useFolderTree()

const createOpen = ref(false)
</script>

<template>
  <aside class="sidebar card">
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
      :active="folders.currentFolderId === null"
      :drop-target="drag.dropTarget === 'root'"
      @click="openFolder(null)"
      @dragover.prevent="drag.enter('root')"
      @dragleave="drag.leave('root')"
      @drop.prevent="drag.drop('root')"
    />

    <ul class="tree-list">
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
</style>

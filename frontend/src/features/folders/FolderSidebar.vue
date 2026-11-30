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
      <button class="primary" :disabled="busy.busy" @click="createOpen = true">New</button>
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
  padding: 12px;
  overflow: auto;
}

.sidebar-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.sidebar-head h2 {
  margin: 0;
  font-size: 16px;
}

.tree-list {
  list-style: none;
  margin: 8px 0 0;
  padding: 0;
}
</style>

<script setup lang="ts">
import { useFileDragStore } from '@/features/files/fileDrag.store'
import { useFilesStore } from '@/features/files/files.store'
import FolderRow from './FolderRow.vue'
import { useFoldersStore } from './folders.store'
import { useFolderNavigation } from './useFolderNavigation'
import type { TreeFolder } from './useFolderTree'

defineProps<{ node: TreeFolder }>()

const folders = useFoldersStore()
const drag = useFileDragStore()
const files = useFilesStore()
const { openFolder } = useFolderNavigation()
</script>

<template>
  <li class="tree-item">
    <FolderRow
      :label="node.name"
      :count="node.file_count"
      :active="folders.currentFolderId === node.id && !files.collection"
      :drop-target="drag.dropTarget === node.id"
      @click="openFolder(node.id)"
      @dragover.prevent="drag.enter(node.id)"
      @dragleave="drag.leave(node.id)"
      @drop.prevent="drag.drop(node.id)"
    />

    <ul v-if="node.children.length > 0" class="tree-list">
      <FolderTreeNode v-for="child in node.children" :key="child.id" :node="child" />
    </ul>
  </li>
</template>

<style scoped>
.tree-item {
  margin-bottom: 2px;
}

.tree-list {
  list-style: none;
  margin: 2px 0 0 14px;
  padding: 0 0 0 8px;
  border-left: 1px solid var(--hairline);
}
</style>

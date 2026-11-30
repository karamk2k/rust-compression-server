<script setup lang="ts">
/** One clickable folder row in the sidebar. Listeners fall through to the button. */
defineProps<{
  label: string
  count?: number
  active: boolean
  dropTarget: boolean
}>()
</script>

<template>
  <button type="button" class="folder-row" :class="{ active, drop: dropTarget }">
    <span class="name">{{ label }}</span>
    <span v-if="count !== undefined" class="count">{{ count }}</span>
  </button>
</template>

<style scoped>
.folder-row {
  width: 100%;
  border: 1px solid var(--line-soft);
  border-radius: 10px;
  background: #f8faff;
  color: #1f2937;
  display: flex;
  align-items: center;
  justify-content: space-between;
  text-align: left;
  gap: 8px;
  padding: 8px 10px;
  cursor: pointer;
}

.folder-row.active {
  border-color: #8ab3ff;
  background: #e9f1ff;
  color: #1d4ed8;
}

.folder-row.drop {
  border-color: #2b6af1;
  box-shadow: 0 0 0 2px rgba(43, 106, 241, 0.2);
}

.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.count {
  font-size: 11px;
  border-radius: 999px;
  background: #e2e8f0;
  padding: 2px 8px;
  color: #334155;
}
</style>

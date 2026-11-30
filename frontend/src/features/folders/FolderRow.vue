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
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-2);
  display: flex;
  align-items: center;
  justify-content: space-between;
  text-align: left;
  gap: 8px;
  padding: 8px 10px;
  font-size: 14px;
  font-weight: 400;
  cursor: pointer;
}

.folder-row:hover {
  background: var(--hover);
  color: var(--text);
}

.folder-row.active {
  background: var(--accent-soft);
  color: var(--text);
  font-weight: 500;
}

.folder-row.drop {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.count {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--text-3);
}

.active .count {
  color: var(--accent-text);
}
</style>

<script setup lang="ts">
import { computed } from 'vue'
import { useFolderTree } from './useFolderTree'

/** Folder `<select>`: `null` means the root folder. */
const props = defineProps<{
  /** Hide this folder and everything inside it (a folder can't move into itself). */
  excludeSubtreeOf?: number
}>()
const model = defineModel<number | null>({ required: true })

const { options, subtreeIds } = useFolderTree()

const visibleOptions = computed(() => {
  if (props.excludeSubtreeOf === undefined) return options.value
  const excluded = subtreeIds(props.excludeSubtreeOf)
  return options.value.filter((option) => !excluded.has(option.id))
})

// <select> values are strings; '' stands for the root.
const value = computed({
  get: () => (model.value === null ? '' : String(model.value)),
  set: (raw: string) => {
    model.value = raw === '' ? null : Number(raw)
  },
})
</script>

<template>
  <select v-model="value" class="select">
    <option value="">Root folder</option>
    <option v-for="option in visibleOptions" :key="option.id" :value="String(option.id)">
      {{ option.label }}
    </option>
  </select>
</template>

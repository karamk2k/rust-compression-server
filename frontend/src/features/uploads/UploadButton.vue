<script setup lang="ts">
import { ref } from 'vue'
import { useUploadsStore } from './uploads.store'

const uploads = useUploadsStore()
const input = ref<HTMLInputElement | null>(null)

async function onChosen() {
  const element = input.value
  if (!element) return
  await uploads.uploadFiles(element.files)
  element.value = ''
}
</script>

<template>
  <button class="primary" @click="input?.click()">Upload</button>
  <input ref="input" type="file" multiple hidden @change="onChosen" />
</template>

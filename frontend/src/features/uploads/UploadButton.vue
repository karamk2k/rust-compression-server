<script setup lang="ts">
import { useUploadsStore } from './uploads.store'

const uploads = useUploadsStore()
</script>

<template>
  <button class="primary" @click="uploads.pickAndUpload">
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.2"
      aria-hidden="true"
    >
      <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
    </svg>
    Upload
  </button>
</template>

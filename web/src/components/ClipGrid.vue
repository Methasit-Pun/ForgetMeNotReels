<template>
  <div class="clip-grid">
    <ClipCard v-for="clip in clips" :key="clip.id" :clip="clip" />
    <p v-if="!clips.length" class="empty">No clips saved yet. Paste some links above!</p>
  </div>
</template>

<script setup lang="ts">
import ClipCard from './ClipCard.vue'
import type { Clip } from '@/stores/clips'
defineProps<{ clips: Clip[] }>()
</script>

<style scoped>
.clip-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
.empty { color: #666; text-align: center; grid-column: 1/-1; padding: 40px; }
</style>

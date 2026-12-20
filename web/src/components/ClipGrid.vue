<template>
  <div class="clip-grid">
    <ClipCard v-for="clip in clips" :key="clip.id" :clip="clip" />
    <div v-if="!clips.length" class="empty">
      <p>No clips yet.</p>
      <p class="empty-hint">Paste your first video links above ↑</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import ClipCard from './ClipCard.vue'
import type { Clip } from '@/stores/clips'
defineProps<{ clips: Clip[] }>()
</script>

<style scoped>
.clip-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr)); gap: 16px; }
.empty { color: #555; text-align: center; grid-column: 1/-1; padding: 60px 24px; font-size: 14px; line-height: 180%; }
.empty-hint { color: #444; font-size: 13px; }
</style>

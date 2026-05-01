<template>
  <router-link :to="`/clips/${clip.id}`" class="clip-card">
    <div class="thumbnail">
      <img v-if="clip.thumbnail_url" :src="clip.thumbnail_url" :alt="clip.title ?? 'Video'" loading="lazy" />
      <div v-else class="thumbnail-placeholder">
        <PlatformBadge :platform="clip.platform" />
      </div>
    </div>
    <div class="card-body">
      <PlatformBadge :platform="clip.platform" class="platform-badge" />
      <h3 class="title">{{ clip.title || clip.url }}</h3>
      <p v-if="clip.lesson" class="lesson">{{ clip.lesson }}</p>
      <div class="tags">
        <TagBadge v-for="tag in clip.tags" :key="tag" :name="tag" />
      </div>
      <time class="date">{{ formatDate(clip.created_at) }}</time>
    </div>
  </router-link>
</template>

<script setup lang="ts">
import PlatformBadge from './PlatformBadge.vue'
import TagBadge from './TagBadge.vue'
import type { Clip } from '@/stores/clips'

defineProps<{ clip: Clip }>()

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}
</script>

<style scoped>
.clip-card { display: flex; flex-direction: column; background: #1a1a1a; border-radius: 8px; overflow: hidden; text-decoration: none; color: inherit; transition: transform 0.15s; }
.clip-card:hover { transform: translateY(-2px); }
.thumbnail img { width: 100%; aspect-ratio: 16/9; object-fit: cover; display: block; }
.thumbnail-placeholder { aspect-ratio: 16/9; background: #2a2a2a; display: flex; align-items: center; justify-content: center; }
.card-body { padding: 12px; display: flex; flex-direction: column; gap: 6px; }
.title { font-size: 14px; font-weight: 600; color: #eee; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.lesson { font-size: 12px; color: #999; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
.tags { display: flex; flex-wrap: wrap; gap: 4px; }
.date { font-size: 11px; color: #666; margin-top: auto; }
</style>

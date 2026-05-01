<template>
  <router-link :to="`/clips/${clip.id}`" class="clip-card">
    <div class="thumbnail">
      <img
        v-if="clip.thumbnail_url"
        :src="thumbnailSrc"
        :alt="clip.title ?? 'Video'"
        loading="lazy"
        @error="onThumbnailError"
      />
      <div v-else class="thumbnail-placeholder">
        <PlatformBadge :platform="clip.platform" />
      </div>
      <PlatformBadge :platform="clip.platform" class="thumbnail-badge" />
    </div>
    <div class="card-body">
      <h3 class="title">{{ clip.title || clip.url }}</h3>
      <p v-if="clip.lesson" class="lesson">{{ clip.lesson }}</p>
      <p v-else-if="clip.ai_summary" class="lesson ai-summary">{{ clip.ai_summary }}</p>
      <div v-if="clip.tags.length" class="tags">
        <button
          v-for="tag in clip.tags"
          :key="tag"
          class="tag-pill"
          :class="{ active: activeTags.includes(tag) }"
          @click.prevent.stop="filterByTag(tag)"
        >{{ tag }}</button>
      </div>
      <time class="date">{{ formatDate(clip.created_at) }}</time>
    </div>
  </router-link>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import PlatformBadge from './PlatformBadge.vue'
import type { Clip } from '@/stores/clips'

const props = defineProps<{ clip: Clip }>()

const router = useRouter()
const route = useRoute()

const thumbnailSrc = computed(() => props.clip.thumbnail_url ?? '')

function onThumbnailError() {}

const activeTags = computed<string[]>(() => {
  const t = route.query.tag
  return t ? (Array.isArray(t) ? (t as string[]) : [t as string]) : []
})

function filterByTag(tag: string) {
  const current = activeTags.value
  const next = current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag]
  router.push({ query: { ...route.query, tag: next.length ? (next.length === 1 ? next[0] : next) : undefined } })
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}
</script>

<style scoped>
.clip-card {
  display: flex;
  flex-direction: column;
  background: #1a1a1a;
  border-radius: 10px;
  overflow: hidden;
  text-decoration: none;
  color: inherit;
  transition: transform 0.15s, box-shadow 0.15s;
  border: 1px solid #222;
}
.clip-card:hover { transform: translateY(-3px); box-shadow: 0 8px 24px rgba(0,0,0,0.4); }

.thumbnail { position: relative; }
.thumbnail img { width: 100%; aspect-ratio: 16/9; object-fit: cover; display: block; }
.thumbnail-placeholder { aspect-ratio: 16/9; background: #2a2a2a; display: flex; align-items: center; justify-content: center; }
.thumbnail-badge { position: absolute; bottom: 8px; left: 8px; }

.card-body { padding: 12px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
.title { font-size: 14px; font-weight: 600; color: #eee; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; margin: 0; }
.lesson { font-size: 12px; color: #999; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; margin: 0; }
.ai-summary { color: #777; font-style: italic; }

.tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 2px; }
.tag-pill {
  background: #252525;
  border: 1px solid #333;
  color: #aaa;
  border-radius: 999px;
  padding: 3px 10px;
  font-size: 11px;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
  line-height: 1.4;
}
.tag-pill:hover { background: #2e2e2e; border-color: #555; color: #ccc; }
.tag-pill.active { background: rgba(255,68,68,0.15); border-color: #ff4444; color: #ff6666; }

.date { font-size: 11px; color: #555; margin-top: auto; padding-top: 4px; }
</style>

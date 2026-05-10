<template>
  <router-link :to="`/clips/${clip.id}`" class="clip-card">
    <div class="thumbnail">
      <img
        :src="thumbnailSrc"
        :alt="clip.title ?? 'Video'"
        loading="lazy"
        @error="onThumbnailError"
      />
      <PlatformBadge :platform="clip.platform" class="thumbnail-badge" />
      <button
        class="queue-btn"
        :class="{ queued: clip.queued }"
        @click.prevent.stop="clipStore.toggleQueued(clip.id)"
        :aria-label="clip.queued ? 'Remove from Watch Later' : 'Add to Watch Later'"
        title="Watch Later"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z"/>
        </svg>
      </button>
      <button
        class="like-btn"
        :class="{ liked: clipStore.isLiked(clip.id) }"
        @click.prevent.stop="clipStore.toggleLike(clip.id)"
        :aria-label="clipStore.isLiked(clip.id) ? 'Unlike' : 'Like'"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
        </svg>
      </button>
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
      <div class="card-footer">
        <time class="date">{{ formatDate(clip.created_at) }}</time>
        <span class="status-dot" :class="clip.status" :title="statusLabel[clip.status]">
          {{ statusLabel[clip.status] }}
        </span>
      </div>
    </div>
  </router-link>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import PlatformBadge from './PlatformBadge.vue'
import { useClipStore } from '@/stores/clips'
import type { Clip } from '@/stores/clips'

const props = defineProps<{ clip: Clip }>()

const router = useRouter()
const route = useRoute()
const clipStore = useClipStore()

const statusLabel: Record<string, string> = {
  unseen: 'Unseen',
  watched: 'Watched',
  reviewed: 'Reviewed',
}

const thumbnailSrc = ref(props.clip.thumbnail_url || '/blank_video.jpeg')

function onThumbnailError() {
  thumbnailSrc.value = '/blank_video.jpeg'
}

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

.queue-btn {
  position: absolute;
  top: 8px;
  left: 8px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: none;
  background: rgba(0, 0, 0, 0.55);
  color: #888;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: color 0.15s, background 0.15s;
  backdrop-filter: blur(4px);
}
.queue-btn:hover { color: #f5a623; background: rgba(0, 0, 0, 0.75); }
.queue-btn.queued { color: #f5a623; }

.like-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: none;
  background: rgba(0, 0, 0, 0.55);
  color: #888;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: color 0.15s, transform 0.15s, background 0.15s;
  backdrop-filter: blur(4px);
}
.like-btn:hover { color: #ff6b6b; background: rgba(0, 0, 0, 0.75); }
.like-btn.liked { color: #ff4444; }
.like-btn.liked:active,
.like-btn:active { transform: scale(0.85); }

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

.card-footer { display: flex; justify-content: space-between; align-items: center; margin-top: auto; padding-top: 4px; }
.date { font-size: 11px; color: #555; }

.status-dot {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
  padding: 2px 7px;
  border-radius: 999px;
  text-transform: uppercase;
}
.status-dot.unseen  { color: #666; background: #1e1e1e; border: 1px solid #333; }
.status-dot.watched { color: #4a9eff; background: rgba(74,158,255,0.1); border: 1px solid rgba(74,158,255,0.3); }
.status-dot.reviewed { color: #4caf50; background: rgba(76,175,80,0.1); border: 1px solid rgba(76,175,80,0.3); }
</style>

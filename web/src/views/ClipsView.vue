<template>
  <div class="clips-page">
    <AppHeader />

    <main class="page-content">
      <BulkImportForm />
      <ImportFileForm />

      <div class="mode-toggle">
        <button :class="['mode-btn', { active: mode === 'browse' }]" @click="mode = 'browse'">Browse</button>
        <button :class="['mode-btn', { active: mode === 'ask' }]" @click="mode = 'ask'">Ask</button>
      </div>

      <template v-if="mode === 'browse'">
        <FilterBar :tags="tagStore.tags" />
        <div v-if="clipStore.loading && !clipStore.clips.length" class="sk-grid">
          <SkeletonCard v-for="i in 8" :key="i" :index="i - 1" />
        </div>
        <template v-else>
          <ClipGrid :clips="clipStore.clips" />
          <div v-if="clipStore.loadingMore" class="sk-grid" aria-hidden="true">
            <SkeletonCard v-for="i in 4" :key="i" :index="i - 1" />
          </div>
          <div class="more">
            <p v-if="clipStore.loadError" class="more-note" role="alert">Could not load more clips.</p>
            <button
              v-if="clipStore.hasMore && !clipStore.loadingMore"
              type="button"
              class="more-btn"
              @click="clipStore.loadMore()"
            >{{ clipStore.loadError ? 'Try again' : 'Load more' }}</button>
            <p v-else-if="clipStore.clips.length && !clipStore.hasMore && !clipStore.loadingMore" class="more-note">
              {{ clipStore.total }} {{ clipStore.total === 1 ? 'clip' : 'clips' }}
            </p>
            <!-- Scrolling near the end loads the next page before the reader gets there. -->
            <div ref="sentinel" class="sentinel" aria-hidden="true" />
          </div>
        </template>
      </template>

      <template v-else>
        <AskBar @search="onSearch" />
        <AskResultList :results="askResults" :query="askQuery" :total-clips="clipStore.clips.length" />
      </template>
    </main>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useClipStore } from '@/stores/clips'
import { useTagStore } from '@/stores/tags'
import type { SearchResult } from '@/stores/clips'
import AppHeader from '@/components/AppHeader.vue'
import BulkImportForm from '@/components/BulkImportForm.vue'
import ImportFileForm from '@/components/ImportFileForm.vue'
import FilterBar from '@/components/FilterBar.vue'
import ClipGrid from '@/components/ClipGrid.vue'
import SkeletonCard from '@/components/SkeletonCard.vue'
import AskBar from '@/components/AskBar.vue'
import AskResultList from '@/components/AskResultList.vue'

const route = useRoute()
const clipStore = useClipStore()
const tagStore  = useTagStore()

const mode = ref<'browse' | 'ask'>('browse')
const askResults = ref<SearchResult[]>([])
const askQuery = ref('')

const filters = () => route.query as Record<string, string | string[]>

watch(mode, async (m) => {
  // Ask searches the whole library, scripts included. Browse goes back to the first page.
  if (m === 'ask') await clipStore.fetchClips({}, { transcripts: true })
  else await clipStore.fetchFirstPage(filters())
})

function onSearch(query: string) {
  askQuery.value = query
  askResults.value = clipStore.searchClips(query)
}

// Load the next page when the end of the list comes within 600px of the screen.
const sentinel = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null

function watchEnd() {
  observer?.disconnect()
  if (sentinel.value && observer) observer.observe(sentinel.value)
}

onMounted(async () => {
  observer = typeof IntersectionObserver === 'undefined'
    ? null
    : new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) clipStore.loadMore()
      }, { rootMargin: '600px 0px' })
  await Promise.all([
    clipStore.fetchFirstPage(filters()),
    tagStore.fetchTags(),
  ])
})

// An observer only reports a change, so look again after each page: a tall screen may still show the end.
watch([sentinel, () => clipStore.clips.length, () => clipStore.hasMore], async () => {
  await nextTick()
  watchEnd()
})

onUnmounted(() => observer?.disconnect())

watch(() => route.query, () => {
  if (mode.value === 'browse') clipStore.fetchFirstPage(filters())
})
</script>

<style scoped>
.clips-page {
  min-height: 100vh;
  background: #0d0d0d;
  color: #eee;
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif;
  font-size: 14px;
  -webkit-font-smoothing: antialiased;
}

.page-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.sk-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr));
  gap: 16px;
}

.more { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 8px 0 24px; min-height: 40px; }
.more-note { margin: 0; font-size: 12px; color: #666; font-variant-numeric: tabular-nums; }
.more-btn {
  height: 38px;
  padding: 0 22px;
  background: #171717;
  border: 1px solid #2e2e2e;
  border-radius: 8px;
  color: #ccc;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;
}
.more-btn:hover { border-color: #ff4444; color: #fff; }
.more-btn:focus-visible { outline: 2px solid #ff4444; outline-offset: 2px; }
.sentinel { width: 100%; height: 1px; }

.mode-toggle {
  display: flex;
  gap: 6px;
}

.mode-btn {
  display: inline-flex;
  align-items: center;
  background: #252525;
  border: 1px solid #333;
  color: #aaa;
  border-radius: 999px;
  padding: 6px 18px;
  font-size: 13px;
  font-family: inherit;
  cursor: pointer;
  transition: border-color 0.12s, background 0.12s, color 0.12s;
}
.mode-btn:hover {
  border-color: #555;
  color: #ccc;
  background: #2e2e2e;
}
.mode-btn.active {
  background: rgba(255, 68, 68, 0.15);
  border-color: #ff4444;
  color: #ff6666;
}

@media (max-width: 600px) {
  .page-content { padding: 16px 14px; gap: 16px; }
}
</style>

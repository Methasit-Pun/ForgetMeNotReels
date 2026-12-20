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
        <ClipGrid v-else :clips="clipStore.clips" />
      </template>

      <template v-else>
        <AskBar @search="onSearch" />
        <AskResultList :results="askResults" :query="askQuery" :total-clips="clipStore.clips.length" />
      </template>
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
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

watch(mode, async (m) => {
  if (m === 'ask') {
    // Fetch all clips (no filters) so Ask searches the full library
    await clipStore.fetchClips()
  }
})

function onSearch(query: string) {
  askQuery.value = query
  askResults.value = clipStore.searchClips(query)
}

onMounted(async () => {
  await Promise.all([
    clipStore.fetchClips(route.query as Record<string, string | string[]>),
    tagStore.fetchTags(),
  ])
})

watch(() => route.query, (query) => {
  clipStore.fetchClips(query as Record<string, string | string[]>)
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

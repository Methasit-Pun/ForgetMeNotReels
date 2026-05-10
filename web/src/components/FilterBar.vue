<template>
  <div class="filter-bar">
    <div class="filter-row">
      <input
        type="search"
        v-model="q"
        placeholder="Search clips..."
        class="search-input"
        @input="pushFilters"
      />
      <select v-model="platform" class="platform-filter" @change="pushFilters">
        <option value="">All platforms</option>
        <option value="youtube">YouTube</option>
        <option value="tiktok">TikTok</option>
        <option value="instagram">Instagram</option>
        <option value="facebook">Facebook</option>
        <option value="other">Other</option>
      </select>
      <button
        @click="toggleQueued"
        :class="['queue-filter-btn', { active: queuedOnly }]"
        title="Watch Later"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z"/>
        </svg>
        Watch Later
      </button>
      <button v-if="hasFilters" @click="clearAll" class="clear-btn" title="Clear all filters">
        Clear filters
      </button>
    </div>

    <div class="filter-row">
      <div class="status-filters">
        <button
          v-for="s in statusOptions"
          :key="s.value"
          @click="setStatus(s.value)"
          :class="['status-filter-btn', s.value, { active: selectedStatus === s.value }]"
        >{{ s.label }}</button>
      </div>
    </div>

    <div v-if="tags.length" class="tag-filters">
      <span class="tag-label">Tags:</span>
      <button
        v-for="tag in tags"
        :key="tag.id"
        @click="toggleTag(tag.name)"
        :class="['tag-btn', { active: selectedTags.includes(tag.name) }]"
      >
        {{ tag.name }}
        <span v-if="selectedTags.includes(tag.name)" class="tag-x">×</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import type { Tag } from '@/stores/tags'

defineProps<{ tags: Tag[] }>()

const router = useRouter()
const route = useRoute()

const statusOptions = [
  { value: '', label: 'All' },
  { value: 'unseen', label: 'Unseen' },
  { value: 'watched', label: 'Watched' },
  { value: 'reviewed', label: 'Reviewed' },
]

function queryTags(query: typeof route.query): string[] {
  const t = query.tag
  return t ? (Array.isArray(t) ? (t as string[]) : [t as string]) : []
}

const q             = ref((route.query.q as string) || '')
const platform      = ref((route.query.platform as string) || '')
const selectedTags  = ref<string[]>(queryTags(route.query))
const selectedStatus = ref((route.query.status as string) || '')
const queuedOnly    = ref(route.query.queued === 'true')

watch(() => route.query, (query) => {
  q.value              = (query.q as string) || ''
  platform.value       = (query.platform as string) || ''
  selectedTags.value   = queryTags(query)
  selectedStatus.value = (query.status as string) || ''
  queuedOnly.value     = query.queued === 'true'
})

const hasFilters = computed(() =>
  !!q.value || !!platform.value || selectedTags.value.length > 0 || !!selectedStatus.value || queuedOnly.value
)

function pushFilters() {
  const query: Record<string, string | string[]> = {}
  if (q.value)                    query.q = q.value
  if (platform.value)             query.platform = platform.value
  if (selectedStatus.value)       query.status = selectedStatus.value
  if (queuedOnly.value)           query.queued = 'true'
  if (selectedTags.value.length)  query.tag = selectedTags.value.length === 1 ? selectedTags.value[0] : selectedTags.value
  router.push({ query })
}

function toggleTag(name: string) {
  selectedTags.value = selectedTags.value.includes(name)
    ? selectedTags.value.filter((t) => t !== name)
    : [...selectedTags.value, name]
  pushFilters()
}

function setStatus(val: string) {
  selectedStatus.value = selectedStatus.value === val ? '' : val
  pushFilters()
}

function toggleQueued() {
  queuedOnly.value = !queuedOnly.value
  pushFilters()
}

function clearAll() {
  q.value              = ''
  platform.value       = ''
  selectedTags.value   = []
  selectedStatus.value = ''
  queuedOnly.value     = false
  router.push({ query: {} })
}
</script>

<style scoped>
.filter-bar { display: flex; flex-direction: column; gap: 10px; }

.filter-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

.search-input, .platform-filter {
  background: #1a1a1a;
  border: 1px solid #333;
  color: #eee;
  border-radius: 6px;
  padding: 8px 12px;
  font-size: 13px;
  font-family: inherit;
  transition: border-color 0.15s;
}
.search-input:focus, .platform-filter:focus { outline: none; border-color: #555; }
.search-input::placeholder { color: #555; }
.search-input { flex: 1; min-width: 200px; }
.platform-filter option { background: #1a1a1a; }

.queue-filter-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: #1a1a1a;
  border: 1px solid #333;
  color: #888;
  border-radius: 6px;
  padding: 8px 12px;
  font-size: 12px;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.15s;
  white-space: nowrap;
}
.queue-filter-btn:hover { border-color: #f5a623; color: #f5a623; }
.queue-filter-btn.active { background: rgba(245,166,35,0.1); border-color: rgba(245,166,35,0.5); color: #f5a623; }

.clear-btn {
  background: none;
  border: 1px solid #444;
  color: #888;
  border-radius: 6px;
  padding: 8px 14px;
  font-size: 12px;
  font-family: inherit;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;
  white-space: nowrap;
}
.clear-btn:hover { border-color: #ff4444; color: #ff4444; }

.status-filters { display: flex; gap: 6px; align-items: center; }
.status-filter-btn {
  font-size: 12px;
  font-family: inherit;
  font-weight: 500;
  padding: 5px 14px;
  border-radius: 999px;
  border: 1px solid #2e2e2e;
  background: #1a1a1a;
  color: #555;
  cursor: pointer;
  transition: all 0.15s;
}
.status-filter-btn:hover { border-color: #555; color: #aaa; }
.status-filter-btn.active { color: #aaa; border-color: #555; background: #252525; }
.status-filter-btn.unseen.active  { color: #aaa; }
.status-filter-btn.watched.active { color: #4a9eff; border-color: rgba(74,158,255,0.4); background: rgba(74,158,255,0.08); }
.status-filter-btn.reviewed.active { color: #4caf50; border-color: rgba(76,175,80,0.4); background: rgba(76,175,80,0.08); }

.tag-filters { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.tag-label { font-size: 12px; color: #555; margin-right: 2px; }

.tag-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: #252525;
  border: 1px solid #333;
  color: #aaa;
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 12px;
  font-family: inherit;
  cursor: pointer;
  transition: border-color 0.12s, background 0.12s, color 0.12s;
}
.tag-btn:hover { border-color: #555; color: #ccc; background: #2e2e2e; }
.tag-btn.active { background: rgba(255,68,68,0.15); border-color: #ff4444; color: #ff6666; }

.tag-x { font-size: 14px; line-height: 1; color: #ff4444; }
</style>

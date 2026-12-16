<template>
  <div class="filter-bar">
    <div class="filter-row">
      <input
        type="search"
        v-model="q"
        placeholder="Search clips..."
        class="search-input"
        @input="pushFiltersSoon"
      />
      <span class="select-wrap">
        <select v-model="platform" class="platform-filter" aria-label="Platform" @change="pushFilters">
          <option value="">All platforms</option>
          <option value="youtube">YouTube</option>
          <option value="tiktok">TikTok</option>
          <option value="instagram">Instagram</option>
          <option value="facebook">Facebook</option>
          <option value="other">Other</option>
        </select>
      </span>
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
        v-for="tag in shownTags"
        :key="tag.id"
        @click="toggleTag(tag.name)"
        :class="['tag-btn', { active: selectedTags.includes(tag.name) }]"
      >
        {{ tag.name }}
        <span v-if="selectedTags.includes(tag.name)" class="tag-x">×</span>
      </button>
      <button
        v-if="toggleLabel"
        type="button"
        class="tag-more"
        :aria-expanded="expanded"
        @click="toggleTagList"
      >{{ toggleLabel }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useFoldedList } from '@/lib/foldList'
import type { Tag } from '@/stores/tags'

const props = defineProps<{ tags: Tag[] }>()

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

const { shown: shownTags, expanded, toggle: toggleTagList, toggleLabel } = useFoldedList(
  () => props.tags,
  (tag) => selectedTags.value.includes(tag.name),
)

const hasFilters = computed(() =>
  !!q.value || !!platform.value || selectedTags.value.length > 0 || !!selectedStatus.value || queuedOnly.value
)

function pushFilters() {
  clearTimeout(typing)
  const query: Record<string, string | string[]> = {}
  if (q.value)                    query.q = q.value
  if (platform.value)             query.platform = platform.value
  if (selectedStatus.value)       query.status = selectedStatus.value
  if (queuedOnly.value)           query.queued = 'true'
  if (selectedTags.value.length)  query.tag = selectedTags.value.length === 1 ? selectedTags.value[0] : selectedTags.value
  router.push({ query })
}

// Typing waits for a short pause, so each letter does not start a search of its own.
let typing: ReturnType<typeof setTimeout> | undefined
function pushFiltersSoon() {
  clearTimeout(typing)
  typing = setTimeout(pushFilters, 300)
}
onBeforeUnmount(() => clearTimeout(typing))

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

/* Every control in the top row shares one size and surface. */
.search-input, .platform-filter, .queue-filter-btn, .clear-btn {
  height: 38px;
  background: #171717;
  border: 1px solid #2e2e2e;
  border-radius: 8px;
  font-size: 13px;
  font-family: inherit;
  transition: border-color 0.15s, background 0.15s, color 0.15s;
}
.search-input, .platform-filter { color: #eee; padding: 0 12px; }
.search-input:hover, .platform-filter:hover { border-color: #444; }
.search-input:focus-visible, .platform-filter:focus-visible,
.queue-filter-btn:focus-visible, .clear-btn:focus-visible,
.status-filter-btn:focus-visible, .tag-btn:focus-visible, .tag-more:focus-visible {
  outline: 2px solid #ff4444;
  outline-offset: 2px;
}
.search-input::placeholder { color: #666; }
.search-input { flex: 1; min-width: 200px; }

.select-wrap { position: relative; display: inline-flex; }
/* Our own arrow, so the control looks the same in every browser. */
.select-wrap::after {
  content: '';
  position: absolute;
  right: 14px;
  top: 50%;
  width: 6px;
  height: 6px;
  border: solid #888;
  border-width: 0 1.5px 1.5px 0;
  transform: translateY(-70%) rotate(45deg);
  pointer-events: none;
}
.platform-filter { appearance: none; -webkit-appearance: none; width: 100%; padding-right: 36px; cursor: pointer; }
.platform-filter option { background: #171717; }

.queue-filter-btn, .clear-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #999;
  padding: 0 14px;
  cursor: pointer;
  white-space: nowrap;
}
.queue-filter-btn:hover { border-color: rgba(245,166,35,0.6); color: #f5a623; }
.queue-filter-btn.active { background: rgba(245,166,35,0.1); border-color: rgba(245,166,35,0.5); color: #f5a623; }
.clear-btn { background: none; }
.clear-btn:hover { border-color: #ff4444; color: #ff4444; }

.status-filters { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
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

.tag-more {
  background: none;
  border: none;
  color: #999;
  padding: 5px 6px;
  font-size: 12px;
  font-family: inherit;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.tag-more:hover { color: #eee; }

@media (max-width: 600px) {
  .search-input { flex-basis: 100%; min-width: 0; font-size: 16px; } /* 16px stops iOS zooming in */
  .select-wrap, .queue-filter-btn { flex: 1; }
  .clear-btn { flex-basis: 100%; }
  .status-filter-btn, .tag-btn, .tag-more { min-height: 34px; }
}
</style>

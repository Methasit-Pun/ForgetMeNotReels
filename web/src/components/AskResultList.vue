<template>
  <div class="ask-results">
    <template v-if="!query">
      <p class="ask-empty">Type something to find matching clips.</p>
      <p v-if="totalClips > 0" class="clip-hint">{{ totalClips }} clip{{ totalClips === 1 ? '' : 's' }} in your library</p>
      <p v-else class="clip-hint clip-hint--warn">No clips loaded yet — switch to Browse first.</p>
    </template>

    <template v-else-if="results.length">
      <p class="results-count">{{ results.length }} clip{{ results.length === 1 ? '' : 's' }} matched across {{ totalClips }} saved</p>
      <router-link
        v-for="r in results"
        :key="r.clip.id"
        :to="`/clips/${r.clip.id}`"
        class="result-row"
      >
        <span class="result-title">{{ r.clip.title || r.clip.url }}</span>
        <div class="result-fields">
          <span class="field-label">matched in:</span>
          <span v-for="field in r.matchedFields" :key="field" class="field-pill">
            {{ fieldLabel(field) }}
          </span>
        </div>
      </router-link>
    </template>

    <template v-else>
      <p class="ask-empty">No matching clips found for "{{ query }}".</p>
      <p class="clip-hint">Searched {{ totalClips }} clip{{ totalClips === 1 ? '' : 's' }} across title, tags, lesson, next action &amp; script.</p>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { SearchResult } from '@/stores/clips'

defineProps<{
  results: SearchResult[]
  query: string
  totalClips: number
}>()

function fieldLabel(field: SearchResult['matchedFields'][number]) {
  const map: Record<string, string> = {
    tags: 'tags',
    lesson: 'lesson',
    next_action: 'next action',
    title: 'title',
    transcript: 'script',
  }
  return map[field] ?? field
}
</script>

<style scoped>
.ask-results {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ask-empty {
  color: #555;
  font-size: 13px;
  text-align: center;
  padding: 32px 0;
  margin: 0;
}

.results-count {
  font-size: 12px;
  color: #555;
  margin: 0 0 4px;
}

.result-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  background: #1a1a1a;
  border: 1px solid #222;
  border-radius: 10px;
  padding: 12px 16px;
  text-decoration: none;
  color: inherit;
  transition: border-color 0.15s, transform 0.15s;
}
.result-row:hover {
  border-color: #333;
  transform: translateY(-1px);
}

.result-title {
  font-size: 14px;
  font-weight: 600;
  color: #eee;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.result-fields {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}

.field-label {
  font-size: 11px;
  color: #555;
}

.field-pill {
  background: #252525;
  border: 1px solid #333;
  color: #aaa;
  border-radius: 999px;
  padding: 3px 10px;
  font-size: 11px;
}

.clip-hint {
  font-size: 11px;
  color: #444;
  text-align: center;
  margin: 0;
}
.clip-hint--warn {
  color: #886600;
}
</style>

<template>
  <div class="filter-bar">
    <input type="search" v-model="q" placeholder="Search clips..." class="search-input" @input="emit('filter', current)" />
    <select v-model="platform" class="platform-filter" @change="emit('filter', current)">
      <option value="">All platforms</option>
      <option value="youtube">YouTube</option>
      <option value="instagram">Instagram</option>
      <option value="facebook">Facebook</option>
      <option value="other">Other</option>
    </select>
    <div class="tag-filters">
      <button
        v-for="tag in tags"
        :key="tag.id"
        @click="toggleTag(tag.name)"
        :class="['tag-btn', { active: selectedTag === tag.name }]"
      >
        {{ tag.name }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import type { Tag } from '@/stores/tags'

defineProps<{ tags: Tag[] }>()
const emit = defineEmits<{ filter: [params: Record<string, string>] }>()

const q = ref('')
const platform = ref('')
const selectedTag = ref('')

const current = computed(() => {
  const p: Record<string, string> = {}
  if (q.value)           p.q = q.value
  if (platform.value)    p.platform = platform.value
  if (selectedTag.value) p.tag = selectedTag.value
  return p
})

function toggleTag(name: string) {
  selectedTag.value = selectedTag.value === name ? '' : name
  emit('filter', current.value)
}
</script>

<style scoped>
.filter-bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.search-input, .platform-filter { background: #1a1a1a; border: 1px solid #333; color: #eee; border-radius: 6px; padding: 8px 12px; font-size: 13px; }
.search-input { flex: 1; min-width: 200px; }
.tag-filters { display: flex; flex-wrap: wrap; gap: 4px; }
.tag-btn { background: #2a2a2a; border: 1px solid #333; color: #ccc; border-radius: 999px; padding: 4px 12px; font-size: 12px; cursor: pointer; }
.tag-btn.active { background: #ff4444; border-color: #ff4444; color: #fff; }
</style>

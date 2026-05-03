<template>
  <div class="detail-page">
    <div class="detail-inner">
    <router-link to="/clips" class="back-link">← Back</router-link>

    <div v-if="notFound" class="state-msg">Clip not found.</div>
    <div v-else-if="!clip" class="state-msg">Loading…</div>

    <div v-else class="detail-layout">
      <div class="media-side">
        <img :src="clip.thumbnail_url || '/blank_video.jpeg'" :alt="clip.title ?? ''" class="thumbnail" @error="(e) => ((e.target as HTMLImageElement).src = '/blank_video.jpeg')" />
        <PlatformBadge :platform="clip.platform" class="platform-badge-row" />
        <a :href="clip.url" target="_blank" rel="noopener" class="watch-link">Watch original ↗</a>
      </div>

      <div class="notes-side">
        <h1 class="title">{{ clip.title || clip.url }}</h1>

        <div v-if="clip.ai_summary" class="ai-summary">
          <span class="field-label">AI summary</span>
          <p class="summary-text">{{ clip.ai_summary }}</p>
        </div>

        <label class="field-label">Lesson learned</label>
        <textarea ref="lessonEl" v-model="lesson" class="field-input lesson-input" placeholder="What did you learn from this?" @input="growLesson" />

        <label class="field-label">Next step action</label>
        <textarea v-model="nextAction" class="field-input" rows="3" placeholder="What will you do with this?" />

        <label class="field-label">Tags</label>
        <div class="tag-editor">
          <TagBadge v-for="tag in editTags" :key="tag" :name="tag" :removable="true" :auto="autoTagSet.has(tag)" @remove="removeTag" />
          <input v-model="newTag" @keydown.enter.prevent="addTag" placeholder="Add tag…" class="tag-input" />
        </div>

        <div class="actions">
          <button @click="save" :disabled="saving" class="save-btn">{{ saving ? 'Saving…' : 'Save notes' }}</button>
          <button @click="deleteClip" class="delete-btn">Delete clip</button>
        </div>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, nextTick, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useClipStore } from '@/stores/clips'
import { useTagStore } from '@/stores/tags'
import PlatformBadge from '@/components/PlatformBadge.vue'
import TagBadge from '@/components/TagBadge.vue'
import { extractAutoTags, wordCount } from '@/lib/autoTags'

const route     = useRoute()
const router    = useRouter()
const store     = useClipStore()
const tagStore  = useTagStore()

const id         = computed(() => route.params.id as string)
const clip       = computed(() => store.clips.find((c) => c.id === id.value))
const notFound   = ref(false)
const lessonEl   = ref<HTMLTextAreaElement | null>(null)
const lesson     = ref('')
const nextAction = ref('')
const editTags   = ref<string[]>([])
const newTag     = ref('')
const saving     = ref(false)

// Tracks which tags were auto-generated vs manually added
const autoTagSet       = ref<Set<string>>(new Set())
// Tracks auto-tags the user explicitly dismissed (won't re-add them)
const dismissedAutoSet = ref<Set<string>>(new Set())

let autoTagTimer: ReturnType<typeof setTimeout> | null = null

function growLesson() {
  const el = lessonEl.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = el.scrollHeight + 'px'
}

function applyAutoTags(text: string) {
  if (wordCount(text) <= 50) return
  const suggested = extractAutoTags(text)
  for (const tag of suggested) {
    if (!editTags.value.includes(tag) && !dismissedAutoSet.value.has(tag)) {
      editTags.value.push(tag)
      autoTagSet.value.add(tag)
    }
  }
}

watch(lesson, (text) => {
  nextTick(growLesson)
  if (autoTagTimer) clearTimeout(autoTagTimer)
  autoTagTimer = setTimeout(() => applyAutoTags(text), 600)
})

onMounted(async () => {
  const found = await store.fetchClip(id.value)
  if (!found) { notFound.value = true; return }
  lesson.value     = found.lesson ?? ''
  nextAction.value = found.next_action ?? ''
  editTags.value   = [...found.tags]
  await nextTick()
  growLesson()
  // Run once on mount in case lesson is already long
  applyAutoTags(lesson.value)
})

function addTag() {
  const t = newTag.value.trim().toLowerCase()
  if (t && !editTags.value.includes(t)) {
    editTags.value.push(t)
    // Manual add — remove from dismissed so it stays
    dismissedAutoSet.value.delete(t)
  }
  newTag.value = ''
}

function removeTag(name: string) {
  editTags.value = editTags.value.filter((t) => t !== name)
  if (autoTagSet.value.has(name)) {
    autoTagSet.value.delete(name)
    dismissedAutoSet.value.add(name)
  }
}

async function save() {
  saving.value = true
  await store.updateClip(id.value, { lesson: lesson.value, next_action: nextAction.value, tags: editTags.value })
  await tagStore.fetchTags()
  saving.value = false
}

async function deleteClip() {
  if (!confirm('Delete this clip?')) return
  await store.deleteClip(id.value)
  router.push('/clips')
}
</script>

<style scoped>
.detail-page {
  min-height: 100vh;
  background: #0d0d0d;
  color: #eee;
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif;
  font-size: 14px;
  -webkit-font-smoothing: antialiased;
}
.detail-inner {
  max-width: 960px;
  margin: 0 auto;
  padding: 24px;
  box-sizing: border-box;
}
.back-link { color: #999; text-decoration: none; font-size: 13px; transition: color 0.15s; }
.back-link:hover { color: #ccc; }
.state-msg { color: #555; margin-top: 48px; text-align: center; }
.detail-layout { display: grid; grid-template-columns: 1fr 1.5fr; gap: 32px; margin-top: 24px; }
.thumbnail { width: 100%; border-radius: 8px; aspect-ratio: 16/9; object-fit: cover; }
.thumbnail-placeholder { aspect-ratio: 16/9; background: #1a1a1a; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
.platform-badge-row { margin-top: 8px; display: block; }
.watch-link { display: inline-block; margin-top: 10px; color: #ff4444; font-size: 13px; text-decoration: none; }
.watch-link:hover { text-decoration: underline; }
.title { font-size: 18px; font-weight: 700; margin: 0 0 20px; line-height: 1.4; }
.ai-summary { background: #1a1a1a; border-radius: 6px; padding: 12px; margin-bottom: 16px; }
.summary-text { font-size: 13px; color: #bbb; line-height: 1.6; margin-top: 6px; }
.field-label { display: block; font-size: 11px; color: #888; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.05em; }
.field-input { width: 100%; background: #1a1a1a; border: 1px solid #333; color: #eee; border-radius: 6px; padding: 10px; font-size: 14px; font-family: inherit; resize: none; margin-bottom: 16px; box-sizing: border-box; transition: border-color 0.15s; overflow: hidden; }
.lesson-input { min-height: 220px; }
.field-input:focus { outline: none; border-color: #555; }
.field-input::placeholder { color: #444; }
.tag-editor { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 16px; }
.tag-input { background: #1a1a1a; border: 1px solid #333; color: #eee; border-radius: 999px; padding: 2px 12px; font-size: 12px; font-family: inherit; transition: border-color 0.15s; }
.tag-input:focus { outline: none; border-color: #555; }
.actions { display: flex; gap: 12px; }
.save-btn { background: #ff4444; color: #fff; border: none; border-radius: 6px; padding: 10px 24px; cursor: pointer; font-size: 14px; font-weight: 600; transition: background 0.15s; }
.save-btn:hover:not(:disabled) { background: #e03333; }
.save-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.delete-btn { background: none; border: 1px solid #555; color: #999; border-radius: 6px; padding: 10px 24px; cursor: pointer; font-size: 14px; transition: border-color 0.15s, color 0.15s; }
.delete-btn:hover { border-color: #888; color: #ccc; }

@media (max-width: 640px) {
  .detail-layout { grid-template-columns: 1fr; }
}
</style>

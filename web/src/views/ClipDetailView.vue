<template>
  <div class="detail-page">
    <div class="detail-inner">
    <router-link :to="backTo" class="back-link">{{ fromGraph ? '← Back to graph' : '← Back' }}</router-link>

    <nav v-if="topic && topicIndex >= 0" class="topic-nav" aria-label="Clips in this topic">
      <span>#{{ topic }} · {{ topicIndex + 1 }} of {{ topicClips.length }}</span>
      <router-link v-if="topicIndex > 0" class="topic-prev" :to="topicLink(topicIndex - 1)">← Previous</router-link>
      <router-link v-if="topicIndex < topicClips.length - 1" class="topic-next" :to="topicLink(topicIndex + 1)">Next →</router-link>
    </nav>

    <div v-if="notFound" class="state-msg">Clip not found.</div>
    <div v-else-if="!clip" class="state-msg">Loading…</div>

    <div v-else class="detail-layout">
      <div class="media-side">
        <img :src="clip.thumbnail_url || '/blank_video.jpeg'" :alt="clip.title ?? ''" class="thumbnail" @error="(e) => ((e.target as HTMLImageElement).src = '/blank_video.jpeg')" />
        <input
          ref="thumbnailInput"
          class="file-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          @change="uploadCover"
        />
        <button class="cover-btn" :disabled="uploadingCover" @click="thumbnailInput?.click()">
          {{ uploadingCover ? 'Uploading…' : (clip.thumbnail_url ? 'Replace cover' : 'Upload cover') }}
        </button>
        <p v-if="coverError" class="cover-error" role="alert">{{ coverError }}</p>
        <PlatformBadge :platform="clip.platform" class="platform-badge-row" />
        <a v-if="webUrl(clip.url)" :href="webUrl(clip.url)!" target="_blank" rel="noopener noreferrer" class="watch-link">Watch original ↗</a>
      </div>

      <div class="notes-side">
        <h1 class="title">{{ clip.title || clip.url }}</h1>

        <div class="status-row">
          <span class="field-label field-label--inline">Status</span>
          <div class="status-btns">
            <button
              v-for="s in (['unseen', 'watched', 'reviewed'] as const)"
              :key="s"
              class="status-btn"
              :class="[s, { active: currentStatus === s }]"
              @click="setStatus(s)"
            >{{ s }}</button>
          </div>
        </div>

        <div v-if="clip.ai_summary" class="ai-summary">
          <span class="field-label">AI summary</span>
          <p class="summary-text">{{ clip.ai_summary }}</p>
        </div>

        <label class="field-label" for="lesson">Lesson learned</label>
        <textarea id="lesson" ref="lessonEl" v-model="lesson" class="field-input lesson-input" rows="2" placeholder="What did you learn from this?" @input="growLesson" />

        <label class="field-label">Tags</label>
        <div class="tag-editor">
          <TagBadge v-for="tag in editTags" :key="tag" :name="tag" :removable="true" :auto="autoTagSet.has(tag)" @remove="removeTag" />
          <input v-model="newTag" @keydown.enter.prevent="addTag" placeholder="Add tag…" class="tag-input" />
        </div>

        <div class="actions">
          <button @click="save" :disabled="saving" class="save-btn">{{ saving ? 'Saving…' : 'Save notes' }}</button>
          <button @click="deleteClip" class="delete-btn">Delete clip</button>
        </div>

        <ClipScript :text="clip.transcript" />

        <div class="draft-section">
          <button @click="generateDraft" :disabled="drafting" class="draft-btn">
            {{ drafting ? 'Fetching…' : '✦ Draft for IG / FB' }}
          </button>
          <div v-if="draft" class="draft-output">
            <div class="draft-header">
              <span class="field-label field-label--inline">Caption draft</span>
              <span class="char-count" :class="{ over: draft.char_count > draft.char_limit }">
                {{ draft.char_count }} / {{ draft.char_limit }}
              </span>
            </div>
            <textarea v-model="draft.caption" class="draft-textarea" rows="8" @input="updateCharCount" />
            <button @click="copyCaption" class="copy-btn">{{ copied ? 'Copied!' : 'Copy caption' }}</button>
          </div>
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
import type { DraftPost } from '@/stores/clips'
import { useTagStore } from '@/stores/tags'
import PlatformBadge from '@/components/PlatformBadge.vue'
import TagBadge from '@/components/TagBadge.vue'
import ClipScript from '@/components/ClipScript.vue'
import { webUrl } from '@/lib/webUrl'
import { extractAutoTags, wordCount } from '@/lib/autoTags'

const route     = useRoute()
const router    = useRouter()
const store     = useClipStore()
const tagStore  = useTagStore()

const id            = computed(() => route.params.id as string)
const clip          = computed(() => store.clips.find((c) => c.id === id.value))
const notFound      = ref(false)

// Set when the page is opened from a topic, to step through that topic's clips.
const topic      = computed(() => (typeof route.query.tag === 'string' ? route.query.tag : ''))
const topicClips = computed(() => store.clips.filter((c) => c.tags.includes(topic.value)))
const topicIndex = computed(() => topicClips.value.findIndex((c) => c.id === id.value))
const topicLink  = (i: number) => ({ path: `/clips/${topicClips.value[i]!.id}`, query: { ...route.query } })

// Opened from the graph, Back returns to the node that was selected there.
const fromGraph = computed(() => route.query.from === 'graph')
const backTo = computed(() =>
  fromGraph.value
    ? { path: '/graph', query: { node: topic.value ? `tag-${topic.value}` : `clip-${id.value}` } }
    : '/clips'
)
const lessonEl      = ref<HTMLTextAreaElement | null>(null)
const lesson        = ref('')
const editTags      = ref<string[]>([])
const newTag        = ref('')
const saving        = ref(false)
const currentStatus = ref<'unseen' | 'watched' | 'reviewed'>('unseen')
const draft         = ref<DraftPost | null>(null)
const drafting      = ref(false)
const copied        = ref(false)
const thumbnailInput = ref<HTMLInputElement | null>(null)
const uploadingCover = ref(false)
const coverError     = ref('')

// Tracks which tags were auto-generated vs manually added
const autoTagSet       = ref<Set<string>>(new Set())
// Tracks auto-tags the user explicitly dismissed (won't re-add them)
const dismissedAutoSet = ref<Set<string>>(new Set())

let autoTagTimer: ReturnType<typeof setTimeout> | null = null

function growLesson() {
  const el = lessonEl.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = el.scrollHeight + el.offsetHeight - el.clientHeight + 'px'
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

// Moving to another clip reuses this page, so the form is filled again each time.
async function load(clipId: string) {
  notFound.value = false
  draft.value = null
  copied.value = false
  newTag.value = ''
  autoTagSet.value = new Set()
  dismissedAutoSet.value = new Set()

  const found = await store.fetchClip(clipId)
  if (clipId !== id.value) return   // already moved on
  if (!found) { notFound.value = true; return }
  lesson.value        = found.lesson ?? ''
  editTags.value      = [...found.tags]
  currentStatus.value = found.status ?? 'unseen'
  await nextTick()
  growLesson()
  // Run once on mount in case lesson is already long
  applyAutoTags(lesson.value)
}

onMounted(async () => {
  if (topic.value) await store.fetchClips()
  await load(id.value)
})

watch(id, (next) => {
  if (next) load(next)
})

async function setStatus(s: 'unseen' | 'watched' | 'reviewed') {
  currentStatus.value = s
  await store.updateClip(id.value, { status: s })
}

async function uploadCover(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  coverError.value = ''
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    coverError.value = 'Choose a JPEG, PNG, or WebP image.'
    input.value = ''
    return
  }
  if (file.size > 4 * 1024 * 1024) {
    coverError.value = 'Image must be 4 MB or smaller.'
    input.value = ''
    return
  }

  uploadingCover.value = true
  try {
    await store.uploadThumbnail(id.value, file)
  } catch (error: any) {
    coverError.value = error?.response?.data?.error || 'Cover upload failed. Please try again.'
  } finally {
    uploadingCover.value = false
    input.value = ''
  }
}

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
  try {
    await store.updateClip(id.value, { lesson: lesson.value, tags: editTags.value })
    await tagStore.fetchTags()
  } finally {
    saving.value = false
  }
}

async function deleteClip() {
  if (!confirm('Delete this clip?')) return
  await store.deleteClip(id.value)
  router.push('/clips')
}

async function generateDraft() {
  drafting.value = true
  try {
    draft.value = await store.draftPost(id.value)
  } finally {
    drafting.value = false
  }
}

function updateCharCount() {
  if (!draft.value) return
  draft.value.char_count = draft.value.caption.length
}

async function copyCaption() {
  if (!draft.value) return
  await navigator.clipboard.writeText(draft.value.caption)
  copied.value = true
  setTimeout(() => { copied.value = false }, 2000)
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
.topic-nav { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 16px; font-size: 13px; color: #a0a0a0; }
.topic-nav a { color: #eee; background: #151515; border: 1px solid #262626; border-radius: 8px; padding: 6px 12px; text-decoration: none; }
.topic-nav a:hover { border-color: #555; }
.state-msg { color: #555; margin-top: 48px; text-align: center; }
.detail-layout { display: grid; grid-template-columns: 1fr 1.5fr; gap: 32px; margin-top: 24px; }
.thumbnail { width: 100%; border-radius: 8px; aspect-ratio: 16/9; object-fit: cover; }
.file-input { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }
.cover-btn { margin-top: 10px; border: 1px solid #444; border-radius: 6px; background: #1a1a1a; color: #ccc; padding: 7px 12px; font: inherit; font-size: 12px; cursor: pointer; }
.cover-btn:hover:not(:disabled) { border-color: #777; color: #fff; }
.cover-btn:disabled { opacity: 0.55; cursor: wait; }
.cover-error { margin: 7px 0 0; color: #ff7777; font-size: 12px; line-height: 1.4; }
.platform-badge-row { margin-top: 8px; display: block; }
.watch-link { display: inline-block; margin-top: 10px; color: #ff4444; font-size: 13px; text-decoration: none; }
.watch-link:hover { text-decoration: underline; }
.title { font-size: 18px; font-weight: 700; margin: 0 0 20px; line-height: 1.4; }
.ai-summary { background: #1a1a1a; border-radius: 6px; padding: 12px; margin-bottom: 16px; }
.summary-text { font-size: 13px; color: #bbb; line-height: 1.6; margin-top: 6px; }
.field-label { display: block; font-size: 11px; color: #888; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.05em; }
.field-label--inline { margin-bottom: 0; }
.field-input { width: 100%; background: #1a1a1a; border: 1px solid #333; color: #eee; border-radius: 6px; padding: 10px; font-size: 14px; font-family: inherit; resize: none; margin-bottom: 16px; box-sizing: border-box; transition: border-color 0.15s; overflow: hidden; }
.field-input:focus { outline: none; border-color: #555; }
.lesson-input { display: block; background: #151515; border-color: #262626; border-left: 3px solid #ff4444; border-radius: 0 8px 8px 0; padding: 12px 14px; line-height: 1.7; }
.lesson-input:focus { border-color: #555; border-left-color: #ff4444; }
.field-input::placeholder { color: #444; }
.tag-editor { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 16px; }
.tag-input { background: #1a1a1a; border: 1px solid #333; color: #eee; border-radius: 999px; padding: 2px 12px; font-size: 12px; font-family: inherit; transition: border-color 0.15s; }
.tag-input:focus { outline: none; border-color: #555; }
.status-row { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.status-btns { display: flex; gap: 6px; }
.status-btn {
  font-size: 12px;
  font-family: inherit;
  font-weight: 600;
  text-transform: capitalize;
  padding: 4px 14px;
  border-radius: 999px;
  border: 1px solid #333;
  background: #1a1a1a;
  color: #555;
  cursor: pointer;
  transition: all 0.15s;
  letter-spacing: 0.03em;
}
.status-btn:hover { border-color: #555; color: #aaa; }
.status-btn.unseen.active   { color: #aaa; border-color: #555; background: #252525; }
.status-btn.watched.active  { color: #4a9eff; border-color: rgba(74,158,255,0.4); background: rgba(74,158,255,0.1); }
.status-btn.reviewed.active { color: #4caf50; border-color: rgba(76,175,80,0.4); background: rgba(76,175,80,0.1); }

.actions { display: flex; gap: 12px; }
.save-btn { background: #ff4444; color: #fff; border: none; border-radius: 6px; padding: 10px 24px; cursor: pointer; font-size: 14px; font-weight: 600; transition: background 0.15s; }
.save-btn:hover:not(:disabled) { background: #e03333; }
.save-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.delete-btn { background: none; border: 1px solid #555; color: #999; border-radius: 6px; padding: 10px 24px; cursor: pointer; font-size: 14px; transition: border-color 0.15s, color 0.15s; }
.delete-btn:hover { border-color: #888; color: #ccc; }

.draft-section { margin-top: 24px; border-top: 1px solid #222; padding-top: 20px; }
.draft-btn {
  background: none;
  border: 1px solid #444;
  color: #ccc;
  border-radius: 6px;
  padding: 9px 20px;
  font-size: 13px;
  font-family: inherit;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;
}
.draft-btn:hover:not(:disabled) { border-color: #888; color: #fff; }
.draft-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.draft-output { margin-top: 14px; display: flex; flex-direction: column; gap: 8px; }
.draft-header { display: flex; justify-content: space-between; align-items: center; }
.char-count { font-size: 11px; color: #555; }
.char-count.over { color: #ff4444; }
.draft-textarea {
  width: 100%;
  background: #111;
  border: 1px solid #2a2a2a;
  color: #ddd;
  border-radius: 6px;
  padding: 10px;
  font-size: 13px;
  font-family: inherit;
  line-height: 1.6;
  resize: vertical;
  box-sizing: border-box;
  transition: border-color 0.15s;
}
.draft-textarea:focus { outline: none; border-color: #444; }
.copy-btn {
  align-self: flex-start;
  background: #1a1a1a;
  border: 1px solid #333;
  color: #aaa;
  border-radius: 6px;
  padding: 7px 18px;
  font-size: 13px;
  font-family: inherit;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;
}
.copy-btn:hover { border-color: #555; color: #eee; }

@media (max-width: 640px) {
  .detail-layout { grid-template-columns: 1fr; }
}
</style>

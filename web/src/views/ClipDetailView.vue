<template>
  <div class="detail-page" v-if="clip">
    <router-link to="/clips" class="back-link">← Back</router-link>
    <div class="detail-layout">
      <div class="media-side">
        <img v-if="clip.thumbnail_url" :src="clip.thumbnail_url" :alt="clip.title ?? ''" class="thumbnail" />
        <div v-else class="thumbnail-placeholder"><PlatformBadge :platform="clip.platform" /></div>
        <PlatformBadge :platform="clip.platform" />
        <a :href="clip.url" target="_blank" rel="noopener" class="watch-link">Watch original ↗</a>
      </div>
      <div class="notes-side">
        <h1 class="title">{{ clip.title || clip.url }}</h1>
        <label class="field-label">Lesson learned</label>
        <textarea v-model="lesson" class="field-input" rows="4" placeholder="What did you learn from this?" />
        <label class="field-label">Next step action</label>
        <textarea v-model="nextAction" class="field-input" rows="3" placeholder="What will you do with this?" />
        <label class="field-label">Tags</label>
        <div class="tag-editor">
          <TagBadge v-for="tag in editTags" :key="tag" :name="tag" :removable="true" @remove="removeTag" />
          <input v-model="newTag" @keydown.enter.prevent="addTag" placeholder="Add tag..." class="tag-input" />
        </div>
        <div class="actions">
          <button @click="save" :disabled="saving" class="save-btn">{{ saving ? 'Saving...' : 'Save notes' }}</button>
          <button @click="deleteClip" class="delete-btn">Delete clip</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useClipStore } from '@/stores/clips'
import PlatformBadge from '@/components/PlatformBadge.vue'
import TagBadge from '@/components/TagBadge.vue'

const route  = useRoute()
const router = useRouter()
const store  = useClipStore()

const id         = computed(() => route.params.id as string)
const clip       = computed(() => store.clips.find((c) => c.id === id.value))
const lesson     = ref('')
const nextAction = ref('')
const editTags   = ref<string[]>([])
const newTag     = ref('')
const saving     = ref(false)

onMounted(async () => {
  if (!store.clips.length) await store.fetchClips()
  if (clip.value) {
    lesson.value     = clip.value.lesson ?? ''
    nextAction.value = clip.value.next_action ?? ''
    editTags.value   = [...clip.value.tags]
  }
})

function addTag() {
  const t = newTag.value.trim().toLowerCase()
  if (t && !editTags.value.includes(t)) editTags.value.push(t)
  newTag.value = ''
}

function removeTag(name: string) {
  editTags.value = editTags.value.filter((t) => t !== name)
}

async function save() {
  saving.value = true
  await store.updateClip(id.value, { lesson: lesson.value, next_action: nextAction.value, tags: editTags.value })
  saving.value = false
}

async function deleteClip() {
  if (!confirm('Delete this clip?')) return
  await store.deleteClip(id.value)
  router.push('/clips')
}
</script>

<style scoped>
.detail-page { max-width: 960px; margin: 0 auto; padding: 24px; color: #eee; }
.back-link { color: #999; text-decoration: none; font-size: 13px; }
.detail-layout { display: grid; grid-template-columns: 1fr 1.5fr; gap: 32px; margin-top: 24px; }
.thumbnail { width: 100%; border-radius: 8px; }
.thumbnail-placeholder { aspect-ratio: 16/9; background: #1a1a1a; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
.watch-link { display: block; margin-top: 12px; color: #ff4444; font-size: 13px; }
.title { font-size: 20px; font-weight: 700; margin: 0 0 20px; }
.field-label { display: block; font-size: 12px; color: #888; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.05em; }
.field-input { width: 100%; background: #1a1a1a; border: 1px solid #333; color: #eee; border-radius: 6px; padding: 10px; font-size: 14px; resize: vertical; margin-bottom: 16px; box-sizing: border-box; }
.tag-editor { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 16px; }
.tag-input { background: #1a1a1a; border: 1px solid #333; color: #eee; border-radius: 999px; padding: 2px 12px; font-size: 12px; width: 120px; }
.actions { display: flex; gap: 12px; }
.save-btn { background: #ff4444; color: #fff; border: none; border-radius: 6px; padding: 10px 24px; cursor: pointer; font-size: 14px; }
.save-btn:disabled { opacity: 0.5; }
.delete-btn { background: none; border: 1px solid #555; color: #999; border-radius: 6px; padding: 10px 24px; cursor: pointer; font-size: 14px; }
</style>

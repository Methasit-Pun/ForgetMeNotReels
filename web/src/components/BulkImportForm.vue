<template>
  <form @submit.prevent="handleSubmit" class="import-form">
    <label class="form-label">Paste links</label>
    <textarea
      v-model="rawUrls"
      placeholder="https://youtube.com/watch?v=…&#10;https://instagram.com/reel/…&#10;One link per line — YouTube, Instagram, Facebook"
      rows="5"
      class="url-input"
    />
    <button type="submit" :disabled="loading || !rawUrls.trim()" class="submit-btn">
      {{ loading ? 'Saving...' : 'Save Clips' }}
    </button>
    <div v-if="result" class="result-summary">
      <span v-if="result.saved.length" class="saved-count">{{ result.saved.length }} saved</span>
      <span v-if="result.duplicates.length" class="dup-count">{{ result.duplicates.length }} already in library</span>
      <span v-if="result.failed.length" class="failed-count">{{ result.failed.length }} failed</span>

      <ul v-if="result.duplicates.length" class="dup-list">
        <li v-for="d in result.duplicates" :key="d.id">
          <router-link :to="`/clips/${d.id}`" class="dup-link">{{ d.title || d.url }}</router-link>
          <span class="dup-badge">already saved</span>
        </li>
      </ul>

      <ul v-if="result.failed.length" class="failed-list">
        <li v-for="f in result.failed" :key="f.url">{{ f.url }} — {{ f.reason }}</li>
      </ul>
    </div>
  </form>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useClipStore } from '@/stores/clips'
import type { BulkResult } from '@/stores/clips'

const store = useClipStore()
const router = useRouter()
const rawUrls = ref('')
const loading = ref(false)
const result = ref<BulkResult | null>(null)

async function handleSubmit() {
  const urls = rawUrls.value.split('\n').map((u) => u.trim()).filter(Boolean)
  if (!urls.length) return
  loading.value = true
  try {
    result.value = await store.bulkSave(urls)
    if (!result.value.failed.length) {
      rawUrls.value = ''
      const allClips = [...result.value.saved, ...result.value.duplicates]
      if (urls.length === 1 && allClips.length === 1) {
        router.push(`/clips/${allClips[0].id}`)
      }
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.import-form { display: flex; flex-direction: column; gap: 12px; }
.form-label { font-size: 12px; color: #888; text-transform: uppercase; letter-spacing: 0.05em; }
.url-input {
  background: #1a1a1a;
  border: 1px solid #333;
  color: #eee;
  border-radius: 6px;
  padding: 12px;
  font-size: 14px;
  font-family: inherit;
  resize: vertical;
  line-height: 1.5;
  transition: border-color 0.15s;
}
.url-input:focus { outline: none; border-color: #555; }
.url-input::placeholder { color: #555; }
.submit-btn {
  background: #ff4444;
  color: #fff;
  border: none;
  border-radius: 6px;
  padding: 10px 24px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  align-self: flex-start;
  transition: background 0.15s;
}
.submit-btn:hover:not(:disabled) { background: #e03333; }
.submit-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.result-summary { font-size: 13px; color: #aaa; display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.saved-count { color: #4caf50; }
.dup-count { color: #f5a623; }
.failed-count { color: #ff4444; }
.dup-list, .failed-list { width: 100%; margin: 4px 0 0; padding-left: 0; list-style: none; display: flex; flex-direction: column; gap: 4px; }
.dup-list li { display: flex; align-items: center; gap: 8px; font-size: 12px; }
.dup-link { color: #f5a623; text-decoration: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 280px; }
.dup-link:hover { text-decoration: underline; }
.dup-badge { font-size: 11px; color: #666; background: #222; border: 1px solid #333; border-radius: 4px; padding: 1px 6px; white-space: nowrap; }
.failed-list { color: #ff6666; font-size: 12px; padding-left: 16px; list-style: disc; }
</style>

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
      <span class="saved-count">{{ result.saved.length }} saved</span>
      <span v-if="result.failed.length" class="failed-count">{{ result.failed.length }} failed</span>
      <ul v-if="result.failed.length" class="failed-list">
        <li v-for="f in result.failed" :key="f.url">{{ f.url }} — {{ f.reason }}</li>
      </ul>
    </div>
  </form>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useClipStore } from '@/stores/clips'
import type { BulkResult } from '@/stores/clips'

const store = useClipStore()
const rawUrls = ref('')
const loading = ref(false)
const result = ref<BulkResult | null>(null)

async function handleSubmit() {
  const urls = rawUrls.value.split('\n').map((u) => u.trim()).filter(Boolean)
  if (!urls.length) return
  loading.value = true
  result.value = await store.bulkSave(urls)
  loading.value = false
  if (!result.value.failed.length) rawUrls.value = ''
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
.result-summary { font-size: 13px; color: #aaa; }
.saved-count { color: #4caf50; margin-right: 12px; }
.failed-count { color: #ff4444; }
.failed-list { margin: 8px 0 0; padding-left: 16px; color: #ff6666; font-size: 12px; }
</style>

<template>
  <div class="import-file">
    <label class="import-drop" :class="{ busy }">
      <input class="import-input" type="file" accept=".json,application/json" :disabled="busy" @change="onChange" />
      <span class="import-icon" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>
        </svg>
      </span>
      <span class="import-text">
        <span class="import-title">{{ busy ? 'Importing…' : 'Import clips' }}</span>
        <span class="import-hint">Covers, notes and scripts from a .json file</span>
      </span>
      <span class="import-btn">{{ busy ? 'Please wait' : 'Choose file' }}</span>
    </label>
    <p v-if="message" class="import-message" role="status">{{ message }}</p>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useClipStore, type ImportItem } from '@/stores/clips'
import { useTagStore } from '@/stores/tags'

const clipStore = useClipStore()
const tagStore = useTagStore()
const busy = ref(false)
const message = ref('')

async function readItems(file: File): Promise<ImportItem[] | null> {
  try {
    const items = JSON.parse(await file.text())?.clips
    const valid = Array.isArray(items) && items.length > 0 && items.every((i) => typeof i?.url === 'string')
    return valid ? items : null
  } catch {
    return null
  }
}

async function onChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  busy.value = true
  message.value = ''
  try {
    const items = await readItems(file)
    if (!items) {
      message.value = 'Could not read that file. It needs a "clips" list where every clip has a url.'
      return
    }
    const result = await clipStore.importClips(items)
    await tagStore.fetchTags()
    message.value = `${result.created} added, ${result.updated} updated, ${result.failed.length} failed`
    if (result.failed.length) message.value += `: ${result.failed[0].reason}`
  } catch {
    message.value = 'Import failed. Some clips may have been saved; it is safe to choose the file again.'
  } finally {
    busy.value = false
    input.value = ''
  }
}
</script>

<style scoped>
.import-file { margin: 0 0 16px; }
.import-drop {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  background: #171717;
  border: 1px dashed #3a3a3a;
  border-radius: 10px;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}
.import-drop:hover, .import-drop:focus-within { border-color: #ff4444; background: #1c1717; }
.import-drop.busy { cursor: progress; opacity: 0.7; }
/* The native input stays in the DOM for keyboard and screen-reader users, just not visible. */
.import-input { position: absolute; inset: 0; opacity: 0; cursor: inherit; width: 100%; height: 100%; }
.import-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 8px;
  background: rgba(255, 68, 68, 0.12);
  color: #ff4444;
}
.import-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.import-title { font-size: 14px; font-weight: 600; color: #eee; }
.import-hint { font-size: 12px; color: #777; }
.import-btn {
  flex-shrink: 0;
  padding: 8px 16px;
  border-radius: 8px;
  background: #ff4444;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  transition: background 0.15s;
}
.import-drop:hover .import-btn { background: #ff5c5c; }
.import-drop.busy .import-btn { background: #333; color: #999; }
.import-message { font-size: 13px; color: #bbb; margin: 8px 0 0; }

@media (max-width: 600px) {
  .import-drop { flex-wrap: wrap; }
  .import-btn { flex-basis: 100%; text-align: center; }
}
</style>

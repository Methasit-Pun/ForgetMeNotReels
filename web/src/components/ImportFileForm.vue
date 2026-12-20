<template>
  <div class="import-file">
    <label class="import-label">
      {{ busy ? 'Importing…' : 'Import clips with covers, notes and scripts (.json)' }}
      <input type="file" accept=".json,application/json" :disabled="busy" @change="onChange" />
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
.import-label { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; font-size: 13px; color: #999; }
.import-label input { font: inherit; color: #888; max-width: 100%; }
.import-message { font-size: 13px; color: #bbb; margin: 8px 0 0; }
</style>

<template>
  <div class="clips-page">
    <header class="page-header">
      <h1 class="brand">ForgetMeNotReels</h1>
      <button @click="authStore.logout()" class="logout-btn">Sign out</button>
    </header>
    <main class="page-content">
      <BulkImportForm class="import-section" />
      <FilterBar :tags="tagStore.tags" @filter="onFilter" class="filter-section" />
      <ClipGrid :clips="clipStore.clips" />
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useClipStore } from '@/stores/clips'
import { useTagStore } from '@/stores/tags'
import BulkImportForm from '@/components/BulkImportForm.vue'
import FilterBar from '@/components/FilterBar.vue'
import ClipGrid from '@/components/ClipGrid.vue'

const authStore = useAuthStore()
const clipStore = useClipStore()
const tagStore  = useTagStore()

onMounted(async () => {
  await Promise.all([clipStore.fetchClips(), tagStore.fetchTags()])
})

async function onFilter(params: Record<string, string>) {
  await clipStore.fetchClips(params)
}
</script>

<style scoped>
.clips-page { min-height: 100vh; background: #0d0d0d; color: #eee; }
.page-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; border-bottom: 1px solid #222; }
.brand { font-size: 18px; font-weight: 700; color: #ff4444; margin: 0; }
.logout-btn { background: none; border: 1px solid #333; color: #999; border-radius: 6px; padding: 6px 14px; cursor: pointer; font-size: 13px; }
.page-content { max-width: 1200px; margin: 0 auto; padding: 24px; display: flex; flex-direction: column; gap: 20px; }
</style>

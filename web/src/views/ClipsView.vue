<template>
  <div class="clips-page">
    <header class="page-header">
      <div class="header-brand">
        <img src="/logo.svg" alt="" width="24" height="23" />
        <span class="brand-name">ForgetMeNotReels</span>
      </div>
      <button @click="authStore.logout()" class="logout-btn">Sign out</button>
    </header>

    <main class="page-content">
      <BulkImportForm />
      <FilterBar :tags="tagStore.tags" />
      <div v-if="clipStore.loading && !clipStore.clips.length" class="loading-row">
        <span class="loading-dot" /><span class="loading-dot" /><span class="loading-dot" />
      </div>
      <ClipGrid v-else :clips="clipStore.clips" />
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useClipStore } from '@/stores/clips'
import { useTagStore } from '@/stores/tags'
import BulkImportForm from '@/components/BulkImportForm.vue'
import FilterBar from '@/components/FilterBar.vue'
import ClipGrid from '@/components/ClipGrid.vue'

const route = useRoute()
const authStore = useAuthStore()
const clipStore = useClipStore()
const tagStore  = useTagStore()

onMounted(async () => {
  await Promise.all([
    clipStore.fetchClips(route.query as Record<string, string | string[]>),
    tagStore.fetchTags(),
  ])
})

watch(() => route.query, (query) => {
  clipStore.fetchClips(query as Record<string, string | string[]>)
})
</script>

<style scoped>
.clips-page {
  min-height: 100vh;
  background: #0d0d0d;
  color: #eee;
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif;
  font-size: 14px;
  -webkit-font-smoothing: antialiased;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 24px;
  border-bottom: 1px solid #222;
  position: sticky;
  top: 0;
  background: #0d0d0d;
  z-index: 10;
}

.header-brand {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand-name {
  font-size: 16px;
  font-weight: 700;
  color: #ff4444;
  letter-spacing: -0.02em;
}

.logout-btn {
  background: none;
  border: 1px solid #333;
  color: #888;
  border-radius: 6px;
  padding: 6px 14px;
  font-size: 13px;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;
}
.logout-btn:hover { border-color: #555; color: #bbb; }

.page-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.loading-row {
  display: flex;
  gap: 6px;
  justify-content: center;
  padding: 60px 0;
}
.loading-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #444;
  animation: blink 1.2s ease-in-out infinite;
}
.loading-dot:nth-child(2) { animation-delay: 0.2s; }
.loading-dot:nth-child(3) { animation-delay: 0.4s; }
@keyframes blink {
  0%, 80%, 100% { opacity: 0.2; }
  40% { opacity: 1; }
}
</style>

<template>
  <span class="platform-badge" :class="`platform-${platform}`">{{ label }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ platform: 'youtube' | 'tiktok' | 'instagram' | 'facebook' | 'other' }>()

const label = computed(() => ({
  youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram', facebook: 'Facebook', other: 'Other'
}[props.platform]))
</script>

<style scoped>
.platform-badge {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
}
.platform-youtube   { background: #ff0000; color: #fff; }
.platform-instagram { background: #c13584; color: #fff; }
.platform-facebook  { background: #1877f2; color: #fff; }
.platform-tiktok    { background: #010101; color: #fff; }
.platform-other     { background: #444; color: #ccc; }
</style>

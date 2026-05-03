<template>
  <span class="tag-badge" :class="{ 'tag-badge--auto': auto }">
    <span v-if="auto" class="auto-dot" title="Auto-tagged from lesson">✦</span>
    {{ name }}
    <button v-if="removable" @click="$emit('remove', name)" class="tag-remove" aria-label="Remove tag">×</button>
  </span>
</template>

<script setup lang="ts">
defineProps<{ name: string; removable?: boolean; auto?: boolean }>()
defineEmits<{ remove: [name: string] }>()
</script>

<style scoped>
.tag-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 10px;
  border-radius: 999px;
  background: #2a2a2a;
  color: #ccc;
  font-size: 12px;
}
.tag-badge--auto {
  border: 1px solid #5a4a00;
  background: #1e1a00;
  color: #d4b84a;
}
.auto-dot {
  font-size: 8px;
  color: #d4b84a;
  line-height: 1;
}
.tag-remove {
  background: none;
  border: none;
  color: #999;
  cursor: pointer;
  padding: 0;
  line-height: 1;
  font-size: 14px;
}
.tag-badge--auto .tag-remove { color: #7a6a30; }
.tag-remove:hover { color: #ff4444; }
</style>

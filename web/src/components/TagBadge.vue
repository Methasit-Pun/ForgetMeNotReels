<template>
  <span class="tag-badge">
    {{ name }}
    <button v-if="removable" @click="$emit('remove', name)" class="tag-remove" aria-label="Remove tag">×</button>
  </span>
</template>

<script setup lang="ts">
defineProps<{ name: string; removable?: boolean }>()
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
.tag-remove {
  background: none;
  border: none;
  color: #999;
  cursor: pointer;
  padding: 0;
  line-height: 1;
  font-size: 14px;
}
.tag-remove:hover { color: #ff4444; }
</style>

<template>
  <div class="ask-bar">
    <textarea
      v-model="query"
      class="ask-input"
      placeholder="What are you looking for? e.g. internship guideline, marketing funnel..."
      rows="3"
      @keydown.enter.exact.prevent="submit"
    />
    <div class="ask-footer">
      <span class="ask-hint">Shift+Enter for new line</span>
      <button class="find-btn" :disabled="!query.trim()" @click="submit">Find</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

const emit = defineEmits<{ search: [query: string] }>()

const query = ref('')
let debounceTimer: ReturnType<typeof setTimeout> | null = null

watch(query, (val) => {
  if (debounceTimer) clearTimeout(debounceTimer)
  const trimmed = val.trim()
  debounceTimer = setTimeout(() => {
    emit('search', trimmed.length >= 2 ? trimmed : '')
  }, 300)
})

function submit() {
  if (debounceTimer) clearTimeout(debounceTimer)
  emit('search', query.value.trim())
}
</script>

<style scoped>
.ask-bar {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ask-input {
  width: 100%;
  background: #1a1a1a;
  border: 1px solid #333;
  color: #eee;
  border-radius: 6px;
  padding: 12px;
  font-size: 14px;
  font-family: inherit;
  resize: none;
  transition: border-color 0.15s;
  box-sizing: border-box;
  line-height: 1.5;
}
.ask-input:focus {
  outline: none;
  border-color: #ff4444;
}
.ask-input::placeholder {
  color: #555;
}

.ask-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.ask-hint {
  font-size: 12px;
  color: #555;
}

.find-btn {
  background: #ff4444;
  color: #fff;
  border: none;
  border-radius: 6px;
  padding: 10px 20px;
  font-size: 13px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s;
}
.find-btn:hover:not(:disabled) {
  background: #e03c3c;
}
.find-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>

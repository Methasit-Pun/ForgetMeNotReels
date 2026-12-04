<template>
  <section v-if="paragraphs.length" class="script">
    <h2 class="script-label">Script</h2>
    <p v-for="(paragraph, i) in paragraphs" :key="i">{{ paragraph }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ text?: string | null }>()

// Layout only: break a long script into readable paragraphs without changing the words.
// Thai has no full stops, so fall back to the last space in range.
const paragraphs = computed(() => {
  const out: string[] = []
  let rest = (props.text ?? '').trim()
  while (rest.length > 420) {
    const range = rest.slice(220, 420)
    const sentenceEnd = range.search(/[.!?]\s/)
    const space = range.lastIndexOf(' ')
    const cut = 220 + (sentenceEnd >= 0 ? sentenceEnd + 1 : space >= 0 ? space : range.length)
    out.push(rest.slice(0, cut).trim())
    rest = rest.slice(cut).trim()
  }
  if (rest) out.push(rest)
  return out
})
</script>

<style scoped>
.script { margin-top: 24px; border-top: 1px solid #222; padding-top: 20px; }
.script-label { font-size: 11px; font-weight: 400; color: #888; margin: 0 0 10px; text-transform: uppercase; letter-spacing: 0.05em; }
.script p { font-size: 15px; line-height: 1.85; color: #ccc; margin: 0 0 12px; overflow-wrap: anywhere; }
</style>

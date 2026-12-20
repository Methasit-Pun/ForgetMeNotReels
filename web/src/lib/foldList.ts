// A long list shows its first few entries until asked for the rest.
import { computed, ref } from 'vue'

export function useFoldedList<T>(items: () => T[], isPinned: (item: T) => boolean = () => false, limit = 10) {
  const expanded = ref(false)
  // Pinned entries (the selected ones) stay on screen while folded.
  const folded = computed(() => items().filter((item, i) => i < limit || isPinned(item)))
  const hiddenCount = computed(() => items().length - folded.value.length)
  const shown = computed(() => (expanded.value ? items() : folded.value))
  const toggleLabel = computed(() => {
    if (expanded.value) return items().length > limit ? 'Show less' : ''
    return hiddenCount.value ? `Show ${hiddenCount.value} more` : ''
  })
  const toggle = () => { expanded.value = !expanded.value }

  return { shown, expanded, toggle, toggleLabel }
}

import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/lib/axios'

export interface Tag { id: string; name: string }

export const useTagStore = defineStore('tags', () => {
  const tags = ref<Tag[]>([])

  async function fetchTags() {
    const { data } = await api.get<Tag[]>('/api/v1/tags')
    tags.value = data
  }

  async function deleteTag(id: string) {
    await api.delete(`/api/v1/tags/${id}`)
    tags.value = tags.value.filter((t) => t.id !== id)
  }

  return { tags, fetchTags, deleteTag }
})

import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/lib/axios'

export interface Clip {
  id: string
  url: string
  platform: 'youtube' | 'tiktok' | 'instagram' | 'facebook' | 'other'
  title: string | null
  thumbnail_url: string | null
  lesson: string | null
  next_action: string | null
  ai_summary: string | null
  tags: string[]
  created_at: string
  updated_at: string
}

export interface BulkResult {
  saved: Clip[]
  failed: { url: string; reason: string }[]
}

export const useClipStore = defineStore('clips', () => {
  const clips = ref<Clip[]>([])
  const loading = ref(false)

  async function fetchClips(filters: Record<string, string | string[]> = {}) {
    loading.value = true
    const { data } = await api.get<Clip[]>('/api/v1/clips', { params: filters })
    clips.value = data
    loading.value = false
  }

  async function fetchClip(id: string): Promise<Clip | null> {
    const existing = clips.value.find((c) => c.id === id)
    if (existing) return existing
    try {
      const { data } = await api.get<Clip>(`/api/v1/clips/${id}`)
      const idx = clips.value.findIndex((c) => c.id === id)
      if (idx === -1) clips.value.push(data)
      else clips.value[idx] = data
      return data
    } catch {
      return null
    }
  }

  async function bulkSave(urls: string[]): Promise<BulkResult> {
    const { data } = await api.post<BulkResult>('/api/v1/clips/bulk', { urls })
    clips.value = [...data.saved, ...clips.value]
    return data
  }

  async function updateClip(id: string, payload: Partial<Pick<Clip, 'lesson' | 'next_action' | 'tags'>>) {
    const { data } = await api.patch<Clip>(`/api/v1/clips/${id}`, payload)
    const idx = clips.value.findIndex((c) => c.id === id)
    if (idx !== -1) clips.value[idx] = data
    return data
  }

  async function deleteClip(id: string) {
    await api.delete(`/api/v1/clips/${id}`)
    clips.value = clips.value.filter((c) => c.id !== id)
  }

  return { clips, loading, fetchClips, fetchClip, bulkSave, updateClip, deleteClip }
})

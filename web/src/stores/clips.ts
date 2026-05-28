import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/lib/axios'
import { searchRelations } from '@/lib/searchRelations'

export interface Clip {
  id: string
  url: string
  platform: 'youtube' | 'tiktok' | 'instagram' | 'facebook' | 'other'
  title: string | null
  thumbnail_url: string | null
  lesson: string | null
  next_action: string | null
  ai_summary: string | null
  status: 'unseen' | 'watched' | 'reviewed'
  queued: boolean
  tags: string[]
  created_at: string
  updated_at: string
}

export interface DraftPost {
  caption: string
  thumbnail_url: string | null
  char_count: number
  char_limit: number
}

export interface BulkResult {
  saved: Clip[]
  duplicates: Clip[]
  failed: { url: string; reason: string }[]
}

export interface ClipsPage {
  clips: Clip[]
  meta: { total: number; page: number; per_page: number; pages: number }
}

export interface SearchResult {
  clip: Clip
  score: number
  matchedFields: ('tags' | 'lesson' | 'next_action' | 'title')[]
}

export const useClipStore = defineStore('clips', () => {
  const clips = ref<Clip[]>([])
  const loading = ref(false)
  const likedIds = ref<Set<string>>(
    new Set(JSON.parse(localStorage.getItem('fmnr-liked') ?? '[]'))
  )

  function isLiked(id: string) { return likedIds.value.has(id) }

  function toggleLike(id: string) {
    likedIds.value.has(id) ? likedIds.value.delete(id) : likedIds.value.add(id)
    likedIds.value = new Set(likedIds.value)
    localStorage.setItem('fmnr-liked', JSON.stringify([...likedIds.value]))
  }

  async function fetchClips(filters: Record<string, string | string[]> = {}) {
    loading.value = true
    try {
      const { data } = await api.get<ClipsPage>('/api/v1/clips', { params: filters })
      clips.value = data.clips
    } finally {
      loading.value = false
    }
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

  async function updateClip(id: string, payload: Partial<Pick<Clip, 'lesson' | 'next_action' | 'tags' | 'status' | 'queued'>>) {
    const { data } = await api.patch<Clip>(`/api/v1/clips/${id}`, payload)
    const idx = clips.value.findIndex((c) => c.id === id)
    if (idx !== -1) clips.value[idx] = data
    return data
  }

  async function toggleQueued(id: string) {
    const clip = clips.value.find((c) => c.id === id)
    if (!clip) return
    clips.value = clips.value.map((c) => c.id === id ? { ...c, queued: !c.queued } : c)
    await api.patch<Clip>(`/api/v1/clips/${id}`, { queued: !clip.queued })
  }

  async function deleteClip(id: string) {
    await api.delete(`/api/v1/clips/${id}`)
    clips.value = clips.value.filter((c) => c.id !== id)
  }

  async function draftPost(id: string): Promise<DraftPost> {
    const { data } = await api.post<DraftPost>(`/api/v1/clips/${id}/draft_post`)
    return data
  }

  function searchClips(query: string): SearchResult[] {
    const raw = query.trim().toLowerCase()
    if (!raw) return []

    const tokens = raw.split(/\s+/)
    const expanded = [...new Set(tokens.flatMap((t) => [t, ...(searchRelations[t] ?? [])]))]

    return clips.value
      .map((clip): SearchResult | null => {
        let score = 0
        const matchedFields: SearchResult['matchedFields'] = []

        const tagsText = clip.tags.map((t) => t.toLowerCase())
        const lessonText = (clip.lesson ?? '').toLowerCase()
        const nextText = (clip.next_action ?? '').toLowerCase()
        const titleText = (clip.title ?? '').toLowerCase()

        for (const token of expanded) {
          if (tagsText.some((tag) => tag.includes(token))) {
            score += 3
            if (!matchedFields.includes('tags')) matchedFields.push('tags')
          }
          if (lessonText.includes(token)) {
            score += 2
            if (!matchedFields.includes('lesson')) matchedFields.push('lesson')
          }
          if (nextText.includes(token)) {
            score += 2
            if (!matchedFields.includes('next_action')) matchedFields.push('next_action')
          }
          if (titleText.includes(token)) {
            score += 1
            if (!matchedFields.includes('title')) matchedFields.push('title')
          }
        }

        if (score === 0) return null
        return { clip, score, matchedFields }
      })
      .filter((r): r is SearchResult => r !== null)
      .sort((a, b) => b.score - a.score)
  }

  return { clips, loading, likedIds, isLiked, toggleLike, fetchClips, fetchClip, bulkSave, updateClip, toggleQueued, deleteClip, searchClips, draftPost }
})

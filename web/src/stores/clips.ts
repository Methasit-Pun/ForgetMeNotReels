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
  transcript?: string | null
  category?: string | null
  creator?: string | null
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

export interface ImportItem {
  url: string
  title?: string
  thumbnail_url?: string
  lesson?: string
  transcript?: string
  category?: string
  creator?: string
  tags?: string[]
}

export interface ImportResult {
  created: number
  updated: number
  failed: { url: string; reason: string }[]
}

export interface ClipsPage {
  clips: Clip[]
  meta: { total: number; page: number; per_page: number; pages: number }
}

export interface SearchResult {
  clip: Clip
  score: number
  matchedFields: ('tags' | 'lesson' | 'next_action' | 'title' | 'transcript')[]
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
      // The API returns at most 100 per page, so walk them all.
      const all: Clip[] = []
      let page = 1
      let pages = 1
      do {
        const { data } = await api.get<ClipsPage>('/api/v1/clips', { params: { ...filters, per_page: 100, page } })
        all.push(...data.clips)
        pages = data.meta.pages
        page += 1
      } while (page <= pages)
      clips.value = all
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

  async function importClips(items: ImportItem[]): Promise<ImportResult> {
    const total: ImportResult = { created: 0, updated: 0, failed: [] }
    for (let i = 0; i < items.length; i += 50) {
      const { data } = await api.post<ImportResult>('/api/v1/clips/import', { clips: items.slice(i, i + 50) })
      total.created += data.created
      total.updated += data.updated
      total.failed.push(...data.failed)
    }
    await fetchClips()
    return total
  }

  async function updateClip(id: string, payload: Partial<Pick<Clip, 'lesson' | 'next_action' | 'tags' | 'status' | 'queued'>>) {
    const { data } = await api.patch<Clip>(`/api/v1/clips/${id}`, payload)
    const idx = clips.value.findIndex((c) => c.id === id)
    if (idx !== -1) clips.value[idx] = data
    return data
  }

  async function uploadThumbnail(id: string, file: File) {
    const form = new FormData()
    form.append('thumbnail', file)
    const { data } = await api.post<Clip>(`/api/v1/clips/${id}/thumbnail`, form)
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
        const scriptText = (clip.transcript ?? '').toLowerCase()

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
          if (scriptText.includes(token)) {
            score += 1
            if (!matchedFields.includes('transcript')) matchedFields.push('transcript')
          }
        }

        if (score === 0) return null
        return { clip, score, matchedFields }
      })
      .filter((r): r is SearchResult => r !== null)
      .sort((a, b) => b.score - a.score)
  }

  return { clips, loading, likedIds, isLiked, toggleLike, fetchClips, fetchClip, bulkSave, importClips, updateClip, uploadThumbnail, toggleQueued, deleteClip, searchClips, draftPost }
})

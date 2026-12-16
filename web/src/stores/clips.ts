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
  transcript?: string | null   // left out of lists; the clip page loads it
  has_transcript?: boolean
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
  meta: { total: number; page: number; per_page: number; pages: number; has_more?: boolean }
}

export interface SearchResult {
  clip: Clip
  score: number
  matchedFields: ('tags' | 'lesson' | 'next_action' | 'title' | 'transcript')[]
}

const PAGE_SIZE = 20
type Filters = Record<string, string | string[]>

export const useClipStore = defineStore('clips', () => {
  const clips = ref<Clip[]>([])
  const loading = ref(false)
  const loadingMore = ref(false)
  const loadError = ref(false)
  const hasMore = ref(false)
  const total = ref(0)
  const page = ref(0)
  const complete = ref(false)   // true while `clips` holds the whole library, unfiltered
  let listToken = 0             // only the newest request may change the list
  let controller: AbortController | null = null
  let lastFilters: Filters = {}
  const likedIds = ref<Set<string>>(
    new Set(JSON.parse(localStorage.getItem('fmnr-liked') ?? '[]'))
  )

  function isLiked(id: string) { return likedIds.value.has(id) }

  function toggleLike(id: string) {
    likedIds.value.has(id) ? likedIds.value.delete(id) : likedIds.value.add(id)
    likedIds.value = new Set(likedIds.value)
    localStorage.setItem('fmnr-liked', JSON.stringify([...likedIds.value]))
  }

  // The page of clips on screen, 20 at a time.
  async function fetchFirstPage(filters: Filters = {}) {
    const token = ++listToken
    controller?.abort()   // a newer search makes the older one pointless
    controller = new AbortController()
    lastFilters = filters
    loading.value = true
    loadingMore.value = false
    loadError.value = false
    try {
      const { data } = await api.get<ClipsPage>('/api/v1/clips', {
        params: { ...filters, per_page: PAGE_SIZE, page: 1 },
        signal: controller.signal,
      })
      if (token !== listToken) return
      clips.value = data.clips
      total.value = data.meta.total
      page.value = 1
      hasMore.value = data.meta.has_more ?? data.meta.page < data.meta.pages
      complete.value = false
    } catch (error) {
      if (token === listToken) throw error
    } finally {
      if (token === listToken) loading.value = false
    }
  }

  async function loadMore() {
    if (!hasMore.value || loading.value || loadingMore.value) return
    const token = listToken
    const next = page.value + 1
    loadingMore.value = true
    loadError.value = false
    try {
      const { data } = await api.get<ClipsPage>('/api/v1/clips', {
        params: { ...lastFilters, per_page: PAGE_SIZE, page: next },
        signal: controller?.signal,
      })
      if (token !== listToken) return
      const have = new Set(clips.value.map((c) => c.id))
      clips.value = [...clips.value, ...data.clips.filter((c) => !have.has(c.id))]
      total.value = data.meta.total
      page.value = next
      hasMore.value = data.meta.has_more ?? next < data.meta.pages
    } catch {
      if (token === listToken) loadError.value = true
    } finally {
      if (token === listToken) loadingMore.value = false
    }
  }

  // Everything that matches, for the views that need the whole library (the graph and Ask).
  // `transcripts` adds each script, which Ask searches.
  async function fetchClips(filters: Filters = {}, options: { transcripts?: boolean } = {}) {
    const token = ++listToken
    controller?.abort()
    loading.value = true
    try {
      // The API returns at most 100 per page, so walk them all.
      const all: Clip[] = []
      let next = 1
      let pages = 1
      do {
        const { data } = await api.get<ClipsPage>('/api/v1/clips', {
          params: { ...filters, ...(options.transcripts ? { include: 'transcript' } : {}), per_page: 100, page: next },
        })
        all.push(...data.clips)
        pages = data.meta.pages
        next += 1
      } while (next <= pages)
      if (token !== listToken) return
      clips.value = all
      total.value = all.length
      hasMore.value = false
      complete.value = Object.keys(filters).length === 0
    } finally {
      if (token === listToken) loading.value = false
    }
  }

  async function ensureAll() {
    if (!complete.value) await fetchClips()
  }

  async function fetchClip(id: string): Promise<Clip | null> {
    const existing = clips.value.find((c) => c.id === id)
    // A list entry has no script yet, so it is not enough for the clip page.
    if (existing && existing.transcript !== undefined) return existing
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
    total.value += data.saved.length
    return data
  }

  async function importClips(items: ImportItem[]): Promise<ImportResult> {
    const result: ImportResult = { created: 0, updated: 0, failed: [] }
    for (let i = 0; i < items.length; i += 50) {
      const { data } = await api.post<ImportResult>('/api/v1/clips/import', { clips: items.slice(i, i + 50) })
      result.created += data.created
      result.updated += data.updated
      result.failed.push(...data.failed)
    }
    await fetchFirstPage(lastFilters)
    return result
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
    total.value = Math.max(0, total.value - 1)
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

  return { clips, loading, loadingMore, loadError, hasMore, total, complete, likedIds, isLiked, toggleLike, fetchFirstPage, loadMore, ensureAll, fetchClips, fetchClip, bulkSave, importClips, updateClip, uploadThumbnail, toggleQueued, deleteClip, searchClips, draftPost }
})

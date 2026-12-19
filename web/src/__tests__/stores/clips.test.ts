import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useClipStore } from '@/stores/clips'

const mockApi = vi.hoisted(() => ({ post: vi.fn(), get: vi.fn(), patch: vi.fn(), delete: vi.fn() }))
vi.mock('@/lib/axios', () => ({ default: mockApi }))

describe('clipStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('starts with empty clips', () => {
    const store = useClipStore()
    expect(store.clips).toEqual([])
  })

  it('bulkSave updates clips with saved results', async () => {
    const saved = [{ id: '1', url: 'https://youtu.be/abc', platform: 'youtube', title: 'Test', tags: [], lesson: null, next_action: null, ai_summary: null, thumbnail_url: null, status: 'unseen', queued: false, created_at: '', updated_at: '' }]
    mockApi.post.mockResolvedValue({ data: { saved, duplicates: [], failed: [] } })
    const store = useClipStore()
    const result = await store.bulkSave(['https://youtu.be/abc'])
    expect(store.clips).toHaveLength(1)
    expect(result.failed).toEqual([])
  })

  it('bulkSave surfaces failed URLs', async () => {
    mockApi.post.mockResolvedValue({ data: { saved: [], duplicates: [], failed: [{ url: 'bad', reason: 'invalid' }] } })
    const store = useClipStore()
    const result = await store.bulkSave(['bad'])
    expect(result.failed).toHaveLength(1)
    expect(result.failed[0].reason).toBe('invalid')
  })

  it('fetchClips populates clips', async () => {
    const clips = [{ id: '1', url: 'https://youtu.be/abc', platform: 'youtube', title: 'Test', tags: [], lesson: null, next_action: null, ai_summary: null, thumbnail_url: null, status: 'unseen', queued: false, created_at: '', updated_at: '' }]
    mockApi.get.mockResolvedValue({ data: { clips, meta: { total: 1, page: 1, per_page: 20, pages: 1 } } })
    const store = useClipStore()
    await store.fetchClips()
    expect(store.clips).toEqual(clips)
  })

  it('deleteClip removes clip from state', async () => {
    mockApi.delete.mockResolvedValue({})
    const store = useClipStore()
    store.clips = [{ id: '1', url: 'u', platform: 'youtube', title: 't', tags: [], lesson: null, next_action: null, ai_summary: null, thumbnail_url: null, status: 'unseen', queued: false, created_at: '', updated_at: '' }]
    await store.deleteClip('1')
    expect(store.clips).toHaveLength(0)
  })

  it('uploadThumbnail sends multipart data and refreshes the clip in state', async () => {
    const store = useClipStore()
    const original = { id: '1', url: 'u', platform: 'youtube' as const, title: 't', tags: [], lesson: null, next_action: null, ai_summary: null, thumbnail_url: null, status: 'unseen' as const, queued: false, created_at: '', updated_at: '' }
    const updated = { ...original, thumbnail_url: 'https://images.example.com/cover' }
    store.clips = [original]
    mockApi.post.mockResolvedValue({ data: updated })
    const file = new File(['image'], 'cover.jpg', { type: 'image/jpeg' })

    await store.uploadThumbnail('1', file)

    expect(mockApi.post).toHaveBeenCalledWith('/api/v1/clips/1/thumbnail', expect.any(FormData))
    expect(store.clips[0]!.thumbnail_url).toBe(updated.thumbnail_url)
  })
})

describe('clipStore.searchClips', () => {
  function makeClip(overrides: Partial<{ id: string; title: string; lesson: string; next_action: string; tags: string[] }> = {}) {
    return {
      id: overrides.id ?? '1',
      url: 'https://youtu.be/test',
      platform: 'youtube' as const,
      title: overrides.title ?? null,
      thumbnail_url: null,
      lesson: overrides.lesson ?? null,
      next_action: overrides.next_action ?? null,
      ai_summary: null,
      status: 'unseen' as const,
      queued: false,
      tags: overrides.tags ?? [],
      created_at: '',
      updated_at: '',
    }
  }

  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('returns empty array for empty query', () => {
    const store = useClipStore()
    store.clips = [makeClip({ title: 'career tips' })]
    expect(store.searchClips('')).toEqual([])
    expect(store.searchClips('   ')).toEqual([])
  })

  it('returns empty array when no clips are loaded', () => {
    const store = useClipStore()
    expect(store.searchClips('internship')).toEqual([])
  })

  it('returns empty array when no clips match the query', () => {
    const store = useClipStore()
    store.clips = [makeClip({ title: 'cooking pasta', lesson: 'add salt' })]
    expect(store.searchClips('internship')).toHaveLength(0)
  })

  it('matches clip by title containing the query word', () => {
    const store = useClipStore()
    store.clips = [makeClip({ title: 'internship guide for beginners' })]
    const results = store.searchClips('internship')
    expect(results).toHaveLength(1)
    expect(results[0].matchedFields).toContain('title')
  })

  it('expands "internship" and matches clip with "career" in lesson', () => {
    const store = useClipStore()
    store.clips = [makeClip({ lesson: 'this video covers career development for fresh grads' })]
    const results = store.searchClips('internship')
    expect(results).toHaveLength(1)
    expect(results[0].matchedFields).toContain('lesson')
  })

  it('expands "internship" and matches clip tagged "job"', () => {
    const store = useClipStore()
    store.clips = [makeClip({ tags: ['job', 'tips'] })]
    const results = store.searchClips('internship')
    expect(results).toHaveLength(1)
    expect(results[0].matchedFields).toContain('tags')
  })

  it('scores tag match (3pts) higher than lesson match (2pts)', () => {
    const store = useClipStore()
    const tagClip  = makeClip({ id: 'tag',  tags: ['career'] })
    const textClip = makeClip({ id: 'text', lesson: 'career development tips' })
    store.clips = [textClip, tagClip]
    const results = store.searchClips('internship')
    expect(results[0].clip.id).toBe('tag')
    expect(results[0].score).toBeGreaterThan(results[1].score)
  })

  it('includes all fields that contributed to the match in matchedFields', () => {
    const store = useClipStore()
    store.clips = [makeClip({ title: 'career advice', lesson: 'great for job seekers', tags: ['resume'] })]
    const results = store.searchClips('internship')
    expect(results[0].matchedFields).toContain('title')
    expect(results[0].matchedFields).toContain('lesson')
    expect(results[0].matchedFields).toContain('tags')
  })

  it('does not score the same field twice for the same token', () => {
    const store = useClipStore()
    // "career" appears twice in lesson — should still only score 2pts for lesson
    store.clips = [makeClip({ lesson: 'career and career paths' })]
    const results = store.searchClips('internship')
    // "internship" expands to include "career", lesson match = 2pts
    // score should be exactly 2, not 4
    expect(results[0].score).toBe(2)
  })

  it('matches case-insensitively', () => {
    const store = useClipStore()
    store.clips = [makeClip({ title: 'CAREER ADVICE', tags: ['JOB'] })]
    const results = store.searchClips('internship')
    expect(results).toHaveLength(1)
  })

  it('returns results sorted by score descending', () => {
    const store = useClipStore()
    store.clips = [
      makeClip({ id: 'low',  title: 'job posting' }),
      makeClip({ id: 'high', tags: ['career'], lesson: 'resume tips for job seekers' }),
    ]
    const results = store.searchClips('internship')
    expect(results[0].score).toBeGreaterThanOrEqual(results[1].score)
  })
})

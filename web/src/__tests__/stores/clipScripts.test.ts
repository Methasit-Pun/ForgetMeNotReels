import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useClipStore, type Clip } from '@/stores/clips'

const mockApi = vi.hoisted(() => ({ post: vi.fn(), get: vi.fn(), patch: vi.fn(), delete: vi.fn() }))
vi.mock('@/lib/axios', () => ({ default: mockApi }))

function makeClip(id: string, extra: Partial<Clip> = {}): Clip {
  return {
    id, url: `https://youtu.be/${id}`, platform: 'youtube', title: null, thumbnail_url: null,
    lesson: null, next_action: null, ai_summary: null, status: 'unseen', queued: false,
    tags: [], created_at: '', updated_at: '', ...extra,
  }
}

const page = (clips: Clip[], n: number, pages: number) =>
  ({ data: { clips, meta: { total: pages, page: n, per_page: 100, pages } } })

describe('clip scripts in the store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
  })

  it('fetchClips loads every page, keeping the filters', async () => {
    mockApi.get
      .mockResolvedValueOnce(page([makeClip('a')], 1, 2))
      .mockResolvedValueOnce(page([makeClip('b')], 2, 2))
    const store = useClipStore()
    await store.fetchClips({ tag: 'design' })
    expect(store.clips.map((c) => c.id)).toEqual(['a', 'b'])
    expect(mockApi.get).toHaveBeenLastCalledWith('/api/v1/clips', { params: { tag: 'design', per_page: 100, page: 2 } })
  })

  it('searchClips finds words that appear only in the script', () => {
    const store = useClipStore()
    store.clips = [makeClip('a', { transcript: 'confirm the yes in writing' }), makeClip('b')]
    const results = store.searchClips('writing')
    expect(results.map((r) => r.clip.id)).toEqual(['a'])
    expect(results[0].matchedFields).toEqual(['transcript'])
  })

  it('importClips sends batches of 50, totals the results and reloads', async () => {
    mockApi.post
      .mockResolvedValueOnce({ data: { created: 50, updated: 0, failed: [] } })
      .mockResolvedValueOnce({ data: { created: 8, updated: 1, failed: [{ url: 'x', reason: 'Invalid URL' }] } })
    mockApi.get.mockResolvedValue(page([makeClip('a')], 1, 1))
    const items = Array.from({ length: 60 }, (_, i) => ({ url: `https://youtu.be/${i}` }))
    const store = useClipStore()
    const result = await store.importClips(items)
    expect(mockApi.post.mock.calls.map((c) => [c[0], c[1].clips.length])).toEqual([
      ['/api/v1/clips/import', 50],
      ['/api/v1/clips/import', 10],
    ])
    expect(result).toEqual({ created: 58, updated: 1, failed: [{ url: 'x', reason: 'Invalid URL' }] })
    expect(store.clips).toHaveLength(1)
  })
})

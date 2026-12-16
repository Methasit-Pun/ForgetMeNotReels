import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useClipStore, type Clip } from '@/stores/clips'

const mockApi = vi.hoisted(() => ({ post: vi.fn(), get: vi.fn(), patch: vi.fn(), delete: vi.fn() }))
vi.mock('@/lib/axios', () => ({ default: mockApi }))

const makeClip = (id: string, extra: Partial<Clip> = {}): Clip => ({
  id, url: `https://youtu.be/${id}`, platform: 'youtube', title: null, thumbnail_url: null,
  lesson: null, next_action: null, ai_summary: null, status: 'unseen', queued: false,
  tags: [], created_at: '', updated_at: '', ...extra,
})

const page = (ids: string[], n: number, total: number, hasMore: boolean) => ({
  data: { clips: ids.map((id) => makeClip(id)), meta: { total, page: n, per_page: 20, pages: Math.ceil(total / 20), has_more: hasMore } },
})

describe('clip paging', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
  })

  it('loads 20 clips first, with the filters', async () => {
    mockApi.get.mockResolvedValue(page(['a', 'b'], 1, 45, true))
    const store = useClipStore()
    await store.fetchFirstPage({ tag: 'design', q: 'x' })

    expect(mockApi.get).toHaveBeenCalledTimes(1)
    expect(mockApi.get.mock.calls[0]![1].params).toEqual({ tag: 'design', q: 'x', per_page: 20, page: 1 })
    expect(store.clips.map((c) => c.id)).toEqual(['a', 'b'])
    expect(store.total).toBe(45)
    expect(store.hasMore).toBe(true)
    expect(store.complete).toBe(false)
  })

  it('loads the next page with the same filters and appends it', async () => {
    mockApi.get.mockResolvedValueOnce(page(['a'], 1, 3, true)).mockResolvedValueOnce(page(['b', 'c'], 2, 3, false))
    const store = useClipStore()
    await store.fetchFirstPage({ platform: 'tiktok' })
    await store.loadMore()

    expect(mockApi.get.mock.calls[1]![1].params).toEqual({ platform: 'tiktok', per_page: 20, page: 2 })
    expect(store.clips.map((c) => c.id)).toEqual(['a', 'b', 'c'])
    expect(store.hasMore).toBe(false)
  })

  it('does nothing when there is no more, or a page is already loading', async () => {
    mockApi.get.mockResolvedValue(page(['a'], 1, 1, false))
    const store = useClipStore()
    await store.fetchFirstPage()
    await store.loadMore()
    expect(mockApi.get).toHaveBeenCalledTimes(1)

    mockApi.get.mockResolvedValueOnce(page(['a'], 1, 40, true))
    await store.fetchFirstPage()
    let release!: (value: unknown) => void
    mockApi.get.mockReturnValueOnce(new Promise((resolve) => { release = resolve }))
    const first = store.loadMore()
    await store.loadMore()   // a second request while the first is out
    expect(mockApi.get).toHaveBeenCalledTimes(3)
    release(page(['b'], 2, 40, false))
    await first
  })

  it('does not repeat a clip that moved between pages', async () => {
    mockApi.get.mockResolvedValueOnce(page(['a', 'b'], 1, 4, true)).mockResolvedValueOnce(page(['b', 'c'], 2, 4, false))
    const store = useClipStore()
    await store.fetchFirstPage()
    await store.loadMore()
    expect(store.clips.map((c) => c.id)).toEqual(['a', 'b', 'c'])
  })

  it('ignores a slow answer to an older search', async () => {
    let releaseOld!: (value: unknown) => void
    mockApi.get.mockReturnValueOnce(new Promise((resolve) => { releaseOld = resolve }))
    mockApi.get.mockResolvedValueOnce(page(['new'], 1, 1, false))
    const store = useClipStore()
    const old = store.fetchFirstPage({ q: 'old' })
    await store.fetchFirstPage({ q: 'new' })
    releaseOld(page(['old'], 1, 1, false))
    await old
    expect(store.clips.map((c) => c.id)).toEqual(['new'])
    expect(store.loading).toBe(false)
  })

  it('keeps what is on screen and offers a retry when a page fails', async () => {
    mockApi.get.mockResolvedValueOnce(page(['a'], 1, 40, true)).mockRejectedValueOnce(new Error('offline'))
    const store = useClipStore()
    await store.fetchFirstPage()
    await store.loadMore()
    expect(store.clips.map((c) => c.id)).toEqual(['a'])
    expect(store.loadError).toBe(true)
    expect(store.loadingMore).toBe(false)
    expect(store.hasMore).toBe(true)
  })

  it('fetches the whole library only once for the graph', async () => {
    mockApi.get.mockResolvedValue({ data: { clips: [makeClip('a')], meta: { total: 1, page: 1, per_page: 100, pages: 1 } } })
    const store = useClipStore()
    await store.ensureAll()
    await store.ensureAll()
    expect(mockApi.get).toHaveBeenCalledTimes(1)
    expect(store.complete).toBe(true)

    mockApi.get.mockResolvedValue(page(['a'], 1, 1, false))
    await store.fetchFirstPage()   // back on the paged list: the graph must load again
    expect(store.complete).toBe(false)
  })

  it('asks for scripts only when searching the whole library', async () => {
    mockApi.get.mockResolvedValue({ data: { clips: [], meta: { total: 0, page: 1, per_page: 100, pages: 1 } } })
    const store = useClipStore()
    await store.fetchClips({}, { transcripts: true })
    expect(mockApi.get.mock.calls[0]![1].params).toMatchObject({ include: 'transcript', per_page: 100 })
  })

  it('fetches a clip again when only its list entry is known, to get the script', async () => {
    const store = useClipStore()
    store.clips = [makeClip('a', { has_transcript: true })]
    mockApi.get.mockResolvedValue({ data: makeClip('a', { transcript: 'the script' }) })
    const clip = await store.fetchClip('a')
    expect(clip?.transcript).toBe('the script')
    expect(store.clips).toHaveLength(1)
    expect(store.clips[0]!.transcript).toBe('the script')

    await store.fetchClip('a')   // now complete: no second request
    expect(mockApi.get).toHaveBeenCalledTimes(1)
  })
})

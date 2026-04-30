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
    const saved = [{ id: '1', url: 'https://youtu.be/abc', platform: 'youtube', title: 'Test', tags: [], lesson: null, next_action: null, ai_summary: null, thumbnail_url: null, created_at: '', updated_at: '' }]
    mockApi.post.mockResolvedValue({ data: { saved, failed: [] } })
    const store = useClipStore()
    const result = await store.bulkSave(['https://youtu.be/abc'])
    expect(store.clips).toHaveLength(1)
    expect(result.failed).toEqual([])
  })

  it('bulkSave surfaces failed URLs', async () => {
    mockApi.post.mockResolvedValue({ data: { saved: [], failed: [{ url: 'bad', reason: 'invalid' }] } })
    const store = useClipStore()
    const result = await store.bulkSave(['bad'])
    expect(result.failed).toHaveLength(1)
    expect(result.failed[0].reason).toBe('invalid')
  })

  it('fetchClips populates clips', async () => {
    const clips = [{ id: '1', url: 'https://youtu.be/abc', platform: 'youtube', title: 'Test', tags: [], lesson: null, next_action: null, ai_summary: null, thumbnail_url: null, created_at: '', updated_at: '' }]
    mockApi.get.mockResolvedValue({ data: clips })
    const store = useClipStore()
    await store.fetchClips()
    expect(store.clips).toEqual(clips)
  })

  it('deleteClip removes clip from state', async () => {
    mockApi.delete.mockResolvedValue({})
    const store = useClipStore()
    store.clips = [{ id: '1', url: 'u', platform: 'youtube', title: 't', tags: [], lesson: null, next_action: null, ai_summary: null, thumbnail_url: null, created_at: '', updated_at: '' }]
    await store.deleteClip('1')
    expect(store.clips).toHaveLength(0)
  })
})

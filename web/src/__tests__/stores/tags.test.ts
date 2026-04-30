import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useTagStore } from '@/stores/tags'

const mockApi = vi.hoisted(() => ({ get: vi.fn(), delete: vi.fn() }))
vi.mock('@/lib/axios', () => ({ default: mockApi }))

describe('tagStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('fetchTags populates tags', async () => {
    mockApi.get.mockResolvedValue({ data: [{ id: '1', name: 'focus' }] })
    const store = useTagStore()
    await store.fetchTags()
    expect(store.tags).toEqual([{ id: '1', name: 'focus' }])
  })

  it('deleteTag removes tag from state', async () => {
    mockApi.delete.mockResolvedValue({})
    const store = useTagStore()
    store.tags = [{ id: '1', name: 'focus' }, { id: '2', name: 'work' }]
    await store.deleteTag('1')
    expect(store.tags).toEqual([{ id: '2', name: 'work' }])
  })
})

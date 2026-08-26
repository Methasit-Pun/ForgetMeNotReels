import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import { createRouter, createWebHistory } from 'vue-router'
import GraphView from '@/views/GraphView.vue'

// Mock 3d-force-graph — jsdom has no WebGL
vi.mock('3d-force-graph', () => ({
  default: vi.fn(function () {
    return {
      graphData: vi.fn().mockReturnThis(),
      backgroundColor: vi.fn().mockReturnThis(),
      nodeId: vi.fn().mockReturnThis(),
      nodeLabel: vi.fn().mockReturnThis(),
      nodeColor: vi.fn().mockReturnThis(),
      nodeVal: vi.fn().mockReturnThis(),
      nodeThreeObject: vi.fn().mockReturnThis(),
      nodeThreeObjectExtend: vi.fn().mockReturnThis(),
      linkColor: vi.fn().mockReturnThis(),
      onNodeClick: vi.fn().mockReturnThis(),
      onNodeHover: vi.fn().mockReturnThis(),
      width: vi.fn().mockReturnThis(),
      height: vi.fn().mockReturnThis(),
    }
  })
}))

// Mock three-spritetext
vi.mock('three-spritetext', () => ({ default: vi.fn().mockImplementation(() => ({ color: '', textHeight: 0 })) }))

// Mock AppHeader to avoid router-link issues in tests
vi.mock('@/components/AppHeader.vue', () => ({ default: { template: '<div />' } }))

const mockApi = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() }))
vi.mock('@/lib/axios', () => ({ default: mockApi }))

function makeRouter() {
  return createRouter({ history: createWebHistory(), routes: [{ path: '/:p(.*)', component: { template: '<div/>' } }] })
}

describe('GraphView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('shows loading state while clips are being fetched', async () => {
    mockApi.get.mockReturnValue(new Promise(() => {})) // never resolves
    const wrapper = mount(GraphView, { global: { plugins: [makeRouter()] } })
    expect(wrapper.find('.graph-loading').exists()).toBe(true)
  })

  it('shows empty state when clips array is empty after load', async () => {
    mockApi.get.mockResolvedValue({ data: { clips: [], meta: { total: 0, page: 1, per_page: 20, pages: 0 } } })
    const wrapper = mount(GraphView, { global: { plugins: [makeRouter()] } })
    await new Promise(r => setTimeout(r, 0)) // flush microtasks
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.graph-empty').exists()).toBe(true)
  })

  it('renders graph canvas when clips are present', async () => {
    mockApi.get.mockResolvedValue({ data: { clips: [
      { id: '1', url: 'https://youtu.be/a', platform: 'youtube', title: 'A', tags: ['vue'], lesson: null, next_action: null, ai_summary: null, thumbnail_url: null, status: 'unseen', queued: false, created_at: '', updated_at: '' }
    ], meta: { total: 1, page: 1, per_page: 20, pages: 1 } } })
    const wrapper = mount(GraphView, { global: { plugins: [makeRouter()] } })
    await new Promise(r => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.graph-3d').exists()).toBe(true)
  })
})

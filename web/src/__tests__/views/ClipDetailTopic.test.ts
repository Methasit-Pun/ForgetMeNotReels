import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { config, mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import { createRouter, createMemoryHistory, type Router } from 'vue-router'
import ClipDetailView from '@/views/ClipDetailView.vue'

const mockApi = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() }))
vi.mock('@/lib/axios', () => ({ default: mockApi }))

const clip = (id: string, tags: string[]) => ({
  id, url: `https://example.com/${id}`, platform: 'facebook', title: `Title ${id}`, tags,
  lesson: `Lesson ${id}`, transcript: `Script ${id}`, next_action: null, ai_summary: null,
  thumbnail_url: null, status: 'unseen', queued: false, created_at: '', updated_at: '',
})
const CLIPS = [clip('1', ['design']), clip('2', ['money']), clip('3', ['design'])]

let wrapper: VueWrapper
let router: Router

async function open(path: string) {
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/clips/:id', component: ClipDetailView },
      { path: '/:rest(.*)*', component: { template: '<div />' } },
    ],
  })
  router.push(path)
  await router.isReady()
  wrapper = mount({ template: '<router-view />' }, { global: { plugins: [router] } })
  await flushPromises()
}

const title = () => wrapper.find('h1').text()

describe('reading the scripts of a topic', () => {
  beforeEach(() => {
    // The shared setup installs one store for the whole file; each test needs its own.
    const pinia = createPinia()
    setActivePinia(pinia)
    config.global.plugins = [pinia]
    vi.clearAllMocks()
    mockApi.get.mockImplementation(async (url: string) =>
      url === '/api/v1/clips'
        ? { data: { clips: CLIPS, meta: { total: 3, page: 1, per_page: 100, pages: 1 } } }
        : { data: CLIPS.find((c) => url.endsWith(`/${c.id}`)) })
  })

  afterEach(() => wrapper?.unmount())

  it('steps through only the clips of that topic', async () => {
    await open('/clips/1?tag=design')
    expect(wrapper.find('.topic-nav').text()).toContain('#design · 1 of 2')
    expect(wrapper.find('.topic-prev').exists()).toBe(false)

    await wrapper.find('.topic-next').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe('/clips/3?tag=design')
    expect(title()).toBe('Title 3')
    expect(wrapper.text()).toContain('Script 3')
    expect((wrapper.find('textarea').element as HTMLTextAreaElement).value).toBe('Lesson 3')
    expect(wrapper.find('.topic-nav').text()).toContain('2 of 2')
    expect(wrapper.find('.topic-next').exists()).toBe(false)
  })

  const back = () => wrapper.find('.back-link')

  it('goes back to the graph, on the topic being read, from any of its clips', async () => {
    await open('/clips/1?tag=design&from=graph')
    expect(back().attributes('href')).toBe('/graph?node=tag-design')

    await wrapper.find('.topic-next').trigger('click')
    await flushPromises()
    expect(back().text()).toBe('← Back to graph')
    expect(back().attributes('href')).toBe('/graph?node=tag-design')
  })

  it('goes back to the graph, on the clip, when its script was opened from there', async () => {
    await open('/clips/1?from=graph')
    expect(back().attributes('href')).toBe('/graph?node=clip-1')
  })

  it('goes back to the clip list otherwise', async () => {
    await open('/clips/1')
    expect(back().text()).toBe('← Back')
    expect(back().attributes('href')).toBe('/clips')
  })

  it('has a compact lesson box and no next step action', async () => {
    await open('/clips/1')
    const boxes = wrapper.findAll('textarea')
    expect(boxes).toHaveLength(1)
    expect(boxes[0]!.attributes()).toMatchObject({ id: 'lesson', rows: '2' })
    expect(wrapper.find('label[for="lesson"]').text()).toBe('Lesson learned')
    expect(wrapper.text()).not.toContain('Next step action')
  })

  it('saves notes without touching a next action saved earlier', async () => {
    mockApi.patch.mockResolvedValue({ data: CLIPS[0] })
    await open('/clips/1')
    await wrapper.find('#lesson').setValue('Shorter lesson')
    await wrapper.find('.save-btn').trigger('click')
    await flushPromises()

    expect(mockApi.patch.mock.calls[0]![1]).toEqual({ lesson: 'Shorter lesson', tags: ['design'] })
  })

  it('has no topic navigation when a clip is opened on its own', async () => {
    await open('/clips/1')
    expect(title()).toBe('Title 1')
    expect(wrapper.find('.topic-nav').exists()).toBe(false)
  })
})

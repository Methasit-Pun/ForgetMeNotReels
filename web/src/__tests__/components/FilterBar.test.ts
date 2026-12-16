import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import FilterBar from '@/components/FilterBar.vue'
import type { Tag } from '@/stores/tags'

const tags: Tag[] = [
  { id: '1', name: 'vue' },
  { id: '2', name: 'react' },
  { id: '3', name: 'testing' }
]

function makeRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }]
  })
}

describe('FilterBar', () => {
  it('renders search input and platform select', () => {
    const wrapper = mount(FilterBar, { props: { tags: [] }, global: { plugins: [makeRouter()] } })
    expect(wrapper.find('input[type="search"]').exists()).toBe(true)
    expect(wrapper.find('select').exists()).toBe(true)
  })

  it('renders a button for each tag', () => {
    const wrapper = mount(FilterBar, { props: { tags }, global: { plugins: [makeRouter()] } })
    const buttons = wrapper.findAll('.tag-btn')
    expect(buttons).toHaveLength(3)
    expect(buttons[0].text()).toBe('vue')
    expect(buttons[1].text()).toBe('react')
  })

  it('pushes q to route query when typing in search', async () => {
    const router = makeRouter()
    const wrapper = mount(FilterBar, { props: { tags: [] }, global: { plugins: [router] } })
    await router.isReady()
    vi.useFakeTimers()
    await wrapper.find('input[type="search"]').setValue('hello')
    expect(router.currentRoute.value.query.q).toBeUndefined()   // still typing
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()
    vi.useRealTimers()
    expect(router.currentRoute.value.query.q).toBe('hello')
  })

  it('searches once after a burst of typing', async () => {
    const router = makeRouter()
    const push = vi.spyOn(router, 'push')
    const wrapper = mount(FilterBar, { props: { tags: [] }, global: { plugins: [router] } })
    await router.isReady()
    vi.useFakeTimers()
    for (const text of ['h', 'he', 'hel']) await wrapper.find('input[type="search"]').setValue(text)
    await vi.advanceTimersByTimeAsync(400)
    vi.useRealTimers()
    expect(push).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith({ query: { q: 'hel' } })
  })

  it('pushes platform to route query on select change', async () => {
    const router = makeRouter()
    const wrapper = mount(FilterBar, { props: { tags: [] }, global: { plugins: [router] } })
    await router.isReady()
    await wrapper.find('select').setValue('youtube')
    await flushPromises()
    expect(router.currentRoute.value.query.platform).toBe('youtube')
  })

  it('activates a tag button on click and pushes tag to route', async () => {
    const router = makeRouter()
    const wrapper = mount(FilterBar, { props: { tags }, global: { plugins: [router] } })
    await router.isReady()
    const btn = wrapper.findAll('.tag-btn')[0] // 'vue'
    await btn.trigger('click')
    await flushPromises()
    expect(btn.classes()).toContain('active')
    expect(router.currentRoute.value.query.tag).toBe('vue')
  })

  it('deactivates a tag on second click and removes it from route query', async () => {
    const router = makeRouter()
    const wrapper = mount(FilterBar, { props: { tags }, global: { plugins: [router] } })
    await router.isReady()
    const btn = wrapper.findAll('.tag-btn')[0]
    await btn.trigger('click')
    await flushPromises()
    expect(btn.classes()).toContain('active')
    await btn.trigger('click')
    await flushPromises()
    expect(btn.classes()).not.toContain('active')
    expect(router.currentRoute.value.query.tag).toBeUndefined()
  })

  const many: Tag[] = Array.from({ length: 13 }, (_, i) => ({ id: String(i), name: `tag${i}` }))

  it('shows ten tags until asked for more, and can fold them again', async () => {
    const wrapper = mount(FilterBar, { props: { tags: many }, global: { plugins: [makeRouter()] } })
    const more = wrapper.find('.tag-more')
    expect(wrapper.findAll('.tag-btn')).toHaveLength(10)
    expect(more.text()).toBe('Show 3 more')

    await more.trigger('click')
    expect(wrapper.findAll('.tag-btn')).toHaveLength(13)
    expect(more.text()).toBe('Show less')

    await more.trigger('click')
    expect(wrapper.findAll('.tag-btn')).toHaveLength(10)
  })

  it('keeps a selected tag on screen while the list is folded', async () => {
    const router = makeRouter()
    router.push('/?tag=tag12')
    await router.isReady()
    const wrapper = mount(FilterBar, { props: { tags: many }, global: { plugins: [router] } })
    expect(wrapper.findAll('.tag-btn')).toHaveLength(11)
    expect(wrapper.find('.tag-btn.active').text()).toContain('tag12')
    expect(wrapper.find('.tag-more').text()).toBe('Show 2 more')
  })

  it('offers no toggle for ten tags or fewer', () => {
    const wrapper = mount(FilterBar, { props: { tags: many.slice(0, 10) }, global: { plugins: [makeRouter()] } })
    expect(wrapper.find('.tag-more').exists()).toBe(false)
  })

  it('shows no clear button when no filters are active', () => {
    const wrapper = mount(FilterBar, { props: { tags: [] }, global: { plugins: [makeRouter()] } })
    expect(wrapper.find('.clear-btn').exists()).toBe(false)
  })
})

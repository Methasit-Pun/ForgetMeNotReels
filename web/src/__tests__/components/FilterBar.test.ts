import { describe, it, expect } from 'vitest'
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
    await wrapper.find('input[type="search"]').setValue('hello')
    await flushPromises()
    expect(router.currentRoute.value.query.q).toBe('hello')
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

  it('shows no clear button when no filters are active', () => {
    const wrapper = mount(FilterBar, { props: { tags: [] }, global: { plugins: [makeRouter()] } })
    expect(wrapper.find('.clear-btn').exists()).toBe(false)
  })
})

import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FilterBar from '@/components/FilterBar.vue'
import type { Tag } from '@/stores/tags'

const tags: Tag[] = [
  { id: '1', name: 'vue' },
  { id: '2', name: 'react' },
  { id: '3', name: 'testing' }
]

describe('FilterBar', () => {
  it('renders search input and platform select', () => {
    const wrapper = mount(FilterBar, { props: { tags: [] } })
    expect(wrapper.find('input[type="search"]').exists()).toBe(true)
    expect(wrapper.find('select').exists()).toBe(true)
  })

  it('renders a button for each tag', () => {
    const wrapper = mount(FilterBar, { props: { tags } })
    const buttons = wrapper.findAll('.tag-btn')
    expect(buttons).toHaveLength(3)
    expect(buttons[0].text()).toBe('vue')
    expect(buttons[1].text()).toBe('react')
  })

  it('emits filter event with q when typing in search', async () => {
    const wrapper = mount(FilterBar, { props: { tags: [] } })
    await wrapper.find('input[type="search"]').setValue('hello')
    const emitted = wrapper.emitted<Record<string, string>[]>('filter')
    expect(emitted).toBeTruthy()
    expect(emitted![emitted!.length - 1][0]).toMatchObject({ q: 'hello' })
  })

  it('emits filter event with platform on select change', async () => {
    const wrapper = mount(FilterBar, { props: { tags: [] } })
    await wrapper.find('select').setValue('youtube')
    const emitted = wrapper.emitted<Record<string, string>[]>('filter')
    expect(emitted).toBeTruthy()
    expect(emitted![emitted!.length - 1][0]).toMatchObject({ platform: 'youtube' })
  })

  it('activates a tag button on click and emits filter with tag', async () => {
    const wrapper = mount(FilterBar, { props: { tags } })
    const btn = wrapper.findAll('.tag-btn')[0] // 'vue'
    await btn.trigger('click')
    expect(btn.classes()).toContain('active')
    const emitted = wrapper.emitted<Record<string, string>[]>('filter')
    expect(emitted![emitted!.length - 1][0]).toMatchObject({ tag: 'vue' })
  })

  it('deactivates a tag on second click (toggle off)', async () => {
    const wrapper = mount(FilterBar, { props: { tags } })
    const btn = wrapper.findAll('.tag-btn')[0]
    await btn.trigger('click')
    expect(btn.classes()).toContain('active')
    await btn.trigger('click')
    expect(btn.classes()).not.toContain('active')
    const emitted = wrapper.emitted<Record<string, string>[]>('filter')
    // after toggle-off the tag key should not be in the payload
    const lastPayload = emitted![emitted!.length - 1][0]
    expect(lastPayload.tag).toBeUndefined()
  })

  it('emits no extra keys when all filters are empty', () => {
    const wrapper = mount(FilterBar, { props: { tags: [] } })
    // trigger a programmatic emit check — no change means no emission yet
    expect(wrapper.emitted('filter')).toBeFalsy()
  })
})

import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import ClipCard from '@/components/ClipCard.vue'
import type { Clip } from '@/stores/clips'

vi.mock('@/stores/clips', () => ({
  useClipStore: () => ({
    isLiked: () => false,
    toggleLike: vi.fn(),
    toggleQueued: vi.fn(),
  })
}))

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/clips/:id', component: { template: '<div />' } },
    { path: '/', component: { template: '<div />' } }
  ]
})

const baseClip: Clip = {
  id: '1',
  url: 'https://youtu.be/abc',
  platform: 'youtube',
  title: 'Test Video Title',
  thumbnail_url: null,
  lesson: 'Key lesson here',
  next_action: null,
  ai_summary: null,
  status: 'unseen',
  queued: false,
  tags: ['react', 'testing'],
  created_at: '2026-01-15T10:00:00Z',
  updated_at: '2026-01-15T10:00:00Z'
}

describe('ClipCard', () => {
  it('renders title and lesson', () => {
    const wrapper = mount(ClipCard, {
      props: { clip: baseClip },
      global: { plugins: [router] }
    })
    expect(wrapper.text()).toContain('Test Video Title')
    expect(wrapper.text()).toContain('Key lesson here')
  })

  it('renders a link to the clip detail page', async () => {
    await router.isReady()
    const wrapper = mount(ClipCard, {
      props: { clip: baseClip },
      global: { plugins: [router] }
    })
    const link = wrapper.find('a')
    expect(link.attributes('href')).toBe('/clips/1')
  })

  it('shows thumbnail img when thumbnail_url is present', () => {
    const clipWithThumb: Clip = { ...baseClip, thumbnail_url: 'https://img.example.com/thumb.jpg' }
    const wrapper = mount(ClipCard, {
      props: { clip: clipWithThumb },
      global: { plugins: [router] }
    })
    const img = wrapper.find('img')
    expect(img.exists()).toBe(true)
    expect(img.attributes('src')).toBe('https://img.example.com/thumb.jpg')
  })

  it('falls back to blank_video.jpeg when thumbnail_url is null', () => {
    const wrapper = mount(ClipCard, {
      props: { clip: baseClip },
      global: { plugins: [router] }
    })
    const img = wrapper.find('img')
    expect(img.exists()).toBe(true)
    expect(img.attributes('src')).toBe('/blank_video.jpeg')
  })

  it('refreshes the displayed image when a cover is uploaded', async () => {
    const wrapper = mount(ClipCard, {
      props: { clip: baseClip },
      global: { plugins: [router] }
    })

    await wrapper.setProps({ clip: { ...baseClip, thumbnail_url: 'https://img.example.com/new-cover.jpg' } })

    expect(wrapper.find('img').attributes('src')).toBe('https://img.example.com/new-cover.jpg')
  })

  it('renders all tags', () => {
    const wrapper = mount(ClipCard, {
      props: { clip: baseClip },
      global: { plugins: [router] }
    })
    expect(wrapper.text()).toContain('react')
    expect(wrapper.text()).toContain('testing')
  })

  it('falls back to url when title is null', () => {
    const noTitle: Clip = { ...baseClip, title: null }
    const wrapper = mount(ClipCard, {
      props: { clip: noTitle },
      global: { plugins: [router] }
    })
    expect(wrapper.text()).toContain('https://youtu.be/abc')
  })

  it('formats the created_at date', () => {
    const wrapper = mount(ClipCard, {
      props: { clip: baseClip },
      global: { plugins: [router] }
    })
    // Jan 15, 2026 formatted locale string
    expect(wrapper.find('time').text()).toMatch(/Jan(uary)?\s+15[,\s]+2026/)
  })
})

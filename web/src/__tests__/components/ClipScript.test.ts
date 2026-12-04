import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ClipScript from '@/components/ClipScript.vue'

const squash = (s: string) => s.replace(/\s+/g, '')

describe('ClipScript', () => {
  it('renders nothing when there is no script', () => {
    expect(mount(ClipScript, { props: { text: null } }).find('section').exists()).toBe(false)
  })

  it('splits a long script into paragraphs without changing any words', () => {
    const text = 'Adapt to the person across the table. '.repeat(40) + 'ภาษาไทยไม่มีจุด '.repeat(60)
    const paragraphs = mount(ClipScript, { props: { text } }).findAll('p')
    expect(paragraphs.length).toBeGreaterThan(2)
    expect(squash(paragraphs.map((p) => p.text()).join(''))).toBe(squash(text))
  })

  it('shows markup in a script as plain text', () => {
    const wrapper = mount(ClipScript, { props: { text: '<img src=x onerror=alert(1)>' } })
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toContain('<img src=x')
  })
})

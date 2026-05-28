import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import BulkImportForm from '@/components/BulkImportForm.vue'

const mockBulkSave = vi.fn()
vi.mock('@/stores/clips', () => ({
  useClipStore: () => ({ bulkSave: mockBulkSave, loading: false })
}))

describe('BulkImportForm', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders a textarea and submit button', () => {
    const wrapper = mount(BulkImportForm)
    expect(wrapper.find('textarea').exists()).toBe(true)
    expect(wrapper.find('button[type="submit"]').exists()).toBe(true)
  })

  it('calls bulkSave with split URLs on submit', async () => {
    mockBulkSave.mockResolvedValue({ saved: [], duplicates: [], failed: [] })
    const wrapper = mount(BulkImportForm)
    await wrapper.find('textarea').setValue('https://youtu.be/a\nhttps://youtu.be/b')
    await wrapper.find('form').trigger('submit')
    expect(mockBulkSave).toHaveBeenCalledWith(['https://youtu.be/a', 'https://youtu.be/b'])
  })

  it('shows saved and failed counts after submit', async () => {
    mockBulkSave.mockResolvedValue({
      saved: [{ id: '1', url: 'u', platform: 'youtube', title: 't', tags: [], lesson: null, next_action: null, ai_summary: null, thumbnail_url: null, status: 'unseen', queued: false, created_at: '', updated_at: '' }],
      duplicates: [],
      failed: [{ url: 'bad', reason: 'invalid' }]
    })
    const wrapper = mount(BulkImportForm)
    await wrapper.find('textarea').setValue('https://youtu.be/a\nbad')
    await wrapper.find('form').trigger('submit')
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('1 saved')
    expect(wrapper.text()).toContain('1 failed')
  })
})

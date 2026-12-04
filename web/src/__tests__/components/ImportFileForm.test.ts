import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import ImportFileForm from '@/components/ImportFileForm.vue'

const importClips = vi.hoisted(() => vi.fn())
const fetchTags = vi.hoisted(() => vi.fn())
vi.mock('@/stores/clips', () => ({ useClipStore: () => ({ importClips }) }))
vi.mock('@/stores/tags', () => ({ useTagStore: () => ({ fetchTags }) }))

async function choose(contents: string) {
  const wrapper = mount(ImportFileForm)
  const input = wrapper.find('input[type="file"]')
  const file = { name: 'reels.json', text: () => Promise.resolve(contents) }
  Object.defineProperty(input.element, 'files', { value: [file] })
  await input.trigger('change')
  await flushPromises()
  return wrapper
}

describe('ImportFileForm', () => {
  beforeEach(() => vi.resetAllMocks())

  it('imports the clips in the chosen file and reports the counts', async () => {
    importClips.mockResolvedValue({ created: 2, updated: 1, failed: [] })
    const wrapper = await choose(JSON.stringify({ clips: [{ url: 'https://youtu.be/a' }] }))
    expect(importClips).toHaveBeenCalledWith([{ url: 'https://youtu.be/a' }])
    expect(fetchTags).toHaveBeenCalled()
    expect(wrapper.text()).toContain('2 added, 1 updated, 0 failed')
  })

  it('rejects a file that is not a clip list', async () => {
    const wrapper = await choose('not json')
    expect(importClips).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Could not read')
  })

  it('says so when the server refuses the import', async () => {
    importClips.mockRejectedValue(new Error('500'))
    const wrapper = await choose(JSON.stringify({ clips: [{ url: 'https://youtu.be/a' }] }))
    expect(wrapper.text()).toContain('Import failed')
  })
})

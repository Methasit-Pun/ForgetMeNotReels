import { describe, it, expect } from 'vitest'
import { buildGraphData } from '@/lib/buildGraphData'
import type { Clip } from '@/stores/clips'

function makeClip(overrides: Partial<{
  id: string; title: string | null; url: string; tags: string[]
}> = {}): Clip {
  return {
    id: overrides.id ?? '1',
    url: overrides.url ?? 'https://youtu.be/test',
    platform: 'youtube',
    title: 'title' in overrides ? (overrides.title ?? null) : 'Test clip',
    thumbnail_url: null,
    lesson: null,
    next_action: null,
    ai_summary: null,
    status: 'unseen',
    queued: false,
    tags: overrides.tags ?? [],
    created_at: '',
    updated_at: '',
  }
}

describe('buildGraphData', () => {
  it('returns empty nodes and links for empty clips array', () => {
    const result = buildGraphData([])
    expect(result.nodes).toEqual([])
    expect(result.links).toEqual([])
  })

  it('creates one clip node per clip with no tag nodes when clip has no tags', () => {
    const result = buildGraphData([makeClip({ id: 'a', tags: [] })])
    expect(result.nodes).toHaveLength(1)
    expect(result.nodes[0]).toMatchObject({ id: 'clip-a', type: 'clip', label: 'Test clip', clipId: 'a' })
    expect(result.links).toHaveLength(0)
  })

  it('falls back to url when clip title is null', () => {
    const result = buildGraphData([makeClip({ title: null, url: 'https://youtu.be/abc' })])
    expect(result.nodes[0].label).toBe('https://youtu.be/abc')
  })

  it('creates one tag node per unique tag and links to clip', () => {
    const result = buildGraphData([makeClip({ id: 'a', tags: ['career', 'tips'] })])
    const tagNodes = result.nodes.filter(n => n.type === 'tag')
    expect(tagNodes).toHaveLength(2)
    expect(tagNodes.find(n => n.id === 'tag-career')).toMatchObject({ type: 'tag', label: 'career', count: 1 })
    expect(result.links).toHaveLength(2)
    expect(result.links).toContainEqual({ source: 'clip-a', target: 'tag-career' })
    expect(result.links).toContainEqual({ source: 'clip-a', target: 'tag-tips' })
  })

  it('deduplicates tag nodes shared across clips and sets count correctly', () => {
    const clips = [
      makeClip({ id: 'a', tags: ['career'] }),
      makeClip({ id: 'b', tags: ['career'] }),
    ]
    const result = buildGraphData(clips)
    const tagNodes = result.nodes.filter(n => n.type === 'tag')
    expect(tagNodes).toHaveLength(1)
    expect(tagNodes[0]).toMatchObject({ id: 'tag-career', count: 2 })
    expect(result.links).toHaveLength(2)
  })

  it('count on tag node equals the number of clips that have that tag', () => {
    const clips = [
      makeClip({ id: 'a', tags: ['seo'] }),
      makeClip({ id: 'b', tags: ['seo'] }),
      makeClip({ id: 'c', tags: ['seo'] }),
    ]
    const result = buildGraphData(clips)
    const seo = result.nodes.find(n => n.id === 'tag-seo')
    expect(seo?.count).toBe(3)
  })
})

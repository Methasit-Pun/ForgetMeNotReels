import { describe, it, expect } from 'vitest'
import {
  cameraFor, labelSpec, linkColor, linkWidth, neighbours, nodeColor, nodeVal, relatedClips,
} from '@/lib/graphStyle'
import type { GraphNode } from '@/lib/buildGraphData'
import type { Clip } from '@/stores/clips'

const clipNode: GraphNode = { id: 'clip-1', type: 'clip', clipId: '1', label: 'A headline that is clearly longer than thirty four characters' }
const tagNode: GraphNode = { id: 'tag-design', type: 'tag', label: 'design', count: 3 }
const links = [
  { source: 'clip-1', target: 'tag-design' },
  { source: 'clip-2', target: 'tag-design' },
  { source: 'clip-2', target: 'tag-career' },
]
const nothing = { selected: null, near: new Set<string>() }
const selecting = (id: string) => ({ selected: id, near: neighbours(id, links) })

describe('neighbours', () => {
  it('is the node and everything one link away', () => {
    expect([...neighbours('tag-design', links)].sort()).toEqual(['clip-1', 'clip-2', 'tag-design'])
  })

  it('still works after the graph library swaps link ids for node objects', () => {
    const swapped = [{ source: { id: 'clip-1' }, target: { id: 'tag-design' } }]
    expect(neighbours('clip-1', swapped).has('tag-design')).toBe(true)
  })
})

describe('colours', () => {
  it('keeps each node in its own colour when nothing is selected', () => {
    expect(nodeColor(tagNode, nothing, '#654321')).toBe('#654321')
    expect(nodeColor(clipNode, nothing, '#123456')).toBe('#123456')
  })

  it('dims everything outside the selection', () => {
    expect(nodeColor(clipNode, selecting('tag-career'), '#123456')).toBe('#2b2b2b')
    expect(nodeColor(clipNode, selecting('tag-design'), '#123456')).toBe('#123456')
  })

  it('turns the links of the selected node red and thicker, and dims the rest', () => {
    expect(linkColor(links[0]!, null)).toBe('#8a8a8a')
    expect(linkColor(links[0]!, 'clip-1')).toBe('#ff4444')
    expect(linkColor(links[2]!, 'clip-1')).toBe('#333333')
    expect(linkWidth(links[0]!, 'clip-1')).toBe(0.8)
    expect(linkWidth(links[2]!, 'clip-1')).toBe(0)
  })
})

describe('size and labels', () => {
  it('grows topics with their clip count', () => {
    expect(nodeVal(clipNode)).toBe(3)
    expect(nodeVal(tagNode)).toBeCloseTo(3.7)
  })

  it('always labels topics, with bigger text for bigger topics up to 18', () => {
    expect(labelSpec(tagNode, nothing)).toEqual({ text: 'design', color: '#eeeeee', height: 11, y: 13 })
    expect(labelSpec({ ...tagNode, count: 40 }, nothing)?.height).toBe(18)
  })

  it('dims the label of a topic outside the selection', () => {
    expect(labelSpec(tagNode, selecting('tag-career'))?.color).toBe('#444444')
  })

  it('labels a clip only inside a selection, cut to 34 characters', () => {
    expect(labelSpec(clipNode, nothing)).toBeNull()
    expect(labelSpec(clipNode, selecting('tag-career'))).toBeNull()
    const label = labelSpec(clipNode, selecting('tag-design'))
    expect(label).toMatchObject({ color: '#bbbbbb', height: 4.5, y: -9 })
    expect(label?.text).toHaveLength(34)
    expect(label?.text.endsWith('…')).toBe(true)
  })
})

describe('cameraFor', () => {
  it('backs away from a node along the line from the centre', () => {
    expect(cameraFor({ x: 100, y: 0, z: 0 }, 'tag')).toEqual({ x: 270, y: 0, z: 0 })
    expect(cameraFor({ x: 0, y: 60, z: 0 }, 'clip')).toEqual({ x: 0, y: 180, z: 0 })
  })
})

describe('relatedClips', () => {
  const clip = (id: string, tags: string[], created_at = '2026-01-01') => ({ id, tags, created_at }) as Clip

  it('lists clips sharing a tag, most shared first, then newest', () => {
    const me = clip('me', ['a', 'b'])
    const all = [me, clip('one-old', ['a'], '2026-01-01'), clip('none', ['z']), clip('two', ['a', 'b']), clip('one-new', ['b'], '2026-02-01')]
    expect(relatedClips(me, all).map((c) => c.id)).toEqual(['two', 'one-new', 'one-old'])
  })

  it('lists at most eight', () => {
    const me = clip('me', ['a'])
    const all = Array.from({ length: 12 }, (_, i) => clip(String(i), ['a']))
    expect(relatedClips(me, all)).toHaveLength(8)
  })
})

import { describe, it, expect } from 'vitest'
import { groupTopics, NO_TOPIC_COLOR } from '@/lib/topicGroups'
import type { Clip } from '@/stores/clips'

const clips = (...tagSets: string[][]) => tagSets.map((tags, i) => ({ id: String(i), tags }) as Clip)
const hue = (color: string) => Number(color.match(/^hsl\((\d+)/)![1])

// Two families of keywords that never share a clip.
const TWO_FAMILIES = clips(
  ['investing', 'risk'], ['investing', 'hedging'], ['investing', 'risk', 'hedging'],
  ['sales', 'negotiation'], ['sales', 'negotiation'],
)

describe('groupTopics', () => {
  it('gives keywords that appear together one colour, and unrelated ones another', () => {
    const { tagColor } = groupTopics(TWO_FAMILIES)
    expect(tagColor('risk')).toBe(tagColor('investing'))
    expect(tagColor('hedging')).toBe(tagColor('investing'))
    expect(tagColor('negotiation')).toBe(tagColor('sales'))
    expect(tagColor('sales')).not.toBe(tagColor('investing'))
  })

  it('names each group after its most used keyword, biggest group first', () => {
    const { groups } = groupTopics(TWO_FAMILIES)
    expect(groups.map((group) => [group.name, group.size])).toEqual([['investing', 3], ['negotiation', 2]])
  })

  it('puts a clip in the group that has most of its keywords', () => {
    const { groups, clipGroup, clipColor, tagColor } = groupTopics(
      clips(['a', 'b'], ['a', 'b'], ['c', 'd'], ['c', 'd'], ['a', 'b', 'c']),
    )
    const mixed = { id: 'x', tags: ['a', 'b', 'c'] } as Clip
    expect(clipGroup(mixed)).toBe(groups.find((group) => group.tags.includes('a'))!.name)
    expect(clipColor(mixed)).toBe(tagColor('a'))
  })

  it('gives a clip without keywords the neutral colour', () => {
    const { clipColor, clipGroup } = groupTopics(TWO_FAMILIES)
    expect(clipColor({ id: 'x', tags: [] } as unknown as Clip)).toBe(NO_TOPIC_COLOR)
    expect(clipGroup({ id: 'x', tags: [] } as unknown as Clip)).toBeNull()
  })

  it('gives groups that are linked closer colours than groups that are not', () => {
    // a-family and b-family share one clip; the c-family stands alone and is the second biggest.
    const family = (name: string, times: number) => Array.from({ length: times }, () => [`${name}1`, `${name}2`])
    const { tagColor } = groupTopics(clips(...family('a', 6), ...family('c', 5), ...family('b', 4), ...family('d', 3), ['a1', 'b1']))
    const distance = (x: string, y: string) => {
      const d = Math.abs(hue(tagColor(x)) - hue(tagColor(y)))
      return Math.min(d, 360 - d)
    }
    expect(distance('a1', 'b1')).toBeLessThan(distance('a1', 'c1'))
  })

  it('gives the same colours whatever order the clips arrive in', () => {
    const forwards = groupTopics(TWO_FAMILIES).tagColor
    const backwards = groupTopics([...TWO_FAMILIES].reverse()).tagColor
    for (const tag of ['investing', 'risk', 'sales']) expect(backwards(tag)).toBe(forwards(tag))
  })
})

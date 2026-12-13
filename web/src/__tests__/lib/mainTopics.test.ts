import { describe, it, expect } from 'vitest'
import { groupMainTopics, MAX_MAIN_TOPICS, NO_TOPIC_COLOR } from '@/lib/mainTopics'
import type { Clip } from '@/stores/clips'

const clips = (...tagSets: string[][]) => tagSets.map((tags, i) => ({ id: String(i), tags }) as Clip)

describe('groupMainTopics', () => {
  it('files keywords under the main topic they belong to, most used first', () => {
    const { mains } = groupMainTopics(clips(['founders'], ['founders', 'business'], ['bootstrapped']))
    expect(mains.map((m) => [m.name, m.size, m.tags])).toEqual([['startup', 3, ['founders', 'bootstrapped', 'business']]])
  })

  it('matches the start of a word, and short words only whole', () => {
    const { mains } = groupMainTopics(clips(['investing'], ['email'], ['ai tools']))
    expect(mains.map((m) => m.name).sort()).toEqual(['ai', 'finance', 'productivity'])
    expect(mains.find((m) => m.name === 'ai')!.tags).toEqual(['ai tools'])
  })

  it('lets a keyword sit in two main topics', () => {
    const { mainsOfClip } = groupMainTopics(clips(['startup', 'investor']))
    expect(mainsOfClip({ tags: ['startup', 'investor'] })).toEqual(['startup', 'finance'])
  })

  it('puts startup first whatever its size', () => {
    const { mains } = groupMainTopics(clips(['design'], ['design'], ['startup']))
    expect(mains.map((m) => m.name)).toEqual(['startup', 'design'])
  })

  it('keeps at most ten, and leaves out topics with no clips', () => {
    const many = clips(...Object.values({
      a: ['startup'], b: ['ai'], c: ['coding'], d: ['marketing'], e: ['sales'], f: ['content'],
      g: ['career'], h: ['finance'], i: ['design'], j: ['leadership'], k: ['mindset'], l: ['productivity'],
    }))
    expect(groupMainTopics(many).mains).toHaveLength(MAX_MAIN_TOPICS)
    expect(groupMainTopics(clips(['zzz'])).mains).toEqual([])
  })

  it('colours a clip by the topic being viewed, else its biggest, else grey', () => {
    const { mains, clipColor } = groupMainTopics(clips(['startup', 'investor'], ['investor'], ['investor']))
    const color = (name: string) => mains.find((m) => m.name === name)!.color
    const both = { tags: ['startup', 'investor'] }
    expect(clipColor(both, 'startup')).toBe(color('startup'))
    expect(clipColor(both, 'finance')).toBe(color('finance'))
    expect(clipColor(both, 'all')).toBe(color('startup'))
    expect(clipColor({ tags: ['zzz'] })).toBe(NO_TOPIC_COLOR)
  })
})

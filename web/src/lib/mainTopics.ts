// Folds the many keywords on a user's clips into a handful of main topics, each with sub-topics.
// A keyword can belong to more than one main topic, so topics are allowed to overlap.
import type { Clip } from '@/stores/clips'

export const NO_TOPIC_COLOR = '#777777'
export const ALL_TOPICS = 'all'
export const DEFAULT_TOPIC = 'startup'
export const MAX_MAIN_TOPICS = 10

// The name of each main topic, and the words that file a keyword under it.
// A word matches the start of a keyword's words ("invest" finds "investing"); words of three letters or fewer
// must match whole ("ai" does not find "mail").
const VOCABULARY: Record<string, string[]> = {
  startup:      ['startup', 'founder', 'entrepreneur', 'business', 'bootstrap', 'mvp', 'saas', 'venture', 'side hustle', 'solopreneur', 'indie', 'launch'],
  ai:           ['ai', 'llm', 'gpt', 'chatgpt', 'claude', 'agent', 'machine learning', 'prompt', 'automation', 'neural', 'generative', 'model'],
  development:  ['code', 'coding', 'developer', 'programming', 'software', 'github', 'git', 'open source', 'api', 'backend', 'frontend', 'devops', 'repo', 'tech'],
  marketing:    ['marketing', 'brand', 'seo', 'ads', 'advertising', 'audience', 'funnel', 'copywriting', 'social media', 'growth', 'prospecting'],
  sales:        ['sales', 'selling', 'lead', 'pitch', 'negotiat', 'outreach', 'closing', 'crm', 'customer'],
  content:      ['content', 'creator', 'youtube', 'video', 'podcast', 'newsletter', 'storytelling', 'blog', 'reels', 'editing', 'viral'],
  career:       ['career', 'job', 'interview', 'internship', 'resume', 'cv', 'hiring', 'salary', 'workplace', 'promotion', 'recruit'],
  finance:      ['finance', 'invest', 'money', 'budget', 'wealth', 'stock', 'crypto', 'trading', 'tax', 'income', 'funding', 'revenue'],
  design:       ['design', 'ux', 'ui', 'figma', 'visual', 'typography', 'layout'],
  leadership:   ['leadership', 'leader', 'management', 'manager', 'team', 'mentor', 'communication', 'culture', 'executive'],
  mindset:      ['mindset', 'habit', 'discipline', 'motivation', 'mental', 'learning', 'study', 'stoic', 'psychology', 'self'],
  productivity: ['productivity', 'workflow', 'tool', 'efficiency', 'routine', 'time management', 'notion', 'free tools'],
}

export interface MainTopic {
  name: string
  color: string
  size: number        // clips with at least one of its keywords
  tags: string[]      // its sub-topics, the most used first
}

const words = (tag: string) => tag.toLowerCase().split(/[\s\-_/]+/).filter(Boolean)

function belongsTo(tag: string, keywords: string[]): boolean {
  const lower = tag.toLowerCase()
  const parts = words(tag)
  return keywords.some((keyword) =>
    keyword.includes(' ')
      ? lower.includes(keyword)
      : parts.some((part) => (keyword.length <= 3 ? part === keyword : part.startsWith(keyword))),
  )
}

export function groupMainTopics(clips: Clip[]) {
  const uses = new Map<string, number>()
  for (const clip of clips) for (const tag of new Set(clip.tags)) uses.set(tag, (uses.get(tag) ?? 0) + 1)
  const mostUsedFirst = (a: string, b: string) => uses.get(b)! - uses.get(a)! || a.localeCompare(b)

  const built = Object.entries(VOCABULARY)
    .map(([name, keywords]) => {
      const tags = [...uses.keys()].filter((tag) => belongsTo(tag, keywords)).sort(mostUsedFirst)
      const own = new Set(tags)
      const size = clips.filter((clip) => clip.tags.some((tag) => own.has(tag))).length
      return { name, tags, size }
    })
    .filter((topic) => topic.size > 0)
    .sort((a, b) => b.size - a.size || a.name.localeCompare(b.name))

  // The default topic always leads, whatever its size, so it is the first thing in the bar.
  const first = built.find((topic) => topic.name === DEFAULT_TOPIC)
  const ranked = (first ? [first, ...built.filter((topic) => topic !== first)] : built).slice(0, MAX_MAIN_TOPICS)

  const mains: MainTopic[] = ranked.map((topic, i) => ({
    ...topic,
    color: `hsl(${Math.round((i * 360) / ranked.length)}, 70%, 62%)`,
  }))

  const tagSets = new Map(mains.map((topic) => [topic.name, new Set(topic.tags)]))
  const mainsOfClip = (clip: Pick<Clip, 'tags'>): string[] =>
    mains.filter((topic) => clip.tags.some((tag) => tagSets.get(topic.name)!.has(tag))).map((topic) => topic.name)

  return {
    mains,
    mainsOfClip,
    // In a main topic's own view every clip wears its colour; in the overview, its biggest topic's.
    clipColor: (clip: Pick<Clip, 'tags'>, active: string = ALL_TOPICS): string => {
      const own = mainsOfClip(clip)
      const name = own.includes(active) ? active : own[0]
      return mains.find((topic) => topic.name === name)?.color ?? NO_TOPIC_COLOR
    },
  }
}

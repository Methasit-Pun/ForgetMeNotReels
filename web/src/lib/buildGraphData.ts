import type { Clip } from '@/stores/clips'

export interface GraphNode {
  id: string
  type: 'clip' | 'tag'
  label: string
  clipId?: string
  count?: number
  platform?: 'youtube' | 'tiktok' | 'instagram' | 'facebook' | 'other'
}

export interface GraphLink {
  source: string
  target: string
}

export interface GraphData {
  nodes: GraphNode[]
  links: GraphLink[]
}

// With `only`, just those hashtags are drawn, which keeps a focused view small.
export function buildGraphData(clips: Clip[], only?: ReadonlySet<string>): GraphData {
  const nodes: GraphNode[] = []
  const links: GraphLink[] = []
  const tagCounts = new Map<string, number>()

  for (const clip of clips) {
    nodes.push({
      id: `clip-${clip.id}`,
      type: 'clip',
      label: clip.title ?? clip.url,
      clipId: clip.id,
      platform: clip.platform,
    })
    for (const tag of clip.tags) {
      if (only && !only.has(tag)) continue
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)
      links.push({ source: `clip-${clip.id}`, target: `tag-${tag}` })
    }
  }

  for (const [name, count] of tagCounts) {
    nodes.push({ id: `tag-${name}`, type: 'tag', label: name, count })
  }

  return { nodes, links }
}

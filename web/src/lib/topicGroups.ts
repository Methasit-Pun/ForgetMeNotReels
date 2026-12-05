// Colours topics by relevance. Keywords that often appear on the same clips form a group,
// and groups that are linked get neighbouring colours on the colour wheel.
import type { Clip } from '@/stores/clips'

export const NO_TOPIC_COLOR = '#777777'

export interface TopicGroup {
  name: string      // its most used keyword
  tags: string[]
  size: number      // clips in the group
  color: string
}

type Weights = Map<number, Map<number, number>>

const byText = (a: string, b: string) => a.localeCompare(b)

// Greedy modularity: keep joining the two groups whose clips overlap more than chance would explain.
function communities(tags: string[], clipTags: string[][]): { members: string[][]; links: Weights } {
  const index = new Map(tags.map((tag, i) => [tag, i]))
  const members = new Map(tags.map((tag, i) => [i, [tag]]))
  const links: Weights = new Map(tags.map((_, i) => [i, new Map()]))
  const degree = new Array<number>(tags.length).fill(0)
  let total = 0

  for (const list of clipTags) {
    const ids = [...new Set(list)].map((tag) => index.get(tag)!).sort((a, b) => a - b)
    ids.forEach((a, i) => {
      for (const b of ids.slice(i + 1)) {
        links.get(a)!.set(b, (links.get(a)!.get(b) ?? 0) + 1)
        links.get(b)!.set(a, (links.get(b)!.get(a) ?? 0) + 1)
        degree[a]! += 1
        degree[b]! += 1
        total += 1
      }
    })
  }

  for (;;) {
    let best: [number, number] | null = null
    let bestGain = 1e-12
    for (const a of members.keys()) {
      for (const [b, weight] of links.get(a)!) {
        if (b <= a) continue
        const gain = weight / total - (degree[a]! * degree[b]!) / (2 * total * total)
        if (gain > bestGain) {
          bestGain = gain
          best = [a, b]
        }
      }
    }
    if (!best) break

    const [keep, drop] = best
    members.get(keep)!.push(...members.get(drop)!)
    members.delete(drop)
    degree[keep]! += degree[drop]!
    for (const [other, weight] of links.get(drop)!) {
      links.get(other)!.delete(drop)
      if (other === keep) continue
      links.get(keep)!.set(other, (links.get(keep)!.get(other) ?? 0) + weight)
      links.get(other)!.set(keep, links.get(keep)!.get(other)!)
    }
    links.delete(drop)
  }

  const ids = [...members.keys()]
  const position = new Map(ids.map((id, i) => [id, i]))
  return {
    members: ids.map((id) => members.get(id)!),
    links: new Map(ids.map((id, i) => [i, new Map([...links.get(id)!].map(([b, w]) => [position.get(b)!, w]))])),
  }
}

export function groupTopics(clips: Clip[]) {
  const uses = new Map<string, number>()
  for (const clip of clips) for (const tag of new Set(clip.tags)) uses.set(tag, (uses.get(tag) ?? 0) + 1)
  const mostUsedFirst = (a: string, b: string) => uses.get(b)! - uses.get(a)! || byText(a, b)

  const tags = [...uses.keys()].sort(byText)
  const { members, links } = communities(tags, clips.map((clip) => clip.tags))
  const groupIndex = new Map(members.flatMap((list, i) => list.map((tag) => [tag, i] as const)))

  // The group holding most of a clip's keywords; a tie goes to the more widely used keyword.
  function indexOfClip(clip: Pick<Clip, 'tags'>): number | null {
    const votes = new Map<number, number>()
    for (const tag of clip.tags.filter((t) => groupIndex.has(t)).sort(mostUsedFirst)) {
      const group = groupIndex.get(tag)!
      votes.set(group, (votes.get(group) ?? 0) + 1)
    }
    return [...votes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  }

  const sizes = new Array<number>(members.length).fill(0)
  for (const clip of clips) {
    const group = indexOfClip(clip)
    if (group !== null) sizes[group]! += 1
  }
  const names = members.map((list) => [...list].sort(mostUsedFirst)[0]!)
  const biggestFirst = members.map((_, i) => i).sort((a, b) => sizes[b]! - sizes[a]! || byText(names[a]!, names[b]!))

  // Walk from each group to the one it is most linked with, so related groups sit side by side.
  const order: number[] = []
  const unplaced = new Set(biggestFirst)
  while (unplaced.size) {
    let next: number | undefined
    for (const from of [...order].reverse()) {
      let strongest = 0
      for (const candidate of unplaced) {
        const weight = links.get(from)!.get(candidate) ?? 0
        if (weight > strongest) {
          strongest = weight
          next = candidate
        }
      }
      if (next !== undefined) break
    }
    next ??= [...unplaced][0]!
    order.push(next)
    unplaced.delete(next)
  }
  const colors = new Map(order.map((group, i) => [group, `hsl(${Math.round((i * 360) / order.length)}, 70%, 62%)`]))

  const groups: TopicGroup[] = biggestFirst.map((i) => ({
    name: names[i]!,
    tags: members[i]!,
    size: sizes[i]!,
    color: colors.get(i)!,
  }))

  const clipIndex = (clip: Pick<Clip, 'tags'>) => indexOfClip(clip)
  return {
    groups,
    tagColor: (tag: string) => colors.get(groupIndex.get(tag) ?? -1) ?? NO_TOPIC_COLOR,
    clipGroup: (clip: Pick<Clip, 'tags'>): string | null => {
      const group = clipIndex(clip)
      return group === null ? null : names[group]!
    },
    clipColor: (clip: Pick<Clip, 'tags'>) => colors.get(clipIndex(clip) ?? -1) ?? NO_TOPIC_COLOR,
  }
}

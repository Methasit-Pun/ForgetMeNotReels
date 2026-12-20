// How the knowledge graph looks: colours, sizes, labels and camera.
import type { GraphLink, GraphNode } from '@/lib/buildGraphData'
import type { Clip } from '@/stores/clips'

// The graph library replaces link ids with node objects once it has laid them out.
type LinkEnd = string | { id?: string | number }
type Link = { source: LinkEnd; target: LinkEnd } | GraphLink

export interface Selection {
  selected: string | null
  near: Set<string>
}

const DIMMED = '#2b2b2b'
const LINK = '#8a8a8a'
const LINK_ACTIVE = '#ff4444'
const LINK_DIMMED = '#333333'

export function endId(end: LinkEnd): string {
  return typeof end === 'object' ? String(end.id) : end
}

export function neighbours(id: string, links: Link[]): Set<string> {
  const near = new Set([id])
  for (const link of links) {
    const source = endId(link.source)
    const target = endId(link.target)
    if (source === id) near.add(target)
    if (target === id) near.add(source)
  }
  return near
}

function isDimmed(node: GraphNode, { selected, near }: Selection): boolean {
  return selected !== null && !near.has(node.id)
}

export function nodeColor(node: GraphNode, selection: Selection, color: string): string {
  return isDimmed(node, selection) ? DIMMED : color
}

function touches(link: Link, id: string): boolean {
  return endId(link.source) === id || endId(link.target) === id
}

export function linkColor(link: Link, selected: string | null): string {
  if (!selected) return LINK
  return touches(link, selected) ? LINK_ACTIVE : LINK_DIMMED
}

export function linkWidth(link: Link, selected: string | null): number {
  return selected && touches(link, selected) ? 0.8 : 0
}

export function nodeVal(node: GraphNode): number {
  return node.type === 'clip' ? 3 : 1 + (node.count ?? 1) * 0.9
}

const shorten = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)

export function labelSpec(node: GraphNode, selection: Selection) {
  const dimmed = isDimmed(node, selection)
  if (node.type === 'tag') {
    return {
      text: node.label,
      color: dimmed ? '#444444' : '#eeeeee',
      height: Math.min(8 + (node.count ?? 1), 18),
      y: 13,
    }
  }
  // Clips are labelled only as part of a selection, so the overview stays readable.
  if (!selection.selected || dimmed) return null
  return { text: shorten(node.label, 34), color: '#bbbbbb', height: 4.5, y: -9 }
}

export function cameraFor(point: { x: number; y: number; z: number }, type: GraphNode['type']) {
  const distance = type === 'tag' ? 170 : 120
  const length = Math.hypot(point.x, point.y, point.z) || 1
  const ratio = 1 + distance / length
  return { x: point.x * ratio, y: point.y * ratio, z: point.z * ratio }
}

export function relatedClips(clip: Clip, clips: Clip[]): Clip[] {
  return clips
    .filter((other) => other.id !== clip.id)
    .map((other) => ({ other, shared: other.tags.filter((tag) => clip.tags.includes(tag)).length }))
    .filter((entry) => entry.shared > 0)
    .sort((a, b) => b.shared - a.shared || b.other.created_at.localeCompare(a.other.created_at))
    .slice(0, 8)
    .map((entry) => entry.other)
}

type Point = { x: number; y: number; z: number }

// Frames a group of nodes: look at its middle, from far enough out to see all of it.
export function frameFor(points: Point[], aspect: number) {
  const axis = (key: keyof Point) => {
    const values = points.map((p) => p[key])
    return (Math.min(...values) + Math.max(...values)) / 2
  }
  const center = { x: axis('x'), y: axis('y'), z: axis('z') }
  const radius = Math.max(...points.map((p) => Math.hypot(p.x - center.x, p.y - center.y, p.z - center.z)))
  // The camera sees 25 degrees either side of centre, and less on a tall, narrow canvas.
  const distance = Math.max(120, (radius * 1.2) / Math.tan((25 * Math.PI) / 180) / Math.min(1, aspect))
  const length = Math.hypot(center.x, center.y, center.z)
  const direction = length ? { x: center.x / length, y: center.y / length, z: center.z / length } : { x: 0, y: 0, z: 1 }
  return {
    center,
    position: {
      x: center.x + direction.x * distance,
      y: center.y + direction.y * distance,
      z: center.z + direction.z * distance,
    },
  }
}

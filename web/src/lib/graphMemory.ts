// Graph nodes kept between visits, so coming back shows the same layout.
import type { GraphNode } from '@/lib/buildGraphData'

export const nodeMemory = new Map<string, GraphNode>()

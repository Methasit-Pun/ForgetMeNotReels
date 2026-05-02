# Knowledge Graph Page
**Date:** 2026-05-02
**Status:** Approved

---

## Purpose

A dedicated `/graph` page that renders the user's clips and tags as an interactive 3D force-directed knowledge graph. Users can see at a glance how their saved clips cluster by topic, and navigate directly to a clip or tag filter by clicking a node.

---

## Design System Compliance

All new UI follows the existing inner-app dark design system:

| Token | Value |
|-------|-------|
| Page background | `#0d0d0d` |
| Card / panel background | `#1a1a1a` |
| Border (default) | `#333` |
| Accent | `#ff4444` |
| Text (primary) | `#eee` |
| Text (secondary) | `#888` |
| Text (muted) | `#555` |
| Font | `system-ui, 'Segoe UI', Roboto, sans-serif`, 14px |

---

## Tech Stack

| Concern | Choice |
|---------|--------|
| 3D graph renderer | `3d-force-graph` (npm) — built on Three.js, force layout, orbit/zoom/pan included |
| Data source | Pinia `clipStore.clips` — no new API endpoints |
| Framework | Vue 3 (same as rest of app) |

No backend changes required.

---

## Architecture

```
web/src/
├── views/
│   └── GraphView.vue          ← page at /graph
├── components/
│   └── AppHeader.vue          ← new shared header (extracted from ClipsView)
└── lib/
    └── buildGraphData.ts      ← pure function: Clip[] → { nodes, links }
```

**Router change** — add one route with the existing auth guard:
```ts
{ path: '/graph', component: GraphView }
```

**Header change** — extract the existing `ClipsView.vue` header markup into a new `AppHeader.vue` component. Both `ClipsView` and `GraphView` use it. `AppHeader` receives no props — it reads `authStore` internally and uses `<router-link>` for the nav links.

---

## `buildGraphData.ts`

Pure function, no store dependency, fully unit-testable.

```ts
export interface GraphNode {
  id: string          // 'clip-{clipId}' | 'tag-{name}'
  type: 'clip' | 'tag'
  label: string       // clip title (fallback: url) | tag name
  clipId?: string     // only on clip nodes — used for navigation
  count?: number      // only on tag nodes — number of clips using this tag
}

export interface GraphLink {
  source: string      // 'clip-{clipId}'
  target: string      // 'tag-{name}'
}

export interface GraphData {
  nodes: GraphNode[]
  links: GraphLink[]
}

export function buildGraphData(clips: Clip[]): GraphData
```

**Algorithm:**
1. For each clip → emit one `GraphNode` with `type: 'clip'`
2. For each unique tag across all clips → emit one `GraphNode` with `type: 'tag'` and `count` = number of clips that have it
3. For each clip-tag pair → emit one `GraphLink`
4. Deduplicate tag nodes by name (a tag shared across N clips is one node with N links, not N nodes)

---

## `GraphView.vue`

### Template structure

```
<div class="graph-page">
  <header>  ← same sticky header, brand + Clips/Graph nav + Sign out
  <div class="graph-canvas">
    <div v-if="loading" class="graph-loading">  ← spinner
    <div v-else-if="empty" class="graph-empty">  ← no clips state
    <div v-else ref="canvasRef">               ← 3d-force-graph mounts here
  </div>
  <div class="graph-overlay">  ← top-left: "X clips · Y tags"
  <div v-if="hovered" class="graph-tooltip">  ← hover tooltip
</div>
```

### Script logic

1. **On mount** — if `clipStore.clips.length === 0`, call `clipStore.fetchClips()` and set `loading = true`. Set `loading = false` when done.
2. **`graphData`** — `computed(() => buildGraphData(clipStore.clips))`
3. **Mount graph** — after loading, instantiate via `ForceGraph3D()(canvasRef.value)` (the package exports a factory — call it once to get the builder, then pass the DOM element) with:
   - `backgroundColor('#0d0d0d')`
   - Node colour: `#ff4444` for clips, `#888` for tags (brighter as `count` increases)
   - Node size: fixed 8px for clips; `5 + count * 2` (capped at 16px) for tags
   - Tag node labels always visible; clip node labels shown on hover only
   - Link colour: `rgba(255, 68, 68, 0.3)`
4. **`onNodeClick(node)`** — clip node → `router.push('/clips/' + node.clipId)`, tag node → `router.push('/clips?tag=' + encodeURIComponent(node.label))`
5. **`onNodeHover(node)`** — set `hovered` ref; `null` hides tooltip

### Canvas sizing

`graph-canvas` uses `height: calc(100vh - 53px)` (53px = header height) so the 3D scene fills the entire remaining viewport. No padding.

---

## Node Visual Spec

| Property | Clip node | Tag node |
|----------|-----------|----------|
| Colour | `#ff4444` with `0 0 8px rgba(255,68,68,0.5)` glow | Lightness = `clamp(35 + count × 8, 35, 75)%` grey — `#595959` at count 1, `#bfbfbf` at count 5+ |
| Size | 8px radius (fixed) | `5 + min(count × 2, 11)` px radius |
| Label | Clip title; shown on hover only | Tag name; always visible |
| Click | Navigate to `/clips/:id` | Navigate to `/clips?tag=name` |

---

## Hover Tooltip

Positioned near the cursor, styled to match the existing card style:

```
background: #252525
border: 1px solid #444
border-radius: 8px
padding: 10px 14px
font-size: 12px
pointer-events: none
```

**Clip tooltip content:**
- Title (`color: #eee, font-weight: 600`)
- Tag pills in `rgba(255,68,68,0.15)` / `#ff4444` border style

**Tag tooltip content:**
- Tag name (`color: #eee, font-weight: 600`)
- `"X clips"` count (`color: #888`)

---

## Header Navigation

Both `ClipsView.vue` and `GraphView.vue` share the same header markup. The active page link uses `color: #ff4444` with a 1px bottom border; inactive uses `color: #888`.

```html
<nav class="header-nav">
  <router-link to="/clips" class="nav-link" active-class="nav-link--active">Clips</router-link>
  <router-link to="/graph" class="nav-link" active-class="nav-link--active">Graph</router-link>
</nav>
```

---

## Empty & Loading States

| State | Display |
|-------|---------|
| Loading (fetch in flight) | Centred spinner on `#0d0d0d` background |
| No clips | Centred text: `"No clips saved yet."` + link → `/clips` |
| Clips with no tags | Valid — clip nodes float without edges |
| Clip with no title | Label falls back to clip URL |

---

## Testing

**`buildGraphData.ts` — Vitest unit tests:**
- Empty clips array → `{ nodes: [], links: [] }`
- One clip, no tags → one clip node, zero tag nodes, zero links
- One clip, two tags → one clip node, two tag nodes, two links
- Two clips sharing one tag → two clip nodes, one tag node (`count: 2`), two links
- Tag node size increases with count (count drives the `count` field correctly)
- Clip with no title → label falls back to URL

**`GraphView.vue` — component tests (light):**
- Shows loading state while `clipStore.loading` is true
- Shows empty state when clips array is empty after load
- Renders canvas element when clips are present

---

## Out of Scope

- Filtering/highlighting nodes on the graph itself
- Searching within the graph
- Animated transitions when clips are added
- Tag-to-tag edges via `searchRelations`
- Mobile touch optimisation (orbit controls work on touch but not optimised)

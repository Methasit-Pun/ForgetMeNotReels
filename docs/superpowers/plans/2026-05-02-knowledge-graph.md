# Knowledge Graph Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a `/graph` page that renders the user's clips and tags as a navigable 3D force-directed knowledge graph.

**Architecture:** Frontend-only — `buildGraphData.ts` (pure function) transforms `Clip[]` from Pinia into `{ nodes, links }`. `GraphView.vue` mounts a `3d-force-graph` canvas that fills the viewport. A shared `AppHeader.vue` is extracted from `ClipsView` and used by both pages. No backend changes.

**Tech Stack:** Vue 3, `3d-force-graph`, `three-spritetext`, Pinia `clipStore`, Vue Router.

---

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Create | `web/src/lib/buildGraphData.ts` | Pure fn: `Clip[]` → `GraphData` |
| Create | `web/src/components/AppHeader.vue` | Shared sticky header with nav |
| Create | `web/src/views/GraphView.vue` | `/graph` page, 3D canvas |
| Create | `web/src/__tests__/lib/buildGraphData.test.ts` | Unit tests for graph builder |
| Modify | `web/src/views/ClipsView.vue` | Replace inline header with `<AppHeader />` |
| Modify | `web/src/router/index.ts` | Add `/graph` route with auth guard |

---

## Task 1: Install dependencies

**Files:** `web/package.json`, `web/package-lock.json`

- [ ] **Step 1: Install packages**

```bash
cd web && npm install 3d-force-graph three-spritetext
```

Expected: both packages appear in `dependencies` in `package.json`.

- [ ] **Step 2: Verify TypeScript types resolve**

```bash
cd web && npx tsc --noEmit
```

Expected: exits with code 0 (no errors). `3d-force-graph` ships its own `.d.ts` files.

---

## Task 2: `buildGraphData.ts` — TDD

**Files:**
- Create: `web/src/__tests__/lib/buildGraphData.test.ts`
- Create: `web/src/lib/buildGraphData.ts`

- [ ] **Step 1: Write the failing tests**

Create `web/src/__tests__/lib/buildGraphData.test.ts`:

```ts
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
    title: overrides.title ?? 'Test clip',
    thumbnail_url: null,
    lesson: null,
    next_action: null,
    ai_summary: null,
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
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
cd web && npm run test -- buildGraphData.test
```

Expected: `FAIL` — `Cannot find module '@/lib/buildGraphData'`.

- [ ] **Step 3: Create `web/src/lib/buildGraphData.ts`**

```ts
import type { Clip } from '@/stores/clips'

export interface GraphNode {
  id: string
  type: 'clip' | 'tag'
  label: string
  clipId?: string
  count?: number
}

export interface GraphLink {
  source: string
  target: string
}

export interface GraphData {
  nodes: GraphNode[]
  links: GraphLink[]
}

export function buildGraphData(clips: Clip[]): GraphData {
  const nodes: GraphNode[] = []
  const links: GraphLink[] = []
  const tagCounts = new Map<string, number>()

  for (const clip of clips) {
    nodes.push({
      id: `clip-${clip.id}`,
      type: 'clip',
      label: clip.title ?? clip.url,
      clipId: clip.id,
    })
    for (const tag of clip.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)
      links.push({ source: `clip-${clip.id}`, target: `tag-${tag}` })
    }
  }

  for (const [name, count] of tagCounts) {
    nodes.push({ id: `tag-${name}`, type: 'tag', label: name, count })
  }

  return { nodes, links }
}
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
cd web && npm run test -- buildGraphData.test
```

Expected: all 6 tests `PASS`.

---

## Task 3: `AppHeader.vue` + update `ClipsView.vue`

**Files:**
- Create: `web/src/components/AppHeader.vue`
- Modify: `web/src/views/ClipsView.vue`

- [ ] **Step 1: Create `web/src/components/AppHeader.vue`**

```vue
<template>
  <header class="app-header">
    <div class="header-left">
      <div class="header-brand">
        <img src="/logo.svg" alt="" width="24" height="23" />
        <span class="brand-name">ForgetMeNotReels</span>
      </div>
      <nav class="header-nav">
        <router-link to="/clips" class="nav-link" active-class="nav-link--active">Clips</router-link>
        <router-link to="/graph" class="nav-link" active-class="nav-link--active">Graph</router-link>
      </nav>
    </div>
    <button @click="authStore.logout()" class="logout-btn">Sign out</button>
  </header>
</template>

<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
const authStore = useAuthStore()
</script>

<style scoped>
.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 24px;
  border-bottom: 1px solid #222;
  position: sticky;
  top: 0;
  background: #0d0d0d;
  z-index: 10;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 24px;
}

.header-brand {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand-name {
  font-size: 16px;
  font-weight: 700;
  color: #ff4444;
  letter-spacing: -0.02em;
}

.header-nav {
  display: flex;
  gap: 16px;
}

.nav-link {
  font-size: 13px;
  color: #888;
  text-decoration: none;
  transition: color 0.15s;
}
.nav-link:hover { color: #ccc; }
.nav-link--active {
  color: #ff4444;
  border-bottom: 1px solid #ff4444;
  padding-bottom: 1px;
}

.logout-btn {
  background: none;
  border: 1px solid #333;
  color: #888;
  border-radius: 6px;
  padding: 6px 14px;
  font-size: 13px;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;
}
.logout-btn:hover { border-color: #555; color: #bbb; }
</style>
```

- [ ] **Step 2: Replace the inline header in `web/src/views/ClipsView.vue`**

Replace:
```html
    <header class="page-header">
      <div class="header-brand">
        <img src="/logo.svg" alt="" width="24" height="23" />
        <span class="brand-name">ForgetMeNotReels</span>
      </div>
      <button @click="authStore.logout()" class="logout-btn">Sign out</button>
    </header>
```

With:
```html
    <AppHeader />
```

- [ ] **Step 3: Update the `<script setup>` imports in `ClipsView.vue`**

Add import:
```ts
import AppHeader from '@/components/AppHeader.vue'
```

Remove the `useAuthStore` import and `const authStore = useAuthStore()` line — `AppHeader` handles auth internally now.

- [ ] **Step 4: Remove the old header styles from `ClipsView.vue`**

Delete these style blocks from the `<style scoped>` section (they're now in `AppHeader.vue`):
```css
.page-header { ... }
.header-brand { ... }
.brand-name { ... }
.logout-btn { ... }
```

- [ ] **Step 5: Run tests to confirm no regressions**

```bash
cd web && npm run test -- clips.test ClipCard.test BulkImportForm.test
```

Expected: all previously passing tests still pass.

---

## Task 4: Router — add `/graph` route

**Files:**
- Modify: `web/src/router/index.ts`

- [ ] **Step 1: Add the `/graph` route**

In `web/src/router/index.ts`, add the new route after the `/clips/:id` entry:

```ts
{ path: '/graph', component: () => import('@/views/GraphView.vue'), meta: { requiresAuth: true } },
```

The full `routes` array becomes:
```ts
routes: [
  { path: '/',          component: () => import('@/views/LandingView.vue') },
  { path: '/clips',     component: () => import('@/views/ClipsView.vue'),       meta: { requiresAuth: true } },
  { path: '/clips/:id', component: () => import('@/views/ClipDetailView.vue'), meta: { requiresAuth: true } },
  { path: '/graph',     component: () => import('@/views/GraphView.vue'),       meta: { requiresAuth: true } },
  { path: '/auth/callback', component: () => import('@/views/AuthCallbackView.vue') },
  { path: '/login',     redirect: '/' },
  { path: '/:pathMatch(.*)*', component: () => import('@/views/NotFoundView.vue') },
]
```

No other changes — the existing `beforeEach` guard already covers `meta.requiresAuth`.

---

## Task 5: `GraphView.vue`

**Files:**
- Create: `web/src/views/GraphView.vue`
- Create: `web/src/__tests__/views/GraphView.test.ts`

- [ ] **Step 1: Write the failing component tests**

Create `web/src/__tests__/views/GraphView.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import { createRouter, createWebHistory } from 'vue-router'
import GraphView from '@/views/GraphView.vue'

// Mock 3d-force-graph — jsdom has no WebGL
vi.mock('3d-force-graph', () => ({
  default: vi.fn(() => vi.fn(() => ({
    graphData: vi.fn().mockReturnThis(),
    backgroundColor: vi.fn().mockReturnThis(),
    nodeId: vi.fn().mockReturnThis(),
    nodeLabel: vi.fn().mockReturnThis(),
    nodeColor: vi.fn().mockReturnThis(),
    nodeVal: vi.fn().mockReturnThis(),
    nodeThreeObject: vi.fn().mockReturnThis(),
    nodeThreeObjectExtend: vi.fn().mockReturnThis(),
    linkColor: vi.fn().mockReturnThis(),
    onNodeClick: vi.fn().mockReturnThis(),
    onNodeHover: vi.fn().mockReturnThis(),
    width: vi.fn().mockReturnThis(),
    height: vi.fn().mockReturnThis(),
  })))
}))

// Mock three-spritetext
vi.mock('three-spritetext', () => ({ default: vi.fn().mockImplementation(() => ({ color: '', textHeight: 0 })) }))

// Mock AppHeader to avoid router-link issues in tests
vi.mock('@/components/AppHeader.vue', () => ({ default: { template: '<div />' } }))

const mockApi = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() }))
vi.mock('@/lib/axios', () => ({ default: mockApi }))

function makeRouter() {
  return createRouter({ history: createWebHistory(), routes: [{ path: '/:p(.*)', component: { template: '<div/>' } }] })
}

describe('GraphView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('shows loading state while clips are being fetched', async () => {
    mockApi.get.mockReturnValue(new Promise(() => {})) // never resolves
    const wrapper = mount(GraphView, { global: { plugins: [makeRouter()] } })
    expect(wrapper.find('.graph-loading').exists()).toBe(true)
  })

  it('shows empty state when clips array is empty after load', async () => {
    mockApi.get.mockResolvedValue({ data: [] })
    const wrapper = mount(GraphView, { global: { plugins: [makeRouter()] } })
    await new Promise(r => setTimeout(r, 0)) // flush microtasks
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.graph-empty').exists()).toBe(true)
  })

  it('renders graph canvas when clips are present', async () => {
    mockApi.get.mockResolvedValue({ data: [
      { id: '1', url: 'https://youtu.be/a', platform: 'youtube', title: 'A', tags: ['vue'], lesson: null, next_action: null, ai_summary: null, thumbnail_url: null, created_at: '', updated_at: '' }
    ]})
    const wrapper = mount(GraphView, { global: { plugins: [makeRouter()] } })
    await new Promise(r => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.graph-3d').exists()).toBe(true)
  })
})
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
cd web && npm run test -- GraphView.test
```

Expected: `FAIL` — `Cannot find module '@/views/GraphView.vue'`.

- [ ] **Step 3: Create `web/src/views/GraphView.vue`**

```vue
<template>
  <div class="graph-page">
    <AppHeader />

    <div class="graph-canvas" ref="wrapperRef" @mousemove="onMouseMove">
      <div v-if="loading" class="graph-loading">
        <div class="spinner" />
      </div>
      <div v-else-if="empty" class="graph-empty">
        <p>No clips saved yet.</p>
        <router-link to="/clips" class="empty-link">Go to Clips →</router-link>
      </div>
      <div v-else ref="canvasRef" class="graph-3d" />
    </div>

    <div v-if="!loading && !empty" class="graph-overlay">
      {{ clipStore.clips.length }} clips · {{ tagCount }} tags
    </div>

    <div
      v-if="hovered"
      class="graph-tooltip"
      :style="{ left: mouseX + 14 + 'px', top: mouseY + 14 + 'px' }"
    >
      <template v-if="hovered.type === 'clip'">
        <div class="tooltip-title">{{ hovered.label }}</div>
        <div v-if="hoveredClip?.tags.length" class="tooltip-tags">
          <span v-for="tag in hoveredClip.tags" :key="tag" class="tooltip-pill">{{ tag }}</span>
        </div>
      </template>
      <template v-else>
        <div class="tooltip-title">{{ hovered.label }}</div>
        <div class="tooltip-count">{{ hovered.count }} clip{{ hovered.count === 1 ? '' : 's' }}</div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import ForceGraph3D from '3d-force-graph'
import SpriteText from 'three-spritetext'
import AppHeader from '@/components/AppHeader.vue'
import { useClipStore } from '@/stores/clips'
import { buildGraphData } from '@/lib/buildGraphData'
import type { GraphNode } from '@/lib/buildGraphData'

const router = useRouter()
const clipStore = useClipStore()

const loading  = ref(true)
const canvasRef = ref<HTMLElement | null>(null)
const wrapperRef = ref<HTMLElement | null>(null)
const hovered  = ref<GraphNode | null>(null)
const mouseX   = ref(0)
const mouseY   = ref(0)

let graphInstance: ReturnType<ReturnType<typeof ForceGraph3D>> | null = null

const graphData = computed(() => buildGraphData(clipStore.clips))

const empty = computed(() => !loading.value && clipStore.clips.length === 0)

const tagCount = computed(() =>
  graphData.value.nodes.filter(n => n.type === 'tag').length
)

const hoveredClip = computed(() =>
  hovered.value?.type === 'clip'
    ? clipStore.clips.find(c => c.id === hovered.value!.clipId) ?? null
    : null
)

function tagColor(count: number): string {
  const l = Math.min(35 + count * 8, 75)
  return `hsl(0, 0%, ${l}%)`
}

function initGraph() {
  if (!canvasRef.value) return

  graphInstance = ForceGraph3D()(canvasRef.value)
    .graphData(graphData.value)
    .backgroundColor('#0d0d0d')
    .nodeId('id')
    .nodeLabel(() => '')
    .nodeColor((node: object) => {
      const n = node as GraphNode
      return n.type === 'clip' ? '#ff4444' : tagColor(n.count ?? 1)
    })
    .nodeVal((node: object) => {
      const n = node as GraphNode
      return n.type === 'clip' ? 4 : Math.max(1, (n.count ?? 1) * 0.8)
    })
    .nodeThreeObject((node: object) => {
      const n = node as GraphNode
      if (n.type !== 'tag') return false as unknown as object
      const sprite = new SpriteText(n.label)
      sprite.color = '#888'
      sprite.textHeight = 3
      return sprite as unknown as object
    })
    .nodeThreeObjectExtend((node: object) => (node as GraphNode).type === 'tag')
    .linkColor(() => 'rgba(255, 68, 68, 0.3)')
    .width(wrapperRef.value?.clientWidth ?? window.innerWidth)
    .height(wrapperRef.value?.clientHeight ?? window.innerHeight - 53)
    .onNodeClick((node: object) => {
      const n = node as GraphNode
      if (n.type === 'clip' && n.clipId) {
        router.push(`/clips/${n.clipId}`)
      } else if (n.type === 'tag') {
        router.push(`/clips?tag=${encodeURIComponent(n.label)}`)
      }
    })
    .onNodeHover((node: object | null) => {
      hovered.value = node ? (node as GraphNode) : null
    })
}

// Re-feed data into graph when clips change
watch(graphData, (data) => {
  graphInstance?.graphData(data)
})

// Mount graph once canvasRef is in the DOM
watch(canvasRef, async (el) => {
  if (el) {
    await nextTick()
    initGraph()
  }
})

function onMouseMove(e: MouseEvent) {
  mouseX.value = e.clientX
  mouseY.value = e.clientY
}

onUnmounted(() => {
  graphInstance = null
})

// Load clips on mount
onMounted(async () => {
  if (clipStore.clips.length === 0) {
    await clipStore.fetchClips()
  }
  loading.value = false
})
</script>

<style scoped>
.graph-page {
  min-height: 100vh;
  background: #0d0d0d;
  color: #eee;
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif;
  font-size: 14px;
  -webkit-font-smoothing: antialiased;
  display: flex;
  flex-direction: column;
}

.graph-canvas {
  flex: 1;
  height: calc(100vh - 53px);
  position: relative;
  overflow: hidden;
}

.graph-3d { width: 100%; height: 100%; }

/* Loading spinner */
.graph-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.spinner {
  width: 32px;
  height: 32px;
  border: 2px solid #333;
  border-top-color: #ff4444;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin { to { transform: rotate(360deg); } }

/* Empty state */
.graph-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 12px;
  color: #555;
}

.empty-link {
  color: #ff4444;
  text-decoration: none;
  font-size: 13px;
}
.empty-link:hover { text-decoration: underline; }

/* Counter overlay */
.graph-overlay {
  position: fixed;
  top: 68px;
  left: 24px;
  font-size: 11px;
  color: #444;
  pointer-events: none;
  z-index: 5;
}

/* Hover tooltip */
.graph-tooltip {
  position: fixed;
  background: #252525;
  border: 1px solid #444;
  border-radius: 8px;
  padding: 10px 14px;
  font-size: 12px;
  pointer-events: none;
  z-index: 20;
  max-width: 220px;
}

.tooltip-title {
  color: #eee;
  font-weight: 600;
  margin-bottom: 5px;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.tooltip-count { color: #888; }

.tooltip-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.tooltip-pill {
  background: rgba(255, 68, 68, 0.15);
  border: 1px solid #ff4444;
  color: #ff6666;
  border-radius: 999px;
  padding: 2px 8px;
  font-size: 11px;
}
</style>
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
cd web && npm run test -- GraphView.test
```

Expected: all 3 tests `PASS`.

- [ ] **Step 5: Run full test suite — no regressions**

```bash
cd web && npm run test
```

Expected: all previously passing tests still pass (7 FilterBar failures are pre-existing and unrelated).

- [ ] **Step 6: Verify TypeScript compiles**

```bash
cd web && npx tsc --noEmit
```

Expected: exits 0.

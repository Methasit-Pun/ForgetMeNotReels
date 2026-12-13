<template>
  <div class="graph-page">
    <AppHeader />

    <div class="graph-body">
      <!-- 3D Canvas -->
      <div class="graph-canvas" ref="wrapperRef" @mousemove="onMouseMove">
        <div v-if="loading" class="graph-loading">
          <div class="spinner" />
        </div>
        <div v-else-if="empty" class="graph-empty">
          <p>No clips saved yet.</p>
          <router-link to="/clips" class="empty-link">Go to Clips &rarr;</router-link>
        </div>
        <div v-else ref="canvasRef" class="graph-3d" />
      </div>

      <!-- Main topics, their sub-topics, and the size of what is drawn -->
      <div v-if="!loading && !empty" class="topbar">
        <div v-if="mains.length" class="mains" role="group" aria-label="Main topics">
          <button
            v-for="main in mains"
            :key="main.name"
            type="button"
            class="chip main-chip"
            :style="{ '--tone': main.color }"
            :aria-pressed="topicKey === main.name"
            @click="chooseTopic(main.name)"
          >
            <span class="dot" :style="{ background: main.color }" />{{ main.name }}
            <span class="count">{{ main.size }}</span>
          </button>
          <button
            type="button"
            class="chip main-chip all-chip"
            :aria-pressed="topicKey === ALL_TOPICS"
            title="Draw every clip and keyword. This can be slow with a large library."
            @click="chooseTopic(ALL_TOPICS)"
          >All <span class="count">{{ clipStore.clips.length }}</span></button>
        </div>

        <div v-if="activeMain" class="subs" role="group" :aria-label="`Sub-topics of ${activeMain.name}`">
          <button
            v-for="tag in subShown"
            :key="tag"
            type="button"
            class="chip sub-chip"
            @click="openTag(tag)"
          >#{{ tag }}</button>
          <button v-if="subMore" type="button" class="chip sub-chip more" @click="openPanel">+{{ subMore }} more</button>
        </div>

        <div class="stats">{{ visibleClips.length }} clips &middot; {{ tagCount }} tags</div>
      </div>

      <!-- Right Sidebar -->
      <aside class="graph-sidebar" :class="{ open: sidebarOpen }">
        <!-- Toggle tab (always visible) -->
        <button
          class="sidebar-toggle"
          @click="toggleSidebar"
          :title="sidebarOpen ? 'Hide panel' : 'Show details panel'"
        >
          <span class="toggle-label" aria-hidden="true">{{ sidebarOpen ? '›› ' : '‹‹' }}</span>
          <span class="sheet-label">{{ sidebarOpen ? 'Hide details' : 'Show details' }}</span>
        </button>

        <div class="sidebar-panel">
          <!-- Nothing selected -->
          <div v-if="!selectedNode" class="sidebar-hint">
            <h2 class="panel-title">Knowledge map</h2>
            <p class="help">
              White nodes are keywords and coloured dots are clips. Pick a main topic above to see its clips,
              or choose All to draw everything. Click any node, or pick a sub-topic below. Drag to rotate, scroll to zoom.
            </p>
            <div class="label">{{ activeMain ? `Sub-topics of ${activeMain.name}` : 'Topics' }}</div>
            <div class="chips">
              <button
                v-for="tag in shownTopics"
                :key="tag.id"
                type="button"
                class="chip topic-chip"
                @click="openTag(tag.label)"
              >#{{ tag.label }}</button>
            </div>
            <button
              v-if="topicsToggle"
              type="button"
              class="tag-more"
              :aria-expanded="topicsExpanded"
              @click="toggleTopics"
            >{{ topicsToggle }}</button>
          </div>

          <!-- Clip -->
          <template v-else-if="selectedNode.type === 'clip' && selectedClip">
            <button type="button" class="btn all-topics" @click="showAll">&larr; All topics</button>
            <h2 class="panel-title">{{ selectedClip.title ?? selectedClip.url }}</h2>
            <div v-if="metaLine" class="panel-meta">
              <span class="dot" :style="{ background: clipColor(selectedClip) }" />{{ metaLine }}
            </div>

            <div class="actions">
              <router-link :to="`/clips/${selectedClip.id}?from=graph`" class="btn primary">Read script</router-link>
              <a v-if="originalUrl" class="btn" :href="originalUrl" target="_blank" rel="noopener noreferrer">
                {{ PLATFORM_NAMES[selectedClip.platform] ?? 'Original' }} &#8599;
              </a>
            </div>

            <template v-if="selectedClip.lesson">
              <div class="label">Lesson</div>
              <p class="panel-lesson">{{ lessonText(selectedClip.lesson) }}</p>
            </template>

            <template v-if="selectedClip.ai_summary">
              <div class="label">AI summary</div>
              <p class="panel-text">{{ selectedClip.ai_summary }}</p>
            </template>

            <template v-if="selectedClip.tags.length">
              <div class="label">Tags</div>
              <div class="chips">
                <button
                  v-for="tag in selectedClip.tags"
                  :key="tag"
                  type="button"
                  class="chip tag-chip"
                  @click="openTag(tag)"
                >#{{ tag }}</button>
              </div>
            </template>

            <p v-if="lessonNote(selectedClip.lesson)" class="panel-note">Note: {{ lessonNote(selectedClip.lesson) }}</p>

            <template v-if="related.length">
              <div class="label">Related lessons</div>
              <ul class="lesson-list">
                <li v-for="clip in related" :key="clip.id">
                  <button type="button" class="clip-row" @click="openClip(clip.id)">
                    <small><span class="dot" :style="{ background: clipColor(clip) }" />{{ clip.title ?? clip.url }}</small>
                    <span v-if="clip.lesson">{{ lessonText(clip.lesson) }}</span>
                  </button>
                </li>
              </ul>
            </template>
          </template>

          <!-- Topic -->
          <template v-else-if="selectedNode.type === 'tag'">
            <button type="button" class="btn all-topics" @click="showAll">&larr; All topics</button>
            <h2 class="panel-title">#{{ selectedNode.label }}</h2>
            <div class="panel-meta">{{ selectedNode.count }} clip{{ selectedNode.count === 1 ? '' : 's' }}</div>

            <div class="actions">
              <router-link v-if="readingStart(selectedNode.label)" :to="readingStart(selectedNode.label)!" class="btn primary">
                Read these scripts
              </router-link>
            </div>

            <div class="label">Lessons</div>
            <ul class="lesson-list">
              <li v-for="clip in clipsForTag(selectedNode.label)" :key="clip.id">
                <button type="button" class="clip-row" @click="openClip(clip.id)">
                  <small><span class="dot" :style="{ background: clipColor(clip) }" />{{ clip.title ?? clip.url }}</small>
                  <span v-if="clip.lesson">{{ lessonText(clip.lesson) }}</span>
                </button>
              </li>
            </ul>
          </template>
        </div>
      </aside>
    </div>

    <!-- Hover tooltip -->
    <div
      v-if="hovered"
      class="graph-tooltip"
      :style="{ left: mouseX + 14 + 'px', top: mouseY + 14 + 'px' }"
    >
      <template v-if="hovered.type === 'clip'">
        <div class="tooltip-title">{{ hovered.label }}</div>
        <div v-if="hoveredClip?.lesson" class="tooltip-lesson">{{ lessonText(hoveredClip.lesson) }}</div>
      </template>
      <template v-else>
        <div class="tooltip-title">#{{ hovered.label }}</div>
        <div class="tooltip-count">{{ hovered.count }} clip{{ hovered.count === 1 ? '' : 's' }}</div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, shallowRef, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import ForceGraph3D from '3d-force-graph'
import SpriteText from 'three-spritetext'
import { useRoute, useRouter } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import { nodeMemory } from '@/lib/graphMemory'
import { useClipStore, type Clip } from '@/stores/clips'
import { buildGraphData } from '@/lib/buildGraphData'
import type { GraphLink, GraphNode } from '@/lib/buildGraphData'
import { ALL_TOPICS, DEFAULT_TOPIC, groupMainTopics } from '@/lib/mainTopics'
import { useFoldedList } from '@/lib/foldList'
import { webUrl } from '@/lib/webUrl'
import {
  cameraFor, endId, frameFor, labelSpec, linkColor, linkWidth, neighbours, nodeColor, nodeVal, relatedClips,
  type Selection,
} from '@/lib/graphStyle'

const PANEL_OPEN = 354   // 320px panel + 34px toggle
const PANEL_CLOSED = 34
const SHEET_SHARE = 0.5   // on phones the panel slides up over this much of the graph
const HASHTAG_COLOR = '#eeeeee'
const SUB_LIMIT = 15      // keywords drawn for one main topic, the most used first
const SUB_SHOWN = 8       // keywords listed in the top bar

const clipStore = useClipStore()
const route = useRoute()
const router = useRouter()

const loading     = ref(true)
const canvasRef   = ref<HTMLElement | null>(null)
const wrapperRef  = ref<HTMLElement | null>(null)
const hovered     = ref<GraphNode | null>(null)
const mouseX      = ref(0)
const mouseY      = ref(0)
// Shallow, so this stays the same object the graph library moves around.
const selectedNode = shallowRef<GraphNode | null>(null)
const sidebarOpen  = ref(false)

let graphInstance: InstanceType<typeof ForceGraph3D> | null = null
let near = new Set<string>()
let focusedTag: string | null = null   // while set, only this tag and its clips are shown
let aspect = 1
let fitted = false

// Every clip is sorted into main topics once, so colours stay put as the view changes.
const topics = computed(() => groupMainTopics(clipStore.clips))
const mains = computed(() => topics.value.mains)
const chosen = ref(typeof route.query.topic === 'string' ? route.query.topic : DEFAULT_TOPIC)
// A topic that no longer exists falls back to the first one, or to everything when there is none.
const topicKey = computed(() => {
  if (chosen.value === ALL_TOPICS) return ALL_TOPICS
  return mains.value.find(main => main.name === chosen.value)?.name ?? mains.value[0]?.name ?? ALL_TOPICS
})
const activeMain = computed(() => mains.value.find(main => main.name === topicKey.value) ?? null)
const subTags = computed(() => activeMain.value?.tags.slice(0, SUB_LIMIT) ?? [])
const subShown = computed(() => subTags.value.slice(0, SUB_SHOWN))
const subMore = computed(() => Math.max(0, subTags.value.length - SUB_SHOWN))
const subSet = computed(() => new Set(subTags.value))
const clipColor = (clip: Pick<Clip, 'tags'>) => topics.value.clipColor(clip, topicKey.value)

// A main topic draws only its clips and its keywords; All draws everything.
const visibleClips = computed(() =>
  activeMain.value ? clipStore.clips.filter(c => c.tags.some(tag => subSet.value.has(tag))) : clipStore.clips
)

// The same node objects are reused between filters and visits, so the layout does not jump.
const graphData = computed(() => {
  const data = buildGraphData(visibleClips.value, activeMain.value ? subSet.value : undefined)
  data.nodes = data.nodes.map(node => {
    const cached = nodeMemory.get(node.id)
    if (cached) return Object.assign(cached, node)
    nodeMemory.set(node.id, node)
    return node
  })
  return data
})
const empty      = computed(() => !loading.value && clipStore.clips.length === 0)
const tagCount   = computed(() => graphData.value.nodes.filter(n => n.type === 'tag').length)

const hoveredClip = computed(() =>
  hovered.value?.type === 'clip'
    ? clipStore.clips.find(c => c.id === hovered.value!.clipId) ?? null
    : null
)

const selectedClip = computed(() =>
  selectedNode.value?.type === 'clip' && selectedNode.value.clipId
    ? clipStore.clips.find(c => c.id === selectedNode.value!.clipId) ?? null
    : null
)

function clipsForTag(tag: string) {
  return visibleClips.value.filter(c => c.tags.includes(tag))
}

// The clip page, starting at the topic's first clip that has a script.
function readingStart(tag: string) {
  const list = clipsForTag(tag)
  const first = list.find(c => c.transcript) ?? list[0]
  return first ? `/clips/${first.id}?tag=${encodeURIComponent(tag)}&from=graph` : null
}

// Imported lessons end with their caveat; the design shows it separately.
const lessonText = (lesson: string) => lesson.split(/\s+Note:\s+/)[0]!
const lessonNote = (lesson: string | null) => lesson?.split(/\s+Note:\s+/).slice(1).join(' ') ?? ''

const PLATFORM_NAMES: Record<string, string> = {
  facebook: 'Facebook', youtube: 'YouTube', instagram: 'Instagram', tiktok: 'TikTok',
}

const originalUrl = computed(() => webUrl(selectedClip.value?.url))

const metaLine = computed(() =>
  [selectedClip.value?.category, selectedClip.value?.creator].filter(Boolean).join(' \u00b7 ')
)

const topicList = computed(() =>
  graphData.value.nodes
    .filter(n => n.type === 'tag')
    .sort((a, b) => (b.count ?? 0) - (a.count ?? 0) || a.label.localeCompare(b.label))
)

const { shown: shownTopics, expanded: topicsExpanded, toggle: toggleTopics, toggleLabel: topicsToggle } =
  useFoldedList(() => topicList.value)

function openTag(tag: string) {
  const node = graphData.value.nodes.find(n => n.id === `tag-${tag}`)
  if (node) select(node)
}

function colorOfNode(node: GraphNode): string {
  // Hashtags are white, so they never look like a clip.
  if (node.type === 'tag') return HASHTAG_COLOR
  return clipColor(clipStore.clips.find(c => c.id === node.clipId) ?? { tags: [] })
}

const related = computed(() =>
  selectedClip.value ? relatedClips(selectedClip.value, visibleClips.value) : []
)

const currentSelection = (): Selection => ({ selected: selectedNode.value?.id ?? null, near })

const duration = (ms: number) =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : ms

function makeObject(node: object) {
  const spec = labelSpec(node as GraphNode, currentSelection())
  if (!spec) return false as unknown as object
  const sprite = new SpriteText(spec.text)
  sprite.color = spec.color
  sprite.textHeight = spec.height
  // SpriteText is a three.js Sprite; its types do not declare the inherited position.
  ;(sprite as unknown as { position: { y: number } }).position.y = spec.y
  return sprite as unknown as object
}

function focusIds(): Set<string> | null {
  return focusedTag ? neighbours(`tag-${focusedTag}`, graphData.value.links) : null
}

// Setting the accessors again is what makes the graph library redraw.
function paint() {
  const selected = selectedNode.value?.id ?? null
  const shown = focusIds()
  graphInstance
    ?.nodeColor((node: object) => {
      const n = node as GraphNode
      return nodeColor(n, currentSelection(), colorOfNode(n))
    })
    .nodeThreeObject(makeObject)
    // Hidden nodes keep their place in the layout, so nothing jumps when they come back.
    .nodeVisibility((node: object) => !shown || shown.has((node as GraphNode).id))
    .linkVisibility((link: object) => !shown || endId((link as GraphLink).target) === `tag-${focusedTag}`)
    .linkColor((link: object) => linkColor(link as GraphLink, selected))
    .linkWidth((link: object) => linkWidth(link as GraphLink, selected))
}

// The canvas sits beside the panel, so nodes are never hidden behind it.
function resize() {
  const box = wrapperRef.value
  if (!graphInstance || !box) return
  const narrow = window.matchMedia?.('(max-width: 760px)').matches
  const full = { width: box.clientWidth || window.innerWidth, height: box.clientHeight || window.innerHeight - 53 }
  const side = narrow ? 0 : sidebarOpen.value ? PANEL_OPEN : PANEL_CLOSED
  const bottom = !narrow ? 0 : sidebarOpen.value ? Math.round(full.height * SHEET_SHARE) : PANEL_CLOSED
  const width = full.width - side
  const height = full.height - bottom
  aspect = width / height
  graphInstance.width(width).height(height)
}

function fit() {
  graphInstance?.zoomToFit(duration(700), 60)
}

type Placed = GraphNode & { x: number; y: number; z: number }

// Nodes have no position until the layout has run.
const isPlaced = (node: GraphNode): node is Placed => 'x' in node && 'y' in node && 'z' in node

function focus(node: GraphNode, ms = 900) {
  if (!isPlaced(node)) return
  // A tag frames everything on screen with it, not just itself.
  const ids = node.type === 'tag' ? focusIds() : null
  if (ids) {
    const frame = frameFor(graphData.value.nodes.filter(n => ids.has(n.id)).filter(isPlaced), aspect)
    graphInstance?.cameraPosition(frame.position, frame.center, duration(ms))
    return
  }
  const { x, y, z } = node
  graphInstance?.cameraPosition(cameraFor({ x, y, z }, node.type), node, duration(ms))
}

function select(node: GraphNode | null, move = true) {
  selectedNode.value = node
  near = node ? neighbours(node.id, graphData.value.links) : new Set()
  // A tag takes over the view; anything outside it brings the whole graph back.
  if (node?.type === 'tag') focusedTag = node.label
  else if (!node || !focusIds()?.has(node.id)) focusedTag = null
  if (node) sidebarOpen.value = true
  resize()
  paint()
  if (node && move) focus(node)
  // The address remembers the selection, so Back returns to it.
  const query = { ...topicQuery(), ...(node ? { node: node.id } : {}) }
  if (route.query.node !== query.node) router.replace({ query })
}

function showAll() {
  select(null)
  fit()
}

function openClip(clipId: string) {
  const node = graphData.value.nodes.find(n => n.clipId === clipId)
  if (node) select(node)
}

// The default topic keeps the address clean.
const topicQuery = () => (topicKey.value === DEFAULT_TOPIC ? {} : { topic: topicKey.value })

function chooseTopic(name: string) {
  if (name === topicKey.value) return
  chosen.value = name
  fitted = false   // frame the new view once its layout has settled
  focusedTag = null
  router.replace({ query: topicQuery() })
}

function openPanel() {
  sidebarOpen.value = true
  resize()
}

function toggleSidebar() {
  sidebarOpen.value = !sidebarOpen.value
  resize()
}

function initGraph() {
  if (!canvasRef.value) return

  fitted = false
  // Coming back, every node still has its place, so the layout is left as it was.
  const settled = graphData.value.nodes.every(n => 'x' in n)
  graphInstance = new ForceGraph3D(canvasRef.value)
    .graphData(graphData.value)
    .backgroundColor('#0d0d0d')
    .showNavInfo(false)
    .nodeId('id')
    .nodeLabel(() => '')
    .nodeVal((node: object) => nodeVal(node as GraphNode))
    .nodeThreeObjectExtend(true)
    .nodeResolution(4)   // plain spheres are enough at this size and keep a big graph light
    .linkOpacity(0.25)
    .cooldownTime(settled ? 0 : 6000)
    .onNodeClick((node: object) => select(node as GraphNode))
    .onBackgroundClick(() => select(null, false))
    .onNodeHover((node: object | null) => {
      hovered.value = node ? (node as GraphNode) : null
    })
    .onEngineStop(() => {
      graphInstance?.cooldownTime(6000)
      if (fitted) return
      fitted = true
      if (selectedNode.value) focus(selectedNode.value)
      else fit()
    })
  paint()
  resize()

  const wanted = graphData.value.nodes.find(n => n.id === route.query.node)
  if (wanted) {
    select(wanted, false)
    focus(wanted, 0)
  }
}

watch(graphData, (data) => {
  graphInstance?.graphData(data)
  if (!selectedNode.value) return
  select(data.nodes.find(n => n.id === selectedNode.value?.id) ?? null, false)
})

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
  window.removeEventListener('resize', resize)
  graphInstance?._destructor()
  graphInstance = null
})

onMounted(async () => {
  window.addEventListener('resize', resize)
  if (clipStore.clips.length === 0) {
    await clipStore.fetchClips()
  }
  // A link to a node outside the default topic opens the view that holds it.
  const wanted = route.query.node
  if (typeof wanted === 'string') {
    const clipId = wanted.startsWith('clip-') ? wanted.slice(5) : null
    const reachable = clipId
      ? visibleClips.value.some(c => c.id === clipId)
      : subSet.value.has(wanted.replace(/^tag-/, ''))
    if (!reachable) chosen.value = ALL_TOPICS
  }
  loading.value = false
})
</script>

<style scoped>
.graph-page {
  height: 100vh;
  height: 100dvh;   /* follows the phone's address bar */
  background: #0d0d0d;
  color: #eee;
  font: 14px/1.5 system-ui, 'Segoe UI', Roboto, 'Leelawadee UI', 'Noto Sans Thai', sans-serif;
  -webkit-font-smoothing: antialiased;
  display: flex;
  flex-direction: column;
}

.graph-body { flex: 1; min-height: 0; position: relative; overflow: hidden; }
.graph-canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.graph-3d { width: 100%; height: 100%; }

.graph-loading { display: flex; align-items: center; justify-content: center; height: 100%; }
.spinner {
  width: 32px;
  height: 32px;
  border: 2px solid #2a2a2a;
  border-top-color: #ff4444;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.graph-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 12px;
  color: #a0a0a0;
}
.empty-link { color: #ff4444; text-decoration: none; font-size: 13px; }
.empty-link:hover { text-decoration: underline; }

button { font: inherit; color: inherit; cursor: pointer; }
button:focus-visible, a:focus-visible { outline: 2px solid #ff4444; outline-offset: 2px; }
.dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }

.chips { display: flex; flex-wrap: wrap; gap: 5px; }
.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #151515;
  border: 1px solid #262626;
  border-radius: 999px;
  padding: 2px 10px;
  font-size: 12px;
  color: #a0a0a0;
}
.chip:hover { color: #eee; border-color: #444; }

/* Main topics, sub-topics and counts */
.topbar {
  position: absolute;
  top: 12px;
  left: 14px;
  z-index: 15;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: calc(100% - 380px);
}
.mains, .subs { display: flex; flex-wrap: wrap; gap: 6px; }
.main-chip { padding: 4px 12px; font-size: 13px; transition: color 0.15s, border-color 0.15s, background 0.15s; }
.main-chip .count { color: #666; font-variant-numeric: tabular-nums; }
.main-chip[aria-pressed='true'] {
  color: #eee;
  border-color: var(--tone, #888);
  background: color-mix(in srgb, var(--tone, #888) 16%, #151515);
}
.main-chip[aria-pressed='true'] .count { color: #a0a0a0; }
.all-chip { margin-left: 4px; }
.all-chip[aria-pressed='true'] { --tone: #eeeeee; }
.sub-chip { background: transparent; padding: 1px 9px; font-size: 11px; color: #808080; }
.sub-chip.more { border-style: dashed; }
.stats { font-size: 11px; color: #808080; pointer-events: none; font-variant-numeric: tabular-nums; }

/* Side panel */
.graph-sidebar {
  position: absolute;
  right: 0;
  top: 0;
  height: 100%;
  display: flex;
  z-index: 20;
  width: 34px;          /* collapsed = toggle only */
  overflow: hidden;
  transition: width 0.26s cubic-bezier(0.4, 0, 0.2, 1);
}
.graph-sidebar.open { width: 354px; }

.sidebar-toggle {
  flex-shrink: 0;
  width: 34px;
  height: 100%;
  background: #151515;
  border: none;
  border-left: 1px solid #262626;
  color: #808080;
  padding: 0;
}
.sidebar-toggle:hover { color: #eee; background: #1d1d1d; }
.toggle-label { font-size: 13px; letter-spacing: -2px; font-weight: 700; user-select: none; }
.sheet-label { display: none; font-size: 12px; }
.tag-more {
  background: none;
  border: none;
  color: #999;
  padding: 8px 0 0;
  font-size: 12px;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.tag-more:hover { color: #eee; }

.sidebar-panel {
  flex-shrink: 0;
  width: 320px;
  height: 100%;
  padding: 16px 16px 30px;
  background: rgba(19, 19, 19, 0.96);
  border-left: 1px solid #262626;
  overflow-y: auto;
  overflow-x: hidden;
  scrollbar-width: thin;
  scrollbar-color: #2a2a2a transparent;
}

.panel-title { font-size: 15px; line-height: 1.5; margin: 8px 0; overflow-wrap: anywhere; }
.all-topics + .panel-title { margin-top: 14px; }
.help { color: #808080; margin-bottom: 4px; }

.panel-meta { display: flex; align-items: center; gap: 12px; color: #808080; font-size: 12px; }

.actions { display: flex; flex-wrap: wrap; gap: 8px; margin: 18px 0; }
.btn {
  background: #151515;
  border: 1px solid #262626;
  border-radius: 8px;
  padding: 7px 14px;
  font-size: 13px;
  color: #eee;
  text-decoration: none;
}
.btn:hover { border-color: #555; }
.btn.primary { background: #ff4444; border-color: #ff4444; color: #fff; }

.label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: #808080;
  margin: 22px 0 8px;
}

.panel-lesson {
  margin: 0;
  padding: 14px 16px;
  background: #151515;
  border-left: 3px solid #ff4444;
  border-radius: 0 8px 8px 0;
  font-size: 13px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}
.panel-text { font-size: 13px; line-height: 1.7; overflow-wrap: anywhere; }
.panel-note { color: #d9b25f; font-size: 12px; margin-top: 10px; }

.lesson-list { list-style: none; }
.clip-row {
  display: block;
  width: 100%;
  text-align: left;
  background: none;
  border: none;
  border-bottom: 1px solid #262626;
  padding: 10px 2px;
  overflow-wrap: anywhere;
}
.clip-row:hover { background: #1d1d1d; }
.clip-row small {
  display: flex;
  align-items: center;
  gap: 5px;
  color: #808080;
  font-size: 12px;
  margin-bottom: 2px;
  overflow: hidden;
  white-space: nowrap;
}

/* Tooltip */
.graph-tooltip {
  position: fixed;
  background: #1e1e1e;
  border: 1px solid #333;
  border-radius: 8px;
  padding: 10px 14px;
  font-size: 12px;
  pointer-events: none;
  z-index: 40;
  max-width: 260px;
}
.tooltip-title { color: #eee; font-weight: 600; margin-bottom: 3px; }
.tooltip-lesson, .tooltip-count { color: #a0a0a0; }

@media (max-width: 760px) {
  /* Swipeable rows, so the topics never cover the graph. */
  .topbar { top: 10px; right: 14px; max-width: none; }
  .mains, .subs { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; }
  .main-chip, .sub-chip { flex-shrink: 0; min-height: 32px; }

  /* The side panel becomes a bottom sheet. Its height matches SHEET_SHARE. */
  .graph-sidebar, .graph-sidebar.open {
    flex-direction: column;
    top: auto;
    bottom: 0;
    width: 100%;
    transition: height 0.26s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .graph-sidebar { height: 34px; }
  .graph-sidebar.open { height: 50%; }
  .sidebar-toggle { width: 100%; height: 34px; border-left: none; border-top: 1px solid #262626; }
  .toggle-label { display: none; }
  .sheet-label { display: inline; }
  .sidebar-panel { flex: 1; min-height: 0; width: 100%; height: auto; border-left: none; }
}
@media (prefers-reduced-motion: reduce) {
  .graph-sidebar { transition: none; }
}
</style>

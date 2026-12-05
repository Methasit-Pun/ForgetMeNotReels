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

      <div v-if="!loading && legend.length" class="legend" aria-label="Show or hide topic groups">
        <button
          v-for="group in legend"
          :key="group.name"
          type="button"
          class="chip legend-chip"
          :class="{ off: hidden.has(group.name) }"
          :aria-pressed="!hidden.has(group.name)"
          :title="group.tags.join(', ')"
          @click="toggleGroup(group.name)"
        >
          <span class="dot" :style="{ background: group.color }" />{{ group.name }}
        </button>
      </div>

      <!-- Right Sidebar -->
      <aside class="graph-sidebar" :class="{ open: sidebarOpen }">
        <!-- Toggle tab (always visible) -->
        <button
          class="sidebar-toggle"
          @click="toggleSidebar"
          :title="sidebarOpen ? 'Hide panel' : 'Show details panel'"
        >
          <span class="toggle-label">{{ sidebarOpen ? '›› ' : '‹‹' }}</span>
        </button>

        <div class="sidebar-panel">
          <!-- Nothing selected -->
          <div v-if="!selectedNode" class="sidebar-hint">
            <h2 class="panel-title">Knowledge map</h2>
            <p class="help">
              White nodes are hashtags and coloured dots are clips. Clips with similar colours share related keywords.
              Click either one, or pick a topic below. Drag to rotate, scroll to zoom.
            </p>
            <div class="label">Topics</div>
            <div class="chips">
              <button
                v-for="tag in topicList"
                :key="tag.id"
                type="button"
                class="chip topic-chip"
                @click="openTag(tag.label)"
              >#{{ tag.label }}</button>
            </div>
          </div>

          <!-- Clip -->
          <template v-else-if="selectedNode.type === 'clip' && selectedClip">
            <button type="button" class="btn all-topics" @click="showAll">&larr; All topics</button>
            <h2 class="panel-title">{{ selectedClip.title ?? selectedClip.url }}</h2>
            <div v-if="metaLine" class="panel-meta">
              <span class="dot" :style="{ background: topics.clipColor(selectedClip) }" />{{ metaLine }}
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
                    <small><span class="dot" :style="{ background: topics.clipColor(clip) }" />{{ clip.title ?? clip.url }}</small>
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
                  <small><span class="dot" :style="{ background: topics.clipColor(clip) }" />{{ clip.title ?? clip.url }}</small>
                  <span v-if="clip.lesson">{{ lessonText(clip.lesson) }}</span>
                </button>
              </li>
            </ul>
          </template>
        </div>
      </aside>
    </div>

    <!-- Stats counter -->
    <div v-if="!loading && !empty" class="graph-overlay">
      {{ visibleClips.length }} clips &middot; {{ tagCount }} tags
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
import { useClipStore } from '@/stores/clips'
import { buildGraphData } from '@/lib/buildGraphData'
import type { GraphLink, GraphNode } from '@/lib/buildGraphData'
import { groupTopics } from '@/lib/topicGroups'
import {
  cameraFor, labelSpec, linkColor, linkWidth, neighbours, nodeColor, nodeVal, relatedClips,
  type Selection,
} from '@/lib/graphStyle'

const PANEL_OPEN = 354   // 320px panel + 34px toggle
const PANEL_CLOSED = 34
const HASHTAG_COLOR = '#eeeeee'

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
let fitted = false

const hidden = ref(new Set<string>())   // categories switched off in the legend
// Grouped from every clip, so colours stay put while groups are switched off.
const topics = computed(() => groupTopics(clipStore.clips))
const legend = computed(() => topics.value.groups.filter(group => group.size > 0))
const visibleClips = computed(() =>
  clipStore.clips.filter(c => !hidden.value.has(topics.value.clipGroup(c) ?? ''))
)

// The same node objects are reused between filters and visits, so the layout does not jump.
const graphData = computed(() => {
  const data = buildGraphData(visibleClips.value)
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

// Only web addresses become links.
const originalUrl = computed(() =>
  /^https?:\/\//i.test(selectedClip.value?.url ?? '') ? selectedClip.value!.url : null
)

const metaLine = computed(() =>
  [selectedClip.value?.category, selectedClip.value?.creator].filter(Boolean).join(' \u00b7 ')
)

const topicList = computed(() =>
  graphData.value.nodes
    .filter(n => n.type === 'tag')
    .sort((a, b) => (b.count ?? 0) - (a.count ?? 0) || a.label.localeCompare(b.label))
)

function openTag(tag: string) {
  const node = graphData.value.nodes.find(n => n.id === `tag-${tag}`)
  if (node) select(node)
}

function colorOfNode(node: GraphNode): string {
  // Hashtags are white, so they never look like a clip.
  if (node.type === 'tag') return HASHTAG_COLOR
  return topics.value.clipColor(clipStore.clips.find(c => c.id === node.clipId) ?? { tags: [] })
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

// Setting the accessors again is what makes the graph library redraw.
function paint() {
  const selected = selectedNode.value?.id ?? null
  graphInstance
    ?.nodeColor((node: object) => {
      const n = node as GraphNode
      return nodeColor(n, currentSelection(), colorOfNode(n))
    })
    .nodeThreeObject(makeObject)
    .linkColor((link: object) => linkColor(link as GraphLink, selected))
    .linkWidth((link: object) => linkWidth(link as GraphLink, selected))
}

// The canvas sits beside the panel, so nodes are never hidden behind it.
function resize() {
  const box = wrapperRef.value
  if (!graphInstance || !box) return
  const narrow = window.matchMedia?.('(max-width: 760px)').matches
  const panel = narrow ? 0 : sidebarOpen.value ? PANEL_OPEN : PANEL_CLOSED
  graphInstance
    .width((box.clientWidth || window.innerWidth) - panel)
    .height(box.clientHeight || window.innerHeight - 53)
}

function fit() {
  graphInstance?.zoomToFit(duration(700), 60)
}

function focus(node: GraphNode, ms = 900) {
  const { x, y, z } = node as GraphNode & { x?: number; y?: number; z?: number }
  if (x === undefined || y === undefined || z === undefined) return
  graphInstance?.cameraPosition(cameraFor({ x, y, z }, node.type), node as GraphNode & { x: number; y: number; z: number }, duration(ms))
}

function select(node: GraphNode | null, move = true) {
  selectedNode.value = node
  near = node ? neighbours(node.id, graphData.value.links) : new Set()
  if (node) sidebarOpen.value = true
  resize()
  paint()
  if (node && move) focus(node)
  // The address remembers the selection, so Back returns to it.
  const query = node ? { node: node.id } : {}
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

function toggleGroup(name: string) {
  const next = new Set(hidden.value)
  if (!next.delete(name)) next.add(name)
  hidden.value = next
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
  loading.value = false
})
</script>

<style scoped>
.graph-page {
  min-height: 100vh;
  background: #0d0d0d;
  color: #eee;
  font: 14px/1.5 system-ui, 'Segoe UI', Roboto, 'Leelawadee UI', 'Noto Sans Thai', sans-serif;
  -webkit-font-smoothing: antialiased;
  display: flex;
  flex-direction: column;
}

.graph-body { flex: 1; position: relative; overflow: hidden; height: calc(100vh - 53px); }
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

.graph-overlay {
  position: fixed;
  top: 68px;
  left: 24px;
  font-size: 11px;
  color: #808080;
  pointer-events: none;
  z-index: 5;
}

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

/* Topic group legend */
.legend {
  position: absolute;
  left: 14px;
  bottom: 14px;
  z-index: 15;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  max-width: calc(100% - 380px);
}
.legend-chip.off { opacity: 0.4; }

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
  .legend { top: 40px; bottom: auto; max-width: calc(100% - 60px); }
}
</style>

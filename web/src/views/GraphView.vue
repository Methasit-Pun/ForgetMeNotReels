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

        <!-- Scrollable panel -->
        <div class="sidebar-panel">
          <!-- Empty hint -->
          <div v-if="!selectedNode" class="sidebar-hint">
            <div class="hint-icon">◎</div>
            <p>Click any node<br>to see details</p>
          </div>

          <!-- ── Clip detail ── -->
          <template v-else-if="selectedNode.type === 'clip' && selectedClip">
            <div class="clip-accent" :style="{ background: platformColor(selectedClip.platform) }" />

            <div v-if="selectedClip.thumbnail_url" class="clip-thumb">
              <img :src="selectedClip.thumbnail_url" :alt="selectedClip.title ?? 'thumbnail'" />
            </div>

            <div class="panel-body">
              <div class="meta-row">
                <span
                  class="platform-chip"
                  :style="{
                    background: platformColor(selectedClip.platform) + '1a',
                    color: platformColor(selectedClip.platform),
                    borderColor: platformColor(selectedClip.platform) + '55',
                  }"
                >{{ selectedClip.platform }}</span>
                <span class="clip-date">{{ formatDate(selectedClip.created_at) }}</span>
              </div>

              <h3 class="clip-title">{{ selectedClip.title ?? selectedClip.url }}</h3>

              <div v-if="selectedClip.tags.length" class="detail-block">
                <div class="block-label">Tags</div>
                <div class="tags-wrap">
                  <span
                    v-for="tag in selectedClip.tags"
                    :key="tag"
                    class="tag-chip"
                    @click="router.push(`/clips?tag=${encodeURIComponent(tag)}`)"
                  >{{ tag }}</span>
                </div>
              </div>

              <div v-if="selectedClip.lesson" class="detail-block">
                <div class="block-label">Lesson</div>
                <p class="block-text">{{ selectedClip.lesson }}</p>
              </div>

              <div v-if="selectedClip.next_action" class="detail-block">
                <div class="block-label">Next Action</div>
                <p class="block-text">{{ selectedClip.next_action }}</p>
              </div>

              <div v-if="selectedClip.ai_summary" class="detail-block">
                <div class="block-label">AI Summary</div>
                <p class="block-text">{{ selectedClip.ai_summary }}</p>
              </div>

              <router-link :to="`/clips/${selectedClip.id}`" class="cta-btn">
                Open Full Detail &rarr;
              </router-link>
            </div>
          </template>

          <!-- ── Tag detail ── -->
          <template v-else-if="selectedNode.type === 'tag'">
            <div class="panel-body">
              <div class="tag-hero">
                <span class="tag-hash">#</span>{{ selectedNode.label }}
              </div>
              <div class="tag-sub">
                <span class="count-pill">{{ selectedNode.count }} clip{{ selectedNode.count === 1 ? '' : 's' }}</span>
              </div>

              <div class="detail-block">
                <div class="block-label">Clips using this tag</div>
                <ul class="clip-list">
                  <li
                    v-for="clip in clipsForTag(selectedNode.label)"
                    :key="clip.id"
                    class="clip-row"
                    @click="openClipInSidebar(clip.id)"
                  >
                    <span class="clip-dot" :style="{ background: platformColor(clip.platform) }" />
                    <span class="clip-row-title">{{ clip.title ?? clip.url }}</span>
                  </li>
                </ul>
              </div>

              <router-link
                :to="`/clips?tag=${encodeURIComponent(selectedNode.label)}`"
                class="cta-btn"
              >
                Filter by this tag &rarr;
              </router-link>
            </div>
          </template>
        </div>
      </aside>
    </div>

    <!-- Stats counter -->
    <div v-if="!loading && !empty" class="graph-overlay">
      {{ clipStore.clips.length }} clips &middot; {{ tagCount }} tags
    </div>

    <!-- Hover tooltip -->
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

const loading     = ref(true)
const canvasRef   = ref<HTMLElement | null>(null)
const wrapperRef  = ref<HTMLElement | null>(null)
const hovered     = ref<GraphNode | null>(null)
const mouseX      = ref(0)
const mouseY      = ref(0)
const selectedNode = ref<GraphNode | null>(null)
const sidebarOpen  = ref(false)

let graphInstance: ReturnType<ReturnType<typeof ForceGraph3D>> | null = null

const graphData  = computed(() => buildGraphData(clipStore.clips))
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

const PLATFORM_COLORS: Record<string, string> = {
  youtube:   '#FF0000',
  facebook:  '#1877F2',
  instagram: '#E1306C',
  tiktok:    '#69C9D0',
  other:     '#888888',
}

function platformColor(platform: string | undefined): string {
  return PLATFORM_COLORS[platform ?? 'other'] ?? PLATFORM_COLORS.other
}

function tagColor(count: number): string {
  const l = Math.min(35 + count * 8, 75)
  return `hsl(0, 0%, ${l}%)`
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

function clipsForTag(tag: string) {
  return clipStore.clips.filter(c => c.tags.includes(tag))
}

function openClipInSidebar(clipId: string) {
  const node = graphData.value.nodes.find(n => n.clipId === clipId)
  if (node) selectedNode.value = node
}

function toggleSidebar() {
  sidebarOpen.value = !sidebarOpen.value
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
      if (n.type === 'tag') return tagColor(n.count ?? 1)
      return platformColor(n.platform)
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
    .linkColor(() => 'rgba(220, 220, 220, 0.12)')
    .width(wrapperRef.value?.clientWidth ?? window.innerWidth)
    .height(wrapperRef.value?.clientHeight ?? window.innerHeight - 53)
    .onNodeClick((node: object) => {
      selectedNode.value = node as GraphNode
      sidebarOpen.value = true
    })
    .onNodeHover((node: object | null) => {
      hovered.value = node ? (node as GraphNode) : null
    })
}

watch(graphData, (data) => {
  graphInstance?.graphData(data)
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
  graphInstance = null
})

onMounted(async () => {
  if (clipStore.clips.length === 0) {
    await clipStore.fetchClips()
  }
  loading.value = false
})
</script>

<style scoped>
/* ── Page shell ─────────────────────────────────────────────── */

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

.graph-body {
  flex: 1;
  position: relative;
  overflow: hidden;
  height: calc(100vh - 53px);
}

/* ── Canvas ─────────────────────────────────────────────────── */

.graph-canvas {
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
}

.graph-3d { width: 100%; height: 100%; }

.graph-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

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
  color: #555;
}

.empty-link {
  color: #ff4444;
  text-decoration: none;
  font-size: 13px;
}
.empty-link:hover { text-decoration: underline; }

.graph-overlay {
  position: fixed;
  top: 68px;
  left: 24px;
  font-size: 11px;
  color: #444;
  pointer-events: none;
  z-index: 5;
}

/* ── Sidebar ────────────────────────────────────────────────── */

.graph-sidebar {
  position: absolute;
  right: 0;
  top: 0;
  height: 100%;
  display: flex;
  flex-direction: row;
  z-index: 20;
  width: 34px;          /* collapsed = toggle only */
  overflow: hidden;
  transition: width 0.26s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: -6px 0 28px rgba(0, 0, 0, 0.55);
}

.graph-sidebar.open {
  width: 318px;         /* 34px toggle + 284px panel */
}

/* Toggle tab */
.sidebar-toggle {
  flex-shrink: 0;
  width: 34px;
  height: 100%;
  background: #191919;
  border: none;
  border-left: 1px solid #2c2c2c;
  cursor: pointer;
  color: #555;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  transition: color 0.18s, background 0.18s;
}

.sidebar-toggle:hover {
  color: #bbb;
  background: #212121;
}

.toggle-label {
  font-size: 13px;
  letter-spacing: -2px;
  line-height: 1;
  font-weight: 700;
  user-select: none;
}

/* Scrollable panel */
.sidebar-panel {
  flex-shrink: 0;
  width: 284px;
  height: 100%;
  background: #131313;
  border-left: 1px solid #1f1f1f;
  overflow-y: auto;
  overflow-x: hidden;
}

.sidebar-panel::-webkit-scrollbar { width: 3px; }
.sidebar-panel::-webkit-scrollbar-track { background: transparent; }
.sidebar-panel::-webkit-scrollbar-thumb { background: #2a2a2a; border-radius: 2px; }

/* Empty hint */
.sidebar-hint {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 12px;
  text-align: center;
  color: #3a3a3a;
  line-height: 1.65;
  font-size: 13px;
  padding: 24px;
}

.hint-icon {
  font-size: 30px;
  opacity: 0.5;
}

/* Accent stripe */
.clip-accent {
  height: 3px;
  width: 100%;
}

/* Thumbnail */
.clip-thumb {
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #0d0d0d;
  overflow: hidden;
}

.clip-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* Body padding */
.panel-body {
  padding: 16px 16px 24px;
}

/* Meta row: platform chip + date */
.meta-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  flex-wrap: wrap;
}

.platform-chip {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid;
  flex-shrink: 0;
}

.clip-date {
  font-size: 11px;
  color: #444;
  margin-left: auto;
}

/* Clip title */
.clip-title {
  font-size: 13px;
  font-weight: 600;
  color: #d8d8d8;
  line-height: 1.5;
  margin: 0 0 18px;
  word-break: break-word;
}

/* Detail blocks */
.detail-block {
  margin-bottom: 15px;
}

.block-label {
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: #444;
  margin-bottom: 6px;
}

.block-text {
  font-size: 12px;
  color: #888;
  line-height: 1.65;
  margin: 0;
}

/* Tags */
.tags-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.tag-chip {
  font-size: 11px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid #2e2e2e;
  color: #777;
  border-radius: 999px;
  padding: 2px 9px;
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s;
}

.tag-chip:hover {
  color: #ccc;
  border-color: #555;
}

/* CTA button */
.cta-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 20px;
  padding: 9px 14px;
  border: 1px solid #262626;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 500;
  color: #666;
  text-decoration: none;
  transition: color 0.18s, border-color 0.18s, background 0.18s;
}

.cta-btn:hover {
  color: #ccc;
  border-color: #444;
  background: rgba(255, 255, 255, 0.04);
}

/* Tag hero */
.tag-hero {
  font-size: 22px;
  font-weight: 700;
  color: #ccc;
  margin-bottom: 8px;
  word-break: break-all;
  line-height: 1.3;
}

.tag-hash {
  color: #3a3a3a;
  margin-right: 1px;
}

.tag-sub {
  margin-bottom: 22px;
}

.count-pill {
  font-size: 11px;
  color: #555;
  background: #1c1c1c;
  border: 1px solid #262626;
  padding: 3px 10px;
  border-radius: 999px;
}

/* Clip list inside tag detail */
.clip-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.clip-row {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 6px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;
}

.clip-row:hover {
  background: rgba(255, 255, 255, 0.05);
}

.clip-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
  opacity: 0.85;
}

.clip-row-title {
  font-size: 12px;
  color: #888;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  transition: color 0.15s;
}

.clip-row:hover .clip-row-title {
  color: #ccc;
}

/* ── Tooltip ────────────────────────────────────────────────── */

.graph-tooltip {
  position: fixed;
  background: #1e1e1e;
  border: 1px solid #333;
  border-radius: 8px;
  padding: 10px 14px;
  font-size: 12px;
  pointer-events: none;
  z-index: 40;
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

.tooltip-count { color: #666; }

.tooltip-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.tooltip-pill {
  background: rgba(255, 68, 68, 0.12);
  border: 1px solid rgba(255, 68, 68, 0.35);
  color: #ff7777;
  border-radius: 999px;
  padding: 2px 8px;
  font-size: 11px;
}
</style>

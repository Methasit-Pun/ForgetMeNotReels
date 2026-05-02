<template>
  <div class="graph-page">
    <AppHeader />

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

    <div v-if="!loading && !empty" class="graph-overlay">
      {{ clipStore.clips.length }} clips &middot; {{ tagCount }} tags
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
    .linkColor(() => 'rgba(220, 220, 220, 0.75)')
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

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { config, mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import { createRouter, createMemoryHistory, type Router } from 'vue-router'
import GraphView from '@/views/GraphView.vue'
import { nodeMemory } from '@/lib/graphMemory'

// Mock 3d-force-graph (jsdom has no WebGL). Every method is chainable and remembers its arguments.
const graph = vi.hoisted(() => {
  const calls: Record<string, unknown[][]> = {}
  const instance: Record<string, any> = {}
  const methods = [
    'graphData', 'backgroundColor', 'showNavInfo', 'nodeId', 'nodeLabel', 'nodeColor', 'nodeVal',
    'nodeThreeObject', 'nodeThreeObjectExtend', 'linkColor', 'linkWidth', 'linkOpacity', 'cooldownTime',
    'onNodeClick', 'onNodeHover', 'onBackgroundClick', 'onEngineStop', 'width', 'height',
    'cameraPosition', 'zoomToFit', 'pauseAnimation', '_destructor', 'nodeVisibility', 'linkVisibility',
  ]
  for (const name of methods) {
    instance[name] = (...args: unknown[]) => {
      ;(calls[name] ??= []).push(args)
      return instance
    }
  }
  return {
    instance,
    calls,
    last: (name: string): any => calls[name]?.at(-1)?.[0],
    reset: () => Object.keys(calls).forEach((name) => delete calls[name]),
  }
})

vi.mock('3d-force-graph', () => ({ default: vi.fn(function () { return graph.instance }) }))

vi.mock('three-spritetext', () => ({
  default: class {
    color = ''
    textHeight = 0
    position = { y: 0 }
    text: string
    constructor(text: string) { this.text = text }
  },
}))

// Mock AppHeader to avoid router-link issues in tests
vi.mock('@/components/AppHeader.vue', () => ({ default: { template: '<div />' } }))

const mockApi = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() }))
vi.mock('@/lib/axios', () => ({ default: mockApi }))

function makeRouter() {
  return createRouter({ history: createMemoryHistory(), routes: [{ path: '/:p(.*)', component: { template: '<div/>' } }] })
}

const clip = (id: string, title: string, tags: string[], lesson: string | null = null) => ({
  id, url: `https://www.facebook.com/reel/${id}`, platform: 'facebook', title, tags, lesson,
  next_action: null, ai_summary: null, thumbnail_url: null, status: 'unseen', queued: false,
  created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
})

const CLIPS = [
  clip('1', 'First clip', ['design'], 'Keep it simple.'),
  clip('2', 'Second clip', ['design'], 'Show the work.'),
  clip('3', 'Third clip', ['money'], 'Save first.'),
]

let wrapper: VueWrapper
let router: Router

async function mountGraph(clips: Record<string, unknown>[] = CLIPS, path = '/graph') {
  mockApi.get.mockResolvedValue({ data: { clips, meta: { total: clips.length, page: 1, per_page: 100, pages: 1 } } })
  router = makeRouter()
  router.push(path)
  await router.isReady()
  wrapper = mount(GraphView, { global: { plugins: [router] } })
  await flushPromises()
  return wrapper
}

const node = (id: string) => graph.calls.graphData![0]![0] && (graph.calls.graphData![0]![0] as any).nodes.find((n: any) => n.id === id)

async function clickNode(id: string) {
  const target = Object.assign(node(id), { x: 100, y: 0, z: 0 })
  graph.last('onNodeClick')(target)
  await flushPromises()
  return target
}

const colorOf = (id: string) => graph.last('nodeColor')(node(id))

describe('GraphView', () => {
  beforeEach(() => {
    // The shared setup installs one store for the whole file; each test needs its own.
    const pinia = createPinia()
    setActivePinia(pinia)
    config.global.plugins = [pinia]
    vi.clearAllMocks()
    graph.reset()
    nodeMemory.clear()
  })

  afterEach(() => {
    wrapper?.unmount()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('shows loading state while clips are being fetched', () => {
    mockApi.get.mockReturnValue(new Promise(() => {})) // never resolves
    wrapper = mount(GraphView, { global: { plugins: [makeRouter()] } })
    expect(wrapper.find('.graph-loading').exists()).toBe(true)
  })

  it('shows empty state when clips array is empty after load', async () => {
    await mountGraph([])
    expect(wrapper.find('.graph-empty').exists()).toBe(true)
  })

  it('renders graph canvas when clips are present', async () => {
    await mountGraph()
    expect(wrapper.find('.graph-3d').exists()).toBe(true)
  })

  it('labels topics in bright text and leaves clips unlabelled', async () => {
    await mountGraph()
    const makeObject = graph.last('nodeThreeObject')
    expect(makeObject(node('tag-design'))).toMatchObject({ text: 'design', color: '#eeeeee', textHeight: 10 })
    expect(makeObject(node('clip-1'))).toBe(false)
  })

  it('dims unrelated nodes and flies to the clicked one', async () => {
    await mountGraph()
    const target = await clickNode('tag-design')

    expect(colorOf('clip-3')).toBe('#2b2b2b')
    expect(colorOf('clip-1')).not.toBe('#2b2b2b')
    expect(graph.calls.cameraPosition!.at(-1)![1]).toEqual({ x: target.x, y: 0, z: 0 })
    expect(graph.calls.cameraPosition!.at(-1)![2]).toBe(900)
  })

  it('does not animate the camera when the user prefers reduced motion', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduced-motion') }))
    await mountGraph()
    await clickNode('tag-design')
    expect(graph.calls.cameraPosition!.at(-1)![2]).toBe(0)
  })

  it('shows the lessons of related clips for a selected clip', async () => {
    await mountGraph()
    await clickNode('clip-1')

    const panel = wrapper.find('.sidebar-panel').text()
    expect(panel).toContain('Related lessons')
    expect(panel).toContain('Show the work.')
    expect(panel).not.toContain('Save first.')
  })

  it('clears the selection and fits the graph from "All topics"', async () => {
    await mountGraph()
    await clickNode('tag-design')
    await wrapper.find('.all-topics').trigger('click')

    expect(colorOf('clip-3')).not.toBe('#2b2b2b')
    expect(graph.calls.zoomToFit!.at(-1)).toEqual([700, 60])
    expect(wrapper.find('.sidebar-hint').exists()).toBe(true)
  })

  it('clears the selection without moving the camera on a background click', async () => {
    await mountGraph()
    await clickNode('tag-design')
    graph.last('onBackgroundClick')()
    await flushPromises()

    expect(colorOf('clip-3')).not.toBe('#2b2b2b')
    expect(graph.calls.zoomToFit).toBeUndefined()
  })

  it('fits the graph the first time the layout settles only', async () => {
    await mountGraph()
    graph.last('onEngineStop')()
    graph.last('onEngineStop')()
    expect(graph.calls.zoomToFit).toHaveLength(1)
  })

  it('keeps the canvas beside the side panel', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1200)
    await mountGraph()
    expect(graph.last('width')).toBe(1200 - 34)

    await clickNode('tag-design')
    expect(graph.last('width')).toBe(1200 - 354)
  })

  it('releases the 3D scene when the page is left', async () => {
    await mountGraph()
    wrapper.unmount()
    expect(graph.calls._destructor).toHaveLength(1)
  })

  describe('coming back to the graph', () => {
    const settleAll = () => (graph.calls.graphData![0]![0] as any).nodes.forEach((n: any, i: number) => Object.assign(n, { x: 100 + i, y: 0, z: 0 }))

    it('keeps the selection in the address', async () => {
      await mountGraph()
      await clickNode('tag-design')
      expect(router.currentRoute.value.query).toEqual({ node: 'tag-design' })

      graph.last('onBackgroundClick')()
      await flushPromises()
      expect(router.currentRoute.value.query).toEqual({})
    })

    it('selects the node named in the address', async () => {
      await mountGraph(CLIPS, '/graph?node=tag-design')
      expect(wrapper.find('.panel-title').text()).toBe('#design')
      expect(colorOf('clip-3')).toBe('#2b2b2b')
    })

    it('shows the same layout, already zoomed in, without animating', async () => {
      await mountGraph()
      settleAll()
      await clickNode('tag-design')
      wrapper.unmount()
      graph.reset()

      await mountGraph(CLIPS, '/graph?node=tag-design')

      expect(node('tag-design').x).toBe(100)
      expect(graph.calls.cooldownTime![0]).toEqual([0])
      expect(graph.calls.cameraPosition!.at(-1)![1]).toMatchObject({ y: 0, z: 0 })
      expect(graph.calls.cameraPosition!.at(-1)![2]).toBe(0)

      graph.last('onEngineStop')()
      expect(graph.calls.cooldownTime!.at(-1)).toEqual([6000])
    })
  })

  describe('topic groups', () => {
    const latest = () => graph.calls.graphData!.at(-1)![0] as { nodes: any[] }
    const ids = () => latest().nodes.map((n) => n.id).sort()
    const legend = (name: string) => wrapper.findAll('.legend-chip').find((chip) => chip.text() === name)!

    it('colours clips by related keywords, not by source', async () => {
      await mountGraph()
      expect(colorOf('clip-1')).toBe(colorOf('clip-2'))
      expect(colorOf('clip-1')).not.toBe(colorOf('clip-3'))
      expect(colorOf('clip-1')).not.toBe('#1877F2')
    })

    it('gives every hashtag the same white, unlike any clip', async () => {
      await mountGraph()
      expect(colorOf('tag-design')).toBe('#eeeeee')
      expect(colorOf('tag-money')).toBe('#eeeeee')
      expect(colorOf('clip-1')).not.toBe('#eeeeee')
    })

    it('lists the groups in a legend', async () => {
      await mountGraph()
      expect(wrapper.findAll('.legend-chip').map((chip) => chip.text())).toEqual(['design', 'money'])
    })

    it('hides a group and brings it back where it was', async () => {
      await mountGraph()
      const before = latest().nodes.find((n) => n.id === 'clip-1')
      Object.assign(before, { x: 5, y: 6, z: 7 })

      await legend('money').trigger('click')
      await flushPromises()
      expect(ids()).toEqual(['clip-1', 'clip-2', 'tag-design'])
      expect(latest().nodes.find((n) => n.id === 'clip-1')).toBe(before)
      expect(legend('money').attributes('aria-pressed')).toBe('false')

      await legend('money').trigger('click')
      await flushPromises()
      expect(ids()).toEqual(['clip-1', 'clip-2', 'clip-3', 'tag-design', 'tag-money'])
    })

    it('drops the selection when its group is hidden', async () => {
      await mountGraph()
      await clickNode('clip-3')
      await legend('money').trigger('click')
      await flushPromises()
      expect(wrapper.find('.sidebar-hint').exists()).toBe(true)
    })

    it('keeps the legend reachable when every group is hidden', async () => {
      await mountGraph()
      await legend('design').trigger('click')
      await legend('money').trigger('click')
      await flushPromises()
      expect(wrapper.findAll('.legend-chip')).toHaveLength(2)
      expect(wrapper.find('.graph-empty').exists()).toBe(false)
    })
  })

  describe('focusing on a tag', () => {
    const visible = () => ['clip-1', 'clip-2', 'clip-3', 'tag-design', 'tag-money']
      .filter((id) => graph.last('nodeVisibility')(node(id)))
    const linkShown = (source: string, target: string) => graph.last('linkVisibility')({ source, target })

    it('shows only the tag and its clips', async () => {
      await mountGraph()
      await clickNode('tag-design')

      expect(visible()).toEqual(['clip-1', 'clip-2', 'tag-design'])
      expect(linkShown('clip-1', 'tag-design')).toBe(true)
      expect(linkShown('clip-3', 'tag-money')).toBe(false)
    })

    it('hides the other tags of those clips', async () => {
      await mountGraph([clip('1', 'First clip', ['design', 'money'])])
      await clickNode('tag-design')
      expect(graph.last('nodeVisibility')(node('tag-money'))).toBe(false)
      expect(linkShown('clip-1', 'tag-money')).toBe(false)
    })

    it('zooms on the middle of the subgraph', async () => {
      await mountGraph()
      Object.assign(node('clip-1'), { x: 200, y: 0, z: 0 })
      Object.assign(node('clip-2'), { x: 300, y: 0, z: 0 })
      Object.assign(node('clip-3'), { x: -900, y: 0, z: 0 })
      await clickNode('tag-design') // the tag sits at x = 100

      const [position, lookAt] = graph.calls.cameraPosition!.at(-1) as { x: number }[]
      expect(lookAt!.x).toBe(200)
      expect(position!.x).toBeGreaterThan(200)
    })

    it('stays focused while reading one of its clips', async () => {
      await mountGraph()
      await clickNode('tag-design')
      await clickNode('clip-1')
      expect(visible()).toEqual(['clip-1', 'clip-2', 'tag-design'])
    })

    it('moves the focus to another tag', async () => {
      await mountGraph()
      await clickNode('tag-design')
      await clickNode('tag-money')
      expect(visible()).toEqual(['clip-3', 'tag-money'])
    })

    it.each([
      ['"All topics"', () => wrapper.find('.all-topics').trigger('click')],
      ['a background click', () => graph.last('onBackgroundClick')()],
    ])('shows everything again after %s', async (_name, leave) => {
      await mountGraph()
      await clickNode('tag-design')
      await leave()
      await flushPromises()
      expect(visible()).toHaveLength(5)
      expect(linkShown('clip-3', 'tag-money')).toBe(true)
    })

    it('starts focused when the address names a tag', async () => {
      await mountGraph(CLIPS, '/graph?node=tag-money')
      expect(visible()).toEqual(['clip-3', 'tag-money'])
    })

    it('folds a long topic list', async () => {
      await mountGraph([clip('1', 'Many', Array.from({ length: 12 }, (_, i) => `t${i}`))])
      expect(wrapper.findAll('.topic-chip')).toHaveLength(10)

      await wrapper.find('.tag-more').trigger('click')
      expect(wrapper.findAll('.topic-chip')).toHaveLength(12)
    })
  })

  describe('side panel', () => {
    const FULL = [
      {
        ...clip('1', 'First clip', ['design', 'colour'], 'Keep it simple. Note: captions are rough.'),
        category: 'Career', creator: 'Sample Maker', next_action: 'Try it on Monday', thumbnail_url: 'https://example.com/a.jpg',
      },
      clip('2', 'Second clip', ['design'], 'Show the work.'),
    ]

    it('shows the clip as title, meta line, actions, lesson and tags', async () => {
      await mountGraph(FULL)
      await clickNode('clip-1')

      expect(wrapper.find('.panel-title').text()).toBe('First clip')
      expect(wrapper.find('.panel-meta').text()).toBe('Career · Sample Maker')
      expect(wrapper.find('.panel-lesson').text()).toBe('Keep it simple.')
      expect(wrapper.find('.panel-note').text()).toBe('Note: captions are rough.')
      expect(wrapper.findAll('.tag-chip').map((chip) => chip.text())).toEqual(['#design', '#colour'])
      expect(wrapper.text()).not.toContain('Try it on Monday')
      expect(wrapper.find('.sidebar-panel img').exists()).toBe(false)
    })

    it('offers the script and the original video', async () => {
      await mountGraph(FULL)
      await clickNode('clip-1')

      const [script, original] = wrapper.findAll('.actions a')
      expect(script!.text()).toBe('Read script')
      expect(script!.attributes('href')).toBe('/clips/1?from=graph')
      expect(original!.text()).toBe('Facebook ↗')
      expect(original!.attributes()).toMatchObject({ href: FULL[0]!.url, target: '_blank', rel: 'noopener noreferrer' })
    })

    it('does not link to an address that is not http or https', async () => {
      await mountGraph([{ ...FULL[0]!, url: 'javascript:alert(1)' }])
      await clickNode('clip-1')
      expect(wrapper.findAll('.actions a')).toHaveLength(1)
    })

    it('shows a topic with its lessons and a way to read the scripts', async () => {
      await mountGraph(FULL)
      await clickNode('tag-design')

      expect(wrapper.find('.panel-title').text()).toBe('#design')
      expect(wrapper.find('.panel-meta').text()).toBe('2 clips')
      expect(wrapper.find('.actions a').text()).toBe('Read these scripts')
      expect(wrapper.find('.actions a').attributes('href')).toBe('/clips/1?tag=design&from=graph')
      expect(wrapper.find('.sidebar-panel').text()).toContain('Show the work.')
    })

    it('starts reading a topic at its first clip that has a script', async () => {
      await mountGraph([FULL[0]!, { ...FULL[1]!, transcript: 'words' }])
      await clickNode('tag-design')
      expect(wrapper.find('.actions a').attributes('href')).toBe('/clips/2?tag=design&from=graph')
    })

    it('lists the topics, most used first, when nothing is selected', async () => {
      await mountGraph(FULL)
      expect(wrapper.findAll('.topic-chip').map((chip) => chip.text())).toEqual(['#design', '#colour'])

      await wrapper.findAll('.topic-chip')[0]!.trigger('click')
      await flushPromises()
      expect(wrapper.find('.panel-title').text()).toBe('#design')
    })
  })
})

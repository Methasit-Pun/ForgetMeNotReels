# ForgetMeNot Library: Design System

A dark, reading-first interface for saved short videos: browse them, read their scripts, and explore how their lessons connect on a 3D topic graph.

This document describes the code in this folder as it is. Where a value comes from a library default and not from our code, it says so.

---

## Contents

1. [Principles](#1-principles)
2. [Colour](#2-colour)
3. [Typography](#3-typography)
4. [Spacing, shape and motion](#4-spacing-shape-and-motion)
5. [Components](#5-components)
6. [Screens, section by section](#6-screens-section-by-section)
7. [The 3D graph (three.js)](#7-the-3d-graph-threejs)
8. [How it runs locally](#8-how-it-runs-locally)
9. [Data model](#9-data-model)
10. [Behaviour: routing, search, keyboard](#10-behaviour-routing-search-keyboard)
11. [Responsive rules](#11-responsive-rules)
12. [Accessibility](#12-accessibility)
13. [Security rules](#13-security-rules)
14. [Voice and wording](#14-voice-and-wording)
15. [Porting to Vue](#15-porting-to-vue)
16. [Known limits](#16-known-limits)
17. [Rebuild checklist](#17-rebuild-checklist)

---

## 1. Principles

| Principle | What it means in practice |
|---|---|
| Reading first | The script gets the largest text, widest line height and a capped line length. |
| One accent | Red marks "where you are" and "the main action". Nothing else is red, except the Sales category. |
| Flat layers | Depth comes from three background shades and 1px borders. No shadows, gradients or glows. |
| Colour carries meaning | Multiple hues appear only to identify categories. |
| Same objects everywhere | A reel looks the same in the list, reader, graph and side panel: category dot, headline, lesson. |
| Works without the network | The Library is fully local. Only the 3D graph needs the internet. |

---

## 2. Colour

### 2.1 Core tokens (`style.css`, `:root`)

```css
:root {
  --bg: #0d0d0d;        /* page and 3D canvas */
  --surface: #151515;   /* inputs, chips, buttons, lesson box */
  --surface-2: #1d1d1d; /* selected row, active tab, row hover in panel */
  --fg: #eeeeee;        /* primary text */
  --muted: #a0a0a0;     /* secondary text, inactive tabs, chips */
  --faint: #777777;     /* meta lines, section labels, counts */
  --border: #262626;    /* every divider and outline */
  --accent: #ff4444;    /* primary action, selection, focus */
  --top: 53px;          /* header height */
}
```

### 2.2 One-off colours

| Value | Used for |
|---|---|
| `#d6d6d6` | Script paragraphs (slightly softer than `--fg` for long reading) |
| `#d9b25f` | Caveat notes ("Note: …") |
| `#444444` | Chip hover border; dimmed label text in the graph |
| `#555555` | Button hover border |
| `#ffffff` | Text on the primary button |
| `rgba(255,68,68,0.12)` | Pressed chip background |
| `rgba(255,68,68,0.3)` | Search highlight (`mark`) |
| `rgba(19,19,19,0.96)` | Graph side panel, nearly opaque |

### 2.3 Category colours (`app.js`, `COLORS`)

| Category | Hex | Reels today |
|---|---|---|
| AI, Tech & Design | `#4da3ff` blue | 14 |
| Sales & Negotiation | `#ff4444` red | 11 |
| Career | `#b07cff` purple | 11 |
| Money & Tax | `#4caf50` green | 7 |
| Content & Marketing | `#ffb02e` amber | 4 |
| Other | `#69c9d0` teal | 2 |

Fallback for an unknown category dot: `#888`.

Rules:
- Category colour appears as an 8px dot, or as a graph node. Never as a text colour or a large fill.
- Always pair the dot with the category name somewhere nearby (chip, meta line or legend).
- To add a category, add one line to `COLORS`. Filters and the legend build themselves from the data.

### 2.4 Graph colours (`graph.js`)

| Element | Normal | While something is selected |
|---|---|---|
| Canvas | `#0d0d0d` | same |
| Reel node | its category colour | neighbours keep colour, others `#2b2b2b` |
| Topic node | `#9a9a9a` | neighbours keep it, others `#2b2b2b` |
| Topic label | `#eeeeee` | dimmed `#444444` |
| Reel label | hidden | shown `#bbbbbb` for the selection and its neighbours |
| Link | `#8a8a8a` at 0.25 opacity | connected `#ff4444`, others `#333333` |
| Link width | 0 (thin line) | connected 0.8 |

---

## 3. Typography

### 3.1 Font stack

```css
font: 14px/1.5 system-ui, 'Segoe UI', Roboto, 'Leelawadee UI', 'Noto Sans Thai', sans-serif;
```

No web fonts. `Leelawadee UI` and `Noto Sans Thai` are there so Thai renders properly. Graph tooltips use `system-ui, 'Leelawadee UI', sans-serif`.

### 3.2 Type scale

| Role | Size | Weight | Line height | Colour |
|---|---|---|---|---|
| Reel headline (reader `h1`) | 22px | browser bold | 1.45 | `--fg` |
| Script paragraph | 16px | 400 | **1.9** | `#d6d6d6` |
| Brand | 16px | 700 | 1.5 | `--fg` + accent |
| Lesson box | 15px (13px in graph panel) | 400 | 1.7 | `--fg` |
| Panel title (`h2`) | 15px | browser bold | 1.5 | `--fg` |
| Body, list title | 14px | 400 | 1.5 | `--fg` |
| Button | 13px | 400 | 1.5 | `--fg` |
| Chip, meta, snippet, stats, note | 12px | 400 | 1.5 | `--muted` / `--faint` |
| Row meta, result count | 11px | 400 | 1.5 | `--faint` |
| Section label | 10px | 700, uppercase, `0.09em` tracking | 1.5 | `--faint` |

### 3.3 Rules

- The reader's content is capped at **760px** wide.
- Headlines and scripts use `overflow-wrap: anywhere`, because Thai has no spaces between words and links can be long.
- List headlines clamp to **2 lines**.

---

## 4. Spacing, shape and motion

### 4.1 Spacing in use

| Step | Where |
|---|---|
| 4 to 6px | gaps between chips and tabs, dot to text |
| 8px | gaps between buttons, dot size |
| 10px | list row padding, row padding in the panel |
| 12px | list pane inset |
| 14 to 16px | lesson box padding, panel padding, legend offset |
| 18px | space around the action row |
| 22px | space above a section label |
| 24px | header gap |
| 28px top, `clamp(16px, 5vw, 56px)` sides, 60px bottom | reader padding |

### 4.2 Shape

| Element | Radius |
|---|---|
| Chips | 999px (pill) |
| Inputs, buttons, tabs, list rows | 8px |
| Lesson box | `0 8px 8px 0` with a 3px accent left edge |
| Search highlight | 2px |
| Category dot | 50% |

Borders are always `1px solid var(--border)`. The only thicker strokes are the 3px accent edge on the lesson box and on the selected list row.

### 4.3 Motion

The page chrome has **no CSS transitions**. Movement happens only in the graph:

| Movement | Duration |
|---|---|
| Camera flies to a node | 900ms |
| Zoom to fit (first settle, or "All topics") | 700ms |
| Zoom to fit after a window resize | 400ms, after a 250ms debounce |
| Physics layout runs, then freezes | 6000ms (`cooldownTime`) |
| Delay before flying to a node from "Show in graph" | 300ms |

---

## 5. Components

### 5.1 Header

```
┌──────────────────────────────────────────────────────────────────────┐
│ ForgetMeNotReels   [Library]  3D graph      49 reels · 45 with script · 47 tags │
└──────────────────────────────────────────────────────────────────────┘
```

- Height `--top` (53px), bottom border, 20px side padding.
- Brand: "ForgetMeNot" in `--fg`, "Reels" in `--accent`. Links home.
- Tabs: padding `6px 12px`. Inactive `--muted`. Active has `aria-current`, `--surface-2` fill, `--fg` text.
- Stats sit at the far right in `--faint`. Hidden below 761px.

### 5.2 Search field

- `type="search"`, padding `9px 12px`, `--surface` fill, 8px radius, margin `12px 12px 8px`.
- Placeholder names what is searched and the shortcut: `Search scripts, lessons, tags…  ( / )`.
- Has `aria-label="Search"`.

### 5.3 Chip

Used for category filters, the active tag, tag lists and the graph legend.

| State | Look |
|---|---|
| Default | `--surface`, `--border`, `--muted` text, `2px 10px`, 12px |
| Hover | `--fg` text, `#444` border |
| Pressed (`aria-pressed="true"`) | accent border, 12% red fill, `--fg` text |
| Legend, switched off | 0.4 opacity |

Variants:
- **Category filter:** `Career 11`. One at a time; click again to clear.
- **Active tag:** `#design  ✕`, always pressed.
- **Tag:** `#design`. Click filters the Library, or selects the topic in the graph.
- **Legend:** dot + name. Click hides or shows that category; several can be off.

### 5.4 Buttons

| Type | Look | Examples |
|---|---|---|
| Default | `--surface`, border, `7px 14px`, 13px | Show in graph, ↑ Previous, ↓ Next, ← All topics |
| Primary | accent fill and border, white text | Watch on Facebook ↗, Read script, Read these scripts |
| Disabled | 0.35 opacity, default cursor | Previous on the first item |

One primary button per view. External links end with `↗`.

### 5.5 List row

```
│▌ A short headline that is long enough to wrap onto two lines…   │  ← 2-line clamp
│  ● Creator name · 01:06                                         │  ← 11px faint
│  …words around the first search match, shown when searching…    │  ← only while searching
```

- Padding `9px 10px`, 8px radius, transparent 3px left border.
- Hover `--surface`. Selected `--surface-2` plus accent left border.
- Adds ` · no script` to the meta line when there is no script.
- Snippet: 40 characters before and 70 after the first search word, only if it is in the script.

### 5.6 Section label

Small uppercase caption above each block: `LESSON`, `TAGS`, `SCRIPT`, `TOPICS`, `LESSONS`, `RELATED LESSONS`.

### 5.7 Lesson box

The most important sentence on the page. `--surface` fill, 3px accent left edge, 15px at 1.7. In the graph panel it drops to 13px.

### 5.8 Meta line

12px `--faint`, wraps with `6px 14px` gaps: `● Sales & Negotiation   Creator name   01:06   Saved #8`.

### 5.9 Caveat note

12px `#d9b25f`, prefixed `Note:`. Appears under the tags only when a reel has one.

### 5.10 Lesson list (graph panel)

Full-width buttons separated by bottom borders. First line: dot + headline, `--faint`, one line with ellipsis. Below: the full lesson in `--fg`.

### 5.11 Tooltip (graph hover)

Max width 260px, 12px at 1.5, bold first line.
- Topic: `#design` / `5 reels`
- Reel: headline cut to 80 characters / lesson

### 5.12 Empty and error states

| Where | Text |
|---|---|
| No search results | Nothing matches. Try fewer words or clear a filter. |
| Nothing selected in reader | Pick a reel on the left. |
| Reel without a script | No usable script for this reel. Watch it on Facebook. |
| Graph loading | Loading 3D graph… |
| Graph failed | The 3D graph could not load. It needs an internet connection and WebGL. The Library works without it. |

---

## 6. Screens, section by section

### 6.1 Library

```
┌─────────────────────────────── header (53px) ────────────────────────────────┐
├───────────── 370px ──────────────┬─────────────── remaining ──────────────────┤
│ [ Search scripts, lessons… (/) ] │ ● Category  Creator  01:06  Saved #8       │
│ (AI 14)(Sales 11)(Career 11) …   │ Headline in 22px                           │
│ (#active-tag ✕)                  │ [Watch ↗] [Show in graph] [↑ Prev] [↓ Next]│
│ 49 of 49 reels, newest first     │ LESSON                                     │
│ ───────────────────────────────  │ ▌ one clear takeaway                       │
│ ▌ headline                       │ TAGS  (#negotiation)(#culture)             │
│   ● creator · length             │ Note: …                                    │
│   headline                       │ SCRIPT                                     │
│   ● creator · length             │ paragraph                                  │
│   … scrolls on its own           │ paragraph          … scrolls on its own    │
└──────────────────────────────────┴────────────────────────────────────────────┘
```

CSS grid: `grid-template-columns: 370px 1fr; height: calc(100vh - var(--top))`. The page itself never scrolls; each pane does.

**Left pane**, top to bottom: search, category chips (sorted by size), active tag, result count, list. Newest saved comes first.

**Reader**, top to bottom:
1. Back button (mobile only)
2. Meta line
3. Headline
4. Actions
5. Lesson
6. Tags
7. Caveat note (if any)
8. Script

Opening a different reel scrolls the reader to the top, and keeps the selected row visible in the list.

**Script paragraphs.** Transcripts arrive as one block. Text longer than 420 characters is cut between characters 220 and 420: at a sentence end if there is one, otherwise at the last space. Words are never changed.

### 6.2 3D graph, nothing selected

```
┌──────────────────────────────────────────────┬───────── 320px ─────────┐
│                                              │ Knowledge map           │
│        ○ learning        ● ●                 │ How to read the graph   │
│     ●──○──●        ○ ai tools                │ TOPICS                  │
│           ●─────○──●                         │ (#ai tools)(#learning)  │
│                                              │ (#communication) …      │
│ (●AI)(●Sales)(●Career)(●Money)(●Content)     │ most used first         │
└──────────────────────────────────────────────┴─────────────────────────┘
```

Help text: "Small coloured dots are reels. Labelled nodes are topics. Click either one, or pick a topic below. Drag to rotate, scroll to zoom."

Topics are sorted by number of reels, then alphabetically.

### 6.3 3D graph, topic selected

Panel: `← All topics` → `#communication` → `5 reels` → **Read these scripts** → `LESSONS` → lesson list.

"Read these scripts" opens the Library filtered to that tag, clearing the search and category.

### 6.4 3D graph, reel selected

Panel: `← All topics` → headline → category and creator → **Read script** / Facebook ↗ → `LESSON` → `TAGS` → `RELATED LESSONS`.

Related lessons: other visible reels sharing at least one tag, most shared first, then newest saved, at most **8**.

---

## 7. The 3D graph (three.js)

### 7.1 Libraries

| Package | Version | Job |
|---|---|---|
| `three` | 0.180.0 | WebGL rendering |
| `3d-force-graph` | 1.80.0 | scene, camera, controls, force layout, picking |
| `three-spritetext` | 1.10.0 | text labels that always face the camera |

### 7.2 Loading: one copy of three.js

`index.html`:

```html
<script type="importmap">
{ "imports": {
    "three": "https://esm.sh/three@0.180.0",
    "three/": "https://esm.sh/three@0.180.0/"
} }
</script>
```

`graph.js`:

```js
const [{ default: ForceGraph3D }, { default: SpriteText }] = await Promise.all([
  import('https://esm.sh/3d-force-graph@1.80.0?external=three'),
  import('https://esm.sh/three-spritetext@1.10.0?external=three'),
])
```

`?external=three` tells esm.sh not to bundle its own three.js, so both libraries use the one in the import map. Two copies would give the labels and the scene different three.js classes.

Loading is **lazy**: nothing downloads until the graph tab is first opened. If it fails, `loading` is reset so the next visit tries again.

### 7.3 Graph data

Two kinds of node, one kind of link:

```js
{ id: 'clip-<reelId>', type: 'clip', clipId, label }   // one per reel
{ id: 'tag-<name>',    type: 'tag',  label, count }    // one per tag in use
{ source: 'clip-<reelId>', target: 'tag-<name>' }      // reel has tag
```

Today: 49 reel nodes, 47 topic nodes, 123 links. Reels never link directly to each other; shared topics join them.

Node objects are **cached** by id and reused when filters change, so their positions survive and the layout does not jump.

After layout, the library replaces `link.source` and `link.target` with node objects, so code reads ids through:

```js
const endId = end => (typeof end === 'object' ? end.id : end)
```

### 7.4 Scene setup

```js
graph = new ForceGraph3D(document.getElementById('canvas'))
  .backgroundColor('#0d0d0d')
  .showNavInfo(false)
  .nodeLabel(tooltip)
  .nodeVal(n => (n.type === 'clip' ? 3 : 1 + n.count * 0.9))
  .nodeThreeObjectExtend(true)     // keep the sphere, add the label to it
  .linkOpacity(0.25)
  .cooldownTime(6000)
  .onNodeClick(n => select(n.id, true))
  .onBackgroundClick(() => select(null, false))
```

Forces, camera controls, lighting, sphere opacity and sphere detail are **library defaults**.

### 7.5 Node size

`nodeVal` is a volume. With the library's default relative size of 4, radius ≈ `4 × ∛val`.

| Node | val | Approx. radius |
|---|---|---|
| Any reel | 3 | 5.8 |
| Topic with 1 reel | 1.9 | 5.0 |
| Topic with 3 reels | 3.7 | 6.2 |
| Topic with 6 reels | 6.4 | 7.4 |

### 7.6 Labels

```js
makeObject = n => {
  const dimmed = selected && !near.has(n.id)
  const isTag = n.type === 'tag'
  if (!isTag && !(selected && near.has(n.id))) return false   // plain sphere
  const sprite = new SpriteText(isTag ? n.label : short(headline, 34))
  sprite.color = dimmed ? '#444444' : isTag ? '#eeeeee' : '#bbbbbb'
  sprite.textHeight = isTag ? Math.min(8 + n.count, 18) : 4.5
  sprite.position.y = isTag ? 13 : -9        // topics above, reels below
  return sprite
}
```

- Topics are **always** labelled; bigger topics get bigger text (9 to 18).
- Reels are labelled **only** inside a selection, cut to 34 characters. This keeps the overview readable.

### 7.7 Selection and highlighting

State: `selected` (a node id or null) and `near` (that node plus everything one link away).

`paint()` re-applies colour, label, link colour and link width. Setting the accessor again is what makes the library redraw.

| Action | Result |
|---|---|
| Click a node | select it and fly there |
| Click a topic or lesson in the panel | select it and fly there |
| Click empty space | clear, camera stays |
| "← All topics" | clear and zoom to fit |

### 7.8 Camera

Fly to a node by backing away from it along the line from the centre of the scene:

```js
const distance = n.type === 'tag' ? 170 : 120
const length = Math.hypot(n.x, n.y, n.z) || 1
const ratio = 1 + distance / length
graph.cameraPosition(
  { x: n.x * ratio, y: n.y * ratio, z: n.z * ratio },  // camera position
  n,                                                    // look at
  900)                                                  // ms
```

On the **first** time the layout settles: fly to the selection if there is one, otherwise `zoomToFit(700, 60)` (60px padding). Later settles do not move the camera.

Controls (library default): drag to rotate, scroll to zoom, right-drag to pan.

### 7.9 Category filtering

The legend keeps a `hidden` set. Rebuilding drops hidden reels, then counts topics from what is left, so a topic with no visible reels disappears and sizes update. If the selected node vanishes, the selection clears. "Show in graph" switches the reel's category back on.

### 7.10 Size and performance

```js
const narrow = window.matchMedia('(max-width: 760px)').matches
graph.width(box.clientWidth - (narrow ? 0 : 320))
     .height(box.clientHeight * (narrow ? 0.58 : 1))
```

- The canvas leaves room for the panel, so nodes are never hidden behind it.
- Leaving the tab calls `pauseAnimation()`; returning calls `resumeAnimation()`.

---

## 8. How it runs locally

Double-click `index.html`. No server, no build, no install.

| Technique | Why |
|---|---|
| `data.js` sets `window.CLIPS` | `fetch()` of a local JSON file is blocked on `file://`; a script tag is not |
| `app.js` and `graph.js` are plain scripts | local module files are blocked on `file://` |
| Dynamic `import()` of https modules | allowed from a plain script, and the CDN permits cross-origin loading |
| Hash routing (`#/clip/…`) | works without a server, and Back works |
| `<meta name="referrer" content="no-referrer">` | pages you open learn nothing about this file |

Load order matters: `data.js` → `app.js` → `graph.js`. `app.js` exposes helpers on `window.app`; `graph.js` exposes `window.showInGraph` and calls the first `route()`.

Needs: a current browser with import maps and WebGL. Internet is needed only for the graph.

To use a local server instead (optional):

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

---

## 9. Data model

One object per reel in `data.js`:

| Field | Type | Meaning |
|---|---|---|
| `id` | string | Facebook reel id; used in URLs and node ids |
| `n` | number | saved order, 1 = newest |
| `category` | string | one of the six in section 2.3 |
| `headline` | string | title |
| `creator` | string | who made it |
| `length` | string | `mm:ss` |
| `lesson` | string | one-sentence takeaway |
| `note` | string | caveat, may be empty |
| `url` | string | link to the reel |
| `tags` | string[] | lowercase topics |
| `transcript` | string | script, empty when unusable |

Rebuild from the spreadsheet (needs Python and `openpyxl`):

```powershell
python export_data.py facebook_saved_clips_50.xlsx data.js
```

Tags live in `export_data.py`, one line per reel. The script is written for these 49 reels and stops with an error if the count differs.

Tagging guidance: a few tags per reel; reuse existing tags before inventing new ones, because a tag used once links nothing (11 are used once today).

---

## 10. Behaviour: routing, search, keyboard

### Routes

| Hash | Screen |
|---|---|
| `#/` | Library. On wide screens the newest reel is preselected |
| `#/clip/<id>` | Library with that reel open |
| `#/graph` | 3D graph |

### Search

- Case-insensitive, matches parts of words, so Thai works.
- **Every** word must match somewhere in headline, creator, lesson, category, tags or script.
- Combines with the category and tag filters.
- Matches are highlighted in the list, lesson and script.
- Previous and Next move through the **filtered** list.

### Keyboard (Library only)

| Key | Action |
|---|---|
| `/` | focus search |
| `Esc` | leave search |
| `j` | next reel |
| `k` | previous reel |

Shortcuts are ignored while Ctrl, Alt or Cmd is held, and `j`/`k` are ignored while typing in search.

---

## 11. Responsive rules

Breakpoint: **760px**.

| | Wide (761px and up) | Narrow |
|---|---|---|
| Header stats | shown | hidden |
| Library | list and reader side by side | one at a time; `.reading` class shows the reader |
| Back button | hidden | shown in reader |
| Graph panel | right, 320px | bottom sheet, 42% height |
| Graph canvas | width minus 320px | full width, 58% height |
| Legend | bottom left | top |

```
Narrow graph
┌─────────────────┐
│ (legend chips)  │
│    3D canvas    │ 58%
├─────────────────┤
│    side panel   │ 42%
└─────────────────┘
```

---

## 12. Accessibility

In place:
- Real `button`, `a`, `nav`, `main`, `aside`, `article` elements
- Visible focus: `2px solid var(--accent)`, 2px offset
- `aria-current` on the active tab and row; `aria-pressed` on toggles
- `aria-live="polite"` on the reader
- Topics are all reachable as buttons in the panel, so the graph is usable without clicking the canvas

Gaps to fix if this grows:

| Issue | Detail |
|---|---|
| Faint text contrast | `#777` on `#0d0d0d` is about 4.3:1, just under the 4.5:1 guideline. `#808080` would pass |
| Primary button contrast | white on `#ff4444` is about 3.4:1 |
| Colour-only category in list | the row shows a dot without the category name |
| Motion | camera flights ignore `prefers-reduced-motion` |
| Canvas | the 3D scene has no text alternative beyond the panel |
| Dark only | no light theme |

---

## 13. Security rules

Scripts are text written by other people. Treat them as untrusted.

- Build the page with `textContent` and DOM nodes (the `el()` helper). **Never** put reel text into `innerHTML`.
- The graph tooltip takes an HTML string, so every value passes through `escapeHtml()` first.
- External links use `target="_blank" rel="noopener noreferrer"`.
- If data ever comes from elsewhere, allow only `http` and `https` links.
- Keep `data.js` and the spreadsheet out of public repositories.

---

## 14. Voice and wording

- Plain, short, sentence case.
- Say "reel", "lesson", "script", "topic".
- Buttons say what happens: "Read these scripts", "Show in graph".
- Error messages say what failed and what still works.
- Mark uncertainty openly in the note field rather than silently fixing a script.

---

## 15. Porting to Vue

For ForgetMeNotReels:

| Here | There |
|---|---|
| `app.js` list and reader | a new library view with list and reader components |
| `graph.js` | `GraphView.vue`, which already uses `3d-force-graph` |
| `esm.sh` imports and import map | npm packages; the import map is not needed |
| `window.CLIPS` | the clip store |
| `headline` | `title` |
| `category` | **no field in the app.** Colour by platform, or add a category field |
| `creator`, `length`, `note`, `n` | no fields in the app |
| `url`, `tags`, `lesson`, `transcript` | same ideas, already available on the scripts branch |
| `#/clip/<id>` | a router path |

In Vue, call `graph._destructor()` when the view is removed, so the WebGL context is released. The standalone page never needs this.

---

## 16. Known limits

- The graph needs the internet; the libraries are not bundled.
- Topic labels get small when zoomed far out, and can overlap while the layout settles.
- Groups with no shared tag float apart (the tax reels do).
- Category chip counts are totals; they do not change as you search.
- Auto-generated Thai scripts contain errors.
- Built and checked with 49 reels. Not tested with hundreds.

---

## 17. Rebuild checklist

1. Set the tokens in section 2.1.
2. Build header, then the 370px / 1fr library grid.
3. Add chip, button, row, label and lesson box.
4. Render text only through DOM nodes.
5. Add hash routes, search and shortcuts.
6. Add the import map and lazy graph loading.
7. Build clip and topic nodes with cached objects.
8. Add labels, selection painting and camera flight.
9. Add the side panel's three states.
10. Check at 1280×800 and at phone width, with the network off for the Library.

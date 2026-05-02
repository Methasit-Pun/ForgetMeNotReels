# Smart "Ask" Mode — Clip Discovery
**Date:** 2026-05-02
**Status:** Approved

---

## Purpose

Add a natural language search experience to the `/clips` page. Users type a free-form query (e.g. "internship guideline", "marketing funnel") and get a ranked list of matching clips. Matching is client-side — no AI API calls. Results are scored by field priority and expanded using a built-in keyword relationship map.

---

## Design System Compliance

All new components follow the existing inner-app dark design system:

| Token | Value |
|-------|-------|
| Page background | `#0d0d0d` |
| Card / input background | `#1a1a1a` |
| Border (default) | `#333` |
| Border (hover/focus) | `#555` |
| Accent (active/focus) | `#ff4444` |
| Text (primary) | `#eee` |
| Text (secondary) | `#999` |
| Text (muted) | `#555` |
| Font | `system-ui, 'Segoe UI', Roboto, sans-serif`, 14px |
| Border radius | 6px (inputs, buttons), 10px (cards), 999px (pills) |
| Transition | `0.15s` ease |

---

## Architecture

No backend changes. The feature is entirely in the Vue frontend:

```
web/src/
├── lib/
│   └── searchRelations.ts        ← static keyword → related-terms map
├── stores/
│   └── clips.ts                  ← add searchClips() function
└── components/
    ├── AskBar.vue                 ← ChatGPT-style textarea + Find button
    └── AskResultList.vue          ← ranked result rows with match-reason pills
```

`ClipsView.vue` gains a `mode` ref (`'browse' | 'ask'`) and a toggle row that conditionally renders either the existing `FilterBar + ClipGrid` or the new `AskBar + AskResultList`.

---

## UI — Mode Toggle

A pill-toggle row sits between `BulkImportForm` and the content area in `ClipsView`.

```
[ Browse ]  [ Ask ]
```

- Both buttons share the same pill-button style as `FilterBar`'s tag buttons
- Active button: `background: rgba(255,68,68,0.15)`, `border-color: #ff4444`, `color: #ff6666`
- Inactive button: `background: #252525`, `border-color: #333`, `color: #aaa`
- Switching mode does not affect URL or existing query filters

---

## UI — AskBar Component (`AskBar.vue`)

A full-width textarea + submit button styled to match existing inputs.

**Textarea:**
- `background: #1a1a1a`, `border: 1px solid #333`, `color: #eee`, `border-radius: 6px`
- `padding: 12px`, `font-size: 14px`, `font-family: inherit`, `resize: none`, `rows: 3`
- Focus: `border-color: #ff4444`, `outline: none`
- Placeholder: `"What are you looking for? e.g. internship guideline, marketing funnel..."`
- `placeholder color: #555`

**Find button:**
- `background: #ff4444`, `color: #fff`, `border: none`, `border-radius: 6px`
- `padding: 10px 20px`, `font-size: 13px`, `font-weight: 600`, `cursor: pointer`
- Hover: `background: #e03c3c`
- Positioned below the textarea, aligned right
- Also triggers on `Enter` key (Shift+Enter = new line)

**Empty state (no query submitted yet):**
- Muted centred text: `"Type something to find matching clips"` in `#555`

**Emits:** `search(query: string)` — parent calls `clipStore.searchClips(query)`

---

## UI — AskResultList Component (`AskResultList.vue`)

Receives `results: SearchResult[]` as a prop.

**Each result row:**
- Full-width block, `background: #1a1a1a`, `border: 1px solid #222`, `border-radius: 10px`
- `padding: 12px 16px`, `cursor: pointer` — clicking navigates to `/clips/:id`
- Hover: `border-color: #333`, subtle lift (`translateY(-1px)`)

**Row layout:**
```
[ Clip title (white, 14px, bold)       ]
[ matched in: [tags] [lesson] [title]  ]
```

- Match-reason pills reuse the existing tag-pill style: `background: #252525`, `border: 1px solid #333`, `color: #aaa`, `border-radius: 999px`, `padding: 3px 10px`, `font-size: 11px`
- Field labels: `tags`, `lesson`, `next action`, `title`

**No results state:**
- `"No matching clips found for '[query]'"` in `#555`, centred

**Results header (shown when results > 0):**
- `"X clips matched"` in `#555`, `font-size: 12px`, above the list

---

## Matching Algorithm — `searchClips()` in `clips.ts`

```ts
export interface SearchResult {
  clip: Clip
  score: number
  matchedFields: ('tags' | 'lesson' | 'next_action' | 'title')[]
}
```

**Steps:**
1. Lowercase and split query on whitespace → `tokens: string[]`
2. Expand each token via `searchRelations` map, deduplicate via `Set` → `expandedTokens: string[]` (includes originals; no token appears twice regardless of overlap between entries)
3. For each clip, compute a score by iterating over `expandedTokens`:
   - Tags: **3 pts** if the token is found in at least one tag (max 3 pts per token, regardless of how many tags match)
   - Lesson: **2 pts** if the token is found in `lesson`
   - Next action: **2 pts** if the token is found in `next_action`
   - Title: **1 pt** if the token is found in `title`
4. Track which fields contributed at least 1 hit → `matchedFields`
5. Discard clips with score = 0
6. Sort descending by score
7. Return `SearchResult[]`

Token matching is substring-based (`field.includes(token)`) after lowercasing both sides. Scoring is per token per field — a single token cannot score the same field twice.

---

## Keyword Relationship Map — `searchRelations.ts`

A plain `Record<string, string[]>` exported as `searchRelations`. Each key is a query term; its value is a list of related terms also searched across clip fields.

**Initial entries (~25 terms across marketing, career, product, tech domains):**

```
Marketing / Growth
  bofu      → marketing, funnel, conversion, bottom of funnel, sales
  tofu      → awareness, content, top of funnel, reach, traffic
  mofu      → consideration, nurture, middle of funnel, engagement
  seo       → search, content, traffic, ranking, keywords, organic
  roi       → return, investment, profit, revenue, performance, result
  cta       → call to action, button, click, conversion, prompt
  ab test   → experiment, variant, split test, conversion

Product / UX
  ux        → design, user experience, usability, interface, ui
  mvp       → product, launch, startup, minimum viable, prototype
  kpi       → metric, performance, goal, target, measure, indicator
  sprint    → agile, scrum, iteration, planning, backlog
  wireframe → design, mockup, prototype, ui, layout

Career / Learning
  internship → career, job, work experience, resume, entry level, apply
  resume     → cv, job, career, application, skills, experience
  networking → connect, linkedin, relationship, career, community
  interview  → job, career, preparation, question, answer, hr

Tech / Development
  api        → backend, endpoint, integration, request, rest, http
  ci cd      → deploy, pipeline, github, automation, build, test
  refactor   → clean code, technical debt, improve, restructure
  debug      → error, fix, issue, bug, troubleshoot, log

Finance / Business
  cashflow   → finance, money, revenue, expense, profit, budget
  b2b        → business, sales, client, enterprise, contract
  b2c        → consumer, retail, customer, product, direct
```

The map is one-directional: only query terms are expanded, not clip content.

---

## Data Flow

```
User types query → presses Enter / clicks Find
  → AskBar emits search(query)
  → ClipsView calls clipStore.searchClips(query)
  → searchClips runs algorithm against clips.value (already in store)
  → returns SearchResult[]
  → ClipsView passes results to AskResultList
  → AskResultList renders ranked rows with match-reason pills
  → clicking a row → router.push('/clips/:id')
```

No loading state needed — matching is synchronous and instant.

---

## Error Handling

- Empty query on submit: do nothing (button disabled when input is empty/whitespace)
- No matches: show "No matching clips found" empty state
- Store not yet loaded: `searchClips` returns `[]` (clips array is empty — user will have already seen the skeleton grid load before switching to Ask mode)

---

## Testing

**`clips.ts` store — Vitest unit tests:**
- Returns empty array for empty query
- Scores tag match higher than lesson match
- Expands "bofu" tokens and matches clip with "marketing" tag
- Returns matchedFields correctly per result
- Deduplicates expanded tokens (no double scoring)

**`AskBar.vue` — component test:**
- Emits `search` on Enter key
- Emits `search` on Find button click
- Does not emit on empty / whitespace query
- Shift+Enter does not emit (adds newline)

**`AskResultList.vue` — component test:**
- Renders correct number of result rows
- Shows "No matching clips found" when results array is empty
- Shows match-reason pills for correct fields

---

## Out of Scope

- Server-side search
- AI/LLM-powered semantic matching
- User-managed relationship map
- Pagination of Ask results
- Search history / saved queries

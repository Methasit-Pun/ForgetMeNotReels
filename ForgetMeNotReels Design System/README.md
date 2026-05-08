# ForgetMeNotReels — Design System

> **Never lose a useful video again.**

ForgetMeNotReels is a multi-user video bookmarking web app. Users paste 20+ YouTube, Instagram, or Facebook links in bulk, auto-capture titles and thumbnails, write a *lesson learned* and *next step action* per clip, add tags, then filter and search their personal library.

**Source:** GitHub — `Methasit-Pun/ForgetMeNotReels` (private monorepo)  
Spec: `docs/superpowers/specs/2026-05-01-forgetmenotreels-redesign.md`  
Plan: `docs/superpowers/plans/2026-05-01-forgetmenotreels.md`

---

## Product Overview

| Surface | Stack | Route |
|---------|-------|-------|
| Web App (SPA) | Vue 3 + Vite + Pinia | `/login`, `/clips`, `/clips/:id` |
| API | Rails 7 API-only | `/api/v1/clips`, `/api/v1/tags` |
| Auth | Supabase (Google + GitHub OAuth) | JWT bearer tokens |

### Core Flows
1. **Login** — Google or GitHub OAuth, redirect to `/clips`
2. **Bulk Import** — paste 20+ URLs, auto-fetch titles + thumbnails
3. **Clip Feed** — grid of saved clips, filterable by platform / tag / keyword
4. **Clip Detail** — edit lesson learned, next action, tags inline

---

## CONTENT FUNDAMENTALS

### Voice & Tone
- **Direct and pragmatic.** No fluff. The product solves a concrete problem and says so plainly.
- **Second person ("you").** "Your clips are private to you." "What did you learn from this?"
- **Sentence case everywhere.** "Save clips", "Lesson learned", "Next step action" — no Title Case for labels.
- **Action-first microcopy.** Buttons say what happens: "Save Clips", "Sign out", "Delete clip", "Watch original ↗".
- **No emoji in UI.** Strictly zero emoji in the product interface.
- **Terse field labels.** All-caps, widely-tracked, small: `LESSON LEARNED`, `NEXT STEP ACTION`.
- **Honest about limits.** Failed imports surface clearly: "3 failed" with per-URL reasons.
- **Coming soon** is the only marketing-speak pattern, used sparingly for the AI summary feature.

### Example Copy Patterns
- Tagline: "Never lose a useful video again."
- Empty state: (not yet defined — opportunity to design)
- Button: "Save Clips" / "Saving…" (loading state swaps label, no spinner text)
- Error: "2 failed" + `url — reason` list
- Back navigation: "← Back" (literal arrow, not icon)

---

## VISUAL FOUNDATIONS

### Color System
Two distinct color contexts exist in the product:

**App (dark, primary surface):**
- Background: `#0d0d0d` (near-black)
- Card surface: `#1a1a1a`
- Elevated surface: `#2a2a2a`
- Body text: `#eee`
- Muted text: `#999`, `#888`, `#666`
- Border: `#222`, `#333`, `#555`
- **Primary action (CTA):** `#ff4444` — a bold red used for brand name in app, submit buttons, active tag filters, delete/destructive actions, and "watch" links
- Success: `#4caf50`
- Error/fail: `#ff4444` (same red, dual role)
- Platform badges: YouTube `#ff0000`, Instagram `#c13584`, Facebook `#1877f2`, Other `#444`

**Landing/Homepage (light surface — style.css):**
- Background: `#fff`
- Text: `#6b6375` (muted purple-grey)
- Heading: `#08060d` (near-black)
- Border: `#e5e4e7`
- Code bg: `#f4f3ec` (warm off-white)
- **Brand accent:** `#aa3bff` (electric violet) — used for counter pills, icon strokes, links
- Accent bg: `rgba(170, 59, 255, 0.1)`
- Social button bg: `rgba(244, 243, 236, 0.5)` (warm frosted)
- Shadow: `rgba(0,0,0,0.1) 0 10px 15px -3px, rgba(0,0,0,0.05) 0 4px 6px -2px`

**Dark mode (landing):**
- Background: `#16171d`
- Text: `#9ca3af`
- Heading: `#f3f4f6`
- Border: `#2e303a`
- Code bg: `#1f2028`
- Accent: `#c084fc` (lighter violet for dark bg)

**Logo/brand purple:** `#863bff` (slightly deeper than accent, used in the logo SVG path)

### Typography
- **Font stack:** `system-ui, 'Segoe UI', Roboto, sans-serif` (sans, headings)
- **Monospace:** `ui-monospace, Consolas, monospace` (code blocks, counter pills)
- **Base size:** 18px / 145% line-height / 0.18px letter-spacing (landing); 14px for app UI
- **h1 (landing):** 56px, weight 500, letter-spacing -1.68px
- **h2 (landing):** 24px, weight 500, line-height 118%, letter-spacing -0.24px
- **App brand mark:** 18–24px, weight 700, color `#ff4444`
- **Card title:** 14px, weight 600, color `#eee`, 2-line clamp
- **Labels:** 12px, uppercase, letter-spacing 0.05em, color `#888`
- **Code/counter pill:** 15–16px monospace, padding 4–5px 8–10px, border-radius 4–5px
- **No custom web fonts** — system stack throughout; nearest Google Fonts match would be **Inter** (flagged below)

### Spacing
- Base unit: 4px
- Common gaps: 4px (tag gaps), 6px (small element gaps), 8px (standard gap), 12px (form element gaps), 16px (section padding), 20px (section gaps), 24px (page padding), 32px (generous section padding), 48px (card padding)
- Max content width: 1200px (app), 1126px (landing)

### Backgrounds & Surfaces
- **App:** flat near-black. No gradients, no textures, no images in bg.
- **Landing:** pure white with a subtle left/right border (`1px solid var(--border)`) framing the content column.
- **Cards:** flat `#1a1a1a`, `border-radius: 8px`, no visible border, hover lifts `translateY(-2px)` with `transition: 0.15s`.
- **Thumbnails:** `aspect-ratio: 16/9`, `object-fit: cover`, `border-radius: 8px`. Fallback: darker `#2a2a2a` bg with centered platform badge.

### Animation & Interaction
- **Hover lift:** `transform: translateY(-2px)`, `transition: 0.15s` — clip cards only
- **Shadow on hover:** landing social buttons get `box-shadow: var(--shadow)` on hover, `transition: 0.3s`
- **Border fade:** counter pill gains `border-color: var(--accent-border)` on hover, `transition: 0.3s`
- **No page transitions, no loading spinners** — label changes only ("Saving…", "Loading…")
- **No bounces, no spring animations.** Linear / ease transitions only, very short (0.15–0.3s).

### Borders & Corners
- Cards: `border-radius: 8px`
- Buttons (CTA): `border-radius: 6px`
- Tag pills: `border-radius: 999px` (fully rounded)
- Platform badges: `border-radius: 4px`
- Inputs: `border-radius: 6px`
- No outer shadows on app cards — only lift transform
- Landing social button: `box-shadow` only on hover

### Elevation
- App: no shadows — depth through background color contrast (`#0d0d0d` → `#1a1a1a` → `#2a2a2a`)
- Landing: soft shadow on hover for social buttons

### Iconography
See ICONOGRAPHY section below.

### Color Vibe of Imagery
- The hero image is minimal — a 3D isometric layered block with clean white surfaces and purple/violet edge lighting (gradient: deep purple `#7e14ff` to light `#ede6ff`). Cool-toned, clean, geometric.
- No warm filters, no grain, no photography. Illustration-style only.

---

## ICONOGRAPHY

**Approach:** Two-tier icon system.

**Tier 1 — Stroke icons (purple `#aa3bff`, 1.35px stroke, round caps/joins):**  
Used for product feature icons on the landing page. Found in `web/public/icons.svg` as SVG `<symbol>` elements:
- `documentation-icon` — code/doc file icon (feature: note-taking)
- `social-icon` — person + star icon (feature: user profiles)

**Tier 2 — Filled dark icons (near-black `#08060d`):**  
Used for social/external links in the landing footer:
- `github-icon` — GitHub mark
- `x-icon` — X (Twitter) mark
- `bluesky-icon` — Bluesky butterfly
- `discord-icon` — Discord logo

**Platform badges** use text labels only (`YouTube`, `Instagram`, `Facebook`, `Other`) — no platform icons/logos in the badge component itself.

**No icon font** — all icons are inline SVG symbols via `<use href="/icons.svg#id">`.

**No emoji** anywhere in the product UI.

**Assets:**
- `assets/logo.png` — the ForgetMeNotReels lightning bolt logo (purple `#863bff`)
- `assets/icons.svg` — all UI symbols (copy of `web/public/icons.svg`)
- `assets/hero.png` — 3D isometric hero illustration (purple-lit layered block)

---

## File Index

```
/
├── README.md                        ← This file
├── SKILL.md                         ← Agent skill descriptor
├── colors_and_type.css              ← CSS custom properties (colors + type)
├── assets/
	│   ├── logo.png                     ← Brand logo (lightning bolt, purple)
│   ├── icons.svg                    ← UI icon symbols (SVG sprite)
│   └── hero.png                     ← Hero illustration (3D isometric block)
├── fonts/                           ← (empty — system font stack; see note)
├── preview/                         ← Design System card HTMLs
│   ├── colors-app.html
│   ├── colors-landing.html
│   ├── colors-platform.html
│   ├── colors-semantic.html
│   ├── type-scale.html
│   ├── type-specimens.html
│   ├── spacing-tokens.html
│   ├── spacing-radii.html
│   ├── spacing-shadows.html
│   ├── components-buttons.html
│   ├── components-badges.html
│   ├── components-inputs.html
│   ├── components-cards.html
│   ├── brand-logo.html
│   └── brand-hero.html
└── ui_kits/
    └── web-app/
        ├── README.md
        ├── index.html               ← Interactive prototype (Login → Clips → Detail)
        ├── Components.jsx           ← Shared low-level components
        ├── LoginScreen.jsx          ← Login view
        ├── ClipsScreen.jsx          ← Main feed
        └── ClipDetailScreen.jsx     ← Detail / edit view
```

> **Font note:** The codebase uses `system-ui, 'Segoe UI', Roboto, sans-serif` — no custom web fonts. The nearest Google Fonts match is **Inter** (weight 400–700). All design system files use the system stack directly. If you want to pin a specific font, supply a TTF/WOFF2 and place it in `fonts/`.

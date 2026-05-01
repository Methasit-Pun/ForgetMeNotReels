# ForgetMeNotReels — Web App UI Kit

High-fidelity interactive prototype of the ForgetMeNotReels Vue 3 SPA.
Recreated from the source codebase (`Methasit-Pun/ForgetMeNotReels`).

## Visual style
- Netflix-inspired dark UI: `#141414` bg, `#181818` cards, cinematic gradients
- Brand accent: `#e50914` red (CTA) + `#863bff` purple (logo/brand)
- Typography: system-ui / Helvetica Neue, bold weights, tight tracking
- Cards: 2:3 poster ratio with platform gradient bg + bottom overlay text
- Buttons: flat, bold, no pill — sharp `border-radius: 3px`

## Screens
| Screen | File | Notes |
|--------|------|-------|
| Login | `LoginScreen.jsx` | Google + GitHub OAuth, cinematic dark card |
| Clips feed | `ClipsScreen.jsx` | Netflix poster grid, filter bar, bulk import |
| Clip detail | `ClipDetailScreen.jsx` | Inline edit lesson/next-action/tags, full-bleed gradient bg |

## Components (shared via `Components.jsx`)
- `PlatformBadge` — YouTube/Instagram/Facebook/Other colored badge
- `TagBadge` — semi-transparent chip, removable
- `AppHeader` — sticky header with logo + nav buttons
- `FilterBar` — search, platform select, tag filter chips
- `ClipCard` — 2:3 poster with hover scale + play button overlay
- `BulkImportPanel` — paste URLs textarea + save with result summary

## Usage
Open `index.html` in a browser. Click through:
1. Login → Google or GitHub button
2. Browse clip grid → click any card
3. Edit lesson, next action, tags → Save notes
4. Delete clip or go Back

## Design tokens
All tokens live in `Components.jsx` as the `T` object. Import `colors_and_type.css` from the project root for full CSS custom property coverage.

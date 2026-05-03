# ForgetMeNotReels

Never lose a useful video again.

## What it does

### Clip Management
- Paste 20+ video links in one go — supports **YouTube, Instagram, Facebook, TikTok**, and more
- Each clip is saved with its title and thumbnail, auto-detected from the URL
- Write a **lesson learned** and a **next step action** for each clip
- **Like** clips to mark your favorites

### Search & Discovery
- **Browse mode** — filter clips by platform, tag, or keyword; all filters persist in the URL
- **Ask mode** — type a question or description (e.g. "startup fundraising") and the app finds semantically matching clips, weighted by tags, lessons, and titles

### Tags & Auto-Tagging
- Add **custom tags** to any clip
- **Auto-tagging** analyses your lesson text (triggers at 50+ words) and suggests tags across 30+ business categories (marketing, product, finance, AI, etc.)
- Dismiss suggestions you don't want — they won't reappear

### 3D Graph View
- Interactive **force-directed 3D graph** — clips as red nodes, tags as grey nodes
- Click any node to see clip details or tag connections in a sidebar
- Click a tag node to filter your clip library instantly

### Auth
- Sign in with **Google** (via Supabase) or **GitHub** (OAuth with CSRF protection)
- All clips are private to your account

**Coming soon:** AI-generated transcript summary and bullet-point insights for each clip.

## Monorepo structure

| Directory | Purpose |
|-----------|---------|
| `/api` | Rails 7 API-only — business logic, metadata fetching, JWT auth |
| `/web` | Vue 3 + Vite — frontend SPA |

## Local development

### API

```bash
cd api
cp .env.example .env   # fill in your values
bundle install
rails db:create db:migrate
rails server
```

### Web

```bash
cd web
cp .env.example .env.local   # fill in your values
npm install
npm run dev
```

## Deployment

Both `/api` and `/web` deploy as separate Vercel projects pointing at this repo.
Set **Root Directory** to `api` or `web` in the Vercel project settings.

See `docs/superpowers/specs/2026-05-01-forgetmenotreels-redesign.md` for full architecture details.

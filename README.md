# ForgetMeNotReels

We often come across useful Reels, save or repost them, but end up **forgetting what we learned and never revisit them**


ForgetMeNotReels is an Obsidian-like knowledge base that connects the dots between the content you consume, turning scattered information into meaningful knowledge.

Make your doomscrolling meaningful.

![Vue 3](https://img.shields.io/badge/Vue-3-42b883?logo=vue.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Rails 7](https://img.shields.io/badge/Rails-7-cc0000?logo=ruby-on-rails&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Auth-3ecf8e?logo=supabase&logoColor=white)
![Deployed on Vercel](https://img.shields.io/badge/Deployed-Vercel-black?logo=vercel&logoColor=white)

## What it does

https://github.com/user-attachments/assets/7cc7fde8-79a2-4a67-ab39-cca793c1102f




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

Cover uploads use a public Supabase Storage bucket. Set `SUPABASE_SERVICE_ROLE_KEY`
on the API project (never on the web project). The API creates the `clip-covers`
bucket on the first upload; override its name with `SUPABASE_STORAGE_BUCKET` if needed.

See [design/README.md](design/README.md) for the full design system and component docs.

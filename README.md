# ForgetMeNotReels

Never lose a useful video again.

## What it does

- Paste 20+ video links from YouTube, Instagram, or Facebook in one go
- Each clip is saved with its title and thumbnail, auto-detected from the URL
- Write a **lesson learned** and a **next step action** for each clip
- Add **tags** to organise clips by topic
- Filter and search your saved clips by platform, tag, or keyword
- Log in with Google or GitHub — your clips are private to you

**Coming soon:** AI-generated summary for each clip.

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

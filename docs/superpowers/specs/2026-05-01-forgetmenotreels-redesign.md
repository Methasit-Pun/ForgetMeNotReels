# ForgetMeNotReels — Redesign Spec
**Date:** 2026-05-01
**Status:** Approved

---

## Purpose

ForgetMeNotReels is a multi-user web app for saving video links from any platform (YouTube, Instagram, Facebook) alongside personal notes — lesson learned, next step action, and tags. The goal is to prevent useful reels from being forgotten: users save them once and come back to read their notes.

Future: AI-generated summary per clip (column already provisioned, no migration needed).

---

## Architecture

### Monorepo Structure

```
ForgetMeNotReels/
├── api/                        # Rails 7 API-only
│   ├── app/
│   │   ├── controllers/api/v1/
│   │   │   ├── clips_controller.rb
│   │   │   └── tags_controller.rb
│   │   ├── models/
│   │   │   ├── clip.rb
│   │   │   └── tag.rb
│   │   └── services/
│   │       └── video_metadata_service.rb
│   ├── spec/                   # RSpec
│   ├── .env.example
│   ├── Gemfile
│   └── Dockerfile
├── web/                        # Vue 3 + Vite
│   ├── src/
│   │   ├── views/
│   │   ├── components/
│   │   ├── stores/             # Pinia
│   │   └── lib/supabase.ts
│   ├── .env.example
│   ├── package.json
│   └── Dockerfile
├── .github/
│   └── workflows/
│       ├── api-ci.yml
│       └── web-ci.yml
├── .gitignore
└── README.md
```

### Technology Stack

| Layer | Choice |
|-------|--------|
| Backend | Ruby on Rails 7 (API-only mode) |
| Frontend | Vue 3 + Vite |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth — Google OAuth + GitHub OAuth |
| State management | Pinia |
| HTTP client | Axios |
| Backend tests | RSpec |
| Frontend tests | Vitest |
| CI/CD | GitHub Actions |

### Auth Flow

1. Vue → Supabase OAuth (Google or GitHub)
2. Supabase issues JWT and redirects back to `/clips`
3. Vue stores session via Supabase JS client (`authStore`)
4. Every API request from Vue includes `Authorization: Bearer <JWT>`
5. Rails verifies JWT using Supabase's JWKS endpoint (`/auth/v1/keys`)
6. Rails reads `sub` claim as `user_id` — no custom users table needed

---

## Data Model

```sql
-- auth.users managed by Supabase Auth — no custom table needed

clips
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid()
  user_id       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE
  url           text NOT NULL
  platform      text NOT NULL  -- 'youtube' | 'instagram' | 'facebook' | 'other'
  title         text
  thumbnail_url text
  lesson        text           -- "lesson learned" note
  next_action   text           -- "next step action" note
  ai_summary    text           -- null until AI feature ships
  created_at    timestamptz DEFAULT now()
  updated_at    timestamptz DEFAULT now()

tags
  id      uuid PRIMARY KEY DEFAULT gen_random_uuid()
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE
  name    text NOT NULL
  UNIQUE(user_id, name)

clip_tags
  clip_id uuid REFERENCES clips(id) ON DELETE CASCADE
  tag_id  uuid REFERENCES tags(id) ON DELETE CASCADE
  PRIMARY KEY (clip_id, tag_id)
```

**Row Level Security:** Supabase RLS policies on `clips`, `tags`, and `clip_tags` ensure users can only read and write their own rows.

---

## API Endpoints

All routes under `/api/v1/`. JWT required on every request.

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/v1/clips/bulk` | Save 20+ URLs at once |
| GET | `/api/v1/clips` | List clips (filter: tag, platform, search) |
| GET | `/api/v1/clips/:id` | Single clip detail |
| PATCH | `/api/v1/clips/:id` | Update lesson, next_action, tags |
| DELETE | `/api/v1/clips/:id` | Delete a clip |
| GET | `/api/v1/tags` | List user's tags |
| DELETE | `/api/v1/tags/:id` | Delete a tag (cascades clip_tags) |

### Bulk Save Request/Response

```json
// POST /api/v1/clips/bulk
// Request
{ "urls": ["https://youtu.be/abc", "https://www.instagram.com/reel/xyz", "..."] }

// Response
{
  "saved": [{ "id": "...", "url": "...", "title": "...", "platform": "youtube", ... }],
  "failed": [{ "url": "https://...", "reason": "unsupported platform" }]
}
```

### List Clips Query Params

```
GET /api/v1/clips?tag=focus&platform=youtube&q=productivity
```

---

## Frontend Structure

### Views (Pages)

| Route | View | Notes |
|-------|------|-------|
| `/` | redirect | → `/login` if no session, else `/clips` |
| `/login` | `LoginView.vue` | Google + GitHub OAuth buttons only |
| `/clips` | `ClipsView.vue` | Main feed with grid + filter bar |
| `/clips/:id` | `ClipDetailView.vue` | Inline edit lesson, next_action, tags |

### Pinia Stores

| Store | Responsibilities |
|-------|----------------|
| `authStore` | Supabase session, current user, login, logout |
| `clipStore` | Clips list, bulk save, update, delete |
| `tagStore` | Tags list, delete |

### Components

| Component | Purpose |
|-----------|---------|
| `ClipCard.vue` | Thumbnail, title, platform badge, lesson preview, tags |
| `ClipGrid.vue` | Responsive grid of ClipCards |
| `BulkImportForm.vue` | Textarea for 20+ URLs, shows saved/failed result |
| `FilterBar.vue` | Platform filter, tag filter, search input |
| `ClipDetail.vue` | Editable lesson + next_action fields, tag picker |
| `TagBadge.vue` | Coloured pill, removable |
| `PlatformBadge.vue` | YouTube / Instagram / Facebook icon badge |

**Auth guard:** Vue Router `beforeEach` checks `authStore.session`, redirects to `/login` if missing.

---

## Video Metadata Service

`VideoMetadataService` in Rails detects platform from the URL and fetches metadata:

| Platform | Method |
|----------|--------|
| YouTube | YouTube Data API v3 (`YOUTUBE_API_KEY` env var) |
| Instagram | oEmbed endpoint (`https://api.instagram.com/oembed`) |
| Facebook | oEmbed endpoint (`https://www.facebook.com/plugins/video/oembed.json`) |
| Other | Skip fetch — save URL as-is, title = raw URL, thumbnail = null |

---

## Error Handling

- **Bulk import partial failure:** failed URLs don't abort the batch. Response always includes both `saved` and `failed` arrays. Vue displays a summary banner.
- **Metadata fetch failure:** clip is saved anyway with `title = url`, `thumbnail_url = null`. Never silently drop a submitted URL.
- **JWT expiry:** Supabase JS client auto-refreshes. Rails returns `401` on invalid JWT. Vue Axios interceptor catches `401` globally and redirects to `/login`.
- **Unknown platform:** `platform: 'other'`, no metadata fetch attempted.
- **Duplicate URL:** Rails checks for existing clip with same `user_id + url` and returns the existing record rather than duplicating.

---

## Testing

### Rails — RSpec

**Request specs (integration):**
- `clips#bulk` — saves valid URLs, returns failed for invalid, rejects unauthenticated requests
- `clips#bulk` — scopes saved clips to the authenticated user (no cross-user leakage)
- `clips#index` — filters by tag, platform, search query
- `clips#update` — updates lesson/next_action/tags, rejects other users' clips
- `clips#destroy` — deletes own clip, 404 on other users' clips
- `tags#index` — returns only current user's tags
- `tags#destroy` — cascades clip_tags

**Unit specs:**
- `VideoMetadataService` — stubbed HTTP calls for YouTube, Instagram, Facebook, unknown URL
- URL platform detection — correctly identifies each platform from various URL formats

### Vue — Vitest

**Store tests:**
- `clipStore` — bulk save updates state, failed URLs surfaced correctly
- `tagStore` — delete removes tag from list
- `authStore` — login/logout state transitions

**Component tests:**
- `BulkImportForm` — shows loading state, renders saved/failed summary
- `ClipCard` — renders thumbnail fallback when `thumbnail_url` is null
- `FilterBar` — emits correct filter params on change

---

## Deployment — Vercel

Both `/web` and `/api` deploy to Vercel as separate projects pointing at the same monorepo. In the Vercel dashboard, set **Root Directory** to `web` for the frontend project and `api` for the backend project.

### `/web` — Vercel (Vue + Vite)

Vercel auto-detects Vite. Add `web/vercel.json` to handle SPA client-side routing:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

Vercel build settings (auto-detected or set manually):
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Install command:** `npm ci`

Environment variables to set in Vercel dashboard:
```
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
VITE_API_BASE_URL   ← set to the deployed /api URL
```

### `/api` — Vercel (Rails serverless via `@vercel/ruby`)

Rails runs as a Rack app on Vercel's Ruby runtime. Add `api/vercel.json`:

```json
{
  "version": 2,
  "builds": [{ "src": "config.ru", "use": "@vercel/ruby" }],
  "routes": [{ "src": "/(.*)", "dest": "config.ru" }]
}
```

Vercel uses `config.ru` (already present in every Rails app) as the Rack entry point. No extra files needed.

Environment variables to set in Vercel dashboard:
```
SUPABASE_URL
SUPABASE_ANON_KEY
SUPABASE_JWT_SECRET
YOUTUBE_API_KEY
DATABASE_URL
RAILS_ENV=production
SECRET_KEY_BASE
```

**Known constraint:** Vercel's Ruby runtime is serverless — no persistent processes, no background jobs, cold starts on first request. This is fine for v1 (stateless API, no jobs). If background processing is added later, migrate `api/` to Railway or Render.

### Monorepo Vercel Setup (one-time)

1. Push monorepo to GitHub
2. In Vercel: "Add New Project" → import repo → set Root Directory to `web` → deploy
3. In Vercel: "Add New Project" → import repo → set Root Directory to `api` → deploy
4. Set `VITE_API_BASE_URL` in the web project to the api project's Vercel URL

---

## CI/CD — GitHub Actions

### `api-ci.yml` (triggers on `push` and `pull_request` to `main` for paths `api/**`)

```yaml
name: API CI
on:
  push:
    paths: ['api/**']
  pull_request:
    paths: ['api/**']

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: ruby/setup-ruby@v1
        with:
          ruby-version: '3.2'
          bundler-cache: true
          working-directory: api
      - name: Run RSpec
        working-directory: api
        env:
          RAILS_ENV: test
          DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}
          SUPABASE_JWT_SECRET: test-secret
        run: bundle exec rspec --format progress
```

### `web-ci.yml` (triggers on `push` and `pull_request` to `main` for paths `web/**`)

```yaml
name: Web CI
on:
  push:
    paths: ['web/**']
  pull_request:
    paths: ['web/**']

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
          cache-dependency-path: web/package-lock.json
      - name: Install dependencies
        working-directory: web
        run: npm ci
      - name: Run Vitest
        working-directory: web
        run: npm run test
      - name: Build
        working-directory: web
        run: npm run build
```

Both pipelines must pass before merging to `main`. Vercel auto-deploys `main` on merge (preview deployments on every PR branch).

---

## Environment Variables

### `api/.env.example`

```
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_ANON_KEY=
SUPABASE_JWT_SECRET=
YOUTUBE_API_KEY=
DATABASE_URL=postgresql://...
PORT=3000
RAILS_ENV=development
```

### `web/.env.example`

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=
VITE_API_BASE_URL=http://localhost:3000
```

---

## .gitignore (root)

```gitignore
# ── Environment ───────────────────────────────────────────────
.env
.env.*
!.env.example
!.env.*.example

# ── Ruby / Rails ──────────────────────────────────────────────
api/.bundle/
api/vendor/bundle/
api/tmp/
api/log/
api/storage/
api/public/system/
api/public/uploads/
api/db/*.sqlite3
api/db/*.sqlite3-*
api/db/*.sqlite3-wal
api/config/master.key
api/config/credentials/*.key
api/.byebug_history
api/*.rbc

# ── Node / Vue / Vite ─────────────────────────────────────────
web/node_modules/
web/dist/
web/.vite/
web/vite.config.js.timestamp-*
web/vite.config.ts.timestamp-*
*.local

# ── Vercel ────────────────────────────────────────────────────
.vercel/

# ── Credentials & secrets ─────────────────────────────────────
credentials/
**/credentials/
**/*.pem
**/*.key
**/service-account.json
**/*-account.json

# ── OS ────────────────────────────────────────────────────────
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
Thumbs.db
ehthumbs.db
Desktop.ini

# ── IDE ───────────────────────────────────────────────────────
.vscode/
.idea/
*.sublime-project
*.sublime-workspace
*.swp
*.swo
*~
```

---

## README (feature description)

ForgetMeNotReels helps you never lose a useful video again.

**What it does:**
- Paste 20+ video links from YouTube, Instagram, or Facebook in one go
- Each clip is saved with its title and thumbnail, auto-detected from the URL
- Write a **lesson learned** and a **next step action** for each clip
- Add **tags** to organise clips by topic
- Filter and search your saved clips by platform, tag, or keyword
- Log in with Google or GitHub — your clips are private to you

**Coming soon:** AI-generated summary for each clip.

---

## Out of Scope (v1)

- Mobile app
- Browser extension / bookmarklet
- Public clip sharing
- AI summarization (column reserved, feature deferred)
- Deployment pipeline (added once hosting is chosen)

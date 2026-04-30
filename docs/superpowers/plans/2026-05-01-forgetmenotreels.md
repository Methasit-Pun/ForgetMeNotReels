# ForgetMeNotReels Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build ForgetMeNotReels — a multi-user video bookmarking app where users paste 20+ video links (YouTube, Instagram, Facebook), add lesson/next-action notes and tags, and review them later.

**Architecture:** Rails 7 API-only in `/api` and Vue 3 + Vite in `/web` as a monorepo. Supabase Auth (Google/GitHub OAuth) issues HS256 JWTs; Rails verifies using `SUPABASE_JWT_SECRET`. All user data is scoped by `user_id` from the JWT `sub` claim. Both apps deploy as separate Vercel projects pointing at the same GitHub repo.

**Tech Stack:** Ruby 3.2, Rails 7.1, PostgreSQL (Supabase), `jwt` gem, `rack-cors`, `httparty`, RSpec, FactoryBot, WebMock | Vue 3, TypeScript, Vite, Pinia, Vue Router 4, Axios, @supabase/supabase-js, Vitest, @vue/test-utils

**Prerequisites:** Ruby 3.2+, Node 20+, `gem install rails` (7.1.x), Supabase project created with Google + GitHub OAuth enabled.

> **Supabase RLS (required before going to production):** After running migrations, enable Row Level Security on `clips`, `tags`, and `clip_tags` tables in the Supabase dashboard, then add policies:
> - `clips`: `user_id = auth.uid()` for SELECT, INSERT, UPDATE, DELETE
> - `tags`: `user_id = auth.uid()` for SELECT, INSERT, UPDATE, DELETE
> - `clip_tags`: policy via `clip_id IN (SELECT id FROM clips WHERE user_id = auth.uid())`
>
> Rails enforces `user_id` scoping in every query, so the app is safe without RLS — but RLS is a defence-in-depth requirement for production.

---

## File Map

```
ForgetMeNotReels/
├── .gitignore                          ✅ done
├── README.md
├── .github/workflows/
│   ├── api-ci.yml
│   └── web-ci.yml
├── api/
│   ├── Gemfile
│   ├── config.ru                       # Rack entry — Vercel uses this
│   ├── vercel.json
│   ├── .env.example
│   ├── config/
│   │   ├── routes.rb
│   │   ├── database.yml
│   │   ├── application.rb
│   │   └── initializers/cors.rb
│   ├── app/
│   │   ├── controllers/
│   │   │   ├── application_controller.rb     # JWT decode + current_user_id
│   │   │   └── api/v1/
│   │   │       ├── clips_controller.rb
│   │   │       └── tags_controller.rb
│   │   ├── models/
│   │   │   ├── clip.rb
│   │   │   ├── tag.rb
│   │   │   └── clip_tag.rb
│   │   └── services/
│   │       └── video_metadata_service.rb
│   ├── db/migrate/
│   │   ├── *_create_clips.rb
│   │   ├── *_create_tags.rb
│   │   └── *_create_clip_tags.rb
│   └── spec/
│       ├── rails_helper.rb
│       ├── support/auth_helpers.rb
│       ├── factories/
│       │   ├── clips.rb
│       │   └── tags.rb
│       ├── requests/api/v1/
│       │   ├── clips_spec.rb
│       │   └── tags_spec.rb
│       └── services/
│           └── video_metadata_service_spec.rb
└── web/
    ├── package.json
    ├── vite.config.ts
    ├── tsconfig.json
    ├── index.html
    ├── vercel.json
    ├── .env.example
    └── src/
        ├── main.ts
        ├── App.vue
        ├── router/index.ts
        ├── lib/
        │   ├── supabase.ts
        │   └── axios.ts
        ├── stores/
        │   ├── auth.ts
        │   ├── clips.ts
        │   └── tags.ts
        ├── views/
        │   ├── LoginView.vue
        │   ├── ClipsView.vue
        │   └── ClipDetailView.vue
        ├── components/
        │   ├── BulkImportForm.vue
        │   ├── ClipCard.vue
        │   ├── ClipGrid.vue
        │   ├── FilterBar.vue
        │   ├── TagBadge.vue
        │   └── PlatformBadge.vue
        └── __tests__/
            ├── stores/
            │   ├── auth.test.ts
            │   ├── clips.test.ts
            │   └── tags.test.ts
            └── components/
                ├── BulkImportForm.test.ts
                ├── ClipCard.test.ts
                └── FilterBar.test.ts
```

---

## Phase 1 — Repo Scaffold

### Task 1: Git init + README

**Files:**
- Create: `README.md`
- Create: `.github/workflows/api-ci.yml`
- Create: `.github/workflows/web-ci.yml`

- [ ] **Step 1: Initialise git repo**

```bash
cd ForgetMeNotReels
git init
git add .gitignore
git commit -m "chore: add gitignore"
```

- [ ] **Step 2: Write README.md**

```markdown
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

Both `/api` and `/web` are deployed as separate Vercel projects pointing at this repo.
Set **Root Directory** to `api` or `web` respectively in the Vercel project settings.

See `docs/superpowers/specs/2026-05-01-forgetmenotreels-redesign.md` for full architecture details.
```

- [ ] **Step 3: Commit README**

```bash
git add README.md
git commit -m "docs: add README with feature description and setup instructions"
```

---

### Task 2: GitHub Actions CI workflows

**Files:**
- Create: `.github/workflows/api-ci.yml`
- Create: `.github/workflows/web-ci.yml`

- [ ] **Step 1: Create API CI workflow**

Create `.github/workflows/api-ci.yml`:

```yaml
name: API CI

on:
  push:
    paths:
      - 'api/**'
      - '.github/workflows/api-ci.yml'
  pull_request:
    paths:
      - 'api/**'
      - '.github/workflows/api-ci.yml'

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: forgetmenotreels_test
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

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
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/forgetmenotreels_test
          SUPABASE_JWT_SECRET: test-secret-minimum-32-characters-long
          YOUTUBE_API_KEY: fake-key
        run: |
          bundle exec rails db:create db:migrate
          bundle exec rspec --format progress --format RspecJunitFormatter --out rspec-results.xml

      - name: Upload test results
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: rspec-results
          path: api/rspec-results.xml
```

- [ ] **Step 2: Create Web CI workflow**

Create `.github/workflows/web-ci.yml`:

```yaml
name: Web CI

on:
  push:
    paths:
      - 'web/**'
      - '.github/workflows/web-ci.yml'
  pull_request:
    paths:
      - 'web/**'
      - '.github/workflows/web-ci.yml'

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
        env:
          VITE_SUPABASE_URL: https://placeholder.supabase.co
          VITE_SUPABASE_ANON_KEY: placeholder
          VITE_API_BASE_URL: http://localhost:3000
        run: npm run test -- --run

      - name: Build
        working-directory: web
        env:
          VITE_SUPABASE_URL: https://placeholder.supabase.co
          VITE_SUPABASE_ANON_KEY: placeholder
          VITE_API_BASE_URL: http://localhost:3000
        run: npm run build
```

- [ ] **Step 3: Commit workflows**

```bash
git add .github/
git commit -m "ci: add GitHub Actions workflows for api and web"
```

---

## Phase 2 — Rails API

### Task 3: Scaffold Rails API app

**Files:**
- Create: `api/` (full Rails scaffold)

- [ ] **Step 1: Generate Rails API app**

Run from the repo root:

```bash
rails new api --api --database=postgresql --skip-git --skip-action-mailer --skip-action-mailbox --skip-action-text --skip-active-storage --skip-action-cable
```

- [ ] **Step 2: Verify scaffold**

```bash
ls api/
# Expected: Gemfile  Rakefile  app/  bin/  config/  config.ru  db/  lib/  log/  public/  spec/  storage/  tmp/  vendor/
```

---

### Task 4: Configure Gemfile and environment

**Files:**
- Modify: `api/Gemfile`
- Create: `api/.env.example`

- [ ] **Step 1: Replace Gemfile content**

```ruby
# api/Gemfile
source "https://rubygems.org"
ruby "3.2.0"

gem "rails", "~> 7.1"
gem "pg", "~> 1.5"
gem "puma", "~> 6.0"
gem "rack-cors"
gem "jwt"
gem "httparty"
gem "dotenv-rails"

group :development, :test do
  gem "rspec-rails", "~> 6.0"
  gem "factory_bot_rails"
  gem "webmock"
  gem "rspec_junit_formatter"
end
```

- [ ] **Step 2: Install gems**

```bash
cd api && bundle install
```

Expected: `Bundle complete!` with no errors.

- [ ] **Step 3: Install RSpec**

```bash
# inside api/
bundle exec rails generate rspec:install
```

Expected: Creates `spec/spec_helper.rb`, `spec/rails_helper.rb`, `.rspec`.

- [ ] **Step 4: Create .env.example**

```bash
# api/.env.example
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_ANON_KEY=
SUPABASE_JWT_SECRET=
YOUTUBE_API_KEY=
DATABASE_URL=postgresql://localhost:5432/forgetmenotreels_development
SECRET_KEY_BASE=
RAILS_ENV=development
PORT=3000
```

- [ ] **Step 5: Configure database.yml**

Replace `api/config/database.yml` entirely:

```yaml
default: &default
  adapter: postgresql
  encoding: unicode
  pool: <%= ENV.fetch("RAILS_MAX_THREADS") { 5 } %>
  url: <%= ENV['DATABASE_URL'] %>

development:
  <<: *default

test:
  <<: *default

production:
  <<: *default
```

- [ ] **Step 6: Commit**

```bash
git add api/
git commit -m "chore: scaffold Rails API with gems and database config"
```

---

### Task 5: CORS and JWT authentication

**Files:**
- Create: `api/config/initializers/cors.rb`
- Modify: `api/app/controllers/application_controller.rb`

- [ ] **Step 1: Configure CORS**

Create `api/config/initializers/cors.rb`:

```ruby
Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins ENV.fetch('ALLOWED_ORIGINS', 'http://localhost:5173').split(',')
    resource '*',
      headers: :any,
      methods: [:get, :post, :put, :patch, :delete, :options, :head],
      expose: ['Authorization']
  end
end
```

Add `ALLOWED_ORIGINS=http://localhost:5173` to `api/.env.example`.

- [ ] **Step 2: Write JWT auth in ApplicationController**

```ruby
# api/app/controllers/application_controller.rb
class ApplicationController < ActionController::API
  before_action :authenticate!

  private

  def authenticate!
    token = request.headers['Authorization']&.split(' ')&.last
    return render_unauthorized unless token

    payload = JWT.decode(
      token,
      ENV['SUPABASE_JWT_SECRET'],
      true,
      { algorithm: 'HS256' }
    ).first

    @current_user_id = payload['sub']
  rescue JWT::DecodeError
    render_unauthorized
  end

  def render_unauthorized
    render json: { error: 'Unauthorized' }, status: :unauthorized
  end
end
```

- [ ] **Step 3: Commit**

```bash
git add api/config/initializers/cors.rb api/app/controllers/application_controller.rb api/.env.example
git commit -m "feat: add CORS config and JWT authentication middleware"
```

---

### Task 6: Database migrations

**Files:**
- Create: `api/db/migrate/*_create_clips.rb`
- Create: `api/db/migrate/*_create_tags.rb`
- Create: `api/db/migrate/*_create_clip_tags.rb`

- [ ] **Step 1: Generate migrations**

```bash
# inside api/
bundle exec rails generate migration CreateClips user_id:string url:text platform:string title:text thumbnail_url:text lesson:text next_action:text ai_summary:text
bundle exec rails generate migration CreateTags user_id:string name:string
bundle exec rails generate migration CreateClipTags clip:references tag:references
```

- [ ] **Step 2: Edit CreateClips migration**

Open the generated `db/migrate/*_create_clips.rb` and replace its `change` method:

```ruby
def change
  create_table :clips, id: :uuid do |t|
    t.string :user_id, null: false
    t.text :url, null: false
    t.string :platform, null: false, default: 'other'
    t.text :title
    t.text :thumbnail_url
    t.text :lesson
    t.text :next_action
    t.text :ai_summary
    t.timestamps
  end

  add_index :clips, :user_id
  add_index :clips, [:user_id, :url], unique: true
end
```

- [ ] **Step 3: Edit CreateTags migration**

Open the generated `db/migrate/*_create_tags.rb` and replace its `change` method:

```ruby
def change
  create_table :tags, id: :uuid do |t|
    t.string :user_id, null: false
    t.string :name, null: false
    t.timestamps
  end

  add_index :tags, [:user_id, :name], unique: true
end
```

- [ ] **Step 4: Edit CreateClipTags migration**

Open the generated `db/migrate/*_create_clip_tags.rb` and replace its `change` method:

```ruby
def change
  create_table :clip_tags, id: false do |t|
    t.references :clip, null: false, foreign_key: true, type: :uuid
    t.references :tag, null: false, foreign_key: true, type: :uuid
  end

  add_index :clip_tags, [:clip_id, :tag_id], unique: true
end
```

- [ ] **Step 5: Run migrations**

```bash
cp .env.example .env  # fill in DATABASE_URL
bundle exec rails db:create db:migrate
```

Expected: `== CreateClips: migrated == CreateTags: migrated == CreateClipTags: migrated`

- [ ] **Step 6: Commit**

```bash
git add api/db/
git commit -m "feat: add database migrations for clips, tags, clip_tags"
```

---

### Task 7: Models

**Files:**
- Create/Modify: `api/app/models/clip.rb`
- Create/Modify: `api/app/models/tag.rb`
- Create/Modify: `api/app/models/clip_tag.rb`

- [ ] **Step 1: Write Clip model**

```ruby
# api/app/models/clip.rb
class Clip < ApplicationRecord
  PLATFORMS = %w[youtube instagram facebook other].freeze

  has_many :clip_tags, dependent: :destroy
  has_many :tags, through: :clip_tags

  validates :url, presence: true
  validates :user_id, presence: true
  validates :platform, presence: true, inclusion: { in: PLATFORMS }
  validates :url, uniqueness: { scope: :user_id, message: 'already saved' }
end
```

- [ ] **Step 2: Write Tag model**

```ruby
# api/app/models/tag.rb
class Tag < ApplicationRecord
  has_many :clip_tags, dependent: :destroy
  has_many :clips, through: :clip_tags

  validates :name, presence: true
  validates :user_id, presence: true
  validates :name, uniqueness: { scope: :user_id }
end
```

- [ ] **Step 3: Write ClipTag model**

```ruby
# api/app/models/clip_tag.rb
class ClipTag < ApplicationRecord
  self.primary_key = nil
  belongs_to :clip
  belongs_to :tag
end
```

- [ ] **Step 4: Commit**

```bash
git add api/app/models/
git commit -m "feat: add Clip, Tag, ClipTag models with validations"
```

---

### Task 8: VideoMetadataService (TDD)

**Files:**
- Create: `api/app/services/video_metadata_service.rb`
- Create: `api/spec/services/video_metadata_service_spec.rb`

- [ ] **Step 1: Write failing tests**

Create `api/spec/services/video_metadata_service_spec.rb`:

```ruby
require 'rails_helper'

RSpec.describe VideoMetadataService do
  describe '.detect_platform' do
    it 'detects youtube.com URLs' do
      expect(described_class.detect_platform('https://www.youtube.com/watch?v=abc')).to eq('youtube')
    end

    it 'detects youtu.be URLs' do
      expect(described_class.detect_platform('https://youtu.be/abc123')).to eq('youtube')
    end

    it 'detects instagram URLs' do
      expect(described_class.detect_platform('https://www.instagram.com/reel/abc/')).to eq('instagram')
    end

    it 'detects facebook URLs' do
      expect(described_class.detect_platform('https://www.facebook.com/watch?v=123')).to eq('facebook')
    end

    it 'returns other for unknown URLs' do
      expect(described_class.detect_platform('https://tiktok.com/video/123')).to eq('other')
    end
  end

  describe '.fetch' do
    before { stub_request(:any, /googleapis|instagram\.com|facebook\.com/).to_return(status: 404) }

    it 'returns platform and empty metadata for unknown URLs' do
      result = described_class.fetch('https://tiktok.com/video/123')
      expect(result[:platform]).to eq('other')
      expect(result[:title]).to be_nil
    end

    it 'fetches YouTube metadata when API responds' do
      stub_request(:get, /googleapis\.com\/youtube/)
        .to_return(
          status: 200,
          body: {
            items: [{
              snippet: {
                title: 'Test Video',
                thumbnails: { medium: { url: 'https://img.youtube.com/thumb.jpg' } }
              }
            }]
          }.to_json,
          headers: { 'Content-Type' => 'application/json' }
        )
      result = described_class.fetch('https://youtu.be/abc123')
      expect(result[:title]).to eq('Test Video')
      expect(result[:thumbnail_url]).to eq('https://img.youtube.com/thumb.jpg')
      expect(result[:platform]).to eq('youtube')
    end

    it 'returns platform with nil metadata when YouTube API fails' do
      stub_request(:get, /googleapis\.com\/youtube/).to_return(status: 500)
      result = described_class.fetch('https://youtu.be/abc123')
      expect(result[:platform]).to eq('youtube')
      expect(result[:title]).to be_nil
    end

    it 'fetches Instagram metadata via oEmbed' do
      stub_request(:get, /api\.instagram\.com\/oembed/)
        .to_return(
          status: 200,
          body: { title: 'My Reel', thumbnail_url: 'https://cdn.ig.com/thumb.jpg' }.to_json,
          headers: { 'Content-Type' => 'application/json' }
        )
      result = described_class.fetch('https://www.instagram.com/reel/abc/')
      expect(result[:title]).to eq('My Reel')
      expect(result[:thumbnail_url]).to eq('https://cdn.ig.com/thumb.jpg')
      expect(result[:platform]).to eq('instagram')
    end
  end
end
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
cd api && bundle exec rspec spec/services/video_metadata_service_spec.rb
```

Expected: `NameError: uninitialized constant VideoMetadataService`

- [ ] **Step 3: Add WebMock to rails_helper**

Open `api/spec/rails_helper.rb` and add near the top after the requires:

```ruby
require 'webmock/rspec'
WebMock.disable_net_connect!(allow_localhost: true)
```

- [ ] **Step 4: Implement VideoMetadataService**

Create `api/app/services/video_metadata_service.rb`:

```ruby
class VideoMetadataService
  PLATFORM_PATTERNS = {
    'youtube'   => /(?:youtube\.com|youtu\.be)/,
    'instagram' => /instagram\.com/,
    'facebook'  => /facebook\.com/
  }.freeze

  def self.detect_platform(url)
    PLATFORM_PATTERNS.each { |p, re| return p if url.match?(re) }
    'other'
  end

  def self.fetch(url)
    platform = detect_platform(url)
    metadata = case platform
               when 'youtube'   then fetch_youtube(url)
               when 'instagram' then fetch_oembed('https://api.instagram.com/oembed', url)
               when 'facebook'  then fetch_oembed('https://www.facebook.com/plugins/video/oembed.json', url)
               else {}
               end
    metadata.merge(platform: platform)
  end

  private_class_method def self.fetch_youtube(url)
    video_id = url.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/)&.captures&.first
    return {} unless video_id

    response = HTTParty.get(
      'https://www.googleapis.com/youtube/v3/videos',
      query: { id: video_id, key: ENV['YOUTUBE_API_KEY'], part: 'snippet' }
    )
    snippet = response.parsed_response.dig('items', 0, 'snippet')
    return {} unless snippet

    { title: snippet['title'], thumbnail_url: snippet.dig('thumbnails', 'medium', 'url') }
  rescue StandardError
    {}
  end

  private_class_method def self.fetch_oembed(endpoint, url)
    response = HTTParty.get(endpoint, query: { url: url })
    return {} unless response.success?

    data = response.parsed_response
    { title: data['title'], thumbnail_url: data['thumbnail_url'] }
  rescue StandardError
    {}
  end
end
```

- [ ] **Step 5: Run tests — verify they pass**

```bash
bundle exec rspec spec/services/video_metadata_service_spec.rb
```

Expected: `5 examples, 0 failures`

- [ ] **Step 6: Commit**

```bash
git add api/app/services/ api/spec/services/
git commit -m "feat: add VideoMetadataService with YouTube and oEmbed support (tested)"
```

---

### Task 9: Routes + ClipsController (TDD)

**Files:**
- Modify: `api/config/routes.rb`
- Create: `api/app/controllers/api/v1/clips_controller.rb`
- Create: `api/spec/support/auth_helpers.rb`
- Create: `api/spec/factories/clips.rb`
- Create: `api/spec/factories/tags.rb`
- Create: `api/spec/requests/api/v1/clips_spec.rb`

- [ ] **Step 1: Configure routes**

```ruby
# api/config/routes.rb
Rails.application.routes.draw do
  namespace :api do
    namespace :v1 do
      resources :clips, only: %i[index show update destroy] do
        collection { post :bulk }
      end
      resources :tags, only: %i[index destroy]
    end
  end
end
```

- [ ] **Step 2: Create auth helper for specs**

Create `api/spec/support/auth_helpers.rb`:

```ruby
module AuthHelpers
  def generate_token(user_id)
    payload = { sub: user_id, exp: 1.hour.from_now.to_i }
    JWT.encode(payload, ENV['SUPABASE_JWT_SECRET'], 'HS256')
  end

  def auth_headers(user_id)
    { 'Authorization' => "Bearer #{generate_token(user_id)}" }
  end
end
```

Add to `api/spec/rails_helper.rb` inside the `RSpec.configure` block:

```ruby
Dir[Rails.root.join('spec/support/**/*.rb')].each { |f| require f }

RSpec.configure do |config|
  config.include FactoryBot::Syntax::Methods
  config.include AuthHelpers, type: :request
end
```

- [ ] **Step 3: Create FactoryBot factories**

Create `api/spec/factories/clips.rb`:

```ruby
FactoryBot.define do
  factory :clip do
    sequence(:url) { |n| "https://youtu.be/video#{n}" }
    platform { 'youtube' }
    title { 'Test Video' }
    thumbnail_url { 'https://img.youtube.com/thumb.jpg' }
    user_id { SecureRandom.uuid }
  end
end
```

Create `api/spec/factories/tags.rb`:

```ruby
FactoryBot.define do
  factory :tag do
    sequence(:name) { |n| "tag#{n}" }
    user_id { SecureRandom.uuid }
  end
end
```

- [ ] **Step 4: Write failing request specs for ClipsController**

Create `api/spec/requests/api/v1/clips_spec.rb`:

```ruby
require 'rails_helper'

RSpec.describe 'Api::V1::Clips', type: :request do
  let(:user_id)       { SecureRandom.uuid }
  let(:other_user_id) { SecureRandom.uuid }
  let(:headers)       { auth_headers(user_id) }

  before do
    allow(VideoMetadataService).to receive(:fetch).and_return(
      { platform: 'youtube', title: 'My Video', thumbnail_url: 'https://img.jpg' }
    )
  end

  describe 'POST /api/v1/clips/bulk' do
    it 'returns 401 without token' do
      post '/api/v1/clips/bulk', params: { urls: [] }
      expect(response).to have_http_status(:unauthorized)
    end

    it 'saves URLs and returns saved array' do
      post '/api/v1/clips/bulk',
           params: { urls: ['https://youtu.be/abc'] },
           headers: headers, as: :json
      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)
      expect(json['saved'].length).to eq(1)
      expect(json['failed']).to be_empty
    end

    it 'scopes clips to the authenticated user' do
      post '/api/v1/clips/bulk',
           params: { urls: ['https://youtu.be/abc'] },
           headers: headers, as: :json
      expect(Clip.last.user_id).to eq(user_id)
    end

    it 'returns existing clip instead of duplicating' do
      create(:clip, user_id: user_id, url: 'https://youtu.be/abc')
      post '/api/v1/clips/bulk',
           params: { urls: ['https://youtu.be/abc'] },
           headers: headers, as: :json
      json = JSON.parse(response.body)
      expect(json['saved'].length).to eq(1)
      expect(Clip.where(user_id: user_id).count).to eq(1)
    end

    it 'returns partial results when some URLs fail metadata fetch' do
      allow(VideoMetadataService).to receive(:fetch).and_raise(StandardError, 'network error')
      post '/api/v1/clips/bulk',
           params: { urls: ['https://youtu.be/fail'] },
           headers: headers, as: :json
      json = JSON.parse(response.body)
      expect(json['failed'].length).to eq(1)
      expect(json['failed'][0]['url']).to eq('https://youtu.be/fail')
    end
  end

  describe 'GET /api/v1/clips' do
    it 'returns only the current user clips' do
      create(:clip, user_id: user_id)
      create(:clip, user_id: other_user_id)
      get '/api/v1/clips', headers: headers
      json = JSON.parse(response.body)
      expect(json.length).to eq(1)
    end

    it 'filters by platform' do
      create(:clip, user_id: user_id, platform: 'youtube')
      create(:clip, user_id: user_id, platform: 'instagram', url: 'https://instagram.com/reel/1')
      get '/api/v1/clips', params: { platform: 'youtube' }, headers: headers
      json = JSON.parse(response.body)
      expect(json.length).to eq(1)
      expect(json[0]['platform']).to eq('youtube')
    end

    it 'filters by search query on title' do
      create(:clip, user_id: user_id, title: 'Focus Deep Work')
      create(:clip, user_id: user_id, title: 'Morning Routine', url: 'https://youtu.be/xyz')
      get '/api/v1/clips', params: { q: 'focus' }, headers: headers
      json = JSON.parse(response.body)
      expect(json.length).to eq(1)
    end
  end

  describe 'PATCH /api/v1/clips/:id' do
    let(:clip) { create(:clip, user_id: user_id) }

    it 'updates lesson and next_action' do
      patch "/api/v1/clips/#{clip.id}",
            params: { lesson: 'I learned this', next_action: 'Do that' },
            headers: headers, as: :json
      expect(response).to have_http_status(:ok)
      json = JSON.parse(response.body)
      expect(json['lesson']).to eq('I learned this')
      expect(json['next_action']).to eq('Do that')
    end

    it 'assigns tags by name, creating them if needed' do
      patch "/api/v1/clips/#{clip.id}",
            params: { tags: ['focus', 'productivity'] },
            headers: headers, as: :json
      expect(clip.reload.tags.map(&:name)).to match_array(%w[focus productivity])
    end

    it 'returns 404 for another user\'s clip' do
      other_clip = create(:clip, user_id: other_user_id, url: 'https://youtu.be/other')
      patch "/api/v1/clips/#{other_clip.id}",
            params: { lesson: 'hack' },
            headers: headers, as: :json
      expect(response).to have_http_status(:not_found)
    end
  end

  describe 'DELETE /api/v1/clips/:id' do
    it 'deletes the clip' do
      clip = create(:clip, user_id: user_id)
      delete "/api/v1/clips/#{clip.id}", headers: headers
      expect(response).to have_http_status(:no_content)
      expect(Clip.find_by(id: clip.id)).to be_nil
    end

    it 'returns 404 for another user\'s clip' do
      other_clip = create(:clip, user_id: other_user_id, url: 'https://youtu.be/other')
      delete "/api/v1/clips/#{other_clip.id}", headers: headers
      expect(response).to have_http_status(:not_found)
    end
  end
end
```

- [ ] **Step 5: Run tests — verify they fail**

```bash
bundle exec rspec spec/requests/api/v1/clips_spec.rb
```

Expected: `ActionController::RoutingError` or similar — controller not found yet.

- [ ] **Step 6: Create ClipsController**

```ruby
# api/app/controllers/api/v1/clips_controller.rb
module Api
  module V1
    class ClipsController < ApplicationController
      def index
        clips = Clip.where(user_id: @current_user_id)
        clips = clips.joins(:tags).where(tags: { name: params[:tag] }) if params[:tag].present?
        clips = clips.where(platform: params[:platform])                if params[:platform].present?
        clips = clips.where('title ILIKE ?', "%#{params[:q]}%")         if params[:q].present?
        render json: clips.includes(:tags).map { |c| clip_json(c) }
      end

      def show
        clip = Clip.find_by!(id: params[:id], user_id: @current_user_id)
        render json: clip_json(clip)
      rescue ActiveRecord::RecordNotFound
        render json: { error: 'Not found' }, status: :not_found
      end

      def bulk
        urls    = Array(params[:urls])
        saved   = []
        failed  = []

        urls.each do |url|
          existing = Clip.find_by(user_id: @current_user_id, url: url)
          if existing
            saved << clip_json(existing)
            next
          end

          metadata = VideoMetadataService.fetch(url)
          clip = Clip.create(
            user_id:       @current_user_id,
            url:           url,
            platform:      metadata[:platform] || 'other',
            title:         metadata[:title] || url,
            thumbnail_url: metadata[:thumbnail_url]
          )
          clip.persisted? ? saved << clip_json(clip) : failed << { url: url, reason: clip.errors.full_messages.join(', ') }
        rescue StandardError => e
          failed << { url: url, reason: e.message }
        end

        render json: { saved: saved, failed: failed }
      end

      def update
        clip = Clip.find_by!(id: params[:id], user_id: @current_user_id)
        clip.update!(lesson: params[:lesson] || clip.lesson, next_action: params[:next_action] || clip.next_action)

        if params[:tags].present?
          clip.tags = params[:tags].map { |name| Tag.find_or_create_by!(user_id: @current_user_id, name: name) }
        end

        render json: clip_json(clip.reload)
      rescue ActiveRecord::RecordNotFound
        render json: { error: 'Not found' }, status: :not_found
      end

      def destroy
        Clip.find_by!(id: params[:id], user_id: @current_user_id).destroy!
        head :no_content
      rescue ActiveRecord::RecordNotFound
        render json: { error: 'Not found' }, status: :not_found
      end

      private

      def clip_json(clip)
        {
          id:            clip.id,
          url:           clip.url,
          platform:      clip.platform,
          title:         clip.title,
          thumbnail_url: clip.thumbnail_url,
          lesson:        clip.lesson,
          next_action:   clip.next_action,
          ai_summary:    clip.ai_summary,
          tags:          clip.tags.map(&:name),
          created_at:    clip.created_at,
          updated_at:    clip.updated_at
        }
      end
    end
  end
end
```

- [ ] **Step 7: Run tests — verify they pass**

```bash
bundle exec rspec spec/requests/api/v1/clips_spec.rb
```

Expected: `12 examples, 0 failures`

- [ ] **Step 8: Commit**

```bash
git add api/config/routes.rb api/app/controllers/ api/spec/
git commit -m "feat: add ClipsController with bulk save, CRUD, filtering (tested)"
```

---

### Task 10: TagsController (TDD)

**Files:**
- Create: `api/app/controllers/api/v1/tags_controller.rb`
- Create: `api/spec/requests/api/v1/tags_spec.rb`

- [ ] **Step 1: Write failing tests**

Create `api/spec/requests/api/v1/tags_spec.rb`:

```ruby
require 'rails_helper'

RSpec.describe 'Api::V1::Tags', type: :request do
  let(:user_id)       { SecureRandom.uuid }
  let(:other_user_id) { SecureRandom.uuid }
  let(:headers)       { auth_headers(user_id) }

  describe 'GET /api/v1/tags' do
    it 'returns only current user tags' do
      create(:tag, user_id: user_id, name: 'focus')
      create(:tag, user_id: other_user_id, name: 'other-focus')
      get '/api/v1/tags', headers: headers
      json = JSON.parse(response.body)
      expect(json.map { |t| t['name'] }).to eq(['focus'])
    end

    it 'returns 401 without token' do
      get '/api/v1/tags'
      expect(response).to have_http_status(:unauthorized)
    end
  end

  describe 'DELETE /api/v1/tags/:id' do
    it 'deletes the tag' do
      tag = create(:tag, user_id: user_id)
      delete "/api/v1/tags/#{tag.id}", headers: headers
      expect(response).to have_http_status(:no_content)
      expect(Tag.find_by(id: tag.id)).to be_nil
    end

    it 'returns 404 for another user tag' do
      tag = create(:tag, user_id: other_user_id, name: 'private-tag')
      delete "/api/v1/tags/#{tag.id}", headers: headers
      expect(response).to have_http_status(:not_found)
    end

    it 'cascades deletion to clip_tags' do
      clip = create(:clip, user_id: user_id)
      tag  = create(:tag,  user_id: user_id, name: 'deleteme')
      clip.tags << tag
      delete "/api/v1/tags/#{tag.id}", headers: headers
      expect(ClipTag.where(tag_id: tag.id)).to be_empty
    end
  end
end
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
bundle exec rspec spec/requests/api/v1/tags_spec.rb
```

Expected: `ActionController::RoutingError` — controller not found.

- [ ] **Step 3: Implement TagsController**

```ruby
# api/app/controllers/api/v1/tags_controller.rb
module Api
  module V1
    class TagsController < ApplicationController
      def index
        tags = Tag.where(user_id: @current_user_id).order(:name)
        render json: tags.map { |t| { id: t.id, name: t.name } }
      end

      def destroy
        Tag.find_by!(id: params[:id], user_id: @current_user_id).destroy!
        head :no_content
      rescue ActiveRecord::RecordNotFound
        render json: { error: 'Not found' }, status: :not_found
      end
    end
  end
end
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
bundle exec rspec spec/requests/api/v1/tags_spec.rb
```

Expected: `4 examples, 0 failures`

- [ ] **Step 5: Run full test suite**

```bash
bundle exec rspec
```

Expected: All examples pass, 0 failures.

- [ ] **Step 6: Commit**

```bash
git add api/app/controllers/api/v1/tags_controller.rb api/spec/requests/api/v1/tags_spec.rb
git commit -m "feat: add TagsController (tested)"
```

---

### Task 11: Rails Vercel config

**Files:**
- Create: `api/vercel.json`

- [ ] **Step 1: Create vercel.json**

```json
{
  "version": 2,
  "builds": [{ "src": "config.ru", "use": "@vercel/ruby" }],
  "routes": [{ "src": "/(.*)", "dest": "config.ru" }]
}
```

- [ ] **Step 2: Commit**

```bash
git add api/vercel.json
git commit -m "chore: add Vercel config for Rails API"
```

---

## Phase 3 — Vue Frontend

### Task 12: Scaffold Vue + Vite

**Files:**
- Create: `web/` (full Vite scaffold)

- [ ] **Step 1: Generate Vue + TypeScript project**

Run from repo root:

```bash
npm create vite@latest web -- --template vue-ts
```

- [ ] **Step 2: Install core dependencies**

```bash
cd web
npm install
npm install @supabase/supabase-js axios pinia vue-router@4
npm install -D vitest @vue/test-utils @vitejs/plugin-vue jsdom @vitest/coverage-v8
```

- [ ] **Step 3: Create .env.example**

```bash
# web/.env.example
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=
VITE_API_BASE_URL=http://localhost:3000
```

- [ ] **Step 4: Configure vite.config.ts**

```typescript
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/__tests__/setup.ts']
  }
})
```

- [ ] **Step 5: Create test setup file**

Create `web/src/__tests__/setup.ts`:

```typescript
import { config } from '@vue/test-utils'
import { createPinia } from 'pinia'

config.global.plugins = [createPinia()]
```

- [ ] **Step 6: Add test script to package.json**

In `web/package.json`, ensure `scripts` contains:

```json
"test": "vitest",
"test:run": "vitest run",
"coverage": "vitest run --coverage"
```

- [ ] **Step 7: Commit**

```bash
cd ..
git add web/
git commit -m "chore: scaffold Vue 3 + Vite with Pinia, Vue Router, Supabase, Vitest"
```

---

### Task 13: Supabase client + Axios interceptor

**Files:**
- Create: `web/src/lib/supabase.ts`
- Create: `web/src/lib/axios.ts`

- [ ] **Step 1: Create Supabase client**

```typescript
// web/src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)
```

- [ ] **Step 2: Create Axios instance with auth interceptor**

```typescript
// web/src/lib/axios.ts
import axios from 'axios'
import { supabase } from './supabase'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL
})

api.interceptors.request.use(async (config) => {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api
```

- [ ] **Step 3: Commit**

```bash
git add web/src/lib/
git commit -m "feat: add Supabase client and Axios instance with JWT interceptor"
```

---

### Task 14: Vue Router with auth guard

**Files:**
- Create: `web/src/router/index.ts`
- Modify: `web/src/main.ts`

- [ ] **Step 1: Create router**

```typescript
// web/src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router'
import { supabase } from '@/lib/supabase'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: () => import('@/views/LoginView.vue') },
    { path: '/clips', component: () => import('@/views/ClipsView.vue'), meta: { requiresAuth: true } },
    { path: '/clips/:id', component: () => import('@/views/ClipDetailView.vue'), meta: { requiresAuth: true } },
    { path: '/', redirect: '/clips' }
  ]
})

router.beforeEach(async (to) => {
  if (!to.meta.requiresAuth) return true
  const { data } = await supabase.auth.getSession()
  if (!data.session) return '/login'
  return true
})

export default router
```

- [ ] **Step 2: Wire router into main.ts**

```typescript
// web/src/main.ts
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'

createApp(App).use(createPinia()).use(router).mount('#app')
```

- [ ] **Step 3: Commit**

```bash
git add web/src/router/ web/src/main.ts
git commit -m "feat: add Vue Router with auth guard"
```

---

### Task 15: authStore (TDD)

**Files:**
- Create: `web/src/stores/auth.ts`
- Create: `web/src/__tests__/stores/auth.test.ts`

- [ ] **Step 1: Write failing tests**

Create `web/src/__tests__/stores/auth.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthStore } from '@/stores/auth'

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      signInWithOAuth: vi.fn().mockResolvedValue({ error: null }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } })
    }
  }
}))

describe('authStore', () => {
  beforeEach(() => { setActivePinia(createPinia()) })

  it('starts with null user', () => {
    const store = useAuthStore()
    expect(store.user).toBeNull()
  })

  it('sets user on setUser', () => {
    const store = useAuthStore()
    store.setUser({ id: '123', email: 'test@example.com' } as any)
    expect(store.user?.id).toBe('123')
  })

  it('isAuthenticated is false when user is null', () => {
    const store = useAuthStore()
    expect(store.isAuthenticated).toBe(false)
  })

  it('isAuthenticated is true when user is set', () => {
    const store = useAuthStore()
    store.setUser({ id: '123' } as any)
    expect(store.isAuthenticated).toBe(true)
  })

  it('clears user on logout', async () => {
    const store = useAuthStore()
    store.setUser({ id: '123' } as any)
    await store.logout()
    expect(store.user).toBeNull()
  })
})
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
cd web && npm run test -- --run src/__tests__/stores/auth.test.ts
```

Expected: `Cannot find module '@/stores/auth'`

- [ ] **Step 3: Implement authStore**

```typescript
// web/src/stores/auth.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const isAuthenticated = computed(() => user.value !== null)

  function setUser(u: User | null) { user.value = u }

  async function loginWithGoogle() {
    await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/clips` } })
  }

  async function loginWithGitHub() {
    await supabase.auth.signInWithOAuth({ provider: 'github', options: { redirectTo: `${window.location.origin}/clips` } })
  }

  async function logout() {
    await supabase.auth.signOut()
    user.value = null
  }

  async function init() {
    const { data } = await supabase.auth.getSession()
    user.value = data.session?.user ?? null
    supabase.auth.onAuthStateChange((_event, session) => { user.value = session?.user ?? null })
  }

  return { user, isAuthenticated, setUser, loginWithGoogle, loginWithGitHub, logout, init }
})
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
npm run test -- --run src/__tests__/stores/auth.test.ts
```

Expected: `5 passed`

- [ ] **Step 5: Commit**

```bash
git add web/src/stores/auth.ts web/src/__tests__/stores/auth.test.ts
git commit -m "feat: add authStore with Google/GitHub OAuth and session management (tested)"
```

---

### Task 16: clipStore (TDD)

**Files:**
- Create: `web/src/stores/clips.ts`
- Create: `web/src/__tests__/stores/clips.test.ts`

- [ ] **Step 1: Write failing tests**

Create `web/src/__tests__/stores/clips.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useClipStore } from '@/stores/clips'

const mockApi = { post: vi.fn(), get: vi.fn(), patch: vi.fn(), delete: vi.fn() }
vi.mock('@/lib/axios', () => ({ default: mockApi }))

describe('clipStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('starts with empty clips', () => {
    const store = useClipStore()
    expect(store.clips).toEqual([])
  })

  it('bulkSave updates clips with saved results', async () => {
    const saved = [{ id: '1', url: 'https://youtu.be/abc', platform: 'youtube', title: 'Test', tags: [] }]
    mockApi.post.mockResolvedValue({ data: { saved, failed: [] } })
    const store = useClipStore()
    const result = await store.bulkSave(['https://youtu.be/abc'])
    expect(store.clips).toHaveLength(1)
    expect(result.failed).toEqual([])
  })

  it('bulkSave surfaces failed URLs', async () => {
    mockApi.post.mockResolvedValue({ data: { saved: [], failed: [{ url: 'bad', reason: 'invalid' }] } })
    const store = useClipStore()
    const result = await store.bulkSave(['bad'])
    expect(result.failed).toHaveLength(1)
    expect(result.failed[0].reason).toBe('invalid')
  })

  it('fetchClips populates clips', async () => {
    const clips = [{ id: '1', url: 'https://youtu.be/abc', platform: 'youtube', title: 'Test', tags: [] }]
    mockApi.get.mockResolvedValue({ data: clips })
    const store = useClipStore()
    await store.fetchClips()
    expect(store.clips).toEqual(clips)
  })

  it('deleteClip removes clip from state', async () => {
    mockApi.delete.mockResolvedValue({})
    const store = useClipStore()
    store.clips = [{ id: '1', url: 'u', platform: 'youtube', title: 't', tags: [], lesson: null, next_action: null, ai_summary: null, thumbnail_url: null, created_at: '', updated_at: '' }]
    await store.deleteClip('1')
    expect(store.clips).toHaveLength(0)
  })
})
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
npm run test -- --run src/__tests__/stores/clips.test.ts
```

Expected: `Cannot find module '@/stores/clips'`

- [ ] **Step 3: Define Clip type and implement clipStore**

```typescript
// web/src/stores/clips.ts
import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/lib/axios'

export interface Clip {
  id: string
  url: string
  platform: 'youtube' | 'instagram' | 'facebook' | 'other'
  title: string | null
  thumbnail_url: string | null
  lesson: string | null
  next_action: string | null
  ai_summary: string | null
  tags: string[]
  created_at: string
  updated_at: string
}

export interface BulkResult {
  saved: Clip[]
  failed: { url: string; reason: string }[]
}

export const useClipStore = defineStore('clips', () => {
  const clips = ref<Clip[]>([])
  const loading = ref(false)

  async function fetchClips(filters: Record<string, string> = {}) {
    loading.value = true
    const { data } = await api.get<Clip[]>('/api/v1/clips', { params: filters })
    clips.value = data
    loading.value = false
  }

  async function bulkSave(urls: string[]): Promise<BulkResult> {
    const { data } = await api.post<BulkResult>('/api/v1/clips/bulk', { urls })
    clips.value = [...data.saved, ...clips.value]
    return data
  }

  async function updateClip(id: string, payload: Partial<Pick<Clip, 'lesson' | 'next_action' | 'tags'>>) {
    const { data } = await api.patch<Clip>(`/api/v1/clips/${id}`, payload)
    const idx = clips.value.findIndex((c) => c.id === id)
    if (idx !== -1) clips.value[idx] = data
    return data
  }

  async function deleteClip(id: string) {
    await api.delete(`/api/v1/clips/${id}`)
    clips.value = clips.value.filter((c) => c.id !== id)
  }

  return { clips, loading, fetchClips, bulkSave, updateClip, deleteClip }
})
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
npm run test -- --run src/__tests__/stores/clips.test.ts
```

Expected: `5 passed`

- [ ] **Step 5: Commit**

```bash
git add web/src/stores/clips.ts web/src/__tests__/stores/clips.test.ts
git commit -m "feat: add clipStore with bulkSave, fetchClips, updateClip, deleteClip (tested)"
```

---

### Task 17: tagStore (TDD)

**Files:**
- Create: `web/src/stores/tags.ts`
- Create: `web/src/__tests__/stores/tags.test.ts`

- [ ] **Step 1: Write failing tests**

Create `web/src/__tests__/stores/tags.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useTagStore } from '@/stores/tags'

const mockApi = { get: vi.fn(), delete: vi.fn() }
vi.mock('@/lib/axios', () => ({ default: mockApi }))

describe('tagStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('fetchTags populates tags', async () => {
    mockApi.get.mockResolvedValue({ data: [{ id: '1', name: 'focus' }] })
    const store = useTagStore()
    await store.fetchTags()
    expect(store.tags).toEqual([{ id: '1', name: 'focus' }])
  })

  it('deleteTag removes tag from state', async () => {
    mockApi.delete.mockResolvedValue({})
    const store = useTagStore()
    store.tags = [{ id: '1', name: 'focus' }, { id: '2', name: 'work' }]
    await store.deleteTag('1')
    expect(store.tags).toEqual([{ id: '2', name: 'work' }])
  })
})
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
npm run test -- --run src/__tests__/stores/tags.test.ts
```

Expected: `Cannot find module '@/stores/tags'`

- [ ] **Step 3: Implement tagStore**

```typescript
// web/src/stores/tags.ts
import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '@/lib/axios'

export interface Tag { id: string; name: string }

export const useTagStore = defineStore('tags', () => {
  const tags = ref<Tag[]>([])

  async function fetchTags() {
    const { data } = await api.get<Tag[]>('/api/v1/tags')
    tags.value = data
  }

  async function deleteTag(id: string) {
    await api.delete(`/api/v1/tags/${id}`)
    tags.value = tags.value.filter((t) => t.id !== id)
  }

  return { tags, fetchTags, deleteTag }
})
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
npm run test -- --run src/__tests__/stores/tags.test.ts
```

Expected: `2 passed`

- [ ] **Step 5: Commit**

```bash
git add web/src/stores/tags.ts web/src/__tests__/stores/tags.test.ts
git commit -m "feat: add tagStore with fetchTags and deleteTag (tested)"
```

---

### Task 18: TagBadge + PlatformBadge components

**Files:**
- Create: `web/src/components/TagBadge.vue`
- Create: `web/src/components/PlatformBadge.vue`

- [ ] **Step 1: Create TagBadge**

```vue
<!-- web/src/components/TagBadge.vue -->
<template>
  <span class="tag-badge">
    {{ name }}
    <button v-if="removable" @click="$emit('remove', name)" class="tag-remove" aria-label="Remove tag">×</button>
  </span>
</template>

<script setup lang="ts">
defineProps<{ name: string; removable?: boolean }>()
defineEmits<{ remove: [name: string] }>()
</script>

<style scoped>
.tag-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 10px;
  border-radius: 999px;
  background: #2a2a2a;
  color: #ccc;
  font-size: 12px;
}
.tag-remove {
  background: none;
  border: none;
  color: #999;
  cursor: pointer;
  padding: 0;
  line-height: 1;
  font-size: 14px;
}
.tag-remove:hover { color: #ff4444; }
</style>
```

- [ ] **Step 2: Create PlatformBadge**

```vue
<!-- web/src/components/PlatformBadge.vue -->
<template>
  <span class="platform-badge" :class="`platform-${platform}`">{{ label }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ platform: 'youtube' | 'instagram' | 'facebook' | 'other' }>()

const label = computed(() => ({
  youtube: 'YouTube', instagram: 'Instagram', facebook: 'Facebook', other: 'Other'
}[props.platform]))
</script>

<style scoped>
.platform-badge {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
}
.platform-youtube   { background: #ff0000; color: #fff; }
.platform-instagram { background: #c13584; color: #fff; }
.platform-facebook  { background: #1877f2; color: #fff; }
.platform-other     { background: #444; color: #ccc; }
</style>
```

- [ ] **Step 3: Commit**

```bash
git add web/src/components/TagBadge.vue web/src/components/PlatformBadge.vue
git commit -m "feat: add TagBadge and PlatformBadge components"
```

---

### Task 19: BulkImportForm (TDD)

**Files:**
- Create: `web/src/components/BulkImportForm.vue`
- Create: `web/src/__tests__/components/BulkImportForm.test.ts`

- [ ] **Step 1: Write failing tests**

Create `web/src/__tests__/components/BulkImportForm.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import BulkImportForm from '@/components/BulkImportForm.vue'

const mockBulkSave = vi.fn()
vi.mock('@/stores/clips', () => ({
  useClipStore: () => ({ bulkSave: mockBulkSave, loading: false })
}))

describe('BulkImportForm', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders a textarea and submit button', () => {
    const wrapper = mount(BulkImportForm)
    expect(wrapper.find('textarea').exists()).toBe(true)
    expect(wrapper.find('button[type="submit"]').exists()).toBe(true)
  })

  it('calls bulkSave with split URLs on submit', async () => {
    mockBulkSave.mockResolvedValue({ saved: [], failed: [] })
    const wrapper = mount(BulkImportForm)
    await wrapper.find('textarea').setValue('https://youtu.be/a\nhttps://youtu.be/b')
    await wrapper.find('form').trigger('submit.prevent')
    expect(mockBulkSave).toHaveBeenCalledWith(['https://youtu.be/a', 'https://youtu.be/b'])
  })

  it('shows saved and failed counts after submit', async () => {
    mockBulkSave.mockResolvedValue({
      saved: [{ id: '1', url: 'u', platform: 'youtube', title: 't', tags: [] }],
      failed: [{ url: 'bad', reason: 'invalid' }]
    })
    const wrapper = mount(BulkImportForm)
    await wrapper.find('textarea').setValue('https://youtu.be/a\nbad')
    await wrapper.find('form').trigger('submit.prevent')
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('1 saved')
    expect(wrapper.text()).toContain('1 failed')
  })
})
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
npm run test -- --run src/__tests__/components/BulkImportForm.test.ts
```

Expected: `Cannot find module '@/components/BulkImportForm.vue'`

- [ ] **Step 3: Implement BulkImportForm**

```vue
<!-- web/src/components/BulkImportForm.vue -->
<template>
  <form @submit.prevent="handleSubmit" class="import-form">
    <textarea
      v-model="rawUrls"
      placeholder="Paste video links here, one per line (YouTube, Instagram, Facebook)..."
      rows="6"
      class="url-input"
    />
    <button type="submit" :disabled="loading || !rawUrls.trim()" class="submit-btn">
      {{ loading ? 'Saving...' : 'Save Clips' }}
    </button>
    <div v-if="result" class="result-summary">
      <span class="saved-count">{{ result.saved.length }} saved</span>
      <span v-if="result.failed.length" class="failed-count">{{ result.failed.length }} failed</span>
      <ul v-if="result.failed.length" class="failed-list">
        <li v-for="f in result.failed" :key="f.url">{{ f.url }} — {{ f.reason }}</li>
      </ul>
    </div>
  </form>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useClipStore } from '@/stores/clips'
import type { BulkResult } from '@/stores/clips'

const store = useClipStore()
const rawUrls = ref('')
const loading = ref(false)
const result = ref<BulkResult | null>(null)

async function handleSubmit() {
  const urls = rawUrls.value.split('\n').map((u) => u.trim()).filter(Boolean)
  if (!urls.length) return
  loading.value = true
  result.value = await store.bulkSave(urls)
  loading.value = false
  if (!result.value.failed.length) rawUrls.value = ''
}
</script>

<style scoped>
.import-form { display: flex; flex-direction: column; gap: 12px; }
.url-input { background: #1a1a1a; border: 1px solid #333; color: #eee; border-radius: 6px; padding: 12px; font-size: 14px; resize: vertical; }
.submit-btn { background: #ff4444; color: #fff; border: none; border-radius: 6px; padding: 10px 24px; font-size: 14px; cursor: pointer; align-self: flex-start; }
.submit-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.result-summary { font-size: 13px; color: #aaa; }
.saved-count { color: #4caf50; margin-right: 12px; }
.failed-count { color: #ff4444; }
.failed-list { margin: 8px 0 0; padding-left: 16px; color: #ff6666; font-size: 12px; }
</style>
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
npm run test -- --run src/__tests__/components/BulkImportForm.test.ts
```

Expected: `3 passed`

- [ ] **Step 5: Commit**

```bash
git add web/src/components/BulkImportForm.vue web/src/__tests__/components/BulkImportForm.test.ts
git commit -m "feat: add BulkImportForm with save/fail summary (tested)"
```

---

### Task 20: ClipCard + ClipGrid (TDD)

**Files:**
- Create: `web/src/components/ClipCard.vue`
- Create: `web/src/components/ClipGrid.vue`
- Create: `web/src/__tests__/components/ClipCard.test.ts`

- [ ] **Step 1: Write failing ClipCard tests**

Create `web/src/__tests__/components/ClipCard.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ClipCard from '@/components/ClipCard.vue'
import type { Clip } from '@/stores/clips'

const baseClip: Clip = {
  id: '1', url: 'https://youtu.be/abc', platform: 'youtube',
  title: 'Test Video', thumbnail_url: 'https://img.jpg',
  lesson: 'I learned this', next_action: null, ai_summary: null,
  tags: ['focus', 'productivity'], created_at: '2026-05-01T00:00:00Z', updated_at: '2026-05-01T00:00:00Z'
}

describe('ClipCard', () => {
  it('renders the clip title', () => {
    const wrapper = mount(ClipCard, { props: { clip: baseClip } })
    expect(wrapper.text()).toContain('Test Video')
  })

  it('renders a thumbnail image when thumbnail_url is present', () => {
    const wrapper = mount(ClipCard, { props: { clip: baseClip } })
    const img = wrapper.find('img')
    expect(img.exists()).toBe(true)
    expect(img.attributes('src')).toBe('https://img.jpg')
  })

  it('renders a placeholder when thumbnail_url is null', () => {
    const wrapper = mount(ClipCard, { props: { clip: { ...baseClip, thumbnail_url: null } } })
    expect(wrapper.find('.thumbnail-placeholder').exists()).toBe(true)
    expect(wrapper.find('img').exists()).toBe(false)
  })

  it('renders tag badges', () => {
    const wrapper = mount(ClipCard, { props: { clip: baseClip } })
    expect(wrapper.text()).toContain('focus')
    expect(wrapper.text()).toContain('productivity')
  })

  it('renders lesson preview when present', () => {
    const wrapper = mount(ClipCard, { props: { clip: baseClip } })
    expect(wrapper.text()).toContain('I learned this')
  })
})
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
npm run test -- --run src/__tests__/components/ClipCard.test.ts
```

Expected: `Cannot find module '@/components/ClipCard.vue'`

- [ ] **Step 3: Implement ClipCard**

```vue
<!-- web/src/components/ClipCard.vue -->
<template>
  <router-link :to="`/clips/${clip.id}`" class="clip-card">
    <div class="thumbnail">
      <img v-if="clip.thumbnail_url" :src="clip.thumbnail_url" :alt="clip.title ?? 'Video'" loading="lazy" />
      <div v-else class="thumbnail-placeholder">
        <PlatformBadge :platform="clip.platform" />
      </div>
    </div>
    <div class="card-body">
      <PlatformBadge :platform="clip.platform" class="platform-badge" />
      <h3 class="title">{{ clip.title || clip.url }}</h3>
      <p v-if="clip.lesson" class="lesson">{{ clip.lesson }}</p>
      <div class="tags">
        <TagBadge v-for="tag in clip.tags" :key="tag" :name="tag" />
      </div>
      <time class="date">{{ formatDate(clip.created_at) }}</time>
    </div>
  </router-link>
</template>

<script setup lang="ts">
import PlatformBadge from './PlatformBadge.vue'
import TagBadge from './TagBadge.vue'
import type { Clip } from '@/stores/clips'

defineProps<{ clip: Clip }>()

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}
</script>

<style scoped>
.clip-card { display: flex; flex-direction: column; background: #1a1a1a; border-radius: 8px; overflow: hidden; text-decoration: none; color: inherit; transition: transform 0.15s; }
.clip-card:hover { transform: translateY(-2px); }
.thumbnail img { width: 100%; aspect-ratio: 16/9; object-fit: cover; display: block; }
.thumbnail-placeholder { aspect-ratio: 16/9; background: #2a2a2a; display: flex; align-items: center; justify-content: center; }
.card-body { padding: 12px; display: flex; flex-direction: column; gap: 6px; }
.title { font-size: 14px; font-weight: 600; color: #eee; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.lesson { font-size: 12px; color: #999; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
.tags { display: flex; flex-wrap: wrap; gap: 4px; }
.date { font-size: 11px; color: #666; margin-top: auto; }
</style>
```

- [ ] **Step 4: Implement ClipGrid**

```vue
<!-- web/src/components/ClipGrid.vue -->
<template>
  <div class="clip-grid">
    <ClipCard v-for="clip in clips" :key="clip.id" :clip="clip" />
    <p v-if="!clips.length" class="empty">No clips saved yet. Paste some links above!</p>
  </div>
</template>

<script setup lang="ts">
import ClipCard from './ClipCard.vue'
import type { Clip } from '@/stores/clips'
defineProps<{ clips: Clip[] }>()
</script>

<style scoped>
.clip-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
.empty { color: #666; text-align: center; grid-column: 1/-1; padding: 40px; }
</style>
```

- [ ] **Step 5: Run tests — verify they pass**

```bash
npm run test -- --run src/__tests__/components/ClipCard.test.ts
```

Expected: `5 passed`

- [ ] **Step 6: Commit**

```bash
git add web/src/components/ClipCard.vue web/src/components/ClipGrid.vue web/src/__tests__/components/ClipCard.test.ts
git commit -m "feat: add ClipCard and ClipGrid components (tested)"
```

---

### Task 21: FilterBar (TDD)

**Files:**
- Create: `web/src/components/FilterBar.vue`
- Create: `web/src/__tests__/components/FilterBar.test.ts`

- [ ] **Step 1: Write failing tests**

Create `web/src/__tests__/components/FilterBar.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FilterBar from '@/components/FilterBar.vue'

describe('FilterBar', () => {
  it('renders platform select and search input', () => {
    const wrapper = mount(FilterBar, { props: { tags: [] } })
    expect(wrapper.find('select.platform-filter').exists()).toBe(true)
    expect(wrapper.find('input[type="search"]').exists()).toBe(true)
  })

  it('emits filter event with platform on change', async () => {
    const wrapper = mount(FilterBar, { props: { tags: [] } })
    await wrapper.find('select.platform-filter').setValue('youtube')
    expect(wrapper.emitted('filter')).toBeTruthy()
    expect(wrapper.emitted('filter')![0][0]).toMatchObject({ platform: 'youtube' })
  })

  it('emits filter event with search query on input', async () => {
    const wrapper = mount(FilterBar, { props: { tags: [] } })
    await wrapper.find('input[type="search"]').setValue('focus')
    expect(wrapper.emitted('filter')![0][0]).toMatchObject({ q: 'focus' })
  })

  it('renders tag filter buttons from tags prop', () => {
    const wrapper = mount(FilterBar, { props: { tags: [{ id: '1', name: 'focus' }, { id: '2', name: 'work' }] } })
    expect(wrapper.text()).toContain('focus')
    expect(wrapper.text()).toContain('work')
  })
})
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
npm run test -- --run src/__tests__/components/FilterBar.test.ts
```

Expected: `Cannot find module '@/components/FilterBar.vue'`

- [ ] **Step 3: Implement FilterBar**

```vue
<!-- web/src/components/FilterBar.vue -->
<template>
  <div class="filter-bar">
    <input type="search" v-model="q" placeholder="Search clips..." class="search-input" @input="emit('filter', current)" />
    <select v-model="platform" class="platform-filter" @change="emit('filter', current)">
      <option value="">All platforms</option>
      <option value="youtube">YouTube</option>
      <option value="instagram">Instagram</option>
      <option value="facebook">Facebook</option>
      <option value="other">Other</option>
    </select>
    <div class="tag-filters">
      <button
        v-for="tag in tags"
        :key="tag.id"
        @click="toggleTag(tag.name)"
        :class="['tag-btn', { active: selectedTag === tag.name }]"
      >
        {{ tag.name }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import type { Tag } from '@/stores/tags'

defineProps<{ tags: Tag[] }>()
const emit = defineEmits<{ filter: [params: Record<string, string>] }>()

const q = ref('')
const platform = ref('')
const selectedTag = ref('')

const current = computed(() => {
  const p: Record<string, string> = {}
  if (q.value)           p.q = q.value
  if (platform.value)    p.platform = platform.value
  if (selectedTag.value) p.tag = selectedTag.value
  return p
})

function toggleTag(name: string) {
  selectedTag.value = selectedTag.value === name ? '' : name
  emit('filter', current.value)
}
</script>

<style scoped>
.filter-bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.search-input, .platform-filter { background: #1a1a1a; border: 1px solid #333; color: #eee; border-radius: 6px; padding: 8px 12px; font-size: 13px; }
.search-input { flex: 1; min-width: 200px; }
.tag-filters { display: flex; flex-wrap: wrap; gap: 4px; }
.tag-btn { background: #2a2a2a; border: 1px solid #333; color: #ccc; border-radius: 999px; padding: 4px 12px; font-size: 12px; cursor: pointer; }
.tag-btn.active { background: #ff4444; border-color: #ff4444; color: #fff; }
</style>
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
npm run test -- --run src/__tests__/components/FilterBar.test.ts
```

Expected: `4 passed`

- [ ] **Step 5: Commit**

```bash
git add web/src/components/FilterBar.vue web/src/__tests__/components/FilterBar.test.ts
git commit -m "feat: add FilterBar with platform, tag, and search filters (tested)"
```

---

### Task 22: LoginView

**Files:**
- Create: `web/src/views/LoginView.vue`

- [ ] **Step 1: Implement LoginView**

```vue
<!-- web/src/views/LoginView.vue -->
<template>
  <div class="login-page">
    <div class="login-card">
      <h1 class="logo">ForgetMeNotReels</h1>
      <p class="tagline">Save videos. Remember insights.</p>
      <div class="oauth-buttons">
        <button @click="store.loginWithGoogle()" class="oauth-btn google-btn">
          Continue with Google
        </button>
        <button @click="store.loginWithGitHub()" class="oauth-btn github-btn">
          Continue with GitHub
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
const store = useAuthStore()
</script>

<style scoped>
.login-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #0d0d0d; }
.login-card { background: #1a1a1a; border-radius: 12px; padding: 48px 40px; text-align: center; max-width: 360px; width: 100%; }
.logo { font-size: 24px; font-weight: 700; color: #ff4444; margin: 0 0 8px; }
.tagline { color: #888; font-size: 14px; margin: 0 0 32px; }
.oauth-buttons { display: flex; flex-direction: column; gap: 12px; }
.oauth-btn { padding: 12px; border-radius: 8px; border: none; font-size: 14px; font-weight: 600; cursor: pointer; width: 100%; }
.google-btn { background: #fff; color: #333; }
.github-btn { background: #24292f; color: #fff; }
</style>
```

- [ ] **Step 2: Commit**

```bash
git add web/src/views/LoginView.vue
git commit -m "feat: add LoginView with Google and GitHub OAuth buttons"
```

---

### Task 23: ClipsView

**Files:**
- Create: `web/src/views/ClipsView.vue`

- [ ] **Step 1: Implement ClipsView**

```vue
<!-- web/src/views/ClipsView.vue -->
<template>
  <div class="clips-page">
    <header class="page-header">
      <h1 class="brand">ForgetMeNotReels</h1>
      <button @click="authStore.logout()" class="logout-btn">Sign out</button>
    </header>
    <main class="page-content">
      <BulkImportForm class="import-section" />
      <FilterBar :tags="tagStore.tags" @filter="onFilter" class="filter-section" />
      <ClipGrid :clips="clipStore.clips" />
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useClipStore } from '@/stores/clips'
import { useTagStore } from '@/stores/tags'
import BulkImportForm from '@/components/BulkImportForm.vue'
import FilterBar from '@/components/FilterBar.vue'
import ClipGrid from '@/components/ClipGrid.vue'

const authStore = useAuthStore()
const clipStore = useClipStore()
const tagStore  = useTagStore()

onMounted(async () => {
  await Promise.all([clipStore.fetchClips(), tagStore.fetchTags()])
})

async function onFilter(params: Record<string, string>) {
  await clipStore.fetchClips(params)
}
</script>

<style scoped>
.clips-page { min-height: 100vh; background: #0d0d0d; color: #eee; }
.page-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; border-bottom: 1px solid #222; }
.brand { font-size: 18px; font-weight: 700; color: #ff4444; margin: 0; }
.logout-btn { background: none; border: 1px solid #333; color: #999; border-radius: 6px; padding: 6px 14px; cursor: pointer; font-size: 13px; }
.page-content { max-width: 1200px; margin: 0 auto; padding: 24px; display: flex; flex-direction: column; gap: 20px; }
</style>
```

- [ ] **Step 2: Commit**

```bash
git add web/src/views/ClipsView.vue
git commit -m "feat: add ClipsView with import form, filters, and clip grid"
```

---

### Task 24: ClipDetailView

**Files:**
- Create: `web/src/views/ClipDetailView.vue`

- [ ] **Step 1: Implement ClipDetailView**

```vue
<!-- web/src/views/ClipDetailView.vue -->
<template>
  <div class="detail-page" v-if="clip">
    <router-link to="/clips" class="back-link">← Back</router-link>
    <div class="detail-layout">
      <div class="media-side">
        <img v-if="clip.thumbnail_url" :src="clip.thumbnail_url" :alt="clip.title ?? ''" class="thumbnail" />
        <div v-else class="thumbnail-placeholder"><PlatformBadge :platform="clip.platform" /></div>
        <PlatformBadge :platform="clip.platform" />
        <a :href="clip.url" target="_blank" rel="noopener" class="watch-link">Watch original ↗</a>
      </div>
      <div class="notes-side">
        <h1 class="title">{{ clip.title || clip.url }}</h1>
        <label class="field-label">Lesson learned</label>
        <textarea v-model="lesson" class="field-input" rows="4" placeholder="What did you learn from this?" />
        <label class="field-label">Next step action</label>
        <textarea v-model="nextAction" class="field-input" rows="3" placeholder="What will you do with this?" />
        <label class="field-label">Tags</label>
        <div class="tag-editor">
          <TagBadge v-for="tag in editTags" :key="tag" :name="tag" :removable="true" @remove="removeTag" />
          <input v-model="newTag" @keydown.enter.prevent="addTag" placeholder="Add tag..." class="tag-input" />
        </div>
        <div class="actions">
          <button @click="save" :disabled="saving" class="save-btn">{{ saving ? 'Saving...' : 'Save notes' }}</button>
          <button @click="deleteClip" class="delete-btn">Delete clip</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useClipStore } from '@/stores/clips'
import PlatformBadge from '@/components/PlatformBadge.vue'
import TagBadge from '@/components/TagBadge.vue'

const route  = useRoute()
const router = useRouter()
const store  = useClipStore()

const id      = computed(() => route.params.id as string)
const clip    = computed(() => store.clips.find((c) => c.id === id.value))
const lesson     = ref('')
const nextAction = ref('')
const editTags   = ref<string[]>([])
const newTag     = ref('')
const saving     = ref(false)

onMounted(async () => {
  if (!store.clips.length) await store.fetchClips()
  if (clip.value) {
    lesson.value     = clip.value.lesson ?? ''
    nextAction.value = clip.value.next_action ?? ''
    editTags.value   = [...clip.value.tags]
  }
})

function addTag() {
  const t = newTag.value.trim().toLowerCase()
  if (t && !editTags.value.includes(t)) editTags.value.push(t)
  newTag.value = ''
}

function removeTag(name: string) {
  editTags.value = editTags.value.filter((t) => t !== name)
}

async function save() {
  saving.value = true
  await store.updateClip(id.value, { lesson: lesson.value, next_action: nextAction.value, tags: editTags.value })
  saving.value = false
}

async function deleteClip() {
  if (!confirm('Delete this clip?')) return
  await store.deleteClip(id.value)
  router.push('/clips')
}
</script>

<style scoped>
.detail-page { max-width: 960px; margin: 0 auto; padding: 24px; color: #eee; }
.back-link { color: #999; text-decoration: none; font-size: 13px; }
.detail-layout { display: grid; grid-template-columns: 1fr 1.5fr; gap: 32px; margin-top: 24px; }
.thumbnail { width: 100%; border-radius: 8px; }
.thumbnail-placeholder { aspect-ratio: 16/9; background: #1a1a1a; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
.watch-link { display: block; margin-top: 12px; color: #ff4444; font-size: 13px; }
.title { font-size: 20px; font-weight: 700; margin: 0 0 20px; }
.field-label { display: block; font-size: 12px; color: #888; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.05em; }
.field-input { width: 100%; background: #1a1a1a; border: 1px solid #333; color: #eee; border-radius: 6px; padding: 10px; font-size: 14px; resize: vertical; margin-bottom: 16px; }
.tag-editor { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 16px; }
.tag-input { background: #1a1a1a; border: 1px solid #333; color: #eee; border-radius: 999px; padding: 2px 12px; font-size: 12px; width: 120px; }
.actions { display: flex; gap: 12px; }
.save-btn { background: #ff4444; color: #fff; border: none; border-radius: 6px; padding: 10px 24px; cursor: pointer; font-size: 14px; }
.save-btn:disabled { opacity: 0.5; }
.delete-btn { background: none; border: 1px solid #555; color: #999; border-radius: 6px; padding: 10px 24px; cursor: pointer; font-size: 14px; }
</style>
```

- [ ] **Step 2: Commit**

```bash
git add web/src/views/ClipDetailView.vue
git commit -m "feat: add ClipDetailView with editable lesson, next action, and tags"
```

---

### Task 25: App.vue + web Vercel config

**Files:**
- Modify: `web/src/App.vue`
- Create: `web/vercel.json`

- [ ] **Step 1: Simplify App.vue**

```vue
<!-- web/src/App.vue -->
<template>
  <router-view />
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
const authStore = useAuthStore()
onMounted(() => authStore.init())
</script>

<style>
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #0d0d0d; color: #eee; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
textarea, input, select, button { font-family: inherit; }
</style>
```

- [ ] **Step 2: Create web/vercel.json**

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

- [ ] **Step 3: Run full test suite**

```bash
cd web && npm run test -- --run
```

Expected: All tests pass.

- [ ] **Step 4: Commit**

```bash
git add web/src/App.vue web/vercel.json
git commit -m "feat: wire App.vue auth init and add Vercel SPA rewrite config"
```

---

## Final check

- [ ] **Run all Rails specs**

```bash
cd api && bundle exec rspec
```

Expected: 0 failures.

- [ ] **Run all Vue tests**

```bash
cd web && npm run test -- --run
```

Expected: 0 failures.

- [ ] **Commit docs**

```bash
cd ..
git add docs/
git commit -m "docs: add spec and implementation plan"
```

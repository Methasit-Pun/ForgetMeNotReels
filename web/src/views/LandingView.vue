<template>
  <div class="land" :class="isDark ? 'dark' : 'light'">
    <!-- hero ──────────────────────────────────────── -->
    <div class="land-center">
      <div class="ticks" />

      <div class="land-brand">
        <img src="/logo.svg" alt="" width="36" height="34" class="land-logo" />
        <span class="land-name">ForgetMeNotReels</span>
      </div>

      <button class="theme-toggle" @click="toggleTheme" :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'">
        <!-- sun icon -->
        <svg v-if="isDark" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="5"/>
          <line x1="12" y1="1" x2="12" y2="3"/>
          <line x1="12" y1="21" x2="12" y2="23"/>
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
          <line x1="1" y1="12" x2="3" y2="12"/>
          <line x1="21" y1="12" x2="23" y2="12"/>
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
        </svg>
        <!-- moon icon -->
        <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
        </svg>
      </button>

      <div class="counter">20+ videos at once</div>

      <h1>Never lose a useful<br />video again.</h1>

      <p class="land-tagline">
        Paste YouTube, Instagram, and Facebook links in bulk. Auto-capture
        titles and thumbnails. Write what you learned — find it later.
      </p>

      <div class="auth-btns">
        <button @click="auth.loginWithGoogle()" class="btn btn-google">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z" fill="#4285F4"/>
            <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" fill="#34A853"/>
            <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z" fill="#FBBC05"/>
            <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 6.29C4.672 4.163 6.656 3.58 9 3.58Z" fill="#EA4335"/>
          </svg>
          Continue with Google
        </button>
        <button @click="auth.loginWithGitHub()" class="btn btn-github">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 0C5.37 0 0 5.373 0 12c0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.298 24 12c0-6.627-5.373-12-12-12Z"/>
          </svg>
          Continue with GitHub
        </button>
      </div>

      <img src="/hero.png" alt="" class="hero-img" aria-hidden="true" />
    </div>

    <!-- features ──────────────────────────────────── -->
    <div class="land-features">
      <div class="feature feature-docs">
        <svg class="feature-icon" width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
          <use href="/icons.svg#documentation-icon" />
        </svg>
        <h2>Bulk import</h2>
        <p>
          Paste 20+ links at once from YouTube, Instagram, or Facebook.
          Titles and thumbnails are auto-fetched — no manual entry.
        </p>
        <ul class="feature-links">
          <li>
            <a href="https://github.com/Methasit-Pun/ForgetMeNotReels" target="_blank" rel="noopener" class="feature-link">
              <svg class="btn-icon" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 0C5.37 0 0 5.373 0 12c0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.298 24 12c0-6.627-5.373-12-12-12Z"/>
              </svg>
              GitHub
            </a>
          </li>
        </ul>
      </div>

      <div class="feature feature-notes">
        <svg class="feature-icon" width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
          <use href="/icons.svg#social-icon" />
        </svg>
        <h2>Your personal library</h2>
        <p>
          Write a lesson learned and a next step action per clip. Tag,
          search, and filter so the right video surfaces when you need it.
        </p>
      </div>
    </div>

    <div class="land-spacer" />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

const savedTheme = localStorage.getItem('theme')
const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches
const isDark = ref(savedTheme ? savedTheme === 'dark' : systemDark)

function applyBodyBg() {
  document.body.style.background = isDark.value ? '#16171d' : '#ffffff'
}

function toggleTheme() {
  isDark.value = !isDark.value
  localStorage.setItem('theme', isDark.value ? 'dark' : 'light')
  applyBodyBg()
}

applyBodyBg()

onMounted(async () => {
  if (auth.isAuthenticated) router.replace('/clips')
})

onUnmounted(() => {
  document.body.style.background = ''
})
</script>

<style scoped>
/* ── design tokens (light) ────────────────────────── */
.land {
  --text:         #6b6375;
  --text-h:       #08060d;
  --bg:           #ffffff;
  --border:       #e5e4e7;
  --code-bg:      #f4f3ec;
  --accent:       #aa3bff;
  --accent-bg:    rgba(170, 59, 255, 0.10);
  --accent-border:rgba(170, 59, 255, 0.50);
  --social-bg:    rgba(244, 243, 236, 0.50);
  --shadow:       rgba(0,0,0,0.10) 0 10px 15px -3px,
                  rgba(0,0,0,0.05) 0 4px 6px -2px;
  --sans:         system-ui, 'Segoe UI', Roboto, sans-serif;
  --mono:         ui-monospace, Consolas, monospace;

  width: 1126px;
  max-width: 100%;
  margin: 0 auto;
  min-height: 100svh;
  display: flex;
  flex-direction: column;
  border-inline: 1px solid var(--border);
  background: var(--bg);
  color: var(--text);
  font: 18px/145% var(--sans);
  letter-spacing: 0.18px;
  -webkit-font-smoothing: antialiased;
}

/* ── design tokens (dark — system preference) ─────── */
@media (prefers-color-scheme: dark) {
  .land:not(.light) {
    --text:         #9ca3af;
    --text-h:       #f3f4f6;
    --bg:           #16171d;
    --border:       #2e303a;
    --code-bg:      #1f2028;
    --accent:       #c084fc;
    --accent-bg:    rgba(192, 132, 252, 0.15);
    --accent-border:rgba(192, 132, 252, 0.50);
    --social-bg:    rgba(47, 48, 58, 0.50);
    --shadow:       rgba(0,0,0,0.40) 0 10px 15px -3px,
                    rgba(0,0,0,0.25) 0 4px 6px -2px;
  }
}

/* ── design tokens (dark — manual toggle) ─────────── */
.land.dark {
  --text:         #9ca3af;
  --text-h:       #f3f4f6;
  --bg:           #16171d;
  --border:       #2e303a;
  --code-bg:      #1f2028;
  --accent:       #c084fc;
  --accent-bg:    rgba(192, 132, 252, 0.15);
  --accent-border:rgba(192, 132, 252, 0.50);
  --social-bg:    rgba(47, 48, 58, 0.50);
  --shadow:       rgba(0,0,0,0.40) 0 10px 15px -3px,
                  rgba(0,0,0,0.25) 0 4px 6px -2px;
}

.land.light {
  --text:         #6b6375;
  --text-h:       #08060d;
  --bg:           #ffffff;
  --border:       #e5e4e7;
  --code-bg:      #f4f3ec;
  --accent:       #aa3bff;
  --accent-bg:    rgba(170, 59, 255, 0.10);
  --accent-border:rgba(170, 59, 255, 0.50);
  --social-bg:    rgba(244, 243, 236, 0.50);
  --shadow:       rgba(0,0,0,0.10) 0 10px 15px -3px,
                  rgba(0,0,0,0.05) 0 4px 6px -2px;
}

/* ── hero ─────────────────────────────────────────── */
.land-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 0;
  flex-grow: 1;
  padding: 48px 32px 56px;
  position: relative;
}

.ticks {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: var(--border);
}
.ticks::before,
.ticks::after {
  content: '';
  position: absolute;
  top: -4.5px;
  border: 5px solid transparent;
}
.ticks::before { left: 0;  border-left-color: var(--border); }
.ticks::after  { right: 0; border-right-color: var(--border); }

/* ── theme toggle ─────────────────────────────────── */
.theme-toggle {
  position: absolute;
  top: 16px;
  right: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--social-bg);
  color: var(--text-h);
  cursor: pointer;
  transition: box-shadow 0.2s, background 0.2s;
}
.theme-toggle:hover { box-shadow: var(--shadow); }

.land-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 32px;
}
.land-logo { display: block; }
.land-name {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-h);
  letter-spacing: -0.02em;
}

.counter {
  font-family: var(--mono);
  font-size: 16px;
  padding: 5px 10px;
  border-radius: 5px;
  color: var(--accent);
  background: var(--accent-bg);
  border: 2px solid transparent;
  transition: border-color 0.3s;
  margin-bottom: 24px;
  cursor: default;
}
.counter:hover { border-color: var(--accent-border); }

h1 {
  font-family: var(--sans);
  font-size: 56px;
  font-weight: 500;
  line-height: 1.08;
  letter-spacing: -1.68px;
  color: var(--text-h);
  margin: 0 0 24px;
}

.land-tagline {
  max-width: 520px;
  color: var(--text);
  font-size: 18px;
  line-height: 155%;
  margin-bottom: 36px;
}

/* ── auth buttons ─────────────────────────────────── */
.auth-btns {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
  margin-bottom: 56px;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border-radius: 8px;
  border: 1px solid var(--border);
  font: 600 15px/1 var(--sans);
  cursor: pointer;
  background: var(--social-bg);
  color: var(--text-h);
  text-decoration: none;
  transition: box-shadow 0.3s;
  white-space: nowrap;
}
.btn:hover { box-shadow: var(--shadow); }

.btn-google { background: #fff; color: #333; border-color: #ddd; }
.land.dark .btn-google { background: var(--social-bg); color: var(--text-h); border-color: var(--border); }
@media (prefers-color-scheme: dark) {
  .land:not(.light) .btn-google { background: var(--social-bg); color: var(--text-h); border-color: var(--border); }
}

.btn-github { background: #24292f; color: #fff; border-color: #24292f; }
.btn-github:hover { background: #1c2128; }

/* ── hero image ───────────────────────────────────── */
.hero-img {
  width: 260px;
  height: auto;
  display: block;
}

/* ── features ─────────────────────────────────────── */
.land-features {
  display: flex;
  border-top: 1px solid var(--border);
  text-align: left;
}

.feature {
  flex: 1 1 0;
  padding: 32px;
}

.feature-docs {
  border-right: 1px solid var(--border);
}

.feature-icon {
  display: block;
  margin-bottom: 16px;
  color: var(--accent);
  stroke: var(--accent);
}

h2 {
  font-family: var(--sans);
  font-size: 24px;
  font-weight: 500;
  line-height: 118%;
  letter-spacing: -0.24px;
  color: var(--text-h);
  margin: 0 0 8px;
}

.feature p {
  font-size: 16px;
  line-height: 150%;
  color: var(--text);
}

.feature-links {
  list-style: none;
  display: flex;
  gap: 8px;
  margin-top: 32px;
}

.feature-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--text-h);
  font-size: 15px;
  text-decoration: none;
  background: var(--social-bg);
  border-radius: 6px;
  padding: 6px 12px;
  transition: box-shadow 0.3s;
}
.feature-link:hover { box-shadow: var(--shadow); }

/* ── spacer ───────────────────────────────────────── */
.land-spacer {
  height: 88px;
  border-top: 1px solid var(--border);
}

/* ── responsive ───────────────────────────────────── */
@media (max-width: 768px) {
  .land-center { padding: 32px 20px 40px; }
  h1 { font-size: 36px; letter-spacing: -0.8px; margin-bottom: 16px; }
  .land-tagline { font-size: 16px; margin-bottom: 28px; }
  .auth-btns { flex-direction: column; align-items: stretch; margin-bottom: 40px; }
  .hero-img { width: 180px; }
  .land-features { flex-direction: column; }
  .feature-docs { border-right: none; border-bottom: 1px solid var(--border); }
  .land-spacer { height: 48px; }
  .theme-toggle { top: 12px; right: 12px; }
}
</style>

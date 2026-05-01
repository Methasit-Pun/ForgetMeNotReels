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

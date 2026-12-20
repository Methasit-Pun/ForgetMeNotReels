<template>
  <header class="app-header">
    <div class="header-left">
      <div class="header-brand">
        <img src="/logo.png" alt="" width="24" height="23" />
        <span class="brand-name">ForgetMeNotReels</span>
      </div>
      <nav class="header-nav">
        <router-link to="/clips" class="nav-link" active-class="nav-link--active">Clips</router-link>
        <router-link to="/graph" class="nav-link" active-class="nav-link--active">Graph</router-link>
      </nav>
    </div>
    <button @click="signOut" class="logout-btn">Sign out</button>
  </header>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

function signOut() {
  authStore.logout()
  router.push('/')
}
</script>

<style scoped>
.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 24px;
  border-bottom: 1px solid #222;
  position: sticky;
  top: 0;
  background: #0d0d0d;
  z-index: 10;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 24px;
}

.header-brand {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand-name {
  font-size: 16px;
  font-weight: 700;
  color: #ff4444;
  letter-spacing: -0.02em;
}

.header-nav {
  display: flex;
  gap: 16px;
}

.nav-link {
  font-size: 13px;
  color: #888;
  text-decoration: none;
  transition: color 0.15s;
}
.nav-link:hover { color: #ccc; }
.nav-link--active {
  color: #ff4444;
  border-bottom: 1px solid #ff4444;
  padding-bottom: 1px;
}

.logout-btn {
  background: none;
  border: 1px solid #333;
  color: #888;
  border-radius: 6px;
  padding: 6px 14px;
  font-size: 13px;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;
}
.logout-btn:hover { border-color: #555; color: #bbb; }

@media (max-width: 600px) {
  .app-header { padding: 10px 14px; gap: 10px; }
  .header-left { gap: 16px; }
  .brand-name { display: none; }   /* the logo stands for the name on phones */
}
</style>

<template>
  <div class="not-found">
    <p class="code">404</p>
    <p class="message">Page not found.</p>
    <router-link to="/" class="back">← Back to home</router-link>
  </div>
</template>

<style scoped>
.not-found {
  min-height: 100vh;
  background: #0d0d0d;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif;
}
.code    { font-size: 64px; font-weight: 700; color: #222; line-height: 1; }
.message { font-size: 14px; color: #555; }
.back    { margin-top: 16px; font-size: 13px; color: #888; text-decoration: none; }
.back:hover { color: #ccc; }
</style>

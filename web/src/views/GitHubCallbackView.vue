<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { parseGitHubCallback, validateGitHubState, exchangeGitHubCode } from '@/lib/githubOAuth'

const router = useRouter()
const auth = useAuthStore()

onMounted(async () => {
  const { code, state, error } = parseGitHubCallback()

  if (error) {
    router.replace('/?error=' + encodeURIComponent(error))
    return
  }

  if (!code) {
    router.replace('/?error=no_code')
    return
  }

  if (!state || !validateGitHubState(state)) {
    router.replace('/?error=invalid_state')
    return
  }

  try {
    const response = await exchangeGitHubCode(code)

    if (response.success) {
      localStorage.setItem('github_access_token', response.access_token)
      if (response.app_token) localStorage.setItem('github_app_token', response.app_token)
      auth.setGitHubUser({
        id: response.user.id,
        login: response.user.login,
        email: response.user.email,
        avatar_url: response.user.avatar_url,
        name: response.user.name
      })
      router.replace('/clips')
    } else {
      throw new Error(response.error || 'Authentication failed')
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Authentication failed'
    router.replace('/?error=' + encodeURIComponent(message))
  }
})
</script>

<template>
  <div class="github-callback-wrapper">
    <p>Authenticating with GitHub…</p>
    <div class="spinner"></div>
  </div>
</template>

<style scoped>
.github-callback-wrapper {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100vh;
  gap: 1.5rem;
  color: var(--color-text-muted, #888);
  font-size: 1rem;
}

.spinner {
  width: 2rem;
  height: 2rem;
  border: 3px solid var(--color-border, #ddd);
  border-top-color: var(--color-primary, #333);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>

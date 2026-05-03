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
    console.error('GitHub OAuth error:', error)
    router.replace('/?error=' + encodeURIComponent(error))
    return
  }

  if (!code) {
    console.error('No authorization code received')
    router.replace('/?error=no_code')
    return
  }

  // Validate state for CSRF protection
  if (!state || !validateGitHubState(state)) {
    console.error('Invalid state parameter - possible CSRF attack')
    router.replace('/?error=invalid_state')
    return
  }

  try {
    // Exchange code for token via backend
    const response = await exchangeGitHubCode(code)

    if (response.success) {
      // Store the access token
      localStorage.setItem('github_access_token', response.access_token)

      // Update auth store with user info
      auth.setGitHubUser({
        id: response.user.id,
        login: response.user.login,
        email: response.user.email,
        avatar_url: response.user.avatar_url,
        name: response.user.name
      })

      // Redirect to clips page
      router.replace('/clips')
    } else {
      throw new Error(response.error || 'Authentication failed')
    }
  } catch (err) {
    console.error('GitHub authentication failed:', err)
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

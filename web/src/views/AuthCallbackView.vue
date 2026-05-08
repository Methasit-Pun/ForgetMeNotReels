<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '@/lib/supabase'

const router = useRouter()

onMounted(async () => {
  // Check if session already exists (e.g. page refresh)
  const { data: existing } = await supabase.auth.getSession()
  if (existing.session) {
    router.replace('/clips')
    return
  }

  // Implicit flow: Supabase returns tokens in the URL hash fragment
  if (window.location.hash.includes('access_token=')) {
    const params = new URLSearchParams(window.location.hash.substring(1))
    const access_token = params.get('access_token')
    const refresh_token = params.get('refresh_token')
    if (access_token && refresh_token) {
      const { data } = await supabase.auth.setSession({ access_token, refresh_token })
      if (data.session) {
        router.replace('/clips')
        return
      }
    }
    router.replace('/')
    return
  }

  // PKCE flow: Supabase returns a code in the query string
  if (window.location.search.includes('code=')) {
    await supabase.auth.exchangeCodeForSession(window.location.href)
    const { data } = await supabase.auth.getSession()
    if (data.session) {
      router.replace('/clips')
      return
    }
  }

  // Fallback: wait for auth state event in case exchange is still in flight
  const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
    if (session) {
      subscription.unsubscribe()
      router.replace('/clips')
    } else if (event === 'SIGNED_OUT') {
      subscription.unsubscribe()
      router.replace('/')
    }
  })

  setTimeout(() => {
    subscription.unsubscribe()
    router.replace('/')
  }, 8000)
})
</script>

<template>
  <div class="callback-wrapper">
    <p>Signing you in…</p>
  </div>
</template>

<style scoped>
.callback-wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  color: var(--color-text-muted, #888);
  font-size: 1rem;
}
</style>

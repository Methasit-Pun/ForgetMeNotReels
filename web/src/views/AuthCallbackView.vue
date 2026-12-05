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

  // Supabase returns a one-time code. Tokens placed in the address are never accepted,
  // so a crafted link cannot sign someone into another person's account.
  const code = new URLSearchParams(window.location.search).get('code')
  if (code) {
    await supabase.auth.exchangeCodeForSession(code)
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

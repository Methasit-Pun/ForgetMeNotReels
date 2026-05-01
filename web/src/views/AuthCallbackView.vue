<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '@/lib/supabase'

const router = useRouter()

onMounted(async () => {
  // Supabase auto-processes the code/hash from the URL on page load.
  // Give it a tick, then check if the session is already ready.
  const { data } = await supabase.auth.getSession()
  if (data.session) {
    router.replace('/clips')
    return
  }

  // Not ready yet — wait for the SIGNED_IN event from the code exchange.
  const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
    if (session) {
      subscription.unsubscribe()
      router.replace('/clips')
    } else if (event === 'SIGNED_OUT') {
      subscription.unsubscribe()
      router.replace('/')
    }
  })

  // Safety fallback: if nothing happens in 8 s, bail to landing.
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

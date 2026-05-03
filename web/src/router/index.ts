import { createRouter, createWebHistory } from 'vue-router'
import { supabase } from '@/lib/supabase'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/',          component: () => import('@/views/LandingView.vue') },
    { path: '/clips',     component: () => import('@/views/ClipsView.vue'),       meta: { requiresAuth: true } },
    { path: '/clips/:id', component: () => import('@/views/ClipDetailView.vue'), meta: { requiresAuth: true } },
    { path: '/graph',     component: () => import('@/views/GraphView.vue'),       meta: { requiresAuth: true } },
    { path: '/auth/callback', component: () => import('@/views/AuthCallbackView.vue') },
    { path: '/auth/github/callback', component: () => import('@/views/GitHubCallbackView.vue') },
    { path: '/login',     redirect: '/' },
    { path: '/:pathMatch(.*)*', component: () => import('@/views/NotFoundView.vue') },
  ]
})

router.beforeEach(async (to) => {
  if (!to.meta.requiresAuth) return true
  try {
    const { data } = await supabase.auth.getSession()
    if (data.session) return true
  } catch {
    // Supabase unavailable — fall through to GitHub check
  }
  if (localStorage.getItem('github_user')) return true
  return '/'
})

export default router

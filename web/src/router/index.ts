import { createRouter, createWebHistory } from 'vue-router'
import { supabase } from '@/lib/supabase'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: () => import('@/views/LoginView.vue') },
    { path: '/clips', component: () => import('@/views/ClipsView.vue'), meta: { requiresAuth: true } },
    { path: '/clips/:id', component: () => import('@/views/ClipDetailView.vue'), meta: { requiresAuth: true } },
    { path: '/', redirect: '/clips' }
  ]
})

router.beforeEach(async (to) => {
  if (!to.meta.requiresAuth) return true
  const { data } = await supabase.auth.getSession()
  if (!data.session) return '/login'
  return true
})

export default router

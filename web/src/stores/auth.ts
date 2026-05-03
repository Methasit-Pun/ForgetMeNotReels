import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { initiateGitHubLogin } from '@/lib/githubOAuth'

interface GitHubUser {
  id: number
  login: string
  email: string
  avatar_url: string
  name: string
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)

  // Read synchronously at store creation — before any component mounts
  function loadGitHubUserFromStorage(): GitHubUser | null {
    try {
      const raw = localStorage.getItem('github_user')
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }
  const githubUser = ref<GitHubUser | null>(loadGitHubUserFromStorage())

  const isAuthenticated = computed(() => user.value !== null || githubUser.value !== null)

  function setUser(u: User | null) { user.value = u }

  function setGitHubUser(u: GitHubUser | null) {
    githubUser.value = u
    if (u) {
      localStorage.setItem('github_user', JSON.stringify(u))
    } else {
      localStorage.removeItem('github_user')
    }
  }

  async function loginWithGoogle() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` }
    })
  }

  async function loginWithGitHub() {
    // Use custom GitHub OAuth flow
    initiateGitHubLogin()
  }

  function logout() {
    user.value = null
    githubUser.value = null
    localStorage.removeItem('github_access_token')
    localStorage.removeItem('github_app_token')
    localStorage.removeItem('github_user')
    supabase.auth.signOut()
  }

  async function init() {
    try {
      const { data } = await supabase.auth.getSession()
      user.value = data.session?.user ?? null
    } catch (e) {
      console.warn('[auth] supabase.getSession failed (GitHub users unaffected):', e)
    }

    supabase.auth.onAuthStateChange((_event, session) => {
      user.value = session?.user ?? null
    })
  }

  return { 
    user, 
    githubUser,
    isAuthenticated, 
    setUser, 
    setGitHubUser,
    loginWithGoogle, 
    loginWithGitHub, 
    logout, 
    init 
  }
})

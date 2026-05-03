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
  const githubUser = ref<GitHubUser | null>(null)
  const isAuthenticated = computed(() => user.value !== null || githubUser.value !== null)

  function setUser(u: User | null) { user.value = u }

  function setGitHubUser(u: GitHubUser | null) {
    githubUser.value = u
    // Store in localStorage for persistence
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

  async function logout() {
    await supabase.auth.signOut()
    user.value = null
    githubUser.value = null
    localStorage.removeItem('github_access_token')
    localStorage.removeItem('github_user')
  }

  async function init() {
    // Check for Supabase session
    const { data } = await supabase.auth.getSession()
    user.value = data.session?.user ?? null

    // Check for GitHub user in localStorage
    const storedGitHubUser = localStorage.getItem('github_user')
    if (storedGitHubUser) {
      try {
        githubUser.value = JSON.parse(storedGitHubUser)
      } catch (e) {
        console.error('Failed to parse GitHub user from localStorage:', e)
      }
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

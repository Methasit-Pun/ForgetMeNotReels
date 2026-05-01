import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthStore } from '@/stores/auth'

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      signInWithOAuth: vi.fn().mockResolvedValue({ error: null }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } })
    }
  }
}))

describe('authStore', () => {
  beforeEach(() => { setActivePinia(createPinia()) })

  it('starts with null user', () => {
    const store = useAuthStore()
    expect(store.user).toBeNull()
  })

  it('sets user on setUser', () => {
    const store = useAuthStore()
    store.setUser({ id: '123', email: 'test@example.com' } as any)
    expect(store.user?.id).toBe('123')
  })

  it('isAuthenticated is false when user is null', () => {
    const store = useAuthStore()
    expect(store.isAuthenticated).toBe(false)
  })

  it('isAuthenticated is true when user is set', () => {
    const store = useAuthStore()
    store.setUser({ id: '123' } as any)
    expect(store.isAuthenticated).toBe(true)
  })

  it('clears user on logout', async () => {
    const store = useAuthStore()
    store.setUser({ id: '123' } as any)
    await store.logout()
    expect(store.user).toBeNull()
  })
})

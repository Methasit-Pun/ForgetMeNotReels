import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import vercelJson from '../../vercel.json?raw'
import AuthCallbackView from '@/views/AuthCallbackView.vue'
import { webUrl } from '@/lib/webUrl'
import { signedOutByServer } from '@/lib/axios'
import '@/lib/supabase'

const sdk = vi.hoisted(() => ({
  createClient: vi.fn(),
  auth: {
    getSession: vi.fn(),
    setSession: vi.fn(),
    exchangeCodeForSession: vi.fn(),
    onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    signOut: vi.fn(),
  },
}))
vi.mock('@supabase/supabase-js', () => ({
  createClient: sdk.createClient.mockImplementation(() => ({ auth: sdk.auth })),
}))

const router = () => createRouter({ history: createMemoryHistory(), routes: [{ path: '/:p(.*)', component: { template: '<div/>' } }] })

describe('sign-in', () => {
  beforeEach(() => {
    sdk.auth.getSession.mockReset().mockResolvedValue({ data: { session: null } })
    sdk.auth.setSession.mockReset()
    sdk.auth.exchangeCodeForSession.mockReset().mockResolvedValue({ data: {}, error: null })
  })

  it('uses the PKCE flow, so only the browser that started a sign-in can finish it', () => {
    expect(sdk.createClient.mock.calls[0]![2].auth).toMatchObject({ flowType: 'pkce', detectSessionInUrl: false })
  })

  it('ignores session tokens placed in the address', async () => {
    window.history.replaceState({}, '', '/auth/callback#access_token=someone-else&refresh_token=theirs')
    mount(AuthCallbackView, { global: { plugins: [router()] } })
    await flushPromises()
    expect(sdk.auth.setSession).not.toHaveBeenCalled()
  })

  it('exchanges the one-time code from the address', async () => {
    window.history.replaceState({}, '', '/auth/callback?code=one-time-code')
    mount(AuthCallbackView, { global: { plugins: [router()] } })
    await flushPromises()
    expect(sdk.auth.exchangeCodeForSession).toHaveBeenCalledWith('one-time-code')
  })

  it('signs a GitHub user out when their app token is no longer accepted', async () => {
    localStorage.setItem('github_app_token', 'old')
    localStorage.setItem('github_user', '{"id":1}')
    const go = vi.fn()

    await signedOutByServer(go)

    expect(localStorage.getItem('github_app_token')).toBeNull()
    expect(localStorage.getItem('github_user')).toBeNull()
    expect(go).toHaveBeenCalledWith('/')
  })
})

describe('links', () => {
  it('only allows web addresses', () => {
    expect(webUrl('https://example.com/a')).toBe('https://example.com/a')
    expect(webUrl('HTTP://example.com')).toBe('HTTP://example.com')
    for (const bad of ['javascript:alert(1)', ' javascript:alert(1)', 'data:text/html,x', '//example.com', '', null, undefined]) {
      expect(webUrl(bad)).toBeNull()
    }
  })
})

describe('response headers', () => {
  const config = JSON.parse(vercelJson)
  const headers = Object.fromEntries(config.headers[0].headers.map((h: { key: string; value: string }) => [h.key, h.value]))

  it('applies to every page', () => {
    expect(config.headers[0].source).toBe('/(.*)')
  })

  it('blocks framing and content sniffing, and limits what the page may load', () => {
    expect(headers['X-Frame-Options']).toBe('DENY')
    expect(headers['X-Content-Type-Options']).toBe('nosniff')
    expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin')
    const policy = headers['Content-Security-Policy']
    expect(policy).toContain("default-src 'self'")
    expect(policy).toContain("script-src 'self'")
    expect(policy).toContain("frame-ancestors 'none'")
    expect(policy).toContain("object-src 'none'")
    expect(policy).not.toContain('unsafe-eval')
    expect(policy).toContain('https://forgetmenotreels-api.vercel.app')
    expect(policy).toContain('https://motlpktzqsrickvrvpff.supabase.co')
  })
})

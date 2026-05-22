const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'

/**
 * Initiate GitHub OAuth login.
 * Fetches a signed state + auth URL from the backend (so the client ID never
 * needs to be hardcoded here), stores state for CSRF validation, then redirects.
 */
export async function initiateGitHubLogin(): Promise<void> {
  const response = await fetch(`${API_BASE}/api/v1/auth/github`)
  if (!response.ok) throw new Error('Failed to initiate GitHub login')
  const { state, auth_url } = await response.json()
  
  if (!auth_url || !auth_url.startsWith('https://github.com/')) {
    throw new Error('Invalid or unsafe auth URL returned from backend')
  }

  sessionStorage.setItem('github_oauth_state', state)
  window.location.href = auth_url
}

/**
 * Parse the callback URL and extract the authorization code, state, and error.
 */
export function parseGitHubCallback(): { code: string | null; state: string | null; error: string | null } {
  const params = new URLSearchParams(window.location.search)
  return {
    code:  params.get('code'),
    state: params.get('state'),
    error: params.get('error')
  }
}

/**
 * Validate the state parameter from GitHub callback against sessionStorage.
 * Clears the stored state regardless of outcome (one-time use).
 */
export function validateGitHubState(state: string): boolean {
  const stored = sessionStorage.getItem('github_oauth_state')
  sessionStorage.removeItem('github_oauth_state')
  return state === stored
}

/**
 * Exchange the GitHub authorization code for an app JWT via the backend.
 * Uses POST so the code never appears in URLs, logs, or Referer headers.
 * The backend also validates the state HMAC server-side.
 */
export async function exchangeGitHubCode(code: string, state: string) {
  const response = await fetch(`${API_BASE}/api/v1/auth/github/callback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, state })
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error_description || error.error || 'GitHub authentication failed')
  }

  return response.json()
}

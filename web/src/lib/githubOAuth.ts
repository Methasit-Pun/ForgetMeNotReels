/**
 * GitHub OAuth Helper
 * Handles the custom GitHub OAuth flow without relying on Supabase
 */

const GITHUB_CLIENT_ID = import.meta.env.VITE_GITHUB_CLIENT_ID || 'Ov23liRO6BQDpaslmkvj'
const GITHUB_CALLBACK_URL = import.meta.env.VITE_GITHUB_CALLBACK_URL || `${window.location.origin}/auth/github/callback`

/**
 * Generate GitHub OAuth authorization URL
 * @param scope - GitHub scopes to request (default: read:user,user:email)
 * @returns - Full GitHub authorization URL
 */
export function getGitHubAuthUrl(scope = 'read:user,user:email'): string {
  const state = generateRandomState()
  sessionStorage.setItem('github_oauth_state', state)

  const params = new URLSearchParams({
    client_id: GITHUB_CLIENT_ID,
    redirect_uri: GITHUB_CALLBACK_URL,
    scope: scope,
    state: state
  })

  return `https://github.com/login/oauth/authorize?${params.toString()}`
}

/**
 * Initiate GitHub OAuth login flow
 * Redirects user to GitHub authorization page
 */
export function initiateGitHubLogin(): void {
  // Store state in session storage for validation
  const state = generateRandomState()
  sessionStorage.setItem('github_oauth_state', state)

  const params = new URLSearchParams({
    client_id: GITHUB_CLIENT_ID,
    redirect_uri: GITHUB_CALLBACK_URL,
    scope: 'read:user,user:email',
    state: state,
    allow_signup: 'true'
  })

  window.location.href = `https://github.com/login/oauth/authorize?${params.toString()}`
}

/**
 * Generate random state for CSRF protection
 * @returns - Random state string
 */
function generateRandomState(): string {
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * Parse the callback URL and extract the authorization code
 * @returns - Object with code and state
 */
export function parseGitHubCallback(): { code: string | null; state: string | null; error: string | null } {
  const params = new URLSearchParams(window.location.search)
  return {
    code: params.get('code'),
    state: params.get('state'),
    error: params.get('error')
  }
}

/**
 * Validate the state parameter from GitHub callback
 * @param state - State from GitHub callback
 * @returns - True if state is valid, false otherwise
 */
export function validateGitHubState(state: string): boolean {
  const storedState = sessionStorage.getItem('github_oauth_state')
  sessionStorage.removeItem('github_oauth_state')
  return state === storedState
}

/**
 * Exchange GitHub authorization code for access token via backend
 * @param code - Authorization code from GitHub
 * @returns - Response with user info and access token
 */
export async function exchangeGitHubCode(code: string) {
  try {
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
    const response = await fetch(`${apiBaseUrl}/api/v1/auth/github/callback?code=${encodeURIComponent(code)}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error_description || error.error || 'GitHub authentication failed')
    }

    return await response.json()
  } catch (error) {
    throw new Error(`Failed to authenticate with GitHub: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

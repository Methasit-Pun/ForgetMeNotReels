# GitHub OAuth Integration Guide

## Overview
This document explains how to complete the GitHub OAuth authentication setup for ForgetMeNotReels.

## Architecture

### Flow Diagram
```
1. User clicks "Continue with GitHub" button
   ↓
2. Frontend redirects to GitHub authorization URL
   ↓
3. User authorizes on GitHub.com
   ↓
4. GitHub redirects to: http://localhost:3000/auth/github/callback?code=xxx&state=xxx
   ↓
5. Backend exchanges code for access token
   ↓
6. Backend fetches user info from GitHub API
   ↓
7. Frontend redirects to /auth/github/callback
   ↓
8. GitHubCallbackView exchanges code via backend
   ↓
9. User is authenticated and redirected to /clips
```

## Backend Setup

### 1. Environment Variables (Already Added)
File: `api/.env`
```
GITHUB_CLIENT_ID=Ov23liRO6BQDpaslmkvj
GITHUB_CLIENT_SECRET=your_github_client_secret_here
GITHUB_CALLBACK_URL=http://localhost:3000/auth/github/callback
```

**Action Required:** Replace `your_github_client_secret_here` with your actual GitHub Client Secret.

### 2. Backend Controller (Already Created)
File: `api/app/controllers/api/v1/auth_controller.rb`

**Features:**
- Handles `/api/v1/auth/github/callback` endpoint
- Exchanges authorization code for access token
- Fetches user information from GitHub API
- Returns user data and token to frontend

**Endpoint:** `GET /api/v1/auth/github/callback?code=xxx`

**Response:**
```json
{
  "success": true,
  "user": {
    "id": 12345,
    "login": "username",
    "email": "user@example.com",
    "avatar_url": "https://avatars.githubusercontent.com/u/12345?v=4",
    "name": "User Name"
  },
  "access_token": "ghu_xxx",
  "token_type": "bearer"
}
```

### 3. Routes (Already Added)
File: `api/config/routes.rb`
```ruby
get "/api/v1/auth/github/callback", to: "auth#github_callback"
```

### 4. Required Gem (Already in Gemfile)
- `httparty` - Used for making HTTP requests to GitHub API

## Frontend Setup

### 1. Environment Variables (Already Added)
File: `web/.env`
```
VITE_GITHUB_CLIENT_ID=Ov23liRO6BQDpaslmkvj
VITE_GITHUB_CALLBACK_URL=http://localhost:5173/auth/github/callback
```

### 2. GitHub OAuth Utility (Already Created)
File: `web/src/lib/githubOAuth.ts`

**Functions:**
- `initiateGitHubLogin()` - Redirects user to GitHub authorization
- `parseGitHubCallback()` - Extracts code from callback URL
- `validateGitHubState()` - Validates CSRF protection state
- `exchangeGitHubCode()` - Calls backend to exchange code for token

### 3. GitHub Callback View (Already Created)
File: `web/src/views/GitHubCallbackView.vue`

**Features:**
- Handles GitHub authorization callback
- Validates state parameter (CSRF protection)
- Exchanges authorization code for token
- Stores token and user info
- Redirects to `/clips` on success

### 4. Router Configuration (Already Updated)
File: `web/src/router/index.ts`

Added route:
```typescript
{ path: '/auth/github/callback', component: () => import('@/views/GitHubCallbackView.vue') }
```

### 5. Auth Store (Already Updated)
File: `web/src/stores/auth.ts`

**New Features:**
- `githubUser` - Ref for GitHub user data
- `setGitHubUser()` - Store GitHub user info
- `loginWithGitHub()` - Initiates custom GitHub OAuth flow
- Persists GitHub user data to localStorage

## GitHub App Configuration

### Step 1: Create GitHub OAuth App
1. Go to https://github.com/settings/developers
2. Click "New OAuth App"
3. Fill in the form:
   - **Application name:** ForgetMeNotReels
   - **Homepage URL:** `http://localhost:5173` (dev) or your production URL
   - **Authorization callback URL:** `http://localhost:5173/auth/github/callback` (dev) or your production URL
4. Click "Create OAuth App"

### Step 2: Get Credentials
1. You'll receive:
   - **Client ID:** (already in .env as `Ov23liRO6BQDpaslmkvj`)
   - **Client Secret:** (copy this)
2. Keep Client Secret secure - never commit to Git

### Step 3: Update Environment Variables
1. **Backend** (`api/.env`):
   ```
   GITHUB_CLIENT_SECRET=your_actual_secret_here
   ```
2. **Frontend** (`web/.env`):
   ```
   VITE_GITHUB_CLIENT_ID=Ov23liRO6BQDpaslmkvj
   VITE_GITHUB_CALLBACK_URL=http://localhost:5173/auth/github/callback
   ```

## Testing Locally

### 1. Start Backend
```bash
cd api
bundle install
rails s -p 3000
```

### 2. Start Frontend
```bash
cd web
npm install
npm run dev
# Usually runs on http://localhost:5173
```

### 3. Test Flow
1. Go to http://localhost:5173
2. Click "Continue with GitHub" button
3. You'll be redirected to https://github.com/login/oauth/authorize with:
   ```
   client_id=Ov23liRO6BQDpaslmkvj
   redirect_uri=http://localhost:5173/auth/github/callback
   scope=read:user,user:email
   state=<random_csrf_token>
   ```
4. Authorize the app
5. GitHub redirects to `http://localhost:5173/auth/github/callback?code=xxx&state=xxx`
6. Frontend exchanges code via backend
7. User is authenticated and redirected to /clips

## Production Deployment

### 1. Update Authorization Callback URL
In GitHub OAuth App settings, update:
- **Authorization callback URL:** `https://youromain.com/auth/github/callback`

### 2. Environment Variables
**Backend** (`api/.env` or secrets):
```
GITHUB_CLIENT_ID=Ov23liRO6BQDpaslmkvj
GITHUB_CLIENT_SECRET=your_actual_secret_here
GITHUB_CALLBACK_URL=https://yourdomain.com/auth/github/callback
ALLOWED_ORIGINS=https://yourdomain.com
```

**Frontend** (`web/.env.production`):
```
VITE_GITHUB_CLIENT_ID=Ov23liRO6BQDpaslmkvj
VITE_GITHUB_CALLBACK_URL=https://yourdomain.com/auth/github/callback
VITE_API_BASE_URL=https://api.yourdomain.com
```

## Security Considerations

### 1. State Parameter
- CSRF protection token is generated and validated
- Prevents authorization code interception

### 2. Client Secret
- **Never** commit to version control
- Use environment variables or secrets manager
- Rotate periodically

### 3. Token Storage
- Access token stored in localStorage
- Consider using HttpOnly cookies for production
- Implement token refresh logic

### 4. Scopes
- `read:user` - Read public user info
- `user:email` - Read user email address

## Optional: User Storage

To store users in the database, uncomment the user creation code in `auth_controller.rb`:

```ruby
# Create a User model if not already present:
rails generate model User github_id:integer email:string login:string avatar_url:string name:string

# Then uncomment in auth_controller.rb:
user = User.find_or_create_by(github_id: user_info[:id]) do |u|
  u.email = user_info[:email]
  u.login = user_info[:login]
  u.avatar_url = user_info[:avatar_url]
end
```

## Troubleshooting

### Invalid Client ID
- Verify `GITHUB_CLIENT_ID` matches GitHub OAuth App settings
- Check .env files are loaded correctly

### Authorization Fails
- Verify callback URLs match exactly in GitHub settings and code
- Check for typos in client ID/secret

### Token Exchange Fails
- Verify `GITHUB_CLIENT_SECRET` is correct
- Check GitHub rate limits (60 requests per hour for unauthenticated)
- Look at backend logs for HTTP errors

### State Mismatch
- Likely browser cache issue
- Try incognito/private browsing
- Clear localStorage and sessionStorage

## References
- [GitHub OAuth Documentation](https://docs.github.com/en/developers/apps/building-oauth-apps/authorizing-oauth-apps)
- [GitHub API User Endpoint](https://docs.github.com/en/rest/users/users?apiVersion=2022-11-28#get-the-authenticated-user)

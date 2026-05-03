import axios from 'axios'
import { supabase } from './supabase'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL
})

api.interceptors.request.use(async (config) => {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
    ?? localStorage.getItem('github_app_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      const { data } = await supabase.auth.getSession()
      const hasGitHubSession = !!localStorage.getItem('github_user')
      if (!data.session && !hasGitHubSession) window.location.href = '/'
    }
    return Promise.reject(error)
  }
)

export default api

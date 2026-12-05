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

// A GitHub app token expires after a few days; clear it rather than leaving a broken session.
export function signedOutByServer(go = (path: string) => { window.location.href = path }) {
  localStorage.removeItem('github_app_token')
  localStorage.removeItem('github_access_token')
  localStorage.removeItem('github_user')
  go('/')
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      const { data } = await supabase.auth.getSession()
      if (!data.session) signedOutByServer()
    }
    return Promise.reject(error)
  }
)

export default api

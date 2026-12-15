import axios from 'axios'

const LIVE_API_BASE_URL = 'https://api.wearaah.com/api'
const LOCAL_API_BASE_URL = 'http://localhost:5001/api'

function resolveApiBaseUrl(): string {
  const envUrl = import.meta.env.VITE_API_BASE_URL?.trim()
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    const isLocalHost = host === 'localhost' || host === '127.0.0.1'
    if (!isLocalHost) {
      return envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')
        ? envUrl
        : LIVE_API_BASE_URL
    }
  }
  return envUrl || (import.meta.env.PROD ? LIVE_API_BASE_URL : LOCAL_API_BASE_URL)
}

export const API_BASE_URL = resolveApiBaseUrl()

/**
 * Pre-configured Axios client for Wearaah Backend REST API.
 */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type']
  }
  const token =
    localStorage.getItem('wearaah_auth_token') ?? sessionStorage.getItem('wearaah_auth_token')
  if (token && token !== 'demo-jwt-token' && token !== 'temp-demo-session-token') {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      !error.config?.url?.includes('/admin/auth/login')
    ) {
      localStorage.removeItem('wearaah_auth_token')
      localStorage.removeItem('wearaah_auth_user')
      sessionStorage.removeItem('wearaah_auth_token')
      sessionStorage.removeItem('wearaah_auth_user')
      if (!window.location.pathname.startsWith('/auth')) {
        window.location.assign('/auth/login')
      }
    }
    return Promise.reject(error)
  },
)

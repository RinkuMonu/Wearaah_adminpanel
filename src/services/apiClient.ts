import axios from 'axios'

/**
 * Pre-configured Axios client ready for Spring Boot REST API integration.
 * Replace mock service implementations in `src/services/*` with calls to `apiClient`.
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5001/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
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

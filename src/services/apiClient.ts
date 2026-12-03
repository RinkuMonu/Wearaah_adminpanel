import axios from 'axios'

/**
 * Pre-configured Axios client ready for Spring Boot REST API integration.
 * Replace mock service implementations in `src/services/*` with calls to `apiClient`.
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api/v1',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const token =
    localStorage.getItem('wearaah_auth_token') ?? sessionStorage.getItem('wearaah_auth_token')
  if (token && token !== 'demo-jwt-token') {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    return Promise.reject(error)
  },
)

import axios from 'axios'
import { apiClient } from '@/services/apiClient'
import type { AdminUser } from '@/types'

export interface LoginPayload {
  username: string
  password: string
  rememberMe?: boolean
}

export interface LoginResponse {
  user: AdminUser
  token: string
}

export interface ChangePasswordPayload {
  currentPassword: string
  newPassword: string
}

/**
 * TEMPORARY FRONTEND-ONLY DEMO AUTHENTICATION
 * Set `USE_TEMP_DEMO_AUTH = false` once the real backend `/auth/login` and
 * `/auth/change-password` APIs are available. Do NOT use this in production.
 */
const USE_TEMP_DEMO_AUTH = true
const TEMP_DEMO_PASSWORD_KEY = 'wearaah_temp_demo_password'
const DEFAULT_TEMP_DEMO_PASSWORD = 'Admin@123'

function getTempDemoPassword(): string {
  try {
    return localStorage.getItem(TEMP_DEMO_PASSWORD_KEY) || DEFAULT_TEMP_DEMO_PASSWORD
  } catch {
    return DEFAULT_TEMP_DEMO_PASSWORD
  }
}

function setTempDemoPassword(nextPassword: string): void {
  try {
    localStorage.setItem(TEMP_DEMO_PASSWORD_KEY, nextPassword)
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

const TEMP_DEMO_ADMIN: AdminUser = {
  id: 'temp-admin-001',
  username: 'admin',
  name: 'Wearaah Admin',
  email: 'admin@wearaah.com',
  role: 'Super Admin',
  department: 'Administration',
  lastLoginAt: new Date().toISOString(),
}

function extractApiError(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; error?: string } | undefined
    if (data?.message) return data.message
    if (data?.error) return data.error

    if (error.response?.status === 401 || error.response?.status === 403) {
      return 'Invalid username or password.'
    }
    if (error.response?.status === 404) {
      return 'Authentication endpoint not found on the backend server.'
    }
    if (error.code === 'ERR_NETWORK' || !error.response) {
      return 'Unable to reach the authentication server. Please verify the backend API is running.'
    }
  }
  if (error instanceof Error && error.message) {
    return error.message
  }
  return fallback
}

export const authService = {
  async login(payload: LoginPayload): Promise<LoginResponse> {
    const username = payload.username.trim()

    if (USE_TEMP_DEMO_AUTH) {
      await new Promise((resolve) => setTimeout(resolve, 350))
      if (username === 'admin' && payload.password === getTempDemoPassword()) {
        return {
          user: {
            ...TEMP_DEMO_ADMIN,
            lastLoginAt: new Date().toISOString(),
          },
          token: 'temp-demo-session-token',
        }
      }
      throw new Error('Invalid username or password.')
    }

    try {
      const { data } = await apiClient.post<LoginResponse>('/auth/login', {
        username,
        password: payload.password,
        rememberMe: Boolean(payload.rememberMe),
      })
      if (!data?.token || !data?.user) {
        throw new Error('Invalid authentication response from server.')
      }
      return data
    } catch (error) {
      throw new Error(extractApiError(error, 'Sign in failed. Please check your credentials.'))
    }
  },

  async changePassword(payload: ChangePasswordPayload): Promise<void> {
    if (USE_TEMP_DEMO_AUTH) {
      await new Promise((resolve) => setTimeout(resolve, 350))
      if (payload.currentPassword !== getTempDemoPassword()) {
        throw new Error('Current password is incorrect.')
      }
      setTempDemoPassword(payload.newPassword)
      return
    }

    try {
      await apiClient.post('/auth/change-password', {
        currentPassword: payload.currentPassword,
        newPassword: payload.newPassword,
      })
    } catch (error) {
      throw new Error(extractApiError(error, 'Unable to update password. Please try again.'))
    }
  },

  async requestPasswordReset(email: string): Promise<void> {
    try {
      await apiClient.post('/auth/forgot-password', {
        email: email.trim(),
      })
    } catch (error) {
      throw new Error(
        extractApiError(
          error,
          'Unable to send password reset instructions. Please try again later.',
        ),
      )
    }
  },
}

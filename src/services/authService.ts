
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

interface BackendAdmin {
  id: string
  name?: string
  email: string
  role: string
}

interface BackendAdminLoginResponse {
  success: boolean
  message: string
  token: string
  admin: BackendAdmin
}

interface BackendAdminProfileResponse {
  success: boolean
  message: string
  admin: BackendAdmin
}

function mapBackendAdminToUser(admin: BackendAdmin): AdminUser {
  return {
    id: admin.id,
    username: admin.email,
    name: admin.name || 'Super Admin',
    email: admin.email,
    role: admin.role === 'superadmin' ? 'Super Admin' : 'Store Manager',
    department: 'Administration',
    lastLoginAt: new Date().toISOString(),
  }
}

function extractApiError(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; error?: string }
      | undefined

    if (data?.message) return data.message
    if (data?.error) return data.error

    if (error.response?.status === 401 || error.response?.status === 403) {
      return 'Invalid credentials or unauthorized account.'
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
    const email = payload.username.trim()

    try {
      const { data } = await apiClient.post<BackendAdminLoginResponse>(
        '/admin/auth/login',
        {
          email,
          password: payload.password,
        },
      )

      if (!data?.token || !data?.admin) {
        throw new Error('Invalid authentication response from server.')
      }

      return {
        user: mapBackendAdminToUser(data.admin),
        token: data.token,
      }
    } catch (error) {
      throw new Error(
        extractApiError(error, 'Sign in failed. Please check your credentials.'),
      )
    }
  },

  async adminGoogleLogin(credential: string): Promise<LoginResponse> {
    try {
      const { data } = await apiClient.post<BackendAdminLoginResponse>(
        '/admin/auth/google',
        { credential },
      )

      if (!data?.token || !data?.admin) {
        throw new Error('Invalid Google authentication response from server.')
      }

      return {
        user: mapBackendAdminToUser(data.admin),
        token: data.token,
      }
    } catch (error) {
      throw new Error(
        extractApiError(error, 'Google sign in failed. Please try again.'),
      )
    }
  },

  async getProfile(): Promise<AdminUser> {
    try {
      const { data } = await apiClient.get<BackendAdminProfileResponse>(
        '/admin/auth/profile',
      )

      if (!data?.admin) {
        throw new Error('Invalid profile response from server.')
      }

      return mapBackendAdminToUser(data.admin)
    } catch (error) {
      throw new Error(
        extractApiError(error, 'Unable to fetch admin profile.'),
      )
    }
  },

  async changePassword(payload: ChangePasswordPayload): Promise<void> {
    try {
      await apiClient.post('/auth/change-password', {
        currentPassword: payload.currentPassword,
        newPassword: payload.newPassword,
      })
    } catch (error) {
      throw new Error(
        extractApiError(error, 'Unable to update password. Please try again.'),
      )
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

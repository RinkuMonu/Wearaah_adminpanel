import { create } from 'zustand'
import type { AdminUser } from '@/types'

interface AuthState {
  user: AdminUser | null
  isAuthenticated: boolean
  pendingEmail: string | null
  login: (user: AdminUser, token: string) => void
  logout: () => void
  setPendingEmail: (email: string | null) => void
}

const DEFAULT_ADMIN: AdminUser = {
  id: 'adm-001',
  name: 'Elena Vance',
  email: 'elena.vance@wearaah.com',
  role: 'Super Admin',
  department: 'Executive Operations',
  lastLoginAt: '2026-12-01T09:14:00Z',
}

function getInitialAuth(): { user: AdminUser | null; isAuthenticated: boolean } {
  const token = localStorage.getItem('wearaah_auth_token')
  const storedUser = localStorage.getItem('wearaah_auth_user')
  if (token && storedUser) {
    try {
      return { user: JSON.parse(storedUser) as AdminUser, isAuthenticated: true }
    } catch {
      return { user: DEFAULT_ADMIN, isAuthenticated: true }
    }
  }
  // Auto-authenticate demo admin for immediate dashboard access; user can sign out to test full Auth flow.
  localStorage.setItem('wearaah_auth_token', 'demo-jwt-token')
  localStorage.setItem('wearaah_auth_user', JSON.stringify(DEFAULT_ADMIN))
  return { user: DEFAULT_ADMIN, isAuthenticated: true }
}

const initial = getInitialAuth()

export const useAuthStore = create<AuthState>((set) => ({
  user: initial.user,
  isAuthenticated: initial.isAuthenticated,
  pendingEmail: null,
  login: (user, token) => {
    localStorage.setItem('wearaah_auth_token', token)
    localStorage.setItem('wearaah_auth_user', JSON.stringify(user))
    set({ user, isAuthenticated: true, pendingEmail: null })
  },
  logout: () => {
    localStorage.removeItem('wearaah_auth_token')
    localStorage.removeItem('wearaah_auth_user')
    set({ user: null, isAuthenticated: false })
  },
  setPendingEmail: (email) => set({ pendingEmail: email }),
}))

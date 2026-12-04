import { create } from 'zustand'
import type { AdminUser } from '@/types'

const TOKEN_KEY = 'wearaah_auth_token'
const USER_KEY = 'wearaah_auth_user'

interface AuthState {
  user: AdminUser | null
  isAuthenticated: boolean
  login: (user: AdminUser, token: string, rememberMe?: boolean) => void
  logout: () => void
}

function readStoredSession(storage: Storage): { user: AdminUser; token: string } | null {
  try {
    const token = storage.getItem(TOKEN_KEY)
    const rawUser = storage.getItem(USER_KEY)
    if (!token || !rawUser || token === 'demo-jwt-token' || token === 'temp-demo-session-token') {
      if (token === 'demo-jwt-token' || token === 'temp-demo-session-token') {
        storage.removeItem(TOKEN_KEY)
        storage.removeItem(USER_KEY)
      }
      return null
    }
    const user = JSON.parse(rawUser) as AdminUser
    if (!user?.username && !user?.email) return null
    return { user, token }
  } catch {
    return null
  }
}

function getInitialAuth(): { user: AdminUser | null; isAuthenticated: boolean } {
  const persistent = readStoredSession(localStorage)
  if (persistent) {
    return { user: persistent.user, isAuthenticated: true }
  }

  const ephemeral = readStoredSession(sessionStorage)
  if (ephemeral) {
    return { user: ephemeral.user, isAuthenticated: true }
  }

  return { user: null, isAuthenticated: false }
}

const initial = getInitialAuth()

export const useAuthStore = create<AuthState>((set) => ({
  user: initial.user,
  isAuthenticated: initial.isAuthenticated,
  login: (user, token, rememberMe = false) => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(USER_KEY)

    const targetStorage = rememberMe ? localStorage : sessionStorage
    targetStorage.setItem(TOKEN_KEY, token)
    targetStorage.setItem(USER_KEY, JSON.stringify(user))

    set({ user, isAuthenticated: true })
  },
  logout: () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(USER_KEY)
    set({ user: null, isAuthenticated: false })
  },
}))

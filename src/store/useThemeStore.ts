import { create } from 'zustand'
import type { ThemeMode } from '@/types'

interface ThemeState {
  theme: ThemeMode
  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void
  initTheme: () => void
}

function applyThemeClass(theme: ThemeMode): void {
  const root = document.documentElement
  if (theme === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: (localStorage.getItem('wearaah_theme') as ThemeMode) || 'light',
  setTheme: (theme) => {
    localStorage.setItem('wearaah_theme', theme)
    applyThemeClass(theme)
    set({ theme })
  },
  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'light' ? 'dark' : 'light'
    localStorage.setItem('wearaah_theme', next)
    applyThemeClass(next)
    set({ theme: next })
  },
  initTheme: () => {
    const current = get().theme
    applyThemeClass(current)
  },
}))

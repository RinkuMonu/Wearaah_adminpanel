import { useEffect } from 'react'
import { AppRouter } from '@/routes/AppRouter'
import { useThemeStore } from '@/store/useThemeStore'

export function App() {
  const initTheme = useThemeStore((s) => s.initTheme)

  useEffect(() => {
    initTheme()
  }, [initTheme])

  return <AppRouter />
}

export default App

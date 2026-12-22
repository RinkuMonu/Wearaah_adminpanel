
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from '@/App'
import '@/index.css'
import { tryLiveUploadFallback } from '@/services/productService'

window.addEventListener(
  'error',
  (event) => {
    const target = event.target
    if (
      (target instanceof HTMLImageElement || target instanceof HTMLVideoElement) &&
      tryLiveUploadFallback(target)
    ) {
      event.stopPropagation()
    }
  },
  true,
)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)

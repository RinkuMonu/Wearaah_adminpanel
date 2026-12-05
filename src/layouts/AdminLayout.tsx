import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import { Button, Card, ToastContainer } from '@/components/common'
import { Header } from '@/components/layout/Header'
import { Sidebar } from '@/components/layout/Sidebar'

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

class RouteErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'An unexpected UI error occurred.' }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('AdminLayout route error:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <Card className="p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Unable to render this page
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{this.state.message}</p>
          <Button
            className="mt-4"
            size="sm"
            onClick={() => {
              this.setState({ hasError: false, message: '' })
              window.location.reload()
            }}
          >
            Reload Page
          </Button>
        </Card>
      )
    }
    return this.props.children
  }
}

export function AdminLayout() {
  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          <RouteErrorBoundary>
            <Outlet />
          </RouteErrorBoundary>
        </main>
      </div>
      <ToastContainer />
    </div>
  )
}

import { Outlet } from 'react-router-dom'
import { ToastContainer } from '@/components/common'

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10 dark:bg-slate-950">
      <div className="mb-8 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-base font-bold text-white shadow-sm">
          W
        </div>
        <div>
          <p className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Wearaah Admin
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Enterprise Commerce Control Plane
          </p>
        </div>
      </div>

      <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <Outlet />
      </div>

      <p className="mt-6 text-xs text-slate-400 dark:text-slate-500">
        © {new Date().getFullYear()} Wearaah Commerce Inc. All rights reserved.
      </p>
      <ToastContainer />
    </div>
  )
}

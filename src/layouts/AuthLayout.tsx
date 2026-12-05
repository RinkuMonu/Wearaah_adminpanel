import { Outlet } from 'react-router-dom'
import { ToastContainer } from '@/components/common'

export function AuthLayout() {
  return (
    <div className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 px-4 py-12 text-white">
      {/* Subtle ambient background depth */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-24 -top-28 h-96 w-96 rounded-full bg-brand-400/15 blur-3xl" />
        <div className="absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-brand-300/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.08)_1px,transparent_0)] [background-size:24px_24px] opacity-40" />
      </div>

      {/* Centered Logo + Card Stack */}
      <div className="animate-fade-in-scale flex w-full max-w-[420px] flex-col items-center">
        <div className="mb-8 flex flex-col items-center">
          <img
            src="/logo/wearaah-logo.png"
            alt="Wearaah"
            className="h-14 w-auto max-w-[240px] object-contain drop-shadow-sm sm:h-16"
          />
        </div>

        <div className="w-full rounded-2xl border border-white/15 bg-white p-7 text-slate-900 shadow-2xl shadow-black/30 sm:p-9">
          <Outlet />
        </div>

        <p className="mt-7 text-center text-xs text-brand-200/75">
          © 2026 Wearaah. All rights reserved.
        </p>
      </div>

      <ToastContainer />
    </div>
  )
}

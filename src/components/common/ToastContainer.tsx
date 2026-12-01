import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-react'
import { useToastStore, type ToastVariant } from '@/store/useToastStore'
import { cn } from '@/utils/format'

const ICON_MAP: Record<ToastVariant, typeof CheckCircle2> = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
}

const STYLE_MAP: Record<ToastVariant, string> = {
  success: 'border-emerald-200 bg-white text-slate-900 dark:border-emerald-900/60 dark:bg-slate-900 dark:text-slate-100',
  error: 'border-rose-200 bg-white text-slate-900 dark:border-rose-900/60 dark:bg-slate-900 dark:text-slate-100',
  info: 'border-sky-200 bg-white text-slate-900 dark:border-sky-900/60 dark:bg-slate-900 dark:text-slate-100',
  warning: 'border-amber-200 bg-white text-slate-900 dark:border-amber-900/60 dark:bg-slate-900 dark:text-slate-100',
}

const ICON_COLOR_MAP: Record<ToastVariant, string> = {
  success: 'text-emerald-600 dark:text-emerald-400',
  error: 'text-rose-600 dark:text-rose-400',
  info: 'text-sky-600 dark:text-sky-400',
  warning: 'text-amber-600 dark:text-amber-400',
}

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts)
  const removeToast = useToastStore((s) => s.removeToast)

  if (toasts.length === 0) return null

  return (
    <div className="no-print fixed right-4 top-4 z-[60] flex w-full max-w-sm flex-col gap-2.5">
      {toasts.map((toast) => {
        const Icon = ICON_MAP[toast.variant]
        return (
          <div
            key={toast.id}
            className={cn(
              'animate-slide-in-right flex items-start gap-3 rounded-xl border p-3.5 shadow-lg',
              STYLE_MAP[toast.variant],
            )}
          >
            <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', ICON_COLOR_MAP[toast.variant])} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}

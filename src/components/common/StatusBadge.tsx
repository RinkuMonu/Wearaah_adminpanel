import { cn } from '@/utils/format'

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'brand'

const TONE_MAP: Record<BadgeTone, string> = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20',
  warning: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/20',
  danger: 'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-400 dark:ring-rose-500/20',
  info: 'bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/10 dark:text-sky-400 dark:ring-sky-500/20',
  brand: 'bg-brand-50 text-brand-700 ring-brand-600/20 dark:bg-brand-500/10 dark:text-brand-400 dark:ring-brand-500/20',
  neutral: 'bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
}

const DOT_MAP: Record<BadgeTone, string> = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
  info: 'bg-sky-500',
  brand: 'bg-brand-500',
  neutral: 'bg-slate-400',
}

const STATUS_TONE_LOOKUP: Record<string, { tone: BadgeTone; label?: string }> = {
  active: { tone: 'success', label: 'Active' },
  approved: { tone: 'success', label: 'Approved' },
  vip: { tone: 'brand', label: 'VIP' },
  delivered: { tone: 'success', label: 'Delivered' },
  paid: { tone: 'success', label: 'Paid' },
  succeeded: { tone: 'success', label: 'Succeeded' },
  success: { tone: 'success', label: 'Success' },
  shipped: { tone: 'info', label: 'Shipped' },
  processing: { tone: 'brand', label: 'Processing' },
  scheduled: { tone: 'info', label: 'Scheduled' },
  invited: { tone: 'info', label: 'Invited' },
  pending: { tone: 'warning', label: 'Pending' },
  reported: { tone: 'warning', label: 'Reported' },
  rejected: { tone: 'danger', label: 'Rejected' },
  draft: { tone: 'neutral', label: 'Draft' },
  hidden: { tone: 'neutral', label: 'Hidden' },
  archived: { tone: 'neutral', label: 'Archived' },
  expired: { tone: 'neutral', label: 'Expired' },
  disabled: { tone: 'neutral', label: 'Disabled' },
  warning: { tone: 'warning', label: 'Warning' },
  return_requested: { tone: 'warning', label: 'Return Requested' },
  partially_refunded: { tone: 'warning', label: 'Partial Refund' },
  out_of_stock: { tone: 'danger', label: 'Out of Stock' },
  cancelled: { tone: 'danger', label: 'Cancelled' },
  refunded: { tone: 'neutral', label: 'Refunded' },
  failed: { tone: 'danger', label: 'Failed' },
  blocked: { tone: 'danger', label: 'Blocked' },
  suspended: { tone: 'danger', label: 'Suspended' },
}

export function StatusBadge({
  status,
  tone,
  label,
  showDot = true,
  className,
}: {
  status: string
  tone?: BadgeTone
  label?: string
  showDot?: boolean
  className?: string
}) {
  const mapped = STATUS_TONE_LOOKUP[status.toLowerCase()]
  const resolvedTone = tone ?? mapped?.tone ?? 'neutral'
  const resolvedLabel = label ?? mapped?.label ?? status.replace(/_/g, ' ')

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset capitalize',
        TONE_MAP[resolvedTone],
        className,
      )}
    >
      {showDot && <span className={cn('h-1.5 w-1.5 rounded-full', DOT_MAP[resolvedTone])} />}
      {resolvedLabel}
    </span>
  )
}

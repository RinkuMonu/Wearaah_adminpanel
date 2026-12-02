import type { ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { cn } from '@/utils/format'
import { Card } from '@/components/common/Card'

export interface StatCardProps {
  title: string
  value: string
  delta?: number
  deltaLabel?: string
  icon: ReactNode
  iconBgClass?: string
  className?: string
}

export function StatCard({
  title,
  value,
  delta,
  deltaLabel = 'vs last period',
  icon,
  iconBgClass = 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400',
  className,
}: StatCardProps) {
  const isPositive = (delta ?? 0) >= 0

  return (
    <Card
      className={cn(
        'p-5 transition-all duration-150 hover:border-slate-300/90 dark:hover:border-slate-700',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-50">
            {value}
          </p>
        </div>
        <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', iconBgClass)}>
          {icon}
        </div>
      </div>

      {delta !== undefined && (
        <div className="mt-3.5 flex items-center gap-2 text-xs">
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-medium tabular-nums',
              isPositive
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400',
            )}
          >
            {isPositive ? (
              <ArrowUpRight className="h-3.5 w-3.5" />
            ) : (
              <ArrowDownRight className="h-3.5 w-3.5" />
            )}
            {Math.abs(delta).toFixed(1)}%
          </span>
          <span className="text-slate-500 dark:text-slate-400">{deltaLabel}</span>
        </div>
      )}
    </Card>
  )
}

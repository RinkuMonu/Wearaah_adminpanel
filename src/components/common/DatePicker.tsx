import { Calendar } from 'lucide-react'
import { cn } from '@/utils/format'

export interface DatePickerProps {
  label?: string
  value: string
  onChange: (value: string) => void
  className?: string
}

export function DatePicker({ label, value, onChange, className }: DatePickerProps) {
  return (
    <div className={cn('inline-flex flex-col gap-1', className)}>
      {label && (
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
      )}
      <div className="relative">
        <Calendar className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs font-medium text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        />
      </div>
    </div>
  )
}

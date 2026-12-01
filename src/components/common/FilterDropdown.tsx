import { ChevronDown } from 'lucide-react'
import { cn } from '@/utils/format'

export interface FilterOption {
  label: string
  value: string
}

export interface FilterDropdownProps {
  label?: string
  value: string
  onChange: (value: string) => void
  options: FilterOption[]
  className?: string
}

export function FilterDropdown({
  label,
  value,
  onChange,
  options,
  className,
}: FilterDropdownProps) {
  return (
    <div className={cn('relative inline-flex items-center', className)}>
      {label && (
        <span className="mr-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
      )}
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-sm font-medium text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>
    </div>
  )
}

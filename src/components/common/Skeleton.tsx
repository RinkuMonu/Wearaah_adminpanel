import { cn } from '@/utils/format'

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-lg bg-slate-200/70 dark:bg-slate-800/80',
        className,
      )}
    />
  )
}

export function TableSkeleton({ rows = 5, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-800">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div key={rIdx} className="flex items-center gap-4 px-5 py-4">
          {Array.from({ length: columns }).map((__, cIdx) => (
            <Skeleton
              key={cIdx}
              className={cn('h-4 flex-1', cIdx === 0 && 'max-w-[180px]')}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

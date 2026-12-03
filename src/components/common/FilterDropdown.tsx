import { Check, ChevronDown } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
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
  variant?: 'default' | 'hero'
}

interface MenuPosition {
  top: number
  left: number
  minWidth: number
}

export function FilterDropdown({
  label,
  value,
  onChange,
  options,
  className,
  variant = 'default',
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false)
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const selectedOption = options.find((opt) => opt.value === value) ?? options[0]

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const menuWidth = Math.max(rect.width, 176)
    const rightAlignedLeft = rect.right - menuWidth
    const left = Math.max(12, Math.min(rightAlignedLeft, window.innerWidth - menuWidth - 12))
    setMenuPos({
      top: rect.bottom + 6,
      left,
      minWidth: menuWidth,
    })
  }, [])

  useEffect(() => {
    if (!open) return
    updatePosition()

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('scroll', updatePosition, true)
    window.addEventListener('resize', updatePosition)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('scroll', updatePosition, true)
      window.removeEventListener('resize', updatePosition)
    }
  }, [open, updatePosition])

  return (
    <div className={cn('relative inline-flex items-center', className)}>
      {label && (
        <span className="mr-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
      )}

      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (!open) updatePosition()
          setOpen((prev) => !prev)
        }}
        className={cn(
          'inline-flex items-center justify-between gap-2.5 text-sm font-medium transition focus:outline-none focus:ring-2 cursor-pointer',
          variant === 'hero'
            ? 'h-10 rounded-xl border border-white/25 bg-white/10 px-3.5 text-white backdrop-blur hover:bg-white/15 focus:border-white/50 focus:ring-white/20'
            : 'h-9 rounded-lg border border-slate-200 bg-white px-3 text-slate-700 hover:border-slate-300 focus:border-brand-600 focus:ring-brand-600/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200',
        )}
      >
        <span className="whitespace-nowrap">{selectedOption?.label}</span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 transition-transform duration-150',
            open && 'rotate-180',
            variant === 'hero' ? 'text-brand-100' : 'text-slate-500 dark:text-slate-400',
          )}
        />
      </button>

      {open &&
        menuPos &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: 'fixed',
              top: `${menuPos.top}px`,
              left: `${menuPos.left}px`,
              minWidth: `${menuPos.minWidth}px`,
            }}
            className="animate-fade-in-scale z-[9999] rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/15"
          >
            {options.map((opt) => {
              const isSelected = opt.value === value
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value)
                    setOpen(false)
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-left text-xs transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-brand-50 font-semibold text-brand-700'
                      : 'font-medium text-slate-800 hover:bg-brand-50/70 hover:text-brand-700',
                  )}
                >
                  <span className="whitespace-nowrap">{opt.label}</span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-brand-700" />}
                </button>
              )
            })}
          </div>,
          document.body,
        )}
    </div>
  )
}

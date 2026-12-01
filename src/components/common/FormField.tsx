import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { cn } from '@/utils/format'

interface BaseFieldProps {
  label: string
  error?: string
  hint?: string
  required?: boolean
  className?: string
}

const INPUT_BASE =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:disabled:bg-slate-900'

export function FieldWrapper({
  label,
  error,
  hint,
  required,
  className,
  children,
}: BaseFieldProps & { children: ReactNode }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
        {label}
        {required && <span className="ml-0.5 text-rose-500">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
      ) : (
        hint && <p className="text-xs text-slate-400 dark:text-slate-500">{hint}</p>
      )}
    </div>
  )
}

export interface InputFieldProps
  extends BaseFieldProps,
    Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {
  inputClassName?: string
}

export function InputField({
  label,
  error,
  hint,
  required,
  className,
  inputClassName,
  ...rest
}: InputFieldProps) {
  return (
    <FieldWrapper label={label} error={error} hint={hint} required={required} className={className}>
      <input
        className={cn(
          INPUT_BASE,
          error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20',
          inputClassName,
        )}
        {...rest}
      />
    </FieldWrapper>
  )
}

export interface SelectFieldProps
  extends BaseFieldProps,
    Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className'> {
  options: Array<{ label: string; value: string }>
}

export function SelectField({
  label,
  error,
  hint,
  required,
  className,
  options,
  ...rest
}: SelectFieldProps) {
  return (
    <FieldWrapper label={label} error={error} hint={hint} required={required} className={className}>
      <select
        className={cn(
          INPUT_BASE,
          'cursor-pointer',
          error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20',
        )}
        {...rest}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </FieldWrapper>
  )
}

export interface TextareaFieldProps
  extends BaseFieldProps,
    Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'> {}

export function TextareaField({
  label,
  error,
  hint,
  required,
  className,
  ...rest
}: TextareaFieldProps) {
  return (
    <FieldWrapper label={label} error={error} hint={hint} required={required} className={className}>
      <textarea
        rows={3}
        className={cn(
          INPUT_BASE,
          error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20',
        )}
        {...rest}
      />
    </FieldWrapper>
  )
}

export function SwitchField({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description?: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 px-4 py-3 dark:border-slate-800/80">
      <div>
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{label}</p>
        {description && (
          <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-brand-500/30',
          checked ? 'bg-brand-600' : 'bg-slate-200 dark:bg-slate-700',
        )}
      >
        <span
          className={cn(
            'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-xs transition duration-150',
            checked ? 'translate-x-5' : 'translate-x-0',
          )}
        />
      </button>
    </div>
  )
}

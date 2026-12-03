import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/common'
import { authService } from '@/services/authService'
import { useToastStore } from '@/store/useToastStore'
import { cn } from '@/utils/format'

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z
      .string()
      .min(1, 'New password is required.')
      .min(8, 'New password must be at least 8 characters.')
      .regex(/[A-Z]/, 'Include at least one uppercase letter.')
      .regex(/[a-z]/, 'Include at least one lowercase letter.')
      .regex(/[0-9]/, 'Include at least one number.')
      .regex(/[^A-Za-z0-9]/, 'Include at least one special character.'),
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'New password must be different from your current password.',
    path: ['newPassword'],
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })

type ChangePasswordValues = z.infer<typeof changePasswordSchema>

type StrengthLevel = 'Weak' | 'Medium' | 'Strong'

function getPasswordStrength(password: string): {
  level: StrengthLevel
  score: number
  barClass: string
  textClass: string
} {
  let checks = 0
  if (password.length >= 8) checks += 1
  if (/[A-Z]/.test(password)) checks += 1
  if (/[a-z]/.test(password)) checks += 1
  if (/[0-9]/.test(password)) checks += 1
  if (/[^A-Za-z0-9]/.test(password)) checks += 1

  if (password.length < 8 || checks <= 2) {
    return {
      level: 'Weak',
      score: 1,
      barClass: 'bg-rose-500',
      textClass: 'text-rose-600 dark:text-rose-400',
    }
  }
  if (checks <= 4) {
    return {
      level: 'Medium',
      score: 2,
      barClass: 'bg-amber-500',
      textClass: 'text-amber-600 dark:text-amber-400',
    }
  }
  return {
    level: 'Strong',
    score: 3,
    barClass: 'bg-emerald-500',
    textClass: 'text-emerald-600 dark:text-emerald-400',
  }
}

export function ChangePasswordPanel() {
  const addToast = useToastStore((s) => s.addToast)
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  })

  const newPasswordValue = useWatch({ control, name: 'newPassword', defaultValue: '' })
  const strength = getPasswordStrength(newPasswordValue)

  const handleCancel = () => {
    reset({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    })
    setShowCurrent(false)
    setShowNew(false)
    setShowConfirm(false)
  }

  const onSubmit = async (values: ChangePasswordValues) => {
    try {
      await authService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      })
      addToast({
        variant: 'success',
        title: 'Password updated',
        description: 'Your admin password has been changed successfully.',
      })
      handleCancel()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to update password.'
      if (message.toLowerCase().includes('current password')) {
        setError('currentPassword', { type: 'manual', message })
      } else {
        addToast({
          variant: 'error',
          title: 'Failed to update password',
          description: message,
        })
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-xl border border-brand-200/70 bg-brand-50/70 px-4 py-3 text-xs text-brand-800 dark:border-brand-500/20 dark:bg-brand-500/10 dark:text-brand-200">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-300" />
        <p>Use a strong password to keep your admin account secure.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="max-w-lg space-y-5">
        {/* Current Password */}
        <div className="space-y-1.5">
          <label
            htmlFor="current-password"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Current Password <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="current-password"
              type={showCurrent ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter current password"
              disabled={isSubmitting}
              {...register('currentPassword')}
              className={cn(
                'w-full rounded-lg border border-slate-200 bg-white py-2 pl-9.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20 disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500',
                errors.currentPassword && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20',
              )}
            />
            <button
              type="button"
              onClick={() => setShowCurrent((prev) => !prev)}
              aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
              disabled={isSubmitting}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 transition hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.currentPassword && (
            <p className="text-xs text-rose-600 dark:text-rose-400">
              {errors.currentPassword.message}
            </p>
          )}
        </div>

        {/* New Password */}
        <div className="space-y-1.5">
          <label
            htmlFor="new-password"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            New Password <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="new-password"
              type={showNew ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Enter new password"
              disabled={isSubmitting}
              {...register('newPassword')}
              className={cn(
                'w-full rounded-lg border border-slate-200 bg-white py-2 pl-9.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20 disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500',
                errors.newPassword && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20',
              )}
            />
            <button
              type="button"
              onClick={() => setShowNew((prev) => !prev)}
              aria-label={showNew ? 'Hide new password' : 'Show new password'}
              disabled={isSubmitting}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 transition hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {/* Password Strength Indicator */}
          {newPasswordValue.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500 dark:text-slate-400">Password strength</span>
                <span className={cn('font-semibold', strength.textClass)}>{strength.level}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[1, 2, 3].map((step) => (
                  <div
                    key={step}
                    className={cn(
                      'h-1.5 rounded-full transition-colors',
                      step <= strength.score
                        ? strength.barClass
                        : 'bg-slate-200 dark:bg-slate-800',
                    )}
                  />
                ))}
              </div>
            </div>
          )}

          {errors.newPassword ? (
            <p className="text-xs text-rose-600 dark:text-rose-400">{errors.newPassword.message}</p>
          ) : (
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Minimum 8 characters with uppercase, lowercase, number, and special character.
            </p>
          )}
        </div>

        {/* Confirm New Password */}
        <div className="space-y-1.5">
          <label
            htmlFor="confirm-password"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Confirm New Password <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="confirm-password"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter new password"
              disabled={isSubmitting}
              {...register('confirmPassword')}
              className={cn(
                'w-full rounded-lg border border-slate-200 bg-white py-2 pl-9.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20 disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500',
                errors.confirmPassword && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20',
              )}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              disabled={isSubmitting}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 transition hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="text-xs text-rose-600 dark:text-rose-400">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Updating...' : 'Update Password'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={isSubmitting}
            onClick={handleCancel}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, ArrowLeft, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Button, InputField } from '@/components/common'
import { authService } from '@/services/authService'
import { useToastStore } from '@/store/useToastStore'

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Work email is required')
    .email('Please enter a valid email address'),
})

export function ForgotPasswordPage() {
  const navigate = useNavigate()
  const addToast = useToastStore((s) => s.addToast)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string }>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  })

  const onSubmit = async (values: { email: string }) => {
    if (isSubmitting) return
    setSubmitError(null)
    try {
      await authService.requestPasswordReset(values.email)
      setSentTo(values.email)
      addToast({
        variant: 'success',
        title: 'Reset instructions sent',
        description: `Check ${values.email} for your recovery instructions.`,
      })
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to process password reset request.'
      setSubmitError(message)
    }
  }

  if (sentTo) {
    return (
      <div className="space-y-4 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Check your inbox
        </h1>
        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          If an administrator account exists for{' '}
          <span className="font-medium text-slate-900 dark:text-slate-100">{sentTo}</span>, we
          have sent password reset instructions.
        </p>
        <div className="pt-2">
          <Button variant="primary" className="w-full" size="lg" onClick={() => navigate('/auth/login')}>
            Back to Sign In
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <Link
        to="/auth/login"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to sign in
      </Link>

      <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
        Forgot your password?
      </h1>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Enter your work email and we&apos;ll send you a secure reset link.
      </p>

      {submitError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
        <InputField
          label="Work Email"
          type="email"
          placeholder="name@wearaah.com"
          disabled={isSubmitting}
          error={errors.email?.message}
          {...register('email', { onChange: () => setSubmitError(null) })}
        />
        <Button type="submit" isLoading={isSubmitting} disabled={isSubmitting} className="w-full" size="lg">
          {isSubmitting ? 'Sending...' : 'Send Reset Instructions'}
        </Button>
      </form>
    </div>
  )
}

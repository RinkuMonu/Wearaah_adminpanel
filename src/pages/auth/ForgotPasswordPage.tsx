import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Button, InputField } from '@/components/common'
import { useToastStore } from '@/store/useToastStore'

const schema = z.object({
  email: z.string().email('Please enter a valid email address'),
})

export function ForgotPasswordPage() {
  const navigate = useNavigate()
  const addToast = useToastStore((s) => s.addToast)
  const [sentTo, setSentTo] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string }>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (values: { email: string }) => {
    await new Promise((r) => setTimeout(r, 300))
    setSentTo(values.email)
    addToast({
      variant: 'success',
      title: 'Reset link sent',
      description: `Check ${values.email} for your recovery instructions.`,
    })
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
          We sent a password reset link and recovery code to{' '}
          <span className="font-medium text-slate-900 dark:text-slate-100">{sentTo}</span>.
        </p>
        <div className="flex flex-col gap-2 pt-2">
          <Button onClick={() => navigate('/auth/reset-password')} size="lg">
            Continue to Reset Password
          </Button>
          <Button variant="ghost" onClick={() => navigate('/auth/login')}>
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

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <InputField
          label="Email Address"
          type="email"
          placeholder="name@wearaah.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <Button type="submit" isLoading={isSubmitting} className="w-full" size="lg">
          Send Reset Instructions
        </Button>
      </form>
    </div>
  )
}

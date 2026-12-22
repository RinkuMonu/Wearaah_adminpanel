
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, User } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Button } from '@/components/common'
import { authService } from '@/services/authService'
import { useAuthStore } from '@/store/useAuthStore'
import { useToastStore } from '@/store/useToastStore'
import { cn } from '@/utils/format'

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Email is required'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
})

type LoginFormValues = z.infer<typeof loginSchema>

export function LoginPage() {
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const addToast = useToastStore((s) => s.addToast)

  const [showPassword, setShowPassword] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
      rememberMe: false,
    },
  })

  const onSubmit = async (values: LoginFormValues) => {
    if (isSubmitting) return

    setAuthError(null)

    try {
      const response = await authService.login({
        username: values.username,
        password: values.password,
        rememberMe: values.rememberMe,
      })

      login(response.user, response.token, Boolean(values.rememberMe))

      addToast({
        variant: 'success',
        title: `Welcome back, ${response.user.name || response.user.username || 'Admin'}`,
      })

      navigate('/', { replace: true })
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to sign in. Please check your credentials.'

      setAuthError(message)
    }
  }

  return (
    <div>
      <div className="mb-6 text-center">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Admin Sign In
        </h1>
        <p className="mt-1.5 text-xs text-slate-500">
          Sign in with your administrator email and password.
        </p>
      </div>

      {authError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{authError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="login-username"
            className="block text-xs font-medium text-slate-700"
          >
            Email
          </label>

          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

            <input
              id="login-username"
              type="email"
              autoComplete="email"
              placeholder="admin@wearaah.com"
              disabled={isSubmitting}
              {...register('username', {
                onChange: () => setAuthError(null),
              })}
              className={cn(
                'w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition hover:border-slate-300 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15 disabled:bg-slate-50 disabled:text-slate-500',
                errors.username && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20',
              )}
            />
          </div>

          {errors.username && (
            <p className="text-xs text-rose-600">{errors.username.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="login-password"
            className="block text-xs font-medium text-slate-700"
          >
            Password
          </label>

          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              disabled={isSubmitting}
              {...register('password', {
                onChange: () => setAuthError(null),
              })}
              className={cn(
                'w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition hover:border-slate-300 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15 disabled:bg-slate-50 disabled:text-slate-500',
                errors.password && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20',
              )}
            />

            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              disabled={isSubmitting}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-slate-400 transition hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>

          {errors.password && (
            <p className="text-xs text-rose-600">{errors.password.message}</p>
          )}
        </div>

        <label className="flex cursor-pointer select-none items-center gap-2.5 pt-0.5 text-xs text-slate-600">
          <input
            type="checkbox"
            disabled={isSubmitting}
            {...register('rememberMe')}
            className="h-4 w-4 cursor-pointer rounded border-slate-300 text-brand-600 transition focus:ring-brand-600/30"
          />
          Keep me signed in
        </label>

        <Button
          type="submit"
          isLoading={isSubmitting}
          disabled={isSubmitting}
          rightIcon={!isSubmitting ? <ArrowRight className="h-4 w-4" /> : undefined}
          className="mt-2 w-full"
          size="lg"
        >
          {isSubmitting ? 'Signing in...' : 'Sign In'}
        </Button>
      </form>
    </div>
  )
}

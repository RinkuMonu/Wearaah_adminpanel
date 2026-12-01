import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Button, InputField } from '@/components/common'
import { useToastStore } from '@/store/useToastStore'

const resetSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

type ResetValues = z.infer<typeof resetSchema>

export function ResetPasswordPage() {
  const navigate = useNavigate()
  const addToast = useToastStore((s) => s.addToast)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
  })

  const onSubmit = async () => {
    await new Promise((r) => setTimeout(r, 350))
    addToast({
      variant: 'success',
      title: 'Password updated',
      description: 'You can now sign in with your new password.',
    })
    navigate('/auth/login')
  }

  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
        Set new password
      </h1>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Choose a strong password with at least 8 characters.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <InputField
          label="New Password"
          type="password"
          placeholder="••••••••"
          error={errors.password?.message}
          {...register('password')}
        />
        <InputField
          label="Confirm New Password"
          type="password"
          placeholder="••••••••"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <Button type="submit" isLoading={isSubmitting} className="w-full" size="lg">
          Reset Password
        </Button>
      </form>

      <div className="mt-4 text-center">
        <Link
          to="/auth/login"
          className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          Back to sign in
        </Link>
      </div>
    </div>
  )
}

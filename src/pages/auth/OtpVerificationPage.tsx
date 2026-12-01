import { useEffect, useRef, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/common'
import { useAuthStore } from '@/store/useAuthStore'
import { useToastStore } from '@/store/useToastStore'

export function OtpVerificationPage() {
  const navigate = useNavigate()
  const { pendingEmail, login } = useAuthStore()
  const addToast = useToastStore((s) => s.addToast)
  const [digits, setDigits] = useState<string[]>(['1', '2', '3', '4', '5', '6'])
  const [cooldown, setCooldown] = useState(30)
  const [submitting, setSubmitting] = useState(false)
  const inputsRef = useRef<Array<HTMLInputElement | null>>([])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setInterval(() => setCooldown((c) => c - 1), 1000)
    return () => clearInterval(timer)
  }, [cooldown])

  const handleChange = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, '').slice(-1)
    const next = [...digits]
    next[idx] = clean
    setDigits(next)
    if (clean && idx < 5) {
      inputsRef.current[idx + 1]?.focus()
    }
  }

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputsRef.current[idx - 1]?.focus()
    }
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    const code = digits.join('')
    if (code.length < 6) {
      addToast({ variant: 'error', title: 'Please enter the full 6-digit OTP code' })
      return
    }
    setSubmitting(true)
    await new Promise((r) => setTimeout(r, 350))
    setSubmitting(false)

    login(
      {
        id: 'adm-001',
        name: 'Elena Vance',
        email: pendingEmail ?? 'elena.vance@wearaah.com',
        role: 'Super Admin',
        department: 'Executive Operations',
        lastLoginAt: new Date().toISOString(),
      },
      'demo-jwt-token',
    )
    addToast({ variant: 'success', title: '2FA verified. Welcome back!' })
    navigate('/')
  }

  return (
    <div>
      <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
        <ShieldCheck className="h-5 w-5" />
      </div>
      <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
        Two-factor verification
      </h1>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Enter the 6-digit verification code sent to{' '}
        <span className="font-medium text-slate-900 dark:text-slate-100">
          {pendingEmail ?? 'your email'}
        </span>
        .
      </p>

      <form onSubmit={handleVerify} className="mt-6 space-y-5">
        <div className="grid grid-cols-6 gap-2">
          {digits.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => {
                inputsRef.current[idx] = el
              }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              className="h-12 w-full rounded-xl border border-slate-200 bg-white text-center text-lg font-semibold text-slate-900 tabular-nums focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
            />
          ))}
        </div>

        <Button type="submit" isLoading={submitting} className="w-full" size="lg">
          Verify & Sign In
        </Button>
      </form>

      <div className="mt-5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <Link to="/auth/login" className="hover:text-slate-900 dark:hover:text-slate-100">
          Use different account
        </Link>
        <button
          type="button"
          disabled={cooldown > 0}
          onClick={() => {
            setCooldown(30)
            addToast({ variant: 'info', title: 'New verification code sent' })
          }}
          className="font-medium text-brand-600 disabled:text-slate-400 dark:text-brand-400 cursor-pointer"
        >
          {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
        </button>
      </div>
    </div>
  )
}

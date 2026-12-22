import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  CreditCard,
  Globe2,
  Lock,
  Mail,
  MapPin,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
} from 'lucide-react'
import { type ComponentType, type ReactNode, useMemo, useState } from 'react'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  InputField,
  SelectField,
  Skeleton,
  SwitchField,
  TextareaField,
} from '@/components/common'
import { ChangePasswordPanel } from '@/pages/settings/ChangePasswordPanel'
import { settingsService } from '@/services/operationsService'
import { useToastStore } from '@/store/useToastStore'
import type { StoreSettings } from '@/types'
import { cn } from '@/utils/format'

type SettingsTab =
  | 'general'
  | 'shipping'
  | 'payments'
  | 'returns'
  | 'notifications'
  | 'password'

interface TabConfig {
  id: SettingsTab
  label: string
  shortLabel: string
  description: string
  icon: ComponentType<{ className?: string }>
}

const TABS: TabConfig[] = [
  {
    id: 'general',
    label: 'Store & General',
    shortLabel: 'Store & General',
    description: 'Brand identity, contact & locale',
    icon: Store,
  },
  {
    id: 'shipping',
    label: 'Shipping & Delivery',
    shortLabel: 'Shipping',
    description: 'Rates, delivery & service areas',
    icon: Truck,
  },
  {
    id: 'payments',
    label: 'Payment Settings',
    shortLabel: 'Payments',
    description: 'Gateways and payment methods',
    icon: CreditCard,
  },
  {
    id: 'returns',
    label: 'Returns & Refunds',
    shortLabel: 'Returns',
    description: 'Return windows and refunds',
    icon: RotateCcw,
  },
  {
    id: 'notifications',
    label: 'Notifications',
    shortLabel: 'Notifications',
    description: 'Order emails & team alerts',
    icon: Bell,
  },
  {
    id: 'password',
    label: 'Change Password',
    shortLabel: 'Password',
    description: 'Update admin login password',
    icon: Lock,
  },
]

const CURRENCY_OPTIONS = [
  { label: 'INR (₹) — Indian Rupee', value: 'INR' },
  { label: 'USD ($) — US Dollar', value: 'USD' },
  { label: 'EUR (€) — Euro', value: 'EUR' },
  { label: 'GBP (£) — British Pound', value: 'GBP' },
]

const TIMEZONE_OPTIONS = [
  { label: 'Asia/Kolkata (IST, UTC+05:30)', value: 'Asia/Kolkata' },
  { label: 'Asia/Dubai (GST, UTC+04:00)', value: 'Asia/Dubai' },
  { label: 'Asia/Singapore (SGT, UTC+08:00)', value: 'Asia/Singapore' },
  { label: 'Europe/London (GMT/BST)', value: 'Europe/London' },
  { label: 'America/New_York (EST/EDT)', value: 'America/New_York' },
  { label: 'America/Los_Angeles (PST/PDT)', value: 'America/Los_Angeles' },
]

const REFUND_METHOD_OPTIONS = [
  { label: 'Original payment method', value: 'original_payment_method' },
  { label: 'Store credit', value: 'store_credit' },
  { label: 'Bank transfer', value: 'bank_transfer' },
]

type ValidationErrors = Partial<
  Record<'storeName' | 'storeUrl' | 'supportEmail' | 'supportPhone', string>
>

function validateSettings(settings: StoreSettings): ValidationErrors {
  const errors: ValidationErrors = {}

  if (!settings.general.storeName.trim()) {
    errors.storeName = 'Store name is required.'
  }

  const urlValue = settings.general.storeUrl.trim()
  if (!urlValue) {
    errors.storeUrl = 'Store URL is required.'
  } else {
    try {
      const parsed = new URL(urlValue)
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        errors.storeUrl = 'URL must start with https:// or http://'
      }
    } catch {
      errors.storeUrl = 'Enter a valid URL (e.g. https://wearaah.com).'
    }
  }

  const emailValue = settings.general.supportEmail.trim()
  if (!emailValue) {
    errors.supportEmail = 'Support email is required.'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
    errors.supportEmail = 'Enter a valid email address.'
  }

  const phoneValue = settings.general.supportPhone.trim()
  if (phoneValue && !/^[+\d\s()-]{7,20}$/.test(phoneValue)) {
    errors.supportPhone = 'Enter a valid phone number or leave blank.'
  }

  return errors
}

function SectionGroup({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/[0.02] dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="mb-5">
        <h4 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {title}
        </h4>
        {description && (
          <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{description}</p>
        )}
      </div>
      {children}
    </section>
  )
}

function SettingsSkeleton() {
  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-slate-200 p-7 dark:bg-slate-800">
        <div className="space-y-3">
          <Skeleton className="h-3 w-32 rounded-md" />
          <Skeleton className="h-8 w-44 rounded-lg" />
          <Skeleton className="h-4 w-72 max-w-full rounded-md" />
        </div>
      </div>
      <Skeleton className="h-20 rounded-2xl" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Skeleton className="h-[34rem] rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    </div>
  )
}

export function SettingsPage() {
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)
  const [activeTab, setActiveTab] = useState<SettingsTab>('general')
  const [draft, setDraft] = useState<StoreSettings | null>(null)
  const [errors, setErrors] = useState<ValidationErrors>({})
  const [saveError, setSaveError] = useState<string | null>(null)
  const [justSaved, setJustSaved] = useState(false)

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['store-settings'],
    queryFn: () => settingsService.get(),
  })

  const form = draft ?? data ?? null
  const setForm = (next: StoreSettings) => setDraft(next)
  const returnSettings = {
    returnWindowDays: 7,
    exchangesEnabled: true,
    refundMethod: 'original_payment_method',
    cancellationWindowHours: 24,
    returnConditions: '',
    ...form?.returns,
  }

  const isDirty = useMemo(() => {
    if (!data || !form) return false
    return JSON.stringify(data) !== JSON.stringify(form)
  }, [data, form])

  const hasGeneralErrors = Object.keys(errors).length > 0

  const saveMutation = useMutation({
    mutationFn: (payload: StoreSettings) => settingsService.update(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(['store-settings'], updated)
      setDraft(null)
      setSaveError(null)
      setJustSaved(true)
      addToast({
        variant: 'success',
        title: 'Settings saved',
        description: 'Your store configuration has been updated.',
      })
      window.setTimeout(() => setJustSaved(false), 2500)
    },
    onError: (err) => {
      const message = err instanceof Error ? err.message : 'Unable to save settings. Please try again.'
      setSaveError(message)
      addToast({
        variant: 'error',
        title: 'Failed to save settings',
        description: message,
      })
    },
  })

  const clearFieldError = (field: keyof ValidationErrors) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  const handleSave = () => {
    if (!form) return
    setSaveError(null)
    const validationErrors = validateSettings(form)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setActiveTab('general')
      addToast({
        variant: 'error',
        title: 'Check highlighted fields',
        description: 'Please fix the validation errors before saving.',
      })
      return
    }
    setErrors({})
    saveMutation.mutate(form)
  }

  const handleDiscard = () => {
    setDraft(null)
    setErrors({})
    setSaveError(null)
  }

  if (isLoading) {
    return <SettingsSkeleton />
  }

  if (isError || !form) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardContent className="flex flex-col items-center py-10 text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
            <AlertCircle className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Unable to load settings
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {error instanceof Error ? error.message : 'Something went wrong while fetching store configuration.'}
          </p>
          <Button variant="primary" size="sm" className="mt-5" onClick={() => refetch()}>
            Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  const activeTabConfig = TABS.find((t) => t.id === activeTab) ?? TABS[0]
  const ActiveIcon = activeTabConfig.icon

  return (
    <div className="space-y-5">
      <header className="brand-gradient relative overflow-hidden rounded-3xl p-6 text-white shadow-xl shadow-brand-900/10 sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border border-white/10 bg-white/[0.04]" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-36 right-28 h-64 w-64 rounded-full border border-white/10" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-blue-100">
              <Sparkles className="h-3.5 w-3.5" />
              Store control center
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Settings</h1>
              {isDirty ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-300/15 px-2.5 py-1 text-[11px] font-medium text-amber-100 ring-1 ring-inset ring-amber-200/25">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                  Unsaved changes
                </span>
              ) : justSaved ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-300/15 px-2.5 py-1 text-[11px] font-medium text-emerald-100 ring-1 ring-inset ring-emerald-200/25">
                  <Check className="h-3 w-3" />
                  All changes saved
                </span>
              ) : null}
            </div>
            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/80">
              Manage your store identity, customer communications, and account preferences in one place.
            </p>
          </div>

          {activeTab !== 'password' && (
            <div className="flex shrink-0 items-center gap-2.5">
              {isDirty && (
                <Button
                  variant="outline"
                  size="md"
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                  className="border-white/20 bg-white/10 text-white shadow-none hover:bg-white/15 hover:text-white"
                  disabled={saveMutation.isPending}
                  onClick={handleDiscard}
                >
                  Discard
                </Button>
              )}
              <Button
                variant="secondary"
                size="md"
                leftIcon={justSaved && !isDirty ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                className="shadow-lg shadow-slate-950/20 ring-2 ring-white/35 hover:bg-blue-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: '#fff', color: 'var(--brand-primary)', opacity: 1 }}
                isLoading={saveMutation.isPending}
                disabled={!isDirty && !saveMutation.isPending}
                onClick={handleSave}
              >
                {saveMutation.isPending ? 'Saving...' : justSaved && !isDirty ? 'Saved' : 'Save changes'}
              </Button>
            </div>
          )}
        </div>
      </header>

      {saveError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/80 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <div className="flex-1">
            <p className="font-semibold">Could not save settings</p>
            <p className="mt-0.5 text-rose-700 dark:text-rose-300">{saveError}</p>
          </div>
        </div>
      )}

      <nav
        aria-label="Settings sections"
        className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-sm sm:grid-cols-3 xl:grid-cols-3 dark:border-slate-800 dark:bg-slate-900"
      >
        {TABS.map((tab, index) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          const hasError = tab.id === 'general' && hasGeneralErrors
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'group flex min-w-0 items-center gap-2.5 rounded-xl px-3 py-3 text-left transition-all sm:px-4',
                isActive
                  ? 'bg-brand-600 text-white shadow-md shadow-brand-900/15'
                  : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800',
              )}
            >
              <span
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'bg-slate-100 text-slate-500 group-hover:text-brand-700 dark:bg-slate-800 dark:text-slate-400',
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="block truncate text-xs font-semibold sm:text-sm">{tab.shortLabel}</span>
                  {hasError && <span aria-label="Contains validation errors" className="h-1.5 w-1.5 rounded-full bg-rose-500" />}
                </span>
                <span className={cn('hidden truncate text-[11px] sm:block', isActive ? 'text-blue-100/75' : 'text-slate-400 dark:text-slate-500')}>
                  {tab.description}
                </span>
              </span>
              <span className={cn('hidden text-[10px] font-semibold sm:block', isActive ? 'text-blue-100/60' : 'text-slate-300 dark:text-slate-600')}>
                0{index + 1}
              </span>
            </button>
          )
        })}
      </nav>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm dark:border-slate-800">
          <CardHeader className="gap-3 px-5 py-5 sm:px-7">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                <ActiveIcon className="h-4.5 w-4.5" />
              </div>
              <div>
                <CardTitle className="text-base">{activeTabConfig.label}</CardTitle>
                <CardDescription className="mt-1">
                  {activeTab === 'general' && 'Public brand details, support contact, and regional localization.'}
                  {activeTab === 'shipping' && 'Configure delivery rates, methods, and serviceable regions.'}
                  {activeTab === 'payments' && 'Choose which payment methods customers can use at checkout.'}
                  {activeTab === 'returns' && 'Set expectations for returns, exchanges, refunds, and cancellations.'}
                  {activeTab === 'notifications' && 'Choose which updates reach your customers and team.'}
                  {activeTab === 'password' && 'Keep your administrator account protected.'}
                </CardDescription>
              </div>
            </div>
            <span className="ml-[3.25rem] w-fit rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              {activeTab === 'general'
                ? 'Store profile'
                : activeTab === 'shipping'
                  ? 'Delivery operations'
                  : activeTab === 'payments'
                    ? 'Checkout'
                    : activeTab === 'returns'
                      ? 'After-sales policy'
                      : activeTab === 'notifications'
                        ? 'Communication'
                        : 'Account security'}
            </span>
          </CardHeader>

          <CardContent className="space-y-4 bg-slate-50/70 p-4 dark:bg-slate-950/40 sm:p-6">
            {activeTab === 'general' && (
              <>
                <SectionGroup
                  title="Store identity"
                  description="The public details customers will see across your storefront and order documents."
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InputField
                      label="Store Name"
                      required
                      placeholder="Wearaah"
                      value={form.general.storeName}
                      error={errors.storeName}
                      onChange={(e) => {
                        clearFieldError('storeName')
                        setForm({ ...form, general: { ...form.general, storeName: e.target.value } })
                      }}
                    />
                    <InputField
                      label="Store URL"
                      type="url"
                      required
                      placeholder="https://wearaah.com"
                      value={form.general.storeUrl}
                      error={errors.storeUrl}
                      onChange={(e) => {
                        clearFieldError('storeUrl')
                        setForm({ ...form, general: { ...form.general, storeUrl: e.target.value } })
                      }}
                    />
                  </div>
                </SectionGroup>

                <SectionGroup
                  title="Customer support"
                  description="Contact channels included in order confirmations and customer help pages."
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InputField
                      label="Support Email"
                      type="email"
                      required
                      placeholder="support@wearaah.com"
                      value={form.general.supportEmail}
                      error={errors.supportEmail}
                      onChange={(e) => {
                        clearFieldError('supportEmail')
                        setForm({ ...form, general: { ...form.general, supportEmail: e.target.value } })
                      }}
                    />
                    <InputField
                      label="Support Phone"
                      type="tel"
                      placeholder="Not configured"
                      hint="Optional customer care number"
                      value={form.general.supportPhone}
                      error={errors.supportPhone}
                      onChange={(e) => {
                        clearFieldError('supportPhone')
                        setForm({ ...form, general: { ...form.general, supportPhone: e.target.value } })
                      }}
                    />
                  </div>
                </SectionGroup>

                <SectionGroup
                  title="Regional preferences"
                  description="Set the currency and timezone used across reports, orders, and pricing."
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <SelectField
                      label="Default Currency"
                      value={form.general.currency}
                      onChange={(e) =>
                        setForm({ ...form, general: { ...form.general, currency: e.target.value } })
                      }
                      options={CURRENCY_OPTIONS}
                    />
                    <SelectField
                      label="Timezone"
                      value={form.general.timezone}
                      onChange={(e) =>
                        setForm({ ...form, general: { ...form.general, timezone: e.target.value } })
                      }
                      options={TIMEZONE_OPTIONS}
                    />
                  </div>
                </SectionGroup>
              </>
            )}

            {activeTab === 'shipping' && (
              <>
                <SectionGroup
                  title="Shipping charges"
                  description={`Set delivery charges in ${form.general.currency}, including the order total that unlocks free shipping.`}
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <InputField
                      label="Standard delivery rate"
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.shipping.standardRate}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          shipping: { ...form.shipping, standardRate: Number(e.target.value) },
                        })
                      }
                    />
                    <InputField
                      label="Express delivery rate"
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.shipping.expressRate}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          shipping: { ...form.shipping, expressRate: Number(e.target.value) },
                        })
                      }
                    />
                    <InputField
                      label="Free shipping over"
                      type="number"
                      min="0"
                      step="0.01"
                      hint={`Order value in ${form.general.currency}`}
                      value={form.shipping.freeShippingThreshold}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          shipping: {
                            ...form.shipping,
                            freeShippingThreshold: Number(e.target.value),
                          },
                        })
                      }
                    />
                  </div>
                </SectionGroup>

                <SectionGroup
                  title="Delivery methods & coverage"
                  description="Tell customers who delivers their order, how long it takes, and where you ship."
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InputField
                      label="Default delivery carrier"
                      placeholder="e.g. Delhivery"
                      value={form.shipping.defaultCarrier}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          shipping: { ...form.shipping, defaultCarrier: e.target.value },
                        })
                      }
                    />
                    <InputField
                      label="Standard delivery estimate (days)"
                      type="number"
                      min="1"
                      value={form.shipping.estimatedStandardDays ?? ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          shipping: {
                            ...form.shipping,
                            estimatedStandardDays: Number(e.target.value) || undefined,
                          },
                        })
                      }
                    />
                    <InputField
                      label="Express delivery estimate (days)"
                      type="number"
                      min="1"
                      value={form.shipping.estimatedExpressDays ?? ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          shipping: {
                            ...form.shipping,
                            estimatedExpressDays: Number(e.target.value) || undefined,
                          },
                        })
                      }
                    />
                    <TextareaField
                      label="Serviceable pincodes"
                      hint="Separate pincodes with commas or new lines."
                      placeholder="110001, 400001, 560001"
                      value={(form.shipping.serviceablePincodes ?? []).join(', ')}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          shipping: {
                            ...form.shipping,
                            serviceablePincodes: e.target.value
                              .split(/[,\n]+/)
                              .map((pincode) => pincode.trim())
                              .filter(Boolean),
                          },
                        })
                      }
                    />
                  </div>
                  <div className="mt-4">
                    <SwitchField
                      label="International delivery"
                      description="Allow customers outside your home country to place orders."
                      checked={form.shipping.internationalEnabled}
                      onChange={(checked) =>
                        setForm({
                          ...form,
                          shipping: { ...form.shipping, internationalEnabled: checked },
                        })
                      }
                    />
                  </div>
                </SectionGroup>
              </>
            )}

            {activeTab === 'payments' && (
              <>
                <SectionGroup
                  title="Available payment methods"
                  description="Enable the payment options customers can choose during checkout."
                >
                  <div className="space-y-3">
                    <SwitchField
                      label="Credit & debit cards"
                      description="Accept card payments through your configured payment gateway."
                      checked={form.payments.cardPaymentsEnabled ?? false}
                      onChange={(checked) =>
                        setForm({
                          ...form,
                          payments: { ...form.payments, cardPaymentsEnabled: checked },
                        })
                      }
                    />
                    <SwitchField
                      label="UPI"
                      description="Allow customers to pay using UPI apps and UPI IDs."
                      checked={form.payments.upiEnabled ?? false}
                      onChange={(checked) =>
                        setForm({
                          ...form,
                          payments: { ...form.payments, upiEnabled: checked },
                        })
                      }
                    />
                    <SwitchField
                      label="Cash on delivery"
                      description="Let customers pay for eligible orders when they arrive."
                      checked={form.payments.codEnabled}
                      onChange={(checked) =>
                        setForm({
                          ...form,
                          payments: { ...form.payments, codEnabled: checked },
                        })
                      }
                    />
                  </div>
                </SectionGroup>

                <SectionGroup
                  title="Payment gateways"
                  description="Choose which online payment providers are available to process transactions."
                >
                  <div className="space-y-3">
                    <SwitchField
                      label="Stripe"
                      description="Process secure card and wallet payments with Stripe."
                      checked={form.payments.stripeEnabled}
                      onChange={(checked) =>
                        setForm({
                          ...form,
                          payments: { ...form.payments, stripeEnabled: checked },
                        })
                      }
                    />
                    <SwitchField
                      label="PayPal"
                      description="Offer PayPal as an online checkout option."
                      checked={form.payments.paypalEnabled}
                      onChange={(checked) =>
                        setForm({
                          ...form,
                          payments: { ...form.payments, paypalEnabled: checked },
                        })
                      }
                    />
                    <SwitchField
                      label="Automatic payment capture"
                      description="Capture authorized payments automatically when an order is placed."
                      checked={form.payments.autoCapture}
                      onChange={(checked) =>
                        setForm({
                          ...form,
                          payments: { ...form.payments, autoCapture: checked },
                        })
                      }
                    />
                  </div>
                </SectionGroup>
              </>
            )}

            {activeTab === 'returns' && (
              <>
                <SectionGroup
                  title="Return & exchange window"
                  description="Set how long customers have to request a return or exchange after delivery."
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InputField
                      label="Return window (days)"
                      type="number"
                      min="0"
                      value={returnSettings.returnWindowDays}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          returns: {
                            ...returnSettings,
                            returnWindowDays: Number(e.target.value),
                          },
                        })
                      }
                    />
                    <SelectField
                      label="Refund method"
                      value={returnSettings.refundMethod}
                      options={REFUND_METHOD_OPTIONS}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          returns: { ...returnSettings, refundMethod: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="mt-4">
                    <SwitchField
                      label="Allow exchanges"
                      description="Let customers request an exchange instead of a refund."
                      checked={returnSettings.exchangesEnabled}
                      onChange={(checked) =>
                        setForm({
                          ...form,
                          returns: { ...returnSettings, exchangesEnabled: checked },
                        })
                      }
                    />
                  </div>
                </SectionGroup>

                <SectionGroup
                  title="Cancellations & conditions"
                  description="Set order cancellation timing and communicate your return requirements."
                >
                  <div className="space-y-4">
                    <InputField
                      label="Cancellation window (hours)"
                      type="number"
                      min="0"
                      value={returnSettings.cancellationWindowHours}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          returns: {
                            ...returnSettings,
                            cancellationWindowHours: Number(e.target.value),
                          },
                        })
                      }
                    />
                    <TextareaField
                      label="Return conditions"
                      placeholder="Describe item condition, packaging, and any exclusions."
                      value={returnSettings.returnConditions}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          returns: { ...returnSettings, returnConditions: e.target.value },
                        })
                      }
                    />
                  </div>
                </SectionGroup>
              </>
            )}

            {activeTab === 'notifications' && (
              <>
                <SectionGroup
                  title="Customer & operations"
                  description="Transactional email and inventory alerts that keep your store running smoothly."
                >
                  <div className="space-y-3">
                    <SwitchField
                      label="Order Confirmation Emails"
                      description="Send transactional receipts to customers automatically."
                      checked={form.notifications.orderConfirmationEmail}
                      onChange={(v) =>
                        setForm({
                          ...form,
                          notifications: { ...form.notifications, orderConfirmationEmail: v },
                        })
                      }
                    />
                    <SwitchField
                      label="Low-Stock Alerts"
                      description="Notify warehouse leads when SKU stock hits threshold."
                      checked={form.notifications.lowStockAlerts}
                      onChange={(v) =>
                        setForm({
                          ...form,
                          notifications: { ...form.notifications, lowStockAlerts: v },
                        })
                      }
                    />
                  </div>
                </SectionGroup>

                <SectionGroup
                  title="Leadership & integrations"
                  description="Keep leadership informed and connect important events to your team."
                >
                  <div className="space-y-3">
                    <SwitchField
                      label="Daily Executive Digest"
                      description="Receive a daily 8:00 AM IST summary of revenue and orders."
                      checked={form.notifications.dailyDigest}
                      onChange={(v) =>
                        setForm({
                          ...form,
                          notifications: { ...form.notifications, dailyDigest: v },
                        })
                      }
                    />
                    <SwitchField
                      label="Slack Webhook Alerts"
                      description="Post high-value orders and critical operational alerts to Slack."
                      checked={form.notifications.slackWebhookEnabled}
                      onChange={(v) =>
                        setForm({
                          ...form,
                          notifications: { ...form.notifications, slackWebhookEnabled: v },
                        })
                      }
                    />
                  </div>
                </SectionGroup>
              </>
            )}
            {activeTab === 'password' && <ChangePasswordPanel />}
          </CardContent>
        </Card>

        <aside className="space-y-4">
          {activeTab === 'general' && (
            <>
              <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm dark:border-slate-800">
                <div className="bg-brand-600 px-5 py-4 text-white">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-100">Store preview</p>
                    <span className="rounded-full bg-emerald-300/15 px-2 py-1 text-[10px] font-medium text-emerald-100">
                      <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-300" />
                      Profile
                    </span>
                  </div>
                  <div className="mt-5 flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
                    <Store className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3 truncate text-lg font-semibold">{form.general.storeName || 'Your store name'}</h3>
                  <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-blue-100/75">
                    <Globe2 className="h-3.5 w-3.5 shrink-0" />
                    {form.general.storeUrl || 'Add your store URL'}
                    {form.general.storeUrl && <ArrowUpRight className="h-3 w-3 shrink-0" />}
                  </p>
                </div>
                <div className="space-y-4 p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      <Mail className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Customer support</p>
                      <p className="mt-1 truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                        {form.general.supportEmail || 'No support email set'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      <MapPin className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Regional setup</p>
                      <p className="mt-1 truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                        {form.general.currency} <span className="mx-1 text-slate-300">·</span> {form.general.timezone}
                      </p>
                    </div>
                  </div>
                  <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                    <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      Changes appear after saving
                    </div>
                  </div>
                </div>
              </Card>
              <div className="rounded-2xl border border-brand-100 bg-brand-50/70 p-4 dark:border-brand-500/20 dark:bg-brand-500/10">
                <p className="text-xs font-semibold text-brand-900 dark:text-brand-200">A quick tip</p>
                <p className="mt-1.5 text-xs leading-5 text-brand-800/75 dark:text-brand-200/70">
                  Keep your support contact up to date so customers know where to go for help.
                </p>
              </div>
            </>
          )}
          {activeTab === 'shipping' && (
            <Card className="rounded-2xl border-slate-200/80 p-5 shadow-sm dark:border-slate-800">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
                <Truck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Delivery overview</h3>
              <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                A quick view of your current shipping setup.
              </p>
              <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div className="flex justify-between gap-3 text-xs">
                  <dt className="text-slate-500 dark:text-slate-400">Standard rate</dt>
                  <dd className="font-semibold text-slate-800 dark:text-slate-200">
                    {form.general.currency} {form.shipping.standardRate}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 text-xs">
                  <dt className="text-slate-500 dark:text-slate-400">Free shipping from</dt>
                  <dd className="font-semibold text-slate-800 dark:text-slate-200">
                    {form.general.currency} {form.shipping.freeShippingThreshold}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 text-xs">
                  <dt className="text-slate-500 dark:text-slate-400">International</dt>
                  <dd className="font-semibold text-slate-800 dark:text-slate-200">
                    {form.shipping.internationalEnabled ? 'Enabled' : 'Disabled'}
                  </dd>
                </div>
              </dl>
            </Card>
          )}
          {activeTab === 'payments' && (
            <Card className="rounded-2xl border-slate-200/80 p-5 shadow-sm dark:border-slate-800">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                <CreditCard className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Checkout overview</h3>
              <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                Enable only payment methods configured for your store.
              </p>
              <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">
                <p className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                  {[
                    form.payments.cardPaymentsEnabled,
                    form.payments.upiEnabled,
                    form.payments.codEnabled,
                    form.payments.stripeEnabled,
                    form.payments.paypalEnabled,
                  ].filter(Boolean).length}
                  <span className="ml-1.5 text-xs font-medium text-slate-400">of 5 active</span>
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Checkout options enabled</p>
              </div>
            </Card>
          )}
          {activeTab === 'returns' && (
            <Card className="rounded-2xl border-slate-200/80 p-5 shadow-sm dark:border-slate-800">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400">
                <RotateCcw className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Customer policy summary</h3>
              <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                Make the policy clear before customers complete their purchase.
              </p>
              <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div className="flex justify-between gap-3 text-xs">
                  <dt className="text-slate-500 dark:text-slate-400">Return window</dt>
                  <dd className="font-semibold text-slate-800 dark:text-slate-200">
                    {returnSettings.returnWindowDays} days
                  </dd>
                </div>
                <div className="flex justify-between gap-3 text-xs">
                  <dt className="text-slate-500 dark:text-slate-400">Exchanges</dt>
                  <dd className="font-semibold text-slate-800 dark:text-slate-200">
                    {returnSettings.exchangesEnabled ? 'Accepted' : 'Not accepted'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 text-xs">
                  <dt className="text-slate-500 dark:text-slate-400">Refund method</dt>
                  <dd className="truncate font-semibold capitalize text-slate-800 dark:text-slate-200">
                    {returnSettings.refundMethod.replaceAll('_', ' ')}
                  </dd>
                </div>
              </dl>
            </Card>
          )}
          {activeTab === 'notifications' && (
            <Card className="rounded-2xl border-slate-200/80 p-5 shadow-sm dark:border-slate-800">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
                <Bell className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Your notification setup</h3>
              <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                Choose the updates that matter to your customers and team. You can change these preferences anytime.
              </p>
              <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">
                <p className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                  {[
                    form.notifications.orderConfirmationEmail,
                    form.notifications.lowStockAlerts,
                    form.notifications.dailyDigest,
                    form.notifications.slackWebhookEnabled,
                  ].filter(Boolean).length}
                  <span className="ml-1.5 text-xs font-medium text-slate-400">of 4 active</span>
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Notification channels enabled</p>
              </div>
            </Card>
          )}
          {activeTab === 'password' && (
            <Card className="rounded-2xl border-slate-200/80 p-5 shadow-sm dark:border-slate-800">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Protect your account</h3>
              <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                Use a unique password that you don’t use for other accounts.
              </p>
              <ul className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" />At least 8 characters</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" />Mix letters, numbers & symbols</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" />Never share your password</li>
              </ul>
            </Card>
          )}
        </aside>
      </div>
    </div>
  )
}

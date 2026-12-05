import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  Bell,
  Check,
  Lock,
  RotateCcw,
  Save,
  Store,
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
} from '@/components/common'
import { ChangePasswordPanel } from '@/pages/settings/ChangePasswordPanel'
import { settingsService } from '@/services/operationsService'
import { useToastStore } from '@/store/useToastStore'
import type { StoreSettings } from '@/types'
import { cn } from '@/utils/format'

type SettingsTab = 'general' | 'notifications' | 'password'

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
  divided = false,
}: {
  title: string
  description?: string
  children: ReactNode
  divided?: boolean
}) {
  return (
    <div className={cn(divided && 'border-t border-slate-100 pt-6 dark:border-slate-800/80')}>
      <div className="mb-4">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {title}
        </h4>
        {description && (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>
        )}
      </div>
      {children}
    </div>
  )
}

function SettingsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-36 rounded-lg" />
          <Skeleton className="h-4 w-72 rounded-md" />
        </div>
        <Skeleton className="h-9 w-36 rounded-lg" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Skeleton className="h-32 rounded-xl lg:col-span-4 xl:col-span-3" />
        <Skeleton className="h-96 rounded-xl lg:col-span-8 xl:col-span-9" />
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
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Settings
            </h1>
            {isDirty ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Unsaved changes
              </span>
            ) : justSaved ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/20">
                <Check className="h-3 w-3" />
                Saved
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Configure your store profile, support contact, localization, and notification preferences.
          </p>
        </div>

        {activeTab !== 'password' && (
          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            {isDirty && (
              <Button
                variant="outline"
                size="md"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                disabled={saveMutation.isPending}
                onClick={handleDiscard}
              >
                Discard
              </Button>
            )}
            <Button
              variant="primary"
              size="md"
              leftIcon={justSaved && !isDirty ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
              isLoading={saveMutation.isPending}
              disabled={!isDirty && !saveMutation.isPending}
              onClick={handleSave}
            >
              {saveMutation.isPending ? 'Saving...' : justSaved && !isDirty ? 'Saved' : 'Save Settings'}
            </Button>
          </div>
        )}
      </div>

      {/* Save Error Banner */}
      {saveError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <div className="flex-1">
            <p className="font-semibold">Could not save settings</p>
            <p className="mt-0.5 text-rose-700 dark:text-rose-300">{saveError}</p>
          </div>
        </div>
      )}

      {/* Main Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Mobile & Tablet Tab Bar */}
        <div className="lg:hidden">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-2xs dark:border-slate-800/90 dark:bg-slate-900">
            {TABS.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              const hasError = tab.id === 'general' && hasGeneralErrors
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'relative inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer',
                    isActive
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100',
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{tab.shortLabel}</span>
                  {hasError && (
                    <span
                      aria-label="Contains validation errors"
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        isActive ? 'bg-white' : 'bg-rose-500',
                      )}
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Desktop Vertical Navigation */}
        <Card className="hidden h-fit p-2 lg:sticky lg:top-6 lg:col-span-4 lg:block xl:col-span-3">
          <nav aria-label="Settings sections" className="space-y-1.5">
            {TABS.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              const hasError = tab.id === 'general' && hasGeneralErrors
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer',
                    isActive
                      ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors',
                      isActive
                        ? 'border-brand-200 bg-white text-brand-600 shadow-2xs dark:border-brand-500/30 dark:bg-brand-500/20 dark:text-brand-300'
                        : 'border-slate-200/80 bg-slate-50 text-slate-500 group-hover:border-slate-300 group-hover:text-slate-700 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold">{tab.label}</p>
                      {hasError && (
                        <span
                          aria-label="Contains validation errors"
                          className="h-2 w-2 shrink-0 rounded-full bg-rose-500"
                        />
                      )}
                    </div>
                    <p
                      className={cn(
                        'truncate text-[11px]',
                        isActive
                          ? 'text-brand-600/80 dark:text-brand-300/80'
                          : 'text-slate-400 dark:text-slate-500',
                      )}
                    >
                      {tab.description}
                    </p>
                  </div>
                </button>
              )
            })}
          </nav>
        </Card>

        {/* Active Tab Content */}
        <Card className="lg:col-span-8 xl:col-span-9">
          <CardHeader className="sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
                <ActiveIcon className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>{activeTabConfig.label}</CardTitle>
                <CardDescription>
                  {activeTab === 'general' &&
                    'Public brand details, support contact, and regional localization.'}
                  {activeTab === 'notifications' &&
                    'Control automated customer emails and internal operations alerts.'}
                  {activeTab === 'password' &&
                    'Change your administrator account password.'}
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {activeTab === 'general' && (
              <>
                <SectionGroup
                  title="Store Identity"
                  description="Displayed on customer invoices, emails, and storefront metadata."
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
                  divided
                  title="Customer Support"
                  description="Contact channels shared on order confirmations and help pages."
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
                  divided
                  title="Regional & Localization"
                  description="Default currency and timezone used across reports, orders, and pricing."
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

            {activeTab === 'notifications' && (
              <>
                <SectionGroup
                  title="Customer & Operations"
                  description="Automated transactional emails and inventory threshold alerts."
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
                  divided
                  title="Leadership & Integrations"
                  description="Scheduled summaries and external team channel notifications."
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
      </div>
    </div>
  )
}

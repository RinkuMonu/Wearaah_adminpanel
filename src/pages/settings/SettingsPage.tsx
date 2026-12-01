import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Save } from 'lucide-react'
import { useEffect, useState } from 'react'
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
import { settingsService } from '@/services/operationsService'
import { useToastStore } from '@/store/useToastStore'
import type { StoreSettings } from '@/types'
import { cn } from '@/utils/format'

type SettingsTab = 'general' | 'shipping' | 'tax' | 'payments' | 'notifications' | 'security'

const TABS: Array<{ id: SettingsTab; label: string }> = [
  { id: 'general', label: 'Store & General' },
  { id: 'shipping', label: 'Shipping' },
  { id: 'tax', label: 'Taxes' },
  { id: 'payments', label: 'Payment Gateways' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'security', label: 'Security' },
]

export function SettingsPage() {
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)
  const [activeTab, setActiveTab] = useState<SettingsTab>('general')
  const [form, setForm] = useState<StoreSettings | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['store-settings'],
    queryFn: () => settingsService.get(),
  })

  useEffect(() => {
    if (data) setForm(data)
  }, [data])

  const saveMutation = useMutation({
    mutationFn: () => settingsService.update(form!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['store-settings'] })
      addToast({ variant: 'success', title: 'Store settings saved' })
    },
  })

  if (isLoading || !form) {
    return <Skeleton className="h-80 w-full rounded-xl" />
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Settings
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure store profile, shipping rates, tax rules, gateways, and security policies.
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<Save className="h-4 w-4" />}
          isLoading={saveMutation.isPending}
          onClick={() => saveMutation.mutate()}
        >
          Save Settings
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Sidebar tabs */}
        <Card className="h-fit p-2">
          <nav className="space-y-1">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'w-full rounded-lg px-3 py-2 text-left text-xs font-medium transition cursor-pointer',
                  activeTab === tab.id
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                    : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800',
                )}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </Card>

        {/* Content */}
        <Card className="lg:col-span-3">
          {activeTab === 'general' && (
            <>
              <CardHeader>
                <div>
                  <CardTitle>Store &amp; General Information</CardTitle>
                  <CardDescription>Public brand details and default localization</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InputField
                  label="Store Name"
                  value={form.general.storeName}
                  onChange={(e) =>
                    setForm({ ...form, general: { ...form.general, storeName: e.target.value } })
                  }
                />
                <InputField
                  label="Store URL"
                  value={form.general.storeUrl}
                  onChange={(e) =>
                    setForm({ ...form, general: { ...form.general, storeUrl: e.target.value } })
                  }
                />
                <InputField
                  label="Support Email"
                  type="email"
                  value={form.general.supportEmail}
                  onChange={(e) =>
                    setForm({ ...form, general: { ...form.general, supportEmail: e.target.value } })
                  }
                />
                <InputField
                  label="Support Phone"
                  value={form.general.supportPhone}
                  onChange={(e) =>
                    setForm({ ...form, general: { ...form.general, supportPhone: e.target.value } })
                  }
                />
                <SelectField
                  label="Default Currency"
                  value={form.general.currency}
                  onChange={(e) =>
                    setForm({ ...form, general: { ...form.general, currency: e.target.value } })
                  }
                  options={[
                    { label: 'USD ($)', value: 'USD' },
                    { label: 'EUR (€)', value: 'EUR' },
                    { label: 'GBP (£)', value: 'GBP' },
                  ]}
                />
                <SelectField
                  label="Timezone"
                  value={form.general.timezone}
                  onChange={(e) =>
                    setForm({ ...form, general: { ...form.general, timezone: e.target.value } })
                  }
                  options={[
                    { label: 'America/Los_Angeles (PST)', value: 'America/Los_Angeles' },
                    { label: 'America/New_York (EST)', value: 'America/New_York' },
                    { label: 'Europe/London (UTC)', value: 'Europe/London' },
                  ]}
                />
              </CardContent>
            </>
          )}

          {activeTab === 'shipping' && (
            <>
              <CardHeader>
                <CardTitle>Shipping Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <InputField
                    label="Free Shipping Threshold ($)"
                    type="number"
                    value={form.shipping.freeShippingThreshold}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        shipping: { ...form.shipping, freeShippingThreshold: Number(e.target.value) },
                      })
                    }
                  />
                  <InputField
                    label="Standard Rate ($)"
                    type="number"
                    value={form.shipping.standardRate}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        shipping: { ...form.shipping, standardRate: Number(e.target.value) },
                      })
                    }
                  />
                  <InputField
                    label="Express Rate ($)"
                    type="number"
                    value={form.shipping.expressRate}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        shipping: { ...form.shipping, expressRate: Number(e.target.value) },
                      })
                    }
                  />
                </div>
                <SwitchField
                  label="Enable International Shipping"
                  description="Allow checkout for supported international regions."
                  checked={form.shipping.internationalEnabled}
                  onChange={(v) =>
                    setForm({ ...form, shipping: { ...form.shipping, internationalEnabled: v } })
                  }
                />
              </CardContent>
            </>
          )}

          {activeTab === 'tax' && (
            <>
              <CardHeader>
                <CardTitle>Tax Configuration</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <SwitchField
                  label="Collect Sales Tax"
                  description="Automatically calculate regional tax at checkout."
                  checked={form.tax.taxEnabled}
                  onChange={(v) => setForm({ ...form, tax: { ...form.tax, taxEnabled: v } })}
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <InputField
                    label="Default Tax Rate (%)"
                    type="number"
                    step="0.01"
                    value={form.tax.defaultTaxRate}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        tax: { ...form.tax, defaultTaxRate: Number(e.target.value) },
                      })
                    }
                  />
                  <InputField
                    label="Tax Registration / EIN"
                    value={form.tax.taxIdNumber}
                    onChange={(e) =>
                      setForm({ ...form, tax: { ...form.tax, taxIdNumber: e.target.value } })
                    }
                  />
                </div>
              </CardContent>
            </>
          )}

          {activeTab === 'payments' && (
            <>
              <CardHeader>
                <CardTitle>Payment Gateways</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <SwitchField
                  label="Stripe Payments"
                  description="Accept Visa, Mastercard, Apple Pay, and Google Pay."
                  checked={form.payments.stripeEnabled}
                  onChange={(v) =>
                    setForm({ ...form, payments: { ...form.payments, stripeEnabled: v } })
                  }
                />
                <SwitchField
                  label="PayPal Express Checkout"
                  description="Enable PayPal wallet and Pay Later options."
                  checked={form.payments.paypalEnabled}
                  onChange={(v) =>
                    setForm({ ...form, payments: { ...form.payments, paypalEnabled: v } })
                  }
                />
                <SwitchField
                  label="Auto-Capture Authorized Payments"
                  description="Capture funds immediately when orders are placed."
                  checked={form.payments.autoCapture}
                  onChange={(v) =>
                    setForm({ ...form, payments: { ...form.payments, autoCapture: v } })
                  }
                />
              </CardContent>
            </>
          )}

          {activeTab === 'notifications' && (
            <>
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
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
                <SwitchField
                  label="Daily Executive Digest"
                  description="Receive a daily 8:00 AM summary of revenue and orders."
                  checked={form.notifications.dailyDigest}
                  onChange={(v) =>
                    setForm({
                      ...form,
                      notifications: { ...form.notifications, dailyDigest: v },
                    })
                  }
                />
              </CardContent>
            </>
          )}

          {activeTab === 'security' && (
            <>
              <CardHeader>
                <CardTitle>Security &amp; Access Controls</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <SwitchField
                  label="Require 2FA for All Admin Accounts"
                  description="Enforce OTP verification on every new device login."
                  checked={form.security.twoFactorRequired}
                  onChange={(v) =>
                    setForm({ ...form, security: { ...form.security, twoFactorRequired: v } })
                  }
                />
                <InputField
                  label="Session Timeout (Minutes)"
                  type="number"
                  value={form.security.sessionTimeoutMinutes}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      security: {
                        ...form.security,
                        sessionTimeoutMinutes: Number(e.target.value),
                      },
                    })
                  }
                />
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}

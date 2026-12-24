import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Megaphone,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  InputField,
  SelectField,
  Skeleton,
  SwitchField,
} from '@/components/common'
import {
  announcementService,
  isValidAnnouncementLink,
  type AnnouncementBarData,
  type AnnouncementMessage,
} from '@/services/announcementService'
import { useToastStore } from '@/store/useToastStore'

const LINK_PRESETS: Array<{ label: string; value: string }> = [
  { label: 'Shop The Look (/shop-the-look)', value: '/shop-the-look' },
  { label: "All Men's (/mens)", value: '/mens' },
  { label: 'Jeans (/mens?category=jeans)', value: '/mens?category=jeans' },
  { label: 'Shirts (/mens?category=shirts)', value: '/mens?category=shirts' },
  { label: 'T-Shirts (/mens?category=t-shirts)', value: '/mens?category=t-shirts' },
  { label: 'Trousers (/mens?category=trousers)', value: '/mens?category=trousers' },
  { label: 'New Arrivals (/new-arrivals)', value: '/new-arrivals' },
  { label: 'Combos (/combos)', value: '/combos' },
  { label: 'Sale (/sale)', value: '/sale' },
  { label: 'All Products (/productlist)', value: '/productlist' },
]

function AnnouncementBarEditor({ initialData }: { initialData: AnnouncementBarData }) {
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)

  const [isVisible, setIsVisible] = useState(initialData.isVisible)
  const [messages, setMessages] = useState<AnnouncementMessage[]>(initialData.messages)
  const [rowErrors, setRowErrors] = useState<Record<number, { text?: string; link?: string }>>({})

  const saveMutation = useMutation({
    mutationFn: () => {
      const nextErrors: Record<number, { text?: string; link?: string }> = {}

      messages.forEach((item, idx) => {
        const err: { text?: string; link?: string } = {}
        if (!item.text.trim()) {
          err.text = 'Announcement text is required.'
        }
        if (!item.link.trim()) {
          err.link = 'Connected link is required.'
        } else if (!isValidAnnouncementLink(item.link)) {
          err.link = 'Enter a valid path (e.g. /mens) or http(s) URL.'
        }
        if (err.text || err.link) {
          nextErrors[idx] = err
        }
      })

      if (Object.keys(nextErrors).length > 0) {
        setRowErrors(nextErrors)
        throw new Error('Please fix validation errors before saving.')
      }

      setRowErrors({})
      return announcementService.save({
        isVisible,
        messages: messages.map((item, idx) => ({
          ...item,
          order: idx + 1,
        })),
      })
    },
    onSuccess: (saved) => {
      setIsVisible(saved.isVisible)
      setMessages(saved.messages)
      queryClient.setQueryData(['admin-announcement-bar'], saved)
      addToast({
        variant: 'success',
        title: 'Announcement bar updated',
        description: 'Configuration saved and published to Wearaah storefront.',
      })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: 'Failed to save announcement bar',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const statusMutation = useMutation({
    mutationFn: (nextVisible: boolean) => announcementService.toggleStatus(nextVisible),
    onSuccess: (updated) => {
      setIsVisible(updated.isVisible)
      queryClient.setQueryData(['admin-announcement-bar'], (prev?: AnnouncementBarData) =>
        prev ? { ...prev, isVisible: updated.isVisible } : updated,
      )
      addToast({
        variant: 'info',
        title: updated.isVisible
          ? 'Announcement bar enabled on website'
          : 'Announcement bar hidden on website',
      })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: 'Failed to update visibility',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const addItem = () => {
    setMessages((prev) => [
      ...prev,
      {
        text: '',
        link: '/mens',
        isActive: true,
        order: prev.length + 1,
      },
    ])
  }

  const updateItem = (idx: number, patch: Partial<AnnouncementMessage>) => {
    setMessages((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)))
    if (rowErrors[idx]) {
      setRowErrors((prev) => {
        const next = { ...prev }
        const cur = { ...next[idx] }
        if (patch.text !== undefined) delete cur.text
        if (patch.link !== undefined) delete cur.link
        if (!cur.text && !cur.link) {
          delete next[idx]
        } else {
          next[idx] = cur
        }
        return next
      })
    }
  }

  const removeItem = (idx: number) => {
    setMessages((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((item, newIdx) => ({ ...item, order: newIdx + 1 })),
    )
    setRowErrors({})
  }

  const moveItem = (idx: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1
    if (targetIdx < 0 || targetIdx >= messages.length) return
    setMessages((prev) => {
      const next = [...prev]
      const [moved] = next.splice(idx, 1)
      next.splice(targetIdx, 0, moved)
      return next.map((item, i) => ({ ...item, order: i + 1 }))
    })
    setRowErrors({})
  }

  const activePreviewItems = isVisible
    ? messages.filter((item) => item.isActive && item.text.trim())
    : []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white px-5 py-4 shadow-2xs dark:border-slate-800/90 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
            <Megaphone className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Announcement Bar
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage the scrolling top ticker text and connected storefront links shown above the navbar.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            leftIcon={<Plus className="h-4 w-4" />}
            disabled={saveMutation.isPending}
            onClick={addItem}
          >
            Add Message
          </Button>
          <Button
            type="button"
            variant="primary"
            leftIcon={<Save className="h-4 w-4" />}
            isLoading={saveMutation.isPending}
            disabled={saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            Save &amp; Publish
          </Button>
        </div>
      </div>

      {/* Live Website Top Ticker Preview */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Live Top Bar Preview</CardTitle>
              <CardDescription>
                Real-time preview of the scrolling announcement bar on the Wearaah website
              </CardDescription>
            </div>
            <SwitchField
              label={isVisible ? 'Visible on Website' : 'Hidden on Website'}
              checked={isVisible}
              onChange={(nextVisible) => {
                if (!statusMutation.isPending && !saveMutation.isPending) {
                  statusMutation.mutate(nextVisible)
                }
              }}
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-lg bg-black px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-white">
            {activePreviewItems.length === 0 ? (
              <p className="text-center text-slate-400">
                {isVisible
                  ? 'No active messages to display'
                  : 'Announcement bar is currently hidden on website'}
              </p>
            ) : (
              <div className="flex overflow-hidden">
                <div className="flex shrink-0 animate-[marquee_24s_linear_infinite] items-center gap-10 pr-10">
                  {[...activePreviewItems, ...activePreviewItems].map((item, idx) => (
                    <span key={idx} className="inline-flex items-center gap-2 whitespace-nowrap">
                      <span className="font-black text-[#102A55]">&gt;</span>
                      <span className="text-white/95">{item.text}</span>
                      <span className="font-black text-[#102A55]">&lt;</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Messages List */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Announcement Messages &amp; Links</CardTitle>
            <CardDescription>
              Set each announcement text and choose which page or link it opens when clicked
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {messages.length === 0 ? (
            <EmptyState
              icon={<Megaphone className="h-6 w-6" />}
              title="No announcement messages"
              description='Click "Add Message" to create your first top bar announcement.'
            />
          ) : (
            messages.map((item, idx) => {
              const isPreset = LINK_PRESETS.some((p) => p.value === item.link)
              const err = rowErrors[idx]
              return (
                <div
                  key={item._id ?? idx}
                  className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/30"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3 dark:border-slate-800">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      Message #{idx + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      <SwitchField
                        label={item.isActive ? 'Active' : 'Inactive'}
                        checked={item.isActive}
                        onChange={(val) => updateItem(idx, { isActive: val })}
                      />
                      <button
                        type="button"
                        title="Move up"
                        disabled={idx === 0}
                        onClick={() => moveItem(idx, 'up')}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Move down"
                        disabled={idx === messages.length - 1}
                        onClick={() => moveItem(idx, 'down')}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Delete message"
                        onClick={() => removeItem(idx)}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-rose-500 transition hover:border-rose-200 hover:bg-rose-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <InputField
                      label="Announcement Text"
                      required
                      placeholder="e.g. DISCOVER THE LATEST MEN'S COLLECTION"
                      value={item.text}
                      error={err?.text}
                      onChange={(e) => updateItem(idx, { text: e.target.value })}
                    />

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <SelectField
                        label="Quick Link Preset"
                        value={isPreset ? item.link : '__custom__'}
                        onChange={(e) => {
                          if (e.target.value !== '__custom__') {
                            updateItem(idx, { link: e.target.value })
                          }
                        }}
                        options={[
                          ...LINK_PRESETS,
                          { label: 'Custom Link', value: '__custom__' },
                        ]}
                      />

                      <InputField
                        label="Connected Link (URL / Path)"
                        required
                        placeholder="e.g. /mens?category=jeans"
                        value={item.link}
                        error={err?.link}
                        onChange={(e) => updateItem(idx, { link: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export function AnnouncementBarPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-announcement-bar'],
    queryFn: () => announcementService.getAdmin(),
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || !data) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-3 p-8 text-center">
          <AlertCircle className="h-7 w-7 text-rose-500" />
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Failed to load Announcement Bar configuration
            </p>
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {error instanceof Error ? error.message : 'Unable to reach backend API.'}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => refetch()}
          >
            Retry
          </Button>
        </CardContent>
      </Card>
    )
  }

  return <AnnouncementBarEditor key={JSON.stringify(data)} initialData={data} />
}

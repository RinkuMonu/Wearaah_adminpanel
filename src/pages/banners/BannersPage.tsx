import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  FileEdit,
  Image as ImageIcon,
  Plus,
  Trash2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  FilterDropdown,
  SearchInput,
  Skeleton,
  StatCard,
  StatusBadge,
} from '@/components/common'
import { useDebounce } from '@/hooks/useDebounce'
import { BannerPreviewModal } from '@/pages/banners/BannerPreviewModal'
import { NavbarMenuBannersSection } from '@/pages/banners/NavbarMenuBannersSection'
import { BANNER_TYPE_LABELS, PLACEMENT_LABELS, PLACEMENT_OPTIONS } from '@/pages/banners/bannerUtils'
import { bannerService } from '@/services/bannerService'
import { categoryBannerVideoService } from '@/services/categoryBannerVideoService'
import { useToastStore } from '@/store/useToastStore'
import type { BannerPlacement, BannerStatus, StorefrontBanner } from '@/types'
import { cn, formatDate } from '@/utils/format'

export function BannersPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 200)
  const [placementFilter, setPlacementFilter] = useState<'all' | BannerPlacement>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | BannerStatus>('all')
  const [previewBanner, setPreviewBanner] = useState<StorefrontBanner | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<StorefrontBanner | null>(null)

  const { data: banners = [], isLoading } = useQuery({
    queryKey: ['storefront-banners'],
    queryFn: async () => {
      const [regularBanners, categoryVideos] = await Promise.all([
        bannerService.list(),
        categoryBannerVideoService.listAdmin().catch(() => [] as StorefrontBanner[]),
      ])
      return [...regularBanners, ...categoryVideos].sort(
        (a, b) => a.displayOrder - b.displayOrder,
      )
    },
  })

  const duplicateMutation = useMutation({
    mutationFn: (id: string) => bannerService.duplicate(id),
    onSuccess: (copy) => {
      queryClient.invalidateQueries({ queryKey: ['storefront-banners'] })
      addToast({
        variant: 'success',
        title: 'Banner duplicated',
        description: `Created draft copy "${copy.title}".`,
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (banner: StorefrontBanner) =>
      banner.source === 'category_video'
        ? categoryBannerVideoService.remove(banner.id)
        : bannerService.remove(banner.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['storefront-banners'] })
      setDeleteTarget(null)
      addToast({ variant: 'success', title: 'Banner deleted' })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: 'Failed to delete banner',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const orderMutation = useMutation({
    mutationFn: ({ id, direction }: { id: string; direction: 'up' | 'down' }) =>
      bannerService.moveOrder(id, direction),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['storefront-banners'] })
    },
  })

  const toggleMutation = useMutation({
    mutationFn: (banner: StorefrontBanner) =>
      banner.source === 'category_video'
        ? categoryBannerVideoService.toggleStatus(banner.id, !banner.enabled)
        : bannerService.update(banner.id, { enabled: !banner.enabled }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['storefront-banners'] })
      addToast({
        variant: 'info',
        title: updated.enabled ? 'Banner enabled' : 'Banner moved to draft',
      })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: 'Failed to update banner status',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const stats = useMemo(() => {
    return {
      total: banners.length,
      active: banners.filter((b) => b.status === 'active').length,
      scheduled: banners.filter((b) => b.status === 'scheduled').length,
      draft: banners.filter((b) => b.status === 'draft').length,
    }
  }, [banners])

  const filteredBanners = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    return banners.filter((b) => {
      const matchesSearch =
        !q ||
        b.title.toLowerCase().includes(q) ||
        (b.heading ?? '').toLowerCase().includes(q) ||
        (b.description ?? '').toLowerCase().includes(q)
      const matchesPlacement = placementFilter === 'all' || b.placement === placementFilter
      const matchesStatus = statusFilter === 'all' || b.status === statusFilter
      return matchesSearch && matchesPlacement && matchesStatus
    })
  }, [banners, debouncedSearch, placementFilter, statusFilter])

  const hasActiveFilters =
    Boolean(search.trim()) || placementFilter !== 'all' || statusFilter !== 'all'

  const resetFilters = () => {
    setSearch('')
    setPlacementFilter('all')
    setStatusFilter('all')
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Banner Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage homepage banners and promotional content displayed on your Wearaah storefront.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => navigate('/banners/new')}
          className="self-start sm:self-auto"
        >
          Add Banner
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Banners"
          value={String(stats.total)}
          icon={<ImageIcon className="h-5 w-5" />}
        />
        <StatCard
          title="Active Banners"
          value={String(stats.active)}
          icon={<CheckCircle2 className="h-5 w-5" />}
          iconBgClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
        />
        <StatCard
          title="Scheduled Banners"
          value={String(stats.scheduled)}
          icon={<CalendarClock className="h-5 w-5" />}
          iconBgClass="bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400"
        />
        <StatCard
          title="Draft Banners"
          value={String(stats.draft)}
          icon={<FileEdit className="h-5 w-5" />}
          iconBgClass="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
        />
      </div>

      {/* Banner List Card */}
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 lg:flex-row lg:items-center lg:justify-between">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by banner title or heading..."
            className="lg:max-w-xs"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <FilterDropdown
              value={placementFilter}
              onChange={(val) => setPlacementFilter(val as 'all' | BannerPlacement)}
              options={[
                { label: 'All Placements', value: 'all' },
                ...PLACEMENT_OPTIONS,
              ]}
            />
            <FilterDropdown
              value={statusFilter}
              onChange={(val) => setStatusFilter(val as 'all' | BannerStatus)}
              options={[
                { label: 'All Statuses', value: 'all' },
                { label: 'Active', value: 'active' },
                { label: 'Scheduled', value: 'scheduled' },
                { label: 'Draft', value: 'draft' },
                { label: 'Expired', value: 'expired' },
              ]}
            />
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Clear filters
              </Button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : filteredBanners.length === 0 ? (
          <EmptyState
            icon={<ImageIcon className="h-6 w-6" />}
            title="No banners found"
            description="Try adjusting your search or filter criteria, or create a new storefront banner."
            action={
              hasActiveFilters ? (
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Reset Filters
                </Button>
              ) : (
                <Button variant="primary" size="sm" onClick={() => navigate('/banners/new')}>
                  Add Banner
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                  <th className="px-4 py-3">Preview</th>
                  <th className="px-3 py-3">Banner Title</th>
                  <th className="px-3 py-3">Placement</th>
                  <th className="px-3 py-3 text-center">Order</th>
                  <th className="px-3 py-3">Start Date</th>
                  <th className="px-3 py-3">End Date</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredBanners.map((banner, idx) => (
                  <tr
                    key={banner.id}
                    className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setPreviewBanner(banner)}
                        className="group relative block overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                        title="Click to preview"
                      >
                        {banner.source === 'category_video' ||
                        /\.(mp4|mov|webm|m4v|ogv|ogg)(\?|#|$)/i.test(banner.desktopImage || '') ? (
                          <video
                            src={banner.desktopImage || banner.mobileImage}
                            muted
                            playsInline
                            preload="metadata"
                            className="h-14 w-28 bg-black object-cover transition duration-200 group-hover:scale-105"
                          />
                        ) : (
                          <img
                            src={banner.desktopImage || banner.mobileImage}
                            alt={banner.title}
                            className="h-14 w-28 object-cover transition duration-200 group-hover:scale-105"
                          />
                        )}
                      </button>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {banner.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {BANNER_TYPE_LABELS[banner.bannerType]}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                      {PLACEMENT_LABELS[banner.placement]}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          title="Move up"
                          aria-label={`Move ${banner.title} up`}
                          disabled={idx === 0 || orderMutation.isPending || hasActiveFilters}
                          onClick={() => orderMutation.mutate({ id: banner.id, direction: 'up' })}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-5 text-center font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                          #{banner.displayOrder}
                        </span>
                        <button
                          type="button"
                          title="Move down"
                          aria-label={`Move ${banner.title} down`}
                          disabled={
                            idx === filteredBanners.length - 1 ||
                            orderMutation.isPending ||
                            hasActiveFilters
                          }
                          onClick={() => orderMutation.mutate({ id: banner.id, direction: 'down' })}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-500">
                      {banner.startDate ? formatDate(banner.startDate) : '—'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-500">
                      {banner.endDate ? formatDate(banner.endDate) : '—'}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={banner.status} />
                        <button
                          type="button"
                          role="switch"
                          aria-checked={banner.enabled}
                          title={banner.enabled ? 'Disable banner' : 'Enable banner'}
                          onClick={() => toggleMutation.mutate(banner)}
                          className={cn(
                            'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors',
                            banner.enabled ? 'bg-brand-600' : 'bg-slate-200 dark:bg-slate-700',
                          )}
                        >
                          <span
                            className={cn(
                              'inline-block h-4 w-4 rounded-full bg-white shadow-2xs transition',
                              banner.enabled ? 'translate-x-4' : 'translate-x-0',
                            )}
                          />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          title="Preview"
                          aria-label={`Preview ${banner.title}`}
                          onClick={() => setPreviewBanner(banner)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-brand-50 hover:text-brand-700 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Edit"
                          aria-label={`Edit ${banner.title}`}
                          onClick={() =>
                            navigate(
                              banner.source === 'category_video'
                                ? `/banners/${banner.id}/edit?source=category-video`
                                : `/banners/${banner.id}/edit`,
                            )
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-brand-50 hover:text-brand-700 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        {banner.source !== 'category_video' && (
                          <button
                            type="button"
                            title="Duplicate"
                            aria-label={`Duplicate ${banner.title}`}
                            disabled={duplicateMutation.isPending}
                            onClick={() => duplicateMutation.mutate(banner.id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          title="Delete"
                          aria-label={`Delete ${banner.title}`}
                          onClick={() => setDeleteTarget(banner)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Navbar Menu Banners */}
      <NavbarMenuBannersSection />

      {/* Preview Modal */}
      <BannerPreviewModal
        banner={previewBanner}
        onClose={() => setPreviewBanner(null)}
      />

      {/* Delete Confirmation */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget)
        }}
        title="Delete Banner"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Banner"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}

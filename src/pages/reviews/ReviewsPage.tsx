import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  Award,
  Check,
  Clock,
  Eye,
  MessageSquare,
  RefreshCw,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmModal,
  DataTable,
  EmptyState,
  FilterDropdown,
  Pagination,
  SearchInput,
  StatCard,
  StatusBadge,
  type ColumnDef,
} from '@/components/common'
import { useDebounce } from '@/hooks/useDebounce'
import { ReviewDetailModal, StarRating } from '@/pages/reviews/ReviewDetailModal'
import { reviewService } from '@/services/reviewService'
import { useToastStore } from '@/store/useToastStore'
import type { ProductReview, ReviewStatus } from '@/types'
import { cn, formatDate } from '@/utils/format'

type StatusFilter = ReviewStatus | 'all'
type DateFilter = 'all' | '7d' | '30d' | '90d'
type RatingFilter = 'all' | '5' | '4' | '3' | '2' | '1'

const STATUS_TABS: Array<{ label: string; value: StatusFilter }> = [
  { label: 'All Reviews', value: 'all' },
  { label: 'Approved', value: 'approved' },
  { label: 'Pending', value: 'pending' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Reported', value: 'reported' },
]

const RATING_OPTIONS = [
  { label: 'All Ratings', value: 'all' },
  { label: '5 Stars', value: '5' },
  { label: '4 Stars', value: '4' },
  { label: '3 Stars', value: '3' },
  { label: '2 Stars', value: '2' },
  { label: '1 Star', value: '1' },
]

const DATE_OPTIONS = [
  { label: 'All Time', value: 'all' },
  { label: 'Last 7 Days', value: '7d' },
  { label: 'Last 30 Days', value: '30d' },
  { label: 'Last 90 Days', value: '90d' },
]

const PAGE_SIZE_OPTIONS = [
  { label: '5 / page', value: '5' },
  { label: '10 / page', value: '10' },
  { label: '20 / page', value: '20' },
]

export function ReviewsPage() {
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 200)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>('all')
  const [dateFilter, setDateFilter] = useState<DateFilter>('all')
  const [referenceNow, setReferenceNow] = useState(() => Date.now())
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)

  const [selectedReview, setSelectedReview] = useState<ProductReview | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ProductReview | null>(null)

  const { data: reviews = [], isLoading, isFetching, refetch } = useQuery({
    queryKey: ['product-reviews'],
    queryFn: () => reviewService.list(),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ReviewStatus }) =>
      reviewService.updateStatus(id, status),
    onSuccess: (updated) => {
      queryClient.setQueryData<ProductReview[]>(['product-reviews'], (prev) =>
        (prev ?? []).map((r) => (r.id === updated.id ? updated : r)),
      )
      setSelectedReview((prev) => (prev?.id === updated.id ? updated : prev))
      const label =
        updated.status === 'approved'
          ? 'Review approved'
          : updated.status === 'rejected'
            ? 'Review rejected'
            : 'Review updated'
      addToast({ variant: 'success', title: label })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Unable to update review.',
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => reviewService.remove(id),
    onSuccess: (_res, id) => {
      queryClient.setQueryData<ProductReview[]>(['product-reviews'], (prev) =>
        (prev ?? []).filter((r) => r.id !== id),
      )
      setDeleteTarget(null)
      setSelectedReview((prev) => (prev?.id === id ? null : prev))
      addToast({ variant: 'success', title: 'Review deleted' })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Unable to delete review.',
      })
    },
  })

  // Summary & distribution derived dynamically from all reviews
  const stats = useMemo(() => {
    const total = reviews.length
    const avg =
      total > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / total : 0
    const fiveStar = reviews.filter((r) => r.rating === 5).length
    const pending = reviews.filter((r) => r.status === 'pending').length
    const reported = reviews.filter((r) => r.status === 'reported').length
    const distribution = ([5, 4, 3, 2, 1] as const).map((star) => {
      const count = reviews.filter((r) => r.rating === star).length
      const pct = total > 0 ? Math.round((count / total) * 100) : 0
      return { star, count, pct }
    })
    return { total, avg, fiveStar, pending, reported, distribution }
  }, [reviews])

  const filteredReviews = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    const dayMs = 86_400_000
    const cutoff =
      dateFilter === '7d'
        ? referenceNow - 7 * dayMs
        : dateFilter === '30d'
          ? referenceNow - 30 * dayMs
          : dateFilter === '90d'
            ? referenceNow - 90 * dayMs
            : null

    return reviews.filter((r) => {
      const matchesSearch =
        !q ||
        r.productName.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q)
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter
      const matchesRating = ratingFilter === 'all' || r.rating === Number(ratingFilter)
      const matchesDate = cutoff === null || new Date(r.createdAt).getTime() >= cutoff
      return matchesSearch && matchesStatus && matchesRating && matchesDate
    })
  }, [reviews, debouncedSearch, statusFilter, ratingFilter, dateFilter, referenceNow])

  const totalPages = Math.max(1, Math.ceil(filteredReviews.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginatedReviews = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredReviews.slice(start, start + pageSize)
  }, [filteredReviews, safePage, pageSize])

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'all' ||
    ratingFilter !== 'all' ||
    dateFilter !== 'all'

  const resetFilters = () => {
    setSearch('')
    setStatusFilter('all')
    setRatingFilter('all')
    setDateFilter('all')
    setPage(1)
  }

  const columns: ColumnDef<ProductReview>[] = [
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          {row.customerAvatar ? (
            <img
              src={row.customerAvatar}
              alt={row.customerName}
              className="h-8 w-8 shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700"
            />
          ) : (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[11px] font-semibold text-white">
              {row.customerName
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
              {row.customerName}
            </p>
            <p className="truncate text-[11px] text-slate-400">{row.customerEmail}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'product',
      header: 'Product',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <img
            src={row.productImage}
            alt={row.productName}
            className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
          />
          <span className="max-w-[165px] truncate text-xs font-medium text-slate-800 dark:text-slate-200">
            {row.productName}
          </span>
        </div>
      ),
    },
    {
      key: 'rating',
      header: 'Rating',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <StarRating rating={row.rating} />
          <span className="text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
            {row.rating}.0
          </span>
        </div>
      ),
    },
    {
      key: 'review',
      header: 'Review',
      render: (row) => (
        <div className="max-w-[260px]">
          <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
            {row.title}
          </p>
          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{row.comment}</p>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Review Date',
      render: (row) => (
        <span className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
          {formatDate(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div
          className="inline-flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            title="View Details"
            aria-label={`View review by ${row.customerName}`}
            onClick={() => setSelectedReview(row)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-brand-50 hover:text-brand-700 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          {(row.status === 'pending' || row.status === 'reported') && (
            <button
              type="button"
              title="Approve Review"
              aria-label={`Approve review by ${row.customerName}`}
              disabled={statusMutation.isPending}
              onClick={() => statusMutation.mutate({ id: row.id, status: 'approved' })}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-emerald-600 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-500/10 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
            </button>
          )}
          {row.status !== 'rejected' && (
            <button
              type="button"
              title="Reject Review"
              aria-label={`Reject review by ${row.customerName}`}
              disabled={statusMutation.isPending}
              onClick={() => statusMutation.mutate({ id: row.id, status: 'rejected' })}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-amber-600 transition hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-500/10 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            title="Delete Review"
            aria-label={`Delete review by ${row.customerName}`}
            onClick={() => setDeleteTarget(row)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Reviews &amp; Ratings
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage customer feedback and product reviews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <FilterDropdown
            value={dateFilter}
            onChange={(val) => {
              setDateFilter(val as DateFilter)
              setReferenceNow(Date.now())
              setPage(1)
            }}
            options={DATE_OPTIONS}
          />
          <Button
            variant="outline"
            size="md"
            leftIcon={<RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} />}
            onClick={() => {
              setReferenceNow(Date.now())
              refetch()
            }}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Total Reviews"
          value={String(stats.total)}
          icon={<MessageSquare className="h-5 w-5" />}
        />
        <StatCard
          title="Average Rating"
          value={`${stats.avg.toFixed(1)} / 5`}
          icon={<Star className="h-5 w-5" />}
          iconBgClass="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
        />
        <StatCard
          title="5-Star Reviews"
          value={String(stats.fiveStar)}
          icon={<Award className="h-5 w-5" />}
          iconBgClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
        />
        <StatCard
          title="Pending Reviews"
          value={String(stats.pending)}
          icon={<Clock className="h-5 w-5" />}
          iconBgClass="bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400"
        />
        <StatCard
          title="Reported Reviews"
          value={String(stats.reported)}
          icon={<AlertTriangle className="h-5 w-5" />}
          iconBgClass="bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"
        />
      </div>

      {/* Rating Distribution */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Rating Distribution</CardTitle>
            <CardDescription>Breakdown of customer ratings across all reviews</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <StarRating rating={Math.round(stats.avg)} size="md" />
            <span className="text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
              {stats.avg.toFixed(1)} average ({stats.total} reviews)
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {stats.distribution.map((row) => (
            <div key={row.star} className="flex items-center gap-3 text-xs">
              <div className="flex w-16 shrink-0 items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                <span>{row.star}</span>
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span className="text-slate-400">{row.star === 1 ? 'Star' : 'Stars'}</span>
              </div>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-brand-600 transition-all duration-500"
                  style={{ width: `${row.pct}%` }}
                />
              </div>
              <div className="flex w-20 shrink-0 items-center justify-end gap-1.5 tabular-nums">
                <span className="font-semibold text-slate-800 dark:text-slate-200">{row.pct}%</span>
                <span className="text-slate-400">({row.count})</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Reviews Table Card */}
      <Card>
        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 px-5 pt-4 pb-3 dark:border-slate-800">
          {STATUS_TABS.map((tab) => {
            const count =
              tab.value === 'all'
                ? reviews.length
                : reviews.filter((r) => r.status === tab.value).length
            const isActive = statusFilter === tab.value
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value)
                  setPage(1)
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer',
                  isActive
                    ? 'bg-brand-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800',
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
                  )}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {/* Search & Rating Filter */}
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val)
              setPage(1)
            }}
            placeholder="Search by product, customer, or review..."
            className="sm:max-w-xs"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <FilterDropdown
              label="Rating"
              value={ratingFilter}
              onChange={(val) => {
                setRatingFilter(val as RatingFilter)
                setPage(1)
              }}
              options={RATING_OPTIONS}
            />
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Clear filters
              </Button>
            )}
          </div>
        </div>

        {!isLoading && filteredReviews.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="h-6 w-6" />}
            title="No reviews match your filters"
            description="Try adjusting your search query, rating filter, or date range."
            action={
              hasActiveFilters ? (
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Reset Filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <DataTable
              columns={columns}
              data={paginatedReviews}
              keyExtractor={(row) => row.id}
              isLoading={isLoading}
              onRowClick={(row) => setSelectedReview(row)}
            />

            {/* Pagination + Items per page */}
            <div className="flex flex-col gap-2 border-t border-slate-100 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 px-5 pt-3 sm:py-0">
                <FilterDropdown
                  label="Rows"
                  value={String(pageSize)}
                  onChange={(val) => {
                    setPageSize(Number(val))
                    setPage(1)
                  }}
                  options={PAGE_SIZE_OPTIONS}
                />
              </div>
              <div className="flex-1 [&>div]:border-t-0">
                <Pagination
                  page={safePage}
                  totalPages={totalPages}
                  total={filteredReviews.length}
                  pageSize={pageSize}
                  onPageChange={setPage}
                />
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Review Details Modal */}
      <ReviewDetailModal
        review={selectedReview}
        onClose={() => setSelectedReview(null)}
        isMutating={statusMutation.isPending || deleteMutation.isPending}
        onApprove={(rev) => statusMutation.mutate({ id: rev.id, status: 'approved' })}
        onReject={(rev) => statusMutation.mutate({ id: rev.id, status: 'rejected' })}
        onDelete={(rev) => setDeleteTarget(rev)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id)
        }}
        title="Delete Review"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete the review by ${deleteTarget.customerName} for "${deleteTarget.productName}"?`
            : ''
        }
        confirmLabel="Delete Review"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}

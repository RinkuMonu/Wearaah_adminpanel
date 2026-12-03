import { AlertTriangle, BadgeCheck, Check, Star, Trash2, X } from 'lucide-react'
import { Button, Modal, StatusBadge } from '@/components/common'
import type { ProductReview } from '@/types'
import { cn, formatDateTime } from '@/utils/format'

export function StarRating({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const iconClass = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5'
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(
            iconClass,
            star <= rating
              ? 'fill-amber-400 text-amber-400'
              : 'fill-slate-100 text-slate-300 dark:fill-slate-800 dark:text-slate-700',
          )}
        />
      ))}
    </div>
  )
}

export interface ReviewDetailModalProps {
  review: ProductReview | null
  onClose: () => void
  onApprove: (review: ProductReview) => void
  onReject: (review: ProductReview) => void
  onDelete: (review: ProductReview) => void
  isMutating?: boolean
}

export function ReviewDetailModal({
  review,
  onClose,
  onApprove,
  onReject,
  onDelete,
  isMutating = false,
}: ReviewDetailModalProps) {
  return (
    <Modal
      open={Boolean(review)}
      onClose={onClose}
      title="Review Details"
      description={review ? `Submitted on ${formatDateTime(review.createdAt)}` : undefined}
      size="lg"
      footer={
        review ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              disabled={isMutating}
              onClick={() => onDelete(review)}
            >
              Delete Review
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              {review.status !== 'rejected' && (
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<X className="h-3.5 w-3.5" />}
                  disabled={isMutating}
                  onClick={() => onReject(review)}
                >
                  Reject Review
                </Button>
              )}
              {review.status !== 'approved' && (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Check className="h-3.5 w-3.5" />}
                  isLoading={isMutating}
                  onClick={() => onApprove(review)}
                >
                  Approve Review
                </Button>
              )}
            </div>
          </div>
        ) : null
      }
    >
      {review && (
        <div className="space-y-5">
          {/* Customer & Status Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center gap-3">
              {review.customerAvatar ? (
                <img
                  src={review.customerAvatar}
                  alt={review.customerName}
                  className="h-11 w-11 rounded-full border border-slate-200 object-cover dark:border-slate-700"
                />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white">
                  {review.customerName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {review.customerName}
                  </p>
                  {review.verifiedPurchase && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                      <BadgeCheck className="h-3 w-3" />
                      Verified Buyer
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{review.customerEmail}</p>
              </div>
            </div>
            <StatusBadge status={review.status} />
          </div>

          {/* Product Info */}
          <div className="flex items-center gap-3.5 rounded-xl border border-slate-100 p-3 dark:border-slate-800">
            <img
              src={review.productImage}
              alt={review.productName}
              className="h-14 w-14 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Reviewed Product
              </p>
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                {review.productName}
              </p>
              <div className="mt-1 flex items-center gap-2">
                <StarRating rating={review.rating} size="md" />
                <span className="text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                  {review.rating}.0 / 5.0
                </span>
              </div>
            </div>
          </div>

          {/* Report Reason Alert */}
          {review.status === 'reported' && review.reportReason && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="font-semibold">Reported Reason</p>
                <p className="mt-0.5">{review.reportReason}</p>
              </div>
            </div>
          )}

          {/* Full Review Content */}
          <div className="space-y-1.5">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {review.title}
            </h4>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {review.comment}
            </p>
          </div>

          {/* Customer-Uploaded Photos */}
          {review.photos && review.photos.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Customer Photos ({review.photos.length})
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {review.photos.map((photo, idx) => (
                  <a
                    key={idx}
                    href={photo}
                    target="_blank"
                    rel="noreferrer"
                    className="group overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800"
                  >
                    <img
                      src={photo}
                      alt={`Customer upload ${idx + 1}`}
                      className="h-24 w-full object-cover transition duration-200 group-hover:scale-105"
                    />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

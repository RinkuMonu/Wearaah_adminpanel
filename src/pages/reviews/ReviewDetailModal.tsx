import { BadgeCheck, Star, Trash2 } from 'lucide-react'
import { Button, Modal } from '@/components/common'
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
  onDelete: (review: ProductReview) => void
  isMutating?: boolean
}

export function ReviewDetailModal({
  review,
  onClose,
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
          <div className="flex w-full items-center justify-between gap-2">
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              disabled={isMutating}
              onClick={() => onDelete(review)}
            >
              Delete Review
            </Button>
            <Button variant="outline" size="sm" onClick={onClose} disabled={isMutating}>
              Close
            </Button>
          </div>
        ) : null
      }
    >
      {review && (
        <div className="space-y-5">
          {/* Customer Profile */}
          <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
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

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Check,
  Edit3,
  Package,
  RefreshCw,
  ShieldCheck,
  Star,
  Trash2,
  Truck,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  Skeleton,
  StatusBadge,
} from '@/components/common'
import { productService } from '@/services/productService'
import { useToastStore } from '@/store/useToastStore'
import type { ProductStatus } from '@/types'
import { formatCurrency, formatDate } from '@/utils/format'

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)

  const [selectedColorId, setSelectedColorId] = useState<string | null>(null)
  const [activeImageIdx, setActiveImageIdx] = useState(0)
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', id],
    queryFn: () => productService.getById(id ?? ''),
    enabled: Boolean(id),
  })

  useEffect(() => {
    if (product?.colorVariants && product.colorVariants.length > 0) {
      const def =
        product.colorVariants.find((c) => c.isDefault) ?? product.colorVariants[0]
      setSelectedColorId(def.id)
      setActiveImageIdx(0)
    } else {
      setSelectedColorId(null)
      setActiveImageIdx(0)
    }
    setSelectedVariantIdx(0)
  }, [product])

  const statusMutation = useMutation({
    mutationFn: (nextStatus: ProductStatus) => productService.updateStatus(id ?? '', nextStatus),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['product', id] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      addToast({ variant: 'success', title: 'Product status updated' })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to update status',
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => productService.remove(id ?? ''),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      addToast({ variant: 'success', title: 'Product deleted' })
      navigate('/products')
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to delete product',
      })
    },
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-56" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <Skeleton className="h-[460px] rounded-2xl lg:col-span-6" />
          <Skeleton className="h-[460px] rounded-2xl lg:col-span-6" />
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <Card>
        <EmptyState
          title="Product not found"
          description="The requested product could not be located."
          action={<Button onClick={() => navigate('/products')}>Back to Products</Button>}
        />
      </Card>
    )
  }

  const colorVariants = product.colorVariants ?? []
  const activeColor =
    colorVariants.find((c) => c.id === selectedColorId) ??
    colorVariants.find((c) => c.isDefault) ??
    colorVariants[0]
  const activeGallery =
    activeColor && activeColor.images.length > 0
      ? activeColor.images.map((i) => i.url)
      : product.images
  const mainImage = activeGallery[activeImageIdx] ?? activeGallery[0]

  const activeVariant = product.variants[selectedVariantIdx]
  const sellingPrice = activeVariant?.price || product.price || 0
  const mrpPrice = product.compareAtPrice && product.compareAtPrice > sellingPrice
    ? product.compareAtPrice
    : 0
  const discountPercent =
    mrpPrice > sellingPrice ? Math.round(((mrpPrice - sellingPrice) / mrpPrice) * 100) : 0

  return (
    <div className="space-y-6">
      {/* Admin Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate('/products')}
          >
            Back to Products
          </Button>
          <span className="text-xs text-slate-400">
            Storefront Product Preview
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={product.status}
            disabled={statusMutation.isPending}
            onChange={(e) => statusMutation.mutate(e.target.value as ProductStatus)}
            aria-label="Product status"
            className="h-9 cursor-pointer rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-brand-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
          <Button
            variant="primary"
            leftIcon={<Edit3 className="h-4 w-4" />}
            onClick={() => navigate(`/products/${product.id}/edit`)}
          >
            Edit Product
          </Button>
          <Button
            variant="danger"
            leftIcon={<Trash2 className="h-4 w-4" />}
            onClick={() => setDeleteOpen(true)}
          >
            Delete
          </Button>
        </div>
      </div>

      {/* Website-style Product Detail Layout (no header/footer) */}
      <Card className="overflow-hidden border-slate-200/80 p-5 sm:p-8 dark:border-slate-800">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left: Gallery (Thumbnails + Main Image) */}
          <div className="flex flex-col-reverse gap-4 sm:flex-row lg:col-span-6">
            {activeGallery.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto sm:w-20 sm:shrink-0 sm:flex-col">
                {activeGallery.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`h-20 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition sm:h-24 sm:w-20 cursor-pointer ${
                      idx === activeImageIdx
                        ? 'border-slate-900 ring-2 ring-slate-900/15 dark:border-white dark:ring-white/20'
                        : 'border-slate-200 opacity-70 hover:opacity-100 dark:border-slate-800'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${product.name} thumbnail ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="relative flex-1 overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
              {discountPercent > 0 && (
                <span className="absolute left-3 top-3 z-10 rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white shadow-xs">
                  {discountPercent}% OFF
                </span>
              )}
              {mainImage ? (
                <img
                  src={mainImage}
                  alt={`${product.name} - ${activeColor?.colorName ?? 'Primary'}`}
                  className="aspect-[4/5] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[4/5] items-center justify-center text-xs text-slate-400">
                  No product image uploaded
                </div>
              )}
            </div>
          </div>

          {/* Right: Product Info (Website Clone Style) */}
          <div className="flex flex-col justify-between space-y-6 lg:col-span-6">
            <div className="space-y-5">
              {/* Brand, Category & Status */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {product.brandName || 'Wearaah'}
                  </span>
                  <span>•</span>
                  <span>{product.categoryName}</span>
                </div>
                <StatusBadge status={product.status} />
              </div>

              {/* Title & SKU */}
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
                  {product.name}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono">SKU: {activeVariant?.sku || product.sku}</span>
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {product.rating > 0 ? product.rating.toFixed(1) : 'New'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Package className="h-3.5 w-3.5" />
                    {product.stock} in stock
                  </span>
                </div>
              </div>

              {/* Price Block */}
              <div className="border-y border-slate-100 py-4 dark:border-slate-800">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
                    {formatCurrency(sellingPrice)}
                  </span>
                  {mrpPrice > sellingPrice && (
                    <>
                      <span className="text-base text-slate-400 line-through tabular-nums">
                        {formatCurrency(mrpPrice)}
                      </span>
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                        Save {discountPercent}%
                      </span>
                    </>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Inclusive of all taxes • Updated {formatDate(product.updatedAt)}
                </p>
              </div>

              {/* Color Swatches */}
              {colorVariants.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Color:{' '}
                      <span className="text-slate-900 dark:text-slate-100">
                        {activeColor?.colorName}
                      </span>
                    </span>
                    <span className="font-mono text-slate-400">
                      {activeColor?.colorCode} ({activeGallery.length} images)
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {colorVariants.map((cv) => {
                      const selected = cv.id === activeColor?.id
                      return (
                        <button
                          key={cv.id}
                          type="button"
                          onClick={() => {
                            setSelectedColorId(cv.id)
                            setActiveImageIdx(0)
                          }}
                          title={`${cv.colorName} (${cv.colorCode})`}
                          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                            selected
                              ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                          }`}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-slate-300 dark:border-slate-600"
                            style={{ backgroundColor: cv.colorCode }}
                          />
                          <span>{cv.colorName}</span>
                          {selected && <Check className="h-3 w-3" />}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Variants / Sizes */}
              {product.variants.length > 0 && (
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Available Variants
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((v, idx) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariantIdx(idx)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                          idx === selectedVariantIdx
                            ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'
                            : 'border-slate-200 text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {v.name} ({v.stock})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Homepage Placement Badges */}
              <div className="flex flex-wrap gap-2">
                {product.isNewArrival && (
                  <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                    New Arrival
                  </span>
                )}
                {product.isTopRated && (
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                    Top Products
                  </span>
                )}
                {product.isTrending && (
                  <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                    Trending
                  </span>
                )}
                {product.isBestSelling && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    Best Selling
                  </span>
                )}
                {product.isTopCategory && (
                  <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-medium text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                    Top Categories
                  </span>
                )}
                {product.isFiftyPercentDiscount && (
                  <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                    50% Off
                  </span>
                )}
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Product Details
                </h4>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {product.description || 'No description provided.'}
                </p>
              </div>
            </div>

            {/* Storefront Trust Strip */}
            <div className="grid grid-cols-3 gap-3 border-t border-slate-100 pt-5 text-center text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <div className="flex flex-col items-center gap-1">
                <Truck className="h-4 w-4 text-slate-700 dark:text-slate-300" />
                <span>Free Delivery</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <RefreshCw className="h-4 w-4 text-slate-700 dark:text-slate-300" />
                <span>7-Day Returns</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <ShieldCheck className="h-4 w-4 text-slate-700 dark:text-slate-300" />
                <span>100% Authentic</span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <ConfirmModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
        isLoading={deleteMutation.isPending}
        title="Delete product"
        message={`Are you sure you want to delete "${product.name}"? This action cannot be undone.`}
        confirmLabel="Delete Product"
      />
    </div>
  )
}

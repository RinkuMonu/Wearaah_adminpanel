import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Play, Plus, Trash2, Upload, Video } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Card,
  ConfirmModal,
  DataTable,
  FilterDropdown,
  Modal,
  Pagination,
  SearchInput,
  StatusBadge,
  type ColumnDef,
} from '@/components/common'
import { useDebounce } from '@/hooks/useDebounce'
import { productService } from '@/services/productService'
import { useToastStore } from '@/store/useToastStore'
import type { Product } from '@/types'
import { formatDate } from '@/utils/format'

type VideoFilter = 'all' | 'with_video' | 'without_video'

export function ProductVideosPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 250)
  const [videoFilter, setVideoFilter] = useState<VideoFilter>('with_video')
  const [page, setPage] = useState(1)
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null)

  const pageSize = 8

  const { data, isLoading } = useQuery({
    queryKey: ['products', 'videos-list', debouncedSearch],
    queryFn: () =>
      productService.list({
        search: debouncedSearch,
        page: 1,
        pageSize: 200,
      }),
  })

  const deleteMutation = useMutation({
    mutationFn: (productId: string) => productService.deleteProductVideo(productId),
    onSuccess: (_data, productId) => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['product-video', productId] })
      addToast({ variant: 'success', title: 'Product video deleted' })
      setDeleteTarget(null)
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to delete product video',
      })
    },
  })

  const filteredItems = useMemo(() => {
    const all = data?.items ?? []
    if (videoFilter === 'with_video') {
      return all.filter((p) => Boolean(p.productVideo?.url))
    }
    if (videoFilter === 'without_video') {
      return all.filter((p) => !p.productVideo?.url)
    }
    return all
  }, [data?.items, videoFilter])

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pagedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredItems.slice(start, start + pageSize)
  }, [filteredItems, safePage])

  const columns: ColumnDef<Product>[] = [
    {
      key: 'product',
      header: 'Product',
      render: (row) => (
        <div className="flex items-center gap-3">
          <img
            src={
              row.images[0] ||
              'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" fill="%23f1f5f9"/><text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="%2394a3b8" font-family="sans-serif" font-size="11">No Img</text></svg>'
            }
            alt={row.name}
            onError={(e) => {
              const img = e.currentTarget
              img.onerror = null
              img.src =
                'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" fill="%23f1f5f9"/><text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="%2394a3b8" font-family="sans-serif" font-size="11">No Img</text></svg>'
            }}
            className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-800"
          />
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900 dark:text-slate-100">{row.name}</p>
            <p className="font-mono text-[11px] text-slate-400">{row.sku}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">{row.categoryName}</span>
      ),
    },
    {
      key: 'video',
      header: 'Product Video',
      render: (row) =>
        row.productVideo?.url ? (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPreviewProduct(row)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 transition hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/15 dark:text-brand-300 cursor-pointer"
            >
              <Play className="h-3 w-3 fill-current" />
              Preview
            </button>
            <span className="max-w-[160px] truncate text-xs text-slate-500 dark:text-slate-400">
              {row.productVideo.originalName || 'Video uploaded'}
            </span>
          </div>
        ) : (
          <StatusBadge status="draft" label="No Video" />
        ),
    },
    {
      key: 'uploadedAt',
      header: 'Uploaded',
      render: (row) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {row.productVideo?.uploadedAt ? formatDate(row.productVideo.uploadedAt) : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div
          className="flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            title={row.productVideo?.url ? 'Replace Video' : 'Upload Video'}
            aria-label={row.productVideo?.url ? 'Replace Video' : 'Upload Video'}
            onClick={() => navigate(`/products/video-upload?productId=${row.id}`)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10 cursor-pointer"
          >
            <Upload className="h-4 w-4" />
          </button>
          {row.productVideo?.url && (
            <button
              type="button"
              title="Delete Video"
              aria-label="Delete Video"
              onClick={() => setDeleteTarget(row)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white px-5 py-4 shadow-2xs dark:border-slate-800/90 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Product Videos
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage product showcase videos, preview playback, or upload new videos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate('/products')}
          >
            Products
          </Button>
          <Button
            variant="primary"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => navigate('/products/video-upload')}
          >
            Upload Video
          </Button>
        </div>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val)
              setPage(1)
            }}
            placeholder="Search by product name, SKU, or category..."
            className="sm:w-72"
          />

          <FilterDropdown
            value={videoFilter}
            onChange={(val) => {
              setVideoFilter(val as VideoFilter)
              setPage(1)
            }}
            options={[
              { label: 'With Video', value: 'with_video' },
              { label: 'All Products', value: 'all' },
              { label: 'Without Video', value: 'without_video' },
            ]}
          />
        </div>

        <DataTable
          columns={columns}
          data={pagedItems}
          isLoading={isLoading}
          keyExtractor={(r) => r.id}
          emptyTitle="No product videos uploaded yet"
          emptyDescription="Click Upload Video to assign a video to 1 or 2 products."
        />

        {filteredItems.length > 0 && (
          <Pagination
            page={safePage}
            totalPages={totalPages}
            total={filteredItems.length}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        )}
      </Card>

      <Modal
        open={Boolean(previewProduct?.productVideo?.url)}
        onClose={() => setPreviewProduct(null)}
        title={previewProduct?.name || 'Product Video'}
        description={previewProduct?.productVideo?.originalName || 'Video preview'}
        size="lg"
      >
        {previewProduct?.productVideo?.url && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-black dark:border-slate-800">
              <video
                src={previewProduct.productVideo.url}
                controls
                autoPlay
                className="max-h-[420px] w-full object-contain"
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Video className="h-4 w-4" />
                <span>{previewProduct.sku}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Upload className="h-3.5 w-3.5" />}
                onClick={() => {
                  const id = previewProduct.id
                  setPreviewProduct(null)
                  navigate(`/products/video-upload?productId=${id}`)
                }}
              >
                Replace Video
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        isLoading={deleteMutation.isPending}
        title="Delete product video?"
        message={`Remove the uploaded video from "${deleteTarget?.name}"?`}
        confirmLabel="Delete Video"
      />
    </div>
  )
}

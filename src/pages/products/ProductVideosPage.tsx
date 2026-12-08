
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Play,
  Plus,
  Trash2,
  Upload,
  Video,
} from 'lucide-react'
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
import {
  productVideoService,
  type ProductVideo,
} from '@/services/productVideoService'
import { useToastStore } from '@/store/useToastStore'
import type { Product } from '@/types'
import { formatDate } from '@/utils/format'

type VideoFilter = 'all' | 'with_video' | 'without_video'

type ProductWithVideo = Omit<Product, 'productVideo'> & {
  productVideo: ProductVideo | null
}

export function ProductVideosPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 250)

  const [videoFilter, setVideoFilter] =
    useState<VideoFilter>('with_video')

  const [page, setPage] = useState(1)

  const [previewProduct, setPreviewProduct] =
    useState<ProductWithVideo | null>(null)

  const [deleteTarget, setDeleteTarget] =
    useState<ProductWithVideo | null>(null)

  const pageSize = 8

  // Fetch products
  const {
    data,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['products', 'videos-list', debouncedSearch],
    queryFn: () =>
      productService.list({
        search: debouncedSearch,
        page: 1,
        pageSize: 200,
      }),
  })

  // Fetch all uploaded product videos
  const {
    data: videosData,
    isLoading: isLoadingVideos,
    isError: isVideosError,
    error: videosError,
  } = useQuery({
    queryKey: ['all-product-videos'],
    queryFn: () => productVideoService.getAll(),
  })

  const allProducts = data?.items ?? []

  // Create video map using product ID
  const videoMap = useMemo(() => {
    const map = new Map<string, ProductVideo>()

      ; (videosData?.videos ?? []).forEach((item) => {
        if (item._id && item.productVideo) {
          map.set(String(item._id), item.productVideo)
        }
      })

    return map
  }, [videosData?.videos])

  // Attach videos to products
  const productsWithVideos: ProductWithVideo[] = useMemo(() => {
    return allProducts.map((product) => ({
      ...product,
      productVideo: videoMap.get(String(product.id)) ?? null,
    }))
  }, [allProducts, videoMap])

  // Delete video
  const deleteMutation = useMutation({
    mutationFn: (productId: string) =>
      productVideoService.remove(productId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['all-product-videos'],
      })

      queryClient.invalidateQueries({
        queryKey: ['products'],
      })

      addToast({
        variant: 'success',
        title: 'Product video deleted',
      })

      setDeleteTarget(null)
      setPreviewProduct(null)
    },

    onError: (err) => {
      addToast({
        variant: 'error',
        title:
          err instanceof Error
            ? err.message
            : 'Failed to delete product video',
      })
    },
  })

  // Filter products
  const filteredItems = useMemo(() => {
    if (videoFilter === 'with_video') {
      return productsWithVideos.filter(
        (product) => Boolean(product.productVideo?.url),
      )
    }

    if (videoFilter === 'without_video') {
      return productsWithVideos.filter(
        (product) => !product.productVideo?.url,
      )
    }

    return productsWithVideos
  }, [productsWithVideos, videoFilter])

  // Pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filteredItems.length / pageSize),
  )

  const safePage = Math.min(page, totalPages)

  const pagedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize

    return filteredItems.slice(start, start + pageSize)
  }, [filteredItems, safePage])

  // Table columns
  const columns: ColumnDef<ProductWithVideo>[] = [
    {
      key: 'product',
      header: 'Product',
      render: (row) => (
        <div className="flex items-center gap-3">
          <img
            src={
              row.images[0] ||
              'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="%23f1f5f9"/></svg>'
            }
            alt={row.name}
            className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-800"
          />

          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900 dark:text-slate-100">
              {row.name}
            </p>

            <p className="font-mono text-[11px] text-slate-400">
              {row.sku}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">
          {row.categoryName}
        </span>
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/15 dark:text-brand-300"
            >
              <Play className="h-3 w-3 fill-current" />
              Preview
            </button>

            <span className="max-w-[160px] truncate text-xs text-slate-500">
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
        <span className="text-xs text-slate-500">
          {row.productVideo?.uploadedAt
            ? formatDate(row.productVideo.uploadedAt)
            : '—'}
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
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            title={
              row.productVideo?.url
                ? 'Replace Video'
                : 'Upload Video'
            }
            onClick={() =>
              navigate(
                `/products/video-upload?productId=${row.id}`,
              )
            }
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10"
          >
            <Upload className="h-4 w-4" />
          </button>

          {row.productVideo?.url && (
            <button
              type="button"
              title="Delete Video"
              onClick={() => setDeleteTarget(row)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      ),
    },
  ]

  const hasError = isError || isVideosError

  const errorMessage =
    error instanceof Error
      ? error.message
      : videosError instanceof Error
        ? videosError.message
        : 'Please try again.'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white px-5 py-4 shadow-2xs dark:border-slate-800/90 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Product Videos
          </h1>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage, preview and upload product videos.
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
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder="Search by product name, SKU, or category..."
            className="sm:w-72"
          />

          <FilterDropdown
            value={videoFilter}
            onChange={(value) => {
              setVideoFilter(value as VideoFilter)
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
          isLoading={isLoading || isLoadingVideos}
          keyExtractor={(row) => row.id}
          emptyTitle={
            hasError
              ? 'Unable to load products'
              : 'No product videos found'
          }
          emptyDescription={
            hasError
              ? errorMessage
              : 'Upload a video to a product to see it here.'
          }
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

      {/* Video Preview */}
      <Modal
        open={Boolean(previewProduct?.productVideo?.url)}
        onClose={() => setPreviewProduct(null)}
        title={previewProduct?.name || 'Product Video'}
        description={
          previewProduct?.productVideo?.originalName ||
          'Video preview'
        }
        size="lg"
      >
        {previewProduct?.productVideo?.url && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-black dark:border-slate-800">
              <video
                key={previewProduct.productVideo.url}
                src={previewProduct.productVideo.url}
                controls
                autoPlay
                playsInline
                className="max-h-[420px] w-full object-contain"
              >
                Your browser does not support video playback.
              </video>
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

                  navigate(
                    `/products/video-upload?productId=${id}`,
                  )
                }}
              >
                Replace Video
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteMutation.mutate(deleteTarget.id)
          }
        }}
        isLoading={deleteMutation.isPending}
        title="Delete product video?"
        message={`Remove the uploaded video from "${deleteTarget?.name}"?`}
        confirmLabel="Delete Video"
      />
    </div>
  )
}

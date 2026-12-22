import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Check,
  CloudUpload,
  FileVideo,
  Search,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Card, CardContent } from '@/components/common'
import { productService } from '@/services/productService'
import { useToastStore } from '@/store/useToastStore'

const MAX_SELECTED_PRODUCTS = 2

export function ProductVideoUploadPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const initialProductId = searchParams.get('productId')
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [selectedProductIds, setSelectedProductIds] = useState<string[]>(() =>
    initialProductId ? [initialProductId] : [],
  )
  const [productSearch, setProductSearch] = useState('')
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [fileError, setFileError] = useState('')
  const [dragActive, setDragActive] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const bannerFileInputRef = useRef<HTMLInputElement>(null)
  const [bannerVideoFile, setBannerVideoFile] = useState<File | null>(null)
  const [bannerFileError, setBannerFileError] = useState('')
  const [bannerDragActive, setBannerDragActive] = useState(false)
  const [bannerUploadedVideoUrl, setBannerUploadedVideoUrl] = useState('')
  const [bannerUploadedVideoName, setBannerUploadedVideoName] = useState('')

  // Load products
  const {
    data: productsData,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['products', 'video-upload'],
    queryFn: () => productService.list({ page: 1, pageSize: 200 }),
  })

  const allProducts = productsData?.items ?? []

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase()
    if (!q) return allProducts
    return allProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q),
    )
  }, [allProducts, productSearch])

  const selectedProducts = useMemo(
    () => allProducts.filter((p) => selectedProductIds.includes(p.id)),
    [allProducts, selectedProductIds],
  )

  // Fetch existing uploaded video for each selected product
  const videoQueries = useQueries({
    queries: selectedProducts.map((product) => ({
      queryKey: ['product-video', product.id],
      queryFn: () => productService.getProductVideo(product.id),
      enabled: Boolean(product.id),
    })),
  })

  const toggleProduct = (id: string) => {
    setSelectedProductIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id)
      }
      if (prev.length >= MAX_SELECTED_PRODUCTS) {
        addToast({
          variant: 'warning',
          title: 'Maximum 2 products allowed',
          description: 'You can select 1 or 2 products at a time.',
        })
        return prev
      }
      return [...prev, id]
    })
  }

  const addVideos = (files: File[]) => {
    if (!files.length) return
    const allowedExtension = /\.(mp4|mov|webm|m4v|ogv|ogg)$/i
    const invalidFile = files.some(
      (file) => !file.type.startsWith('video/') && !allowedExtension.test(file.name),
    )
    if (invalidFile) {
      setFileError('Please select valid video files (MP4, MOV, WEBM, M4V, OGG).')
      return
    }
    setFileError('')
    setSelectedFiles([files[0]])
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    addVideos(files)
  }

  const removeSelectedVideo = (index: number) => {
    setSelectedFiles((current) => current.filter((_, i) => i !== index))
  }

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (selectedProductIds.length === 0) {
        throw new Error('Select at least one product first.')
      }
      if (selectedFiles.length === 0) {
        throw new Error('Select a video file to upload.')
      }
      const primaryVideo = selectedFiles[0]
      const total = selectedProductIds.length
      for (let i = 0; i < total; i++) {
        const pid = selectedProductIds[i]
        await productService.uploadProductVideo(pid, primaryVideo, (pct) => {
          const overall = Math.round(((i + pct / 100) / total) * 100)
          setUploadProgress(overall)
        })
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['all-product-videos'] })
      for (const pid of selectedProductIds) {
        queryClient.invalidateQueries({ queryKey: ['product-video', pid] })
      }
      addToast({
        variant: 'success',
        title: `Video uploaded for ${selectedProductIds.length} ${
          selectedProductIds.length === 1 ? 'product' : 'products'
        }`,
      })
      setSelectedProductIds([])
      setProductSearch('')
      setSelectedFiles([])
      setFileError('')
      setUploadProgress(null)
      navigate('/products/videos')
    },
    onError: (err) => {
      setUploadProgress(null)
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to upload video',
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (productId: string) => productService.deleteProductVideo(productId),
    onSuccess: (_data, productId) => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['all-product-videos'] })
      queryClient.invalidateQueries({ queryKey: ['product-video', productId] })
      addToast({ variant: 'success', title: 'Product video removed' })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to remove video',
      })
    },
  })

  const addBannerVideo = (files: File[]) => {
    if (!files.length) return
    const allowedExtension = /\.(mp4|mov|webm|m4v|ogv|ogg)$/i
    const invalidFile = files.some(
      (file) => !file.type.startsWith('video/') && !allowedExtension.test(file.name),
    )
    if (invalidFile) {
      setBannerFileError('Please select a valid video file (MP4, MOV, WEBM, M4V, OGG).')
      return
    }
    setBannerFileError('')
    setBannerVideoFile(files[0])
  }

  const handleBannerFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    addBannerVideo(Array.from(event.target.files ?? []))
    event.target.value = ''
  }

  const showUploadedBannerVideo = () => {
    if (!bannerVideoFile) {
      setBannerFileError('Please select a banner video first.')
      return
    }
    if (bannerUploadedVideoUrl) {
      URL.revokeObjectURL(bannerUploadedVideoUrl)
    }
    setBannerUploadedVideoUrl(URL.createObjectURL(bannerVideoFile))
    setBannerUploadedVideoName(bannerVideoFile.name)
    setBannerFileError('')
    addToast({
      variant: 'success',
      title: 'Banner video added',
      description: 'The selected video is shown in the preview below.',
    })
  }

  const uploadedCount = videoQueries.filter((q) => Boolean(q.data?.url)).length

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      {/* PAGE HEADER */}
      <div className="space-y-3">
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => navigate('/products')}
        >
          Back to Products
        </Button>

        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Product Video Management
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Select 1 or 2 products to upload and manage their videos.
          </p>
        </div>
      </div>

      {/* PRODUCT MULTI-SELECTION */}
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Select Product(s) <span className="text-rose-500">*</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose 1 or up to 2 products ({selectedProductIds.length}/{MAX_SELECTED_PRODUCTS} selected).
              </p>
            </div>
            <div className="flex items-center gap-2">
              {selectedProductIds.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedProductIds([])}
                >
                  Clear ({selectedProductIds.length})
                </Button>
              )}
            </div>
          </div>

          {/* Selected chips */}
          {selectedProducts.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedProducts.map((product) => (
                <span
                  key={product.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/15 dark:text-brand-300"
                >
                  <span className="max-w-[200px] truncate">{product.name}</span>
                  <button
                    type="button"
                    onClick={() => toggleProduct(product.id)}
                    className="rounded-full p-0.5 hover:bg-brand-200/60 dark:hover:bg-brand-500/30 cursor-pointer"
                    aria-label={`Remove ${product.name}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Search box */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Search products by name, SKU, or category..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {isError ? (
            <p className="text-sm text-rose-500">
              {error instanceof Error ? error.message : 'Unable to load products.'}
            </p>
          ) : isLoading ? (
            <p className="py-4 text-center text-xs text-slate-500">Loading products...</p>
          ) : filteredProducts.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">No matching products found.</p>
          ) : (
            <div className="grid max-h-64 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {filteredProducts.map((product) => {
                const isSelected = selectedProductIds.includes(product.id)
                const isLimitReached =
                  !isSelected && selectedProductIds.length >= MAX_SELECTED_PRODUCTS
                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={isLimitReached}
                    onClick={() => toggleProduct(product.id)}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 text-left transition ${
                      isSelected
                        ? 'cursor-pointer border-brand-500 bg-brand-50/70 ring-1 ring-brand-500/30 dark:border-brand-400 dark:bg-brand-500/10'
                        : isLimitReached
                          ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-50 dark:border-slate-800 dark:bg-slate-900/50'
                          : 'cursor-pointer border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {product.images[0] ? (
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                        />
                      ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[10px] font-semibold text-slate-500 dark:bg-slate-800">
                          {product.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {product.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {product.sku} · {product.categoryName}
                        </p>
                      </div>
                    </div>
                    <div
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                        isSelected
                          ? 'border-brand-600 bg-brand-600 text-white dark:border-brand-500 dark:bg-brand-500'
                          : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-950'
                      }`}
                    >
                      {isSelected && <Check className="h-3.5 w-3.5" />}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* SINGLE UNIFIED VIDEO UPLOAD & PREVIEW SECTION */}
      <Card>
        <CardContent className="space-y-5 p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                <CloudUpload className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Product Video
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Upload MP4, MOV, WEBM, M4V, or OGG video for selected products ({selectedProducts.length} selected).
                </p>
              </div>
            </div>
            {uploadedCount > 0 && (
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                {uploadedCount} Active
              </span>
            )}
          </div>

          {(() => {
            const firstUploaded = selectedProducts
              .map((product, idx) => ({ product, video: videoQueries[idx]?.data }))
              .find((item) => Boolean(item.video?.url))

            if (!firstUploaded?.video?.url || selectedFiles.length > 0) return null

            return (
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
                  <div className="flex items-center gap-2 min-w-0">
                    <Video className="h-4 w-4 shrink-0 text-brand-600" />
                    <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                      Current video: {firstUploaded.video.originalName || firstUploaded.product.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={deleteMutation.isPending}
                    onClick={() => {
                      for (const p of selectedProducts) {
                        deleteMutation.mutate(p.id)
                      }
                    }}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 cursor-pointer"
                    title="Remove current video"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <video
                  src={firstUploaded.video.url}
                  controls
                  playsInline
                  preload="metadata"
                  className="aspect-video max-h-[320px] w-full bg-black object-contain"
                >
                  Your browser does not support video playback.
                </video>
              </div>
            )
          })()}

          <input
            ref={fileInputRef}
            type="file"
            accept="video/mp4,video/quicktime,video/webm,video/x-m4v,video/ogg,.mp4,.mov,.webm,.m4v,.ogv,.ogg"
            onChange={handleFileChange}
            className="hidden"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragActive(true)
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragActive(false)
              addVideos(Array.from(e.dataTransfer.files ?? []))
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition ${
              dragActive
                ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-500/10'
                : 'border-slate-300 bg-slate-50/70 hover:border-brand-400 dark:border-slate-700 dark:bg-slate-950/40'
            }`}
          >
            <Upload className="mb-3 h-8 w-8 text-brand-600 dark:text-brand-400" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Click or drag &amp; drop a product video here
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Supports MP4, MOV, WEBM, M4V, OGG
            </p>
          </div>

          {fileError && <p className="text-xs text-rose-600 dark:text-rose-400">{fileError}</p>}

          {selectedFiles.length > 0 && (
            <div className="space-y-2">
              {selectedFiles.map((file, index) => (
                <div
                  key={`${file.name}-${file.size}-${index}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-800"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <FileVideo className="h-4 w-4 shrink-0 text-brand-600" />
                    <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                      {file.name}
                    </span>
                    <span className="shrink-0 text-slate-400">
                      ({(file.size / (1024 * 1024)).toFixed(1)} MB)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeSelectedVideo(index)}
                    className="rounded p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {uploadProgress !== null && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-500">
                <span>Uploading video...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full bg-brand-600 transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <Button
              variant="primary"
              isLoading={uploadMutation.isPending}
              disabled={selectedProductIds.length === 0 || selectedFiles.length === 0}
              leftIcon={<Upload className="h-4 w-4" />}
              onClick={() => uploadMutation.mutate()}
            >
              {selectedProductIds.length > 1
                ? `Upload to ${selectedProductIds.length} Products`
                : 'Upload Video'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* HOMEPAGE BANNER VIDEO OPTION */}
      <Card>
        <CardContent className="space-y-5 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
              <Video className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Add Banner Section Video on Home Page
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Upload an MP4, MOV, WEBM, M4V, or OGG video for the home page banner section.
              </p>
            </div>
          </div>

          <input
            ref={bannerFileInputRef}
            type="file"
            accept="video/mp4,video/quicktime,video/webm,video/x-m4v,video/ogg,.mp4,.mov,.webm,.m4v,.ogv,.ogg"
            onChange={handleBannerFileChange}
            className="hidden"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault()
              setBannerDragActive(true)
            }}
            onDragLeave={() => setBannerDragActive(false)}
            onDrop={(e) => {
              e.preventDefault()
              setBannerDragActive(false)
              addBannerVideo(Array.from(e.dataTransfer.files ?? []))
            }}
            onClick={() => bannerFileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition ${
              bannerDragActive
                ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-500/10'
                : 'border-slate-300 bg-slate-50/70 hover:border-brand-400 dark:border-slate-700 dark:bg-slate-950/40'
            }`}
          >
            <Upload className="mb-3 h-8 w-8 text-brand-600 dark:text-brand-400" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Click or drag &amp; drop a banner video here
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Supports MP4, MOV, WEBM, M4V, OGG
            </p>
          </div>

          {bannerFileError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{bannerFileError}</p>
          )}

          {bannerVideoFile && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-800">
              <div className="flex min-w-0 items-center gap-2">
                <FileVideo className="h-4 w-4 shrink-0 text-brand-600" />
                <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                  {bannerVideoFile.name}
                </span>
                <span className="shrink-0 text-slate-400">
                  ({(bannerVideoFile.size / (1024 * 1024)).toFixed(1)} MB)
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBannerVideoFile(null)
                  if (bannerUploadedVideoUrl) {
                    URL.revokeObjectURL(bannerUploadedVideoUrl)
                    setBannerUploadedVideoUrl('')
                    setBannerUploadedVideoName('')
                  }
                }}
                className="rounded p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}

          {bannerUploadedVideoUrl && (
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
                <div className="flex min-w-0 items-center gap-2">
                  <Video className="h-4 w-4 shrink-0 text-brand-600" />
                  <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                    Uploaded banner video: {bannerUploadedVideoName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(bannerUploadedVideoUrl)
                    setBannerUploadedVideoUrl('')
                    setBannerUploadedVideoName('')
                    setBannerVideoFile(null)
                  }}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 cursor-pointer"
                  title="Remove banner video"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <video
                src={bannerUploadedVideoUrl}
                controls
                playsInline
                preload="metadata"
                className="aspect-video max-h-[320px] w-full bg-black object-contain"
              >
                Your browser does not support video playback.
              </video>
            </div>
          )}

          {!bannerUploadedVideoUrl && (
            <div className="flex justify-end">
              <Button
                variant="primary"
                disabled={!bannerVideoFile}
                leftIcon={<Upload className="h-4 w-4" />}
                onClick={showUploadedBannerVideo}
              >
                Upload Banner Video
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

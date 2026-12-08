
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  FileVideo,
  Upload,
  Video,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SelectField,
} from '@/components/common'
import { productService, resolveMediaUrl } from '@/services/productService'
import { productVideoService } from '@/services/productVideoService'

interface ProductVideo {
  url: string
  publicId: string
  originalName: string
  uploadedAt: string | null
}

interface ProductVideoResponse {
  success: boolean
  message: string
  productVideo: ProductVideo | null
}

export function ProductVideoUploadPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [selectedProductId, setSelectedProductId] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [actionError, setActionError] = useState('')

  // Fetch products
  const {
    data: products,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['products', 'video-upload'],
    queryFn: () => productService.list({ page: 1, pageSize: 100 }),
  })

  // Fetch existing product video
  const {
    data: videoData,
    isLoading: isVideoLoading,
    isError: isVideoError,
  } = useQuery<ProductVideoResponse>({
    queryKey: ['product-video', selectedProductId],
    queryFn: () => productVideoService.get(selectedProductId),
    enabled: Boolean(selectedProductId),
  })

  const existingVideo = videoData?.productVideo

  const hasExistingVideo = Boolean(
    existingVideo?.publicId || existingVideo?.url,
  )

  // Upload or replace video
  const uploadMutation = useMutation({
    mutationFn: async ({
      id,
      file,
    }: {
      id: string
      file: File
    }) => {
      return hasExistingVideo
        ? productVideoService.update(id, file)
        : productVideoService.upload(id, file)
    },

    onSuccess: () => {
      setSelectedFile(null)
      setActionError('')
      setActionMessage('Product video saved successfully.')

      queryClient.invalidateQueries({
        queryKey: ['product-video', selectedProductId],
      })
    },

    onError: (error) => {
      setActionMessage('')
      setActionError(
        error instanceof Error ? error.message : 'Unable to upload video.',
      )
    },
  })

  // Delete video
  const deleteMutation = useMutation({
    mutationFn: (id: string) => productVideoService.remove(id),

    onSuccess: () => {
      setSelectedFile(null)
      setActionError('')
      setActionMessage('Product video deleted successfully.')

      queryClient.invalidateQueries({
        queryKey: ['product-video', selectedProductId],
      })
    },

    onError: (error) => {
      setActionMessage('')
      setActionError(
        error instanceof Error ? error.message : 'Unable to delete video.',
      )
    },
  })

  // Local video preview
  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl('')
      return
    }

    const url = URL.createObjectURL(selectedFile)
    setPreviewUrl(url)

    return () => URL.revokeObjectURL(url)
  }, [selectedFile])

  // Product selection
  const handleProductChange = (
    event: React.ChangeEvent<HTMLSelectElement>,
  ) => {
    setSelectedProductId(event.target.value)
    setActionMessage('')
    setActionError('')
  }

  // Video selection
  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''

    if (!file) return

    const hasVideoExtension = /\.(mp4|mov|webm|m4v|ogv|ogg)$/i.test(
      file.name,
    )

    if (
      file.type &&
      !file.type.startsWith('video/') &&
      !hasVideoExtension
    ) {
      setFileError('Please choose a valid video file.')
      return
    }

    setFileError('')
    setActionMessage('')
    setActionError('')
    setSelectedFile(file)
  }

  // Upload video
  const handleUpload = () => {
    if (!selectedProductId || !selectedFile) return

    setActionMessage('')
    setActionError('')

    uploadMutation.mutate({
      id: selectedProductId,
      file: selectedFile,
    })
  }

  // Delete video
  const handleDelete = () => {
    if (!selectedProductId) return

    const confirmed = window.confirm(
      'Are you sure you want to delete this product video?',
    )

    if (!confirmed) return

    setActionMessage('')
    setActionError('')
    deleteMutation.mutate(selectedProductId)
  }

  const videoSource = selectedFile
    ? previewUrl
    : existingVideo?.url
      ? resolveMediaUrl(existingVideo.url)
      : ''

  const isSaving =
    uploadMutation.isPending || deleteMutation.isPending

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => navigate('/products')}
        >
          Back to Products
        </Button>
      </div>

      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Upload Product Video
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Choose a product and upload or manage its video.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
              <Video className="h-5 w-5" />
            </span>

            <div>
              <CardTitle>Product video</CardTitle>
              <CardDescription>
                Select a product and manage its video.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Product dropdown */}
          {isError ? (
            <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
              {error instanceof Error
                ? error.message
                : 'Unable to load products.'}
            </p>
          ) : (
            <SelectField
              label="Product"
              required
              value={selectedProductId}
              onChange={handleProductChange}
              disabled={isLoading || isSaving}
              options={[
                {
                  label: isLoading
                    ? 'Loading products...'
                    : 'Select a product',
                  value: '',
                },
                ...(products?.items ?? []).map((product) => ({
                  label: `${product.name} (${product.sku})`,
                  value: product.id,
                })),
              ]}
            />
          )}

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {selectedProductId && isVideoLoading && (
            <p className="text-sm text-slate-500">
              Loading product video...
            </p>
          )}

          {selectedProductId && isVideoError && (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              Could not load the existing video. You can still select a video
              to upload.
            </p>
          )}

          {/* Video preview or upload area */}
          {videoSource ? (
            <div className="space-y-3">
              <video
                key={videoSource}
                controls
                src={videoSource}
                className="max-h-[420px] w-full rounded-xl bg-slate-950"
              >
                Your browser does not support video playback.
              </video>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <FileVideo className="h-4 w-4 shrink-0" />

                  <span className="truncate">
                    {selectedFile?.name ||
                      existingVideo?.originalName ||
                      'Product video'}
                  </span>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isSaving}
                >
                  Choose another video
                </Button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSaving}
              className="flex w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 px-5 py-12 text-center text-slate-500 transition hover:border-brand-500 hover:bg-brand-50/40 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:bg-brand-500/5"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-brand-600 shadow-sm dark:bg-slate-900 dark:text-brand-400">
                <Upload className="h-5 w-5" />
              </span>

              <span>
                <span className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                  Choose a video to preview
                </span>

                <span className="mt-1 block text-xs text-slate-500">
                  Select a video file from your device
                </span>
              </span>
            </button>
          )}

          {/* Errors and messages */}
          {fileError && (
            <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
              {fileError}
            </p>
          )}

          {actionError && (
            <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
              {actionError}
            </p>
          )}

          {actionMessage && (
            <p className="text-sm text-green-600 dark:text-green-400">
              {actionMessage}
            </p>
          )}

          {/* Delete existing video */}
          {hasExistingVideo && !selectedFile && (
            <div className="flex justify-end">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Trash2 className="h-4 w-4" />}
                onClick={handleDelete}
                disabled={isSaving}
              >
                {deleteMutation.isPending
                  ? 'Deleting...'
                  : 'Delete Video'}
              </Button>
            </div>
          )}

          <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            You can choose a video first and select a product afterwards.
            Select both before uploading.
          </p>

          {/* Upload button */}
          <div className="flex justify-end">
            <Button
              variant="primary"
              leftIcon={<Upload className="h-4 w-4" />}
              disabled={
                !selectedProductId ||
                !selectedFile ||
                isSaving ||
                isVideoLoading
              }
              onClick={handleUpload}
            >
              {uploadMutation.isPending
                ? 'Uploading...'
                : hasExistingVideo
                  ? 'Replace Video'
                  : 'Upload Video'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

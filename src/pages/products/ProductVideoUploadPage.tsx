
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  CloudUpload,
  FileVideo,
  Trash2,
  Upload,
  Video,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  Button,
  Card,
  CardContent,
  SelectField,
} from '@/components/common'

import { productService } from '@/services/productService'

export function ProductVideoUploadPage() {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [selectedProductId, setSelectedProductId] = useState('')
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([])
  const [fileError, setFileError] = useState('')
  const [dragActive, setDragActive] = useState(false)

  // Load products
  const {
    data: products,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['products', 'video-upload'],
    queryFn: () => productService.list({ page: 1, pageSize: 100 }),
  })

  // Generate preview URLs ONLY for uploaded videos
  useEffect(() => {
    const urls = uploadedFiles.map((file) =>
      URL.createObjectURL(file)
    )

    setPreviewUrls(urls)

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [uploadedFiles])

  const [previewUrls, setPreviewUrls] = useState<string[]>([])

  // Validate and add selected videos
  const addVideos = (files: File[]) => {
    if (!files.length) return

    const allowedExtension =
      /\.(mp4|mov|webm|m4v|ogv|ogg)$/i

    const invalidFile = files.some(
      (file) =>
        !file.type.startsWith('video/') &&
        !allowedExtension.test(file.name)
    )

    if (invalidFile) {
      setFileError('Please select valid video files.')
      return
    }

    setFileError('')

    setSelectedFiles((current) => [
      ...current,
      ...files,
    ])
  }

  // File input change
  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files ?? [])

    event.target.value = ''

    addVideos(files)
  }

  // Upload selected videos (frontend preview only)
  const handleUploadVideos = () => {
    if (!selectedFiles.length) return

    setUploadedFiles((current) => [
      ...current,
      ...selectedFiles,
    ])

    setSelectedFiles([])
    setFileError('')
  }

  // Remove selected video
  const removeSelectedVideo = (index: number) => {
    setSelectedFiles((current) =>
      current.filter((_, i) => i !== index)
    )
  }

  // Remove uploaded video
  const removeUploadedVideo = (index: number) => {
    setUploadedFiles((current) =>
      current.filter((_, i) => i !== index)
    )
  }

  // Selected product
  const selectedProduct = products?.items?.find(
    (product) => product.id === selectedProductId
  )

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
            Manage and update videos displayed on your product page.
          </p>
        </div>

      </div>

      {/* PRODUCT SELECTION */}

      <div className="max-w-md">

        {isError ? (
          <p className="text-sm text-rose-500">
            {error instanceof Error
              ? error.message
              : 'Unable to load products.'}
          </p>
        ) : (
          <SelectField
            label="Select Product"
            required
            value={selectedProductId}
            onChange={(event) =>
              setSelectedProductId(event.target.value)
            }
            disabled={isLoading}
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

      </div>

      {/* SECTION 1: UPLOADED PRODUCT VIDEOS */}

      <Card>

        <CardContent className="space-y-5 p-5">

          <div className="flex items-center justify-between gap-3">

            <div className="flex items-center gap-3">

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                <Video className="h-5 w-5" />
              </div>

              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Uploaded Product Video
                </h2>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {selectedProduct?.name ||
                    'Videos displayed on your product page'}
                </p>
              </div>

            </div>

            {uploadedFiles.length > 0 && (
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                {uploadedFiles.length} Uploaded
              </span>
            )}

          </div>

          {/* Uploaded video previews */}

          {uploadedFiles.length > 0 ? (

            <div className="space-y-5">

              {uploadedFiles.map((file, index) => (

                <div
                  key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                  className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800"
                >

                  <div className="flex items-center justify-between gap-3 px-4 py-3">

                    <div className="flex min-w-0 items-center gap-2">

                      <FileVideo className="h-4 w-4 shrink-0 text-brand-600" />

                      <span className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                        {file.name}
                      </span>

                    </div>

                    <button
                      type="button"
                      onClick={() => removeUploadedVideo(index)}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                      title="Remove uploaded video"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>

                  </div>

                  <video
                    src={previewUrls[index]}
                    controls
                    playsInline
                    preload="metadata"
                    className="aspect-video max-h-[520px] w-full bg-black object-contain"
                  >
                    Your browser does not support video playback.
                  </video>

                </div>

              ))}

            </div>

          ) : (

            <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-950/40">

              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-sm dark:bg-slate-900">
                <Video className="h-7 w-7 text-slate-400" />
              </div>

              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                No video uploaded yet
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Uploaded product videos will appear here.
              </p>

            </div>

          )}

        </CardContent>

      </Card>

      {/* SECTION 2: UPLOAD MORE VIDEOS */}

      <Card>

        <CardContent className="space-y-5 p-5">

          <div className="flex items-center gap-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
              <CloudUpload className="h-5 w-5" />
            </div>

            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Upload More Videos
              </h2>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Select and add more videos for this product.
              </p>
            </div>

          </div>

          {/* Drag and Drop Area */}

          <div
            onDragOver={(event) => {
              event.preventDefault()
              setDragActive(true)
            }}
            onDragLeave={(event) => {
              event.preventDefault()
              setDragActive(false)
            }}
            onDrop={(event) => {
              event.preventDefault()
              setDragActive(false)

              addVideos(
                Array.from(event.dataTransfer.files)
              )
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`flex min-h-[220px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-10 text-center transition ${
              dragActive
                ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10'
                : 'border-slate-300 bg-slate-50/60 hover:border-brand-500 hover:bg-brand-50/40 dark:border-slate-700 dark:bg-slate-950/40'
            }`}
          >

            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-sm dark:bg-slate-900">
              <CloudUpload className="h-7 w-7 text-brand-600 dark:text-brand-400" />
            </div>

            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Drag and drop your videos here
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              or{' '}
              <span className="font-semibold text-brand-600 dark:text-brand-400">
                browse files
              </span>{' '}
              from your device
            </p>

            <p className="mt-4 text-xs text-slate-400">
              Supported formats: MP4, MOV, WEBM, M4V
            </p>

          </div>

          {/* Hidden file input */}

          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            multiple
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Validation Error */}

          {fileError && (
            <p className="text-sm text-rose-500">
              {fileError}
            </p>
          )}

          {/* Selected Videos List */}

          {selectedFiles.length > 0 && (

            <div className="space-y-3">

              <div className="flex items-center justify-between">

                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Selected Videos
                </h3>

                <span className="text-xs text-slate-500">
                  {selectedFiles.length} files selected
                </span>

              </div>

              <div className="space-y-2">

                {selectedFiles.map((file, index) => (

                  <div
                    key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-3 dark:border-slate-800 dark:bg-slate-900"
                  >

                    <div className="flex min-w-0 items-center gap-3">

                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                        <FileVideo className="h-4 w-4" />
                      </div>

                      <div className="min-w-0">

                        <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                          {file.name}
                        </p>

                        <p className="text-xs text-slate-400">
                          {(file.size / (1024 * 1024)).toFixed(2)} MB
                        </p>

                      </div>

                    </div>

                    <button
                      type="button"
                      onClick={() => removeSelectedVideo(index)}
                      className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                      title="Remove selected video"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>

                  </div>

                ))}

              </div>

              {/* Upload Button */}

              <div className="flex justify-end pt-2">

                <Button
                  variant="primary"
                  leftIcon={<Upload className="h-4 w-4" />}
                  onClick={handleUploadVideos}
                >
                  Upload Video
                </Button>

              </div>

            </div>

          )}

        </CardContent>

      </Card>

      {/* FOOTNOTE */}

      <p className="text-xs text-slate-400">
        Note: Videos are currently previewed locally. Connect an upload
        API to save and publish videos on your website.
      </p>

    </div>
  )
}

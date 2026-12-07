import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, FileVideo, Upload, Video } from 'lucide-react'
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
import { productService } from '@/services/productService'

export function ProductVideoUploadPage() {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selectedProductId, setSelectedProductId] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')

  const {
    data: products,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['products', 'video-upload'],
    queryFn: () => productService.list({ page: 1, pageSize: 100 }),
  })

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl('')
      return
    }

    const previewUrl = URL.createObjectURL(selectedFile)
    setPreviewUrl(previewUrl)
    return () => URL.revokeObjectURL(previewUrl)
  }, [selectedFile])

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return

    const hasVideoExtension = /\.(mp4|mov|webm|m4v|ogv|ogg)$/i.test(file.name)
    if (file.type && !file.type.startsWith('video/') && !hasVideoExtension) {
      setFileError('Please choose a valid video file.')
      return
    }

    setFileError('')
    setSelectedFile(file)
  }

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
          Choose a product and preview a video for it.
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
                Select a product and choose a video file to preview.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {isError ? (
            <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
              {error instanceof Error ? error.message : 'Unable to load products.'}
            </p>
          ) : (
            <SelectField
              label="Product"
              required
              value={selectedProductId}
              onChange={(event) => setSelectedProductId(event.target.value)}
              disabled={isLoading}
              options={[
                { label: isLoading ? 'Loading products...' : 'Select a product', value: '' },
                ...(products?.items ?? []).map((product) => ({
                  label: `${product.name} (${product.sku})`,
                  value: product.id,
                })),
              ]}
            />
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {selectedFile ? (
            <div className="space-y-3">
              <video
                key={selectedFile.name}
                controls
                src={previewUrl}
                className="max-h-[420px] w-full rounded-xl bg-slate-950"
              >
                Your browser does not support video playback.
              </video>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <FileVideo className="h-4 w-4 shrink-0" />
                  <span className="truncate">{selectedFile.name}</span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose another video
                </Button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 px-5 py-12 text-center text-slate-500 transition hover:border-brand-500 hover:bg-brand-50/40 hover:text-brand-700 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:bg-brand-500/5"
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

          {fileError && (
            <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
              {fileError}
            </p>
          )}

          <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            This page previews the selected video locally. It won’t be uploaded or saved until a
            video upload API is connected.
          </p>

          <div className="flex justify-end">
            <Button
              variant="primary"
              leftIcon={<Upload className="h-4 w-4" />}
              disabled
              title="Connect a video upload API to enable uploading"
            >
              Upload Video
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

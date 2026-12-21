import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Edit3,
  ImagePlus,
  Info,
  Layers,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmModal,
  EmptyState,
  InputField,
  SelectField,
  StatusBadge,
  SwitchField,
} from '@/components/common'
import { useToastStore } from '@/store/useToastStore'

export type RackProductCategory = 'Shirt' | 'T-shirt' | 'Jeans' | 'Blazer'

export interface RackProductItem {
  id: string
  name: string
  category: RackProductCategory
  imageUrl: string
  fileName: string
  fileSizeBytes: number
  displayOrder: number
  isActive: boolean
  updatedAt: string
}

const RACK_CATEGORY_OPTIONS: Array<{ label: string; value: RackProductCategory }> = [
  { label: 'Shirt', value: 'Shirt' },
  { label: 'T-shirt', value: 'T-shirt' },
  { label: 'Jeans', value: 'Jeans' },
  { label: 'Blazer', value: 'Blazer' },
]

const MAX_RACK_PRODUCTS = 8
const MAX_IMAGE_BYTES = 2.5 * 1024 * 1024
const ACCEPTED_MIME_TYPES = new Set(['image/png', 'image/webp'])
const ACCEPTED_EXT_REGEX = /\.(png|webp)$/i

function createSampleSvgDataUrl(label: string, fill: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="300" viewBox="0 0 240 300">
    <path d="M68 44 L96 32 Q120 48 144 32 L172 44 L208 92 L182 114 L164 92 L164 264 L76 264 L76 92 L58 114 L32 92 Z" fill="${fill}" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>
    <text x="120" y="168" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="#ffffff" text-anchor="middle">${label}</text>
  </svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

const INITIAL_MOCK_RACK_PRODUCTS: RackProductItem[] = [
  {
    id: 'rack-1',
    name: 'Classic Oxford White Shirt',
    category: 'Shirt',
    imageUrl: createSampleSvgDataUrl('SHIRT', '#1e3a8a'),
    fileName: 'oxford-white-shirt.png',
    fileSizeBytes: 642000,
    displayOrder: 1,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'rack-2',
    name: 'Heavyweight Crew T-Shirt',
    category: 'T-shirt',
    imageUrl: createSampleSvgDataUrl('T-SHIRT', '#0f172a'),
    fileName: 'crew-tshirt.webp',
    fileSizeBytes: 485000,
    displayOrder: 2,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'rack-3',
    name: 'Tailored Navy Wool Blazer',
    category: 'Blazer',
    imageUrl: createSampleSvgDataUrl('BLAZER', '#1d4ed8'),
    fileName: 'navy-blazer.png',
    fileSizeBytes: 910000,
    displayOrder: 3,
    isActive: false,
    updatedAt: new Date().toISOString(),
  },
]

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('Unable to read image file.'))
      }
    }
    reader.onerror = () => reject(new Error('Failed to load image file.'))
    reader.readAsDataURL(file)
  })
}

function checkImageHasTransparency(dataUrl: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const width = img.naturalWidth || img.width
      const height = img.naturalHeight || img.height
      if (!width || !height) {
        resolve(false)
        return
      }

      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) {
        reject(new Error('Unable to inspect image alpha channel.'))
        return
      }

      ctx.clearRect(0, 0, width, height)
      ctx.drawImage(img, 0, 0, width, height)

      const { data } = ctx.getImageData(0, 0, width, height)
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] < 255) {
          resolve(true)
          return
        }
      }
      resolve(false)
    }
    img.onerror = () => reject(new Error('Unable to decode image for transparency check.'))
    img.src = dataUrl
  })
}

export function RackProductsPage() {
  const navigate = useNavigate()
  const addToast = useToastStore((s) => s.addToast)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [rackProducts, setRackProducts] = useState<RackProductItem[]>(INITIAL_MOCK_RACK_PRODUCTS)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<RackProductItem | null>(null)

  const [name, setName] = useState('')
  const [category, setCategory] = useState<RackProductCategory>('Shirt')
  const [imageUrl, setImageUrl] = useState('')
  const [fileName, setFileName] = useState('')
  const [fileSizeBytes, setFileSizeBytes] = useState(0)
  const [displayOrder, setDisplayOrder] = useState<number>(INITIAL_MOCK_RACK_PRODUCTS.length + 1)
  const [isActive, setIsActive] = useState(true)
  const [isValidatingImage, setIsValidatingImage] = useState(false)

  const [errors, setErrors] = useState<{
    name?: string
    image?: string
    displayOrder?: string
  }>({})

  const sortedProducts = [...rackProducts].sort((a, b) => a.displayOrder - b.displayOrder)
  const isAtMaxLimit = !editingId && rackProducts.length >= MAX_RACK_PRODUCTS

  const resetForm = (nextCount = rackProducts.length) => {
    setEditingId(null)
    setName('')
    setCategory('Shirt')
    setImageUrl('')
    setFileName('')
    setFileSizeBytes(0)
    setDisplayOrder(Math.min(nextCount + 1, MAX_RACK_PRODUCTS))
    setIsActive(true)
    setErrors({})
  }

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0]
    e.currentTarget.value = ''
    if (!file) return

    const validMime = ACCEPTED_MIME_TYPES.has(file.type.toLowerCase())
    const validExt = ACCEPTED_EXT_REGEX.test(file.name)
    if (!validMime && !validExt) {
      const msg = 'Only PNG and WebP images are supported.'
      setErrors((prev) => ({ ...prev, image: msg }))
      addToast({ variant: 'error', title: 'Invalid image format', description: msg })
      return
    }

    if (file.size > MAX_IMAGE_BYTES) {
      const msg = 'Image size must not exceed 2.5 MB.'
      setErrors((prev) => ({ ...prev, image: msg }))
      addToast({ variant: 'error', title: 'File too large', description: msg })
      return
    }

    setIsValidatingImage(true)
    try {
      const dataUrl = await readFileAsDataUrl(file)
      const hasTransparency = await checkImageHasTransparency(dataUrl)

      if (!hasTransparency) {
        const msg = 'Please upload an image with a transparent background.'
        setErrors((prev) => ({ ...prev, image: msg }))
        addToast({ variant: 'error', title: 'Transparency required', description: msg })
        return
      }

      setImageUrl(dataUrl)
      setFileName(file.name)
      setFileSizeBytes(file.size)
      setErrors((prev) => ({ ...prev, image: undefined }))
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to process image.'
      setErrors((prev) => ({ ...prev, image: msg }))
      addToast({ variant: 'error', title: 'Image upload error', description: msg })
    } finally {
      setIsValidatingImage(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingId && rackProducts.length >= MAX_RACK_PRODUCTS) {
      addToast({
        variant: 'error',
        title: 'Limit reached',
        description: `Maximum ${MAX_RACK_PRODUCTS} rack products allowed.`,
      })
      return
    }

    const nextErrors: typeof errors = {}

    if (!name.trim()) nextErrors.name = 'Product name is required.'
    if (!imageUrl) nextErrors.image = 'Transparent PNG or WebP image is required.'
    if (!Number.isFinite(displayOrder) || displayOrder < 1 || displayOrder > MAX_RACK_PRODUCTS) {
      nextErrors.displayOrder = `Display order must be between 1 and ${MAX_RACK_PRODUCTS}.`
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      addToast({ variant: 'error', title: 'Please check required fields' })
      return
    }

    const now = new Date().toISOString()

    if (editingId) {
      setRackProducts((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                name: name.trim(),
                category,
                imageUrl,
                fileName,
                fileSizeBytes,
                displayOrder,
                isActive,
                updatedAt: now,
              }
            : item,
        ),
      )
      addToast({
        variant: 'success',
        title: 'Rack product updated',
        description: 'Updated in temporary frontend preview state.',
      })
      resetForm(rackProducts.length)
      return
    }

    const newItem: RackProductItem = {
      id: `rack-${Date.now()}`,
      name: name.trim(),
      category,
      imageUrl,
      fileName,
      fileSizeBytes,
      displayOrder,
      isActive,
      updatedAt: now,
    }

    const nextItems = [...rackProducts, newItem]
    setRackProducts(nextItems)
    addToast({
      variant: 'success',
      title: 'Rack product added',
      description: 'Added to temporary frontend preview state.',
    })
    resetForm(nextItems.length)
  }

  const handleEdit = (item: RackProductItem) => {
    setEditingId(item.id)
    setName(item.name)
    setCategory(item.category)
    setImageUrl(item.imageUrl)
    setFileName(item.fileName)
    setFileSizeBytes(item.fileSizeBytes)
    setDisplayOrder(item.displayOrder)
    setIsActive(item.isActive)
    setErrors({})
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleMoveOrder = (id: string, direction: 'up' | 'down') => {
    const ordered = [...sortedProducts]
    const idx = ordered.findIndex((item) => item.id === id)
    if (idx === -1) return
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1
    if (targetIdx < 0 || targetIdx >= ordered.length) return

    const [moved] = ordered.splice(idx, 1)
    ordered.splice(targetIdx, 0, moved)

    const reindexed = ordered.map((item, i) => ({
      ...item,
      displayOrder: i + 1,
    }))
    setRackProducts(reindexed)
  }

  const handleConfirmDelete = () => {
    if (!deleteTarget) return
    const remaining = rackProducts.filter((item) => item.id !== deleteTarget.id)
    setRackProducts(remaining)
    if (editingId === deleteTarget.id) {
      resetForm(remaining.length)
    }
    addToast({ variant: 'info', title: `"${deleteTarget.name}" removed from preview list` })
    setDeleteTarget(null)
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate('/products')}
          >
            Back
          </Button>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Rack Products
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Upload transparent PNG or WebP garment cutouts for the storefront rack showcase.
            </p>
          </div>
        </div>
      </div>

      {/* Frontend-only Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-brand-200 bg-brand-50/70 px-4 py-3 text-xs text-brand-900 dark:border-brand-800/60 dark:bg-brand-950/30 dark:text-brand-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-700 dark:text-brand-400" />
        <p>
          <span className="font-semibold">Frontend Preview Mode:</span> Entries and transparent
          images are stored in temporary local state for UI preview and validation. Backend API
          persistence is not connected yet.
        </p>
      </div>

      {/* Rack Product Upload Form */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{editingId ? 'Edit Rack Product' : 'Add Rack Product'}</CardTitle>
            <CardDescription>
              Transparent PNG or WebP images up to 2.5 MB with alpha transparency
            </CardDescription>
          </div>
          {editingId && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => resetForm(rackProducts.length)}
            >
              Cancel Edit
            </Button>
          )}
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Left: Form Fields */}
            <div className="space-y-4 lg:col-span-2">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InputField
                  label="Product Name"
                  required
                  placeholder="e.g. Classic Oxford White Shirt"
                  value={name}
                  error={errors.name}
                  onChange={(e) => {
                    setName(e.target.value)
                    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }))
                  }}
                />

                <SelectField
                  label="Product Category"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value as RackProductCategory)}
                  options={RACK_CATEGORY_OPTIONS}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InputField
                  label="Display Order (1–8)"
                  type="number"
                  min={1}
                  max={MAX_RACK_PRODUCTS}
                  step={1}
                  required
                  value={displayOrder}
                  error={errors.displayOrder}
                  onChange={(e) => {
                    setDisplayOrder(Number(e.target.value))
                    if (errors.displayOrder) {
                      setErrors((prev) => ({ ...prev, displayOrder: undefined }))
                    }
                  }}
                />

                <div className="flex items-end pb-1">
                  <div className="w-full">
                    <SwitchField
                      label="Active Status"
                      description={isActive ? 'Active on storefront rack' : 'Inactive (hidden)'}
                      checked={isActive}
                      onChange={setIsActive}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  leftIcon={<Save className="h-4 w-4" />}
                  disabled={isValidatingImage || isAtMaxLimit}
                >
                  {editingId ? 'Update Rack Product' : 'Add Rack Product'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => resetForm(rackProducts.length)}
                >
                  Reset
                </Button>
                {isAtMaxLimit && (
                  <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                    Maximum limit of {MAX_RACK_PRODUCTS} rack products reached.
                  </span>
                )}
              </div>
            </div>

            {/* Right: Transparent Image Upload & Preview */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Upload Transparent Image <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-slate-400">PNG / WebP • Max 2.5 MB</span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".png,.webp,image/png,image/webp"
                onChange={handleImageSelect}
                className="hidden"
              />

              {imageUrl ? (
                <div className="space-y-2.5">
                  <div
                    className="relative flex h-56 w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                    style={{
                      backgroundImage:
                        'linear-gradient(45deg, #f1f5f9 25%, transparent 25%), linear-gradient(-45deg, #f1f5f9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1f5f9 75%), linear-gradient(-45deg, transparent 75%, #f1f5f9 75%)',
                      backgroundSize: '16px 16px',
                      backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                    }}
                  >
                    <img
                      src={imageUrl}
                      alt={name || 'Rack product preview'}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="truncate font-medium">{fileName}</span>
                    {fileSizeBytes > 0 && (
                      <span className="shrink-0">{formatFileSize(fileSizeBytes)}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isValidatingImage}
                    >
                      Replace Image
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      leftIcon={<Trash2 className="h-3.5 w-3.5 text-rose-500" />}
                      onClick={() => {
                        setImageUrl('')
                        setFileName('')
                        setFileSizeBytes(0)
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isValidatingImage}
                  className="flex h-56 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-4 text-center text-slate-500 transition hover:border-brand-500 hover:bg-brand-50/40 hover:text-brand-700 dark:border-slate-800 dark:bg-slate-950/40"
                >
                  <ImagePlus className="h-7 w-7" />
                  <span className="text-xs font-medium">
                    {isValidatingImage ? 'Checking transparency...' : 'Upload Transparent Image'}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    PNG or WebP with alpha transparency (max 2.5 MB)
                  </span>
                </button>
              )}

              {errors.image && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {errors.image}
                </p>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Rack Product List */}
      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Rack Product List</CardTitle>
            <CardDescription>
              {sortedProducts.length} / {MAX_RACK_PRODUCTS} rack{' '}
              {sortedProducts.length === 1 ? 'item' : 'items'} ordered by display position
            </CardDescription>
          </div>
        </CardHeader>

        {sortedProducts.length === 0 ? (
          <CardContent>
            <EmptyState
              icon={<Layers className="h-6 w-6" />}
              title="No rack products added"
              description="Upload a transparent PNG or WebP garment image above to add your first rack product."
            />
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-y border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Image Preview</th>
                  <th className="px-4 py-3">Product Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Display Order</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {sortedProducts.map((item, idx) => (
                  <tr
                    key={item.id}
                    className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-4 py-3">
                      <div
                        className="flex h-16 w-14 items-center justify-center overflow-hidden rounded-lg border border-slate-200 p-1 dark:border-slate-800"
                        style={{
                          backgroundImage:
                            'linear-gradient(45deg, #f1f5f9 25%, transparent 25%), linear-gradient(-45deg, #f1f5f9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1f5f9 75%), linear-gradient(-45deg, transparent 75%, #f1f5f9 75%)',
                          backgroundSize: '10px 10px',
                          backgroundPosition: '0 0, 0 5px, 5px -5px, -5px 0px',
                        }}
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{item.name}</p>
                      <p className="text-[11px] text-slate-400">{item.fileName}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {item.category}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-slate-100 px-1.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {item.displayOrder}
                        </span>
                        <button
                          type="button"
                          title="Move up"
                          aria-label={`Move ${item.name} up`}
                          disabled={idx === 0}
                          onClick={() => handleMoveOrder(item.id, 'up')}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-800 dark:hover:bg-slate-800"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Move down"
                          aria-label={`Move ${item.name} down`}
                          disabled={idx === sortedProducts.length - 1}
                          onClick={() => handleMoveOrder(item.id, 'down')}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-800 dark:hover:bg-slate-800"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={item.isActive ? 'active' : 'inactive'} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                          onClick={() => handleEdit(item)}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          leftIcon={<Trash2 className="h-3.5 w-3.5 text-rose-500" />}
                          onClick={() => setDeleteTarget(item)}
                          className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Rack Product"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.name}" from the temporary Rack Products list?`
            : ''
        }
        confirmLabel="Delete"
        variant="danger"
      />
    </div>
  )
}


import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ImagePlus,
  Info,
  Package,
  RefreshCw,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  InputField,
  SelectField,
  Skeleton,
  SwitchField,
} from '@/components/common'
import { productService } from '@/services/productService'
import {
  rackProductService,
  type RackCategory,
  type RackProduct,
} from '@/services/rackProductService'
import { useToastStore } from '@/store/useToastStore'
import type { Product } from '@/types'
import { cn, formatCurrency } from '@/utils/format'

const RACK_CATEGORY_OPTIONS: Array<{ label: string; value: RackCategory }> = [
  { label: 'Shirts', value: 'shirts' },
  { label: 'T-Shirts', value: 'tshirts' },
  { label: 'Jeans', value: 'jeans' },
]

interface RackFormInnerProps {
  isEdit: boolean
  rackId?: string
  initialItem?: RackProduct
  defaultOrder: number
  catalogProducts: Product[]
}

function RackProductFormInner({
  isEdit,
  rackId,
  initialItem,
  defaultOrder,
  catalogProducts,
}: RackFormInnerProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const [rackCategory, setRackCategory] = useState<RackCategory>(
    initialItem?.rackCategory ?? 'shirts',
  )
  const [title, setTitle] = useState(initialItem?.title ?? '')
  const [productId, setProductId] = useState(initialItem?.productId ?? '')
  const [price, setPrice] = useState(String(initialItem?.price ?? 0))
  const [originalPrice, setOriginalPrice] = useState(String(initialItem?.originalPrice ?? 0))
  const [displayOrder, setDisplayOrder] = useState(
    String(initialItem?.displayOrder ?? defaultOrder),
  )
  const [isActive, setIsActive] = useState(initialItem?.isActive ?? true)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState(initialItem?.rackImage ?? '')

  const [productDropdownOpen, setProductDropdownOpen] = useState(false)
  const [productSearch, setProductSearch] = useState('')

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProductDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  const selectedLinkedProduct = useMemo(
    () => catalogProducts.find((p) => p.id === productId) ?? null,
    [catalogProducts, productId],
  )

  const filteredCatalogProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase()
    if (!q) return catalogProducts
    return catalogProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q),
    )
  }, [catalogProducts, productSearch])

  const handleLinkedProductSelect = (nextProdId: string) => {
    setProductId(nextProdId)
    setProductDropdownOpen(false)
    setProductSearch('')
    const found = catalogProducts.find((p) => p.id === nextProdId)
    if (found) {
      if (!title.trim()) setTitle(found.name)
      setPrice(String(found.price || 0))
      setOriginalPrice(String(found.compareAtPrice || found.price || 0))
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.currentTarget.value = ''
    if (!file) return
    const isTransparentFormat =
      file.type === 'image/png' ||
      file.type === 'image/webp' ||
      /\.(png|webp)$/i.test(file.name)
    if (!isTransparentFormat) {
      addToast({
        variant: 'error',
        title: 'Transparent PNG or WEBP required',
        description: 'Please upload a background-removed transparent PNG or WEBP image only.',
      })
      return
    }
    setImageFile(file)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImagePreview(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!title.trim()) throw new Error('Garment title is required')
      if (!isEdit && !imageFile && !imagePreview) {
        throw new Error('Please upload a transparent PNG/WEBP rack image')
      }

      if (isEdit && rackId) {
        return rackProductService.update(rackId, {
          rackCategory,
          title: title.trim(),
          productId,
          price: Number(price) || 0,
          originalPrice: Number(originalPrice) || 0,
          displayOrder: Number(displayOrder) || 0,
          isActive,
          imageFile,
        })
      }

      return rackProductService.create({
        rackCategory,
        title: title.trim(),
        productId: productId || undefined,
        price: Number(price) || 0,
        originalPrice: Number(originalPrice) || 0,
        displayOrder: Number(displayOrder) || 0,
        isActive,
        imageFile,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rack-products-admin'] })
      addToast({
        variant: 'success',
        title: isEdit ? 'Rack product updated' : 'Rack product added',
      })
      navigate('/products/rack-products')
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to save rack product',
      })
    },
  })

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate('/products/rack-products')}
          >
            Back
          </Button>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {isEdit ? `Edit ${initialItem?.title ?? 'Rack Product'}` : 'Add Rack Product'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Upload a background-removed transparent garment image and optionally link a catalog product.
            </p>
          </div>
        </div>
      </div>

      {/* Transparent Image Note */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-500/10 dark:text-amber-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <div>
          <span className="font-semibold">Note (Background-Removed Transparent Image Only): </span>
          Upload only background-removed transparent{' '}
          <span className="font-mono font-semibold">.PNG</span> or{' '}
          <span className="font-mono font-semibold">.WEBP</span> garment images so products hang cleanly on The Wardrobe Rack without a box background.
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          saveMutation.mutate()
        }}
        className="grid grid-cols-1 gap-6 lg:grid-cols-3"
      >
        {/* Left 2 Columns: Details & Product Link */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Garment Details &amp; Product Link</CardTitle>
                <CardDescription>
                  Select the rack tab, link an existing catalog product (with preview), and set pricing
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SelectField
                  label="Rack Category Tab"
                  value={rackCategory}
                  onChange={(e) => setRackCategory(e.target.value as RackCategory)}
                  options={RACK_CATEGORY_OPTIONS}
                />
                <InputField
                  label="Display Order"
                  type="number"
                  min={0}
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(e.target.value)}
                />
              </div>

              {/* Searchable Product Dropdown with Images */}
              <div className="space-y-2" ref={dropdownRef}>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Link Catalog Product (Optional)
                </label>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setProductDropdownOpen((prev) => !prev)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-900 transition hover:border-slate-300 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {selectedLinkedProduct ? (
                      <div className="flex min-w-0 items-center gap-2.5">
                        {selectedLinkedProduct.images?.[0] ? (
                          <img
                            src={selectedLinkedProduct.images[0]}
                            alt={selectedLinkedProduct.name}
                            className="h-8 w-8 shrink-0 rounded-md border border-slate-200 object-cover dark:border-slate-700"
                          />
                        ) : (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-400 dark:bg-slate-800">
                            <Package className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                            {selectedLinkedProduct.name}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {selectedLinkedProduct.sku} • {formatCurrency(selectedLinkedProduct.price)}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-500 dark:text-slate-400">
                        No linked product (display only)
                      </span>
                    )}
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 shrink-0 text-slate-400 transition-transform',
                        productDropdownOpen && 'rotate-180',
                      )}
                    />
                  </button>

                  {productDropdownOpen && (
                    <div className="absolute z-40 mt-1.5 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-950">
                      <div className="border-b border-slate-100 p-2 dark:border-slate-800">
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={productSearch}
                            onChange={(e) => setProductSearch(e.target.value)}
                            placeholder="Search product by name or SKU..."
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
                          />
                        </div>
                      </div>

                      <div className="max-h-72 overflow-y-auto p-1">
                        <button
                          type="button"
                          onClick={() => handleLinkedProductSelect('')}
                          className={cn(
                            'flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition hover:bg-slate-100 dark:hover:bg-slate-800/70',
                            !productId && 'bg-brand-50 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200',
                          )}
                        >
                          <span>No linked product (display only)</span>
                          {!productId && <Check className="h-3.5 w-3.5" />}
                        </button>

                        {filteredCatalogProducts.length === 0 ? (
                          <p className="px-3 py-4 text-center text-xs text-slate-400">
                            No matching products found
                          </p>
                        ) : (
                          filteredCatalogProducts.map((p) => {
                            const selected = p.id === productId
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => handleLinkedProductSelect(p.id)}
                                className={cn(
                                  'flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800/70',
                                  selected &&
                                    'bg-brand-50 text-brand-900 dark:bg-brand-500/15 dark:text-brand-100',
                                )}
                              >
                                <div className="flex min-w-0 items-center gap-2.5">
                                  {p.images?.[0] ? (
                                    <img
                                      src={p.images[0]}
                                      alt={p.name}
                                      className="h-10 w-10 shrink-0 rounded-md border border-slate-200 object-cover dark:border-slate-700"
                                    />
                                  ) : (
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-400 dark:bg-slate-800">
                                      <Package className="h-4 w-4" />
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                                      {p.name}
                                    </p>
                                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                      {p.sku} • {formatCurrency(p.price)}
                                    </p>
                                  </div>
                                </div>
                                {selected && <Check className="h-4 w-4 shrink-0 text-brand-700" />}
                              </button>
                            )
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Selected Linked Product Visual Preview */}
                {selectedLinkedProduct && (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
                    <div className="flex min-w-0 items-center gap-3">
                      {selectedLinkedProduct.images?.[0] ? (
                        <img
                          src={selectedLinkedProduct.images[0]}
                          alt={selectedLinkedProduct.name}
                          className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                        />
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-400 dark:bg-slate-800">
                          <Package className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-brand-700 dark:text-brand-400">
                          Linked Product
                        </p>
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {selectedLinkedProduct.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {selectedLinkedProduct.sku} • {formatCurrency(selectedLinkedProduct.price)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLinkedProductSelect('')}
                      title="Unlink product"
                      className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              <InputField
                label="Garment Title"
                required
                placeholder="e.g. Indigo Contrast-Stitch Denim Shirt"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InputField
                  label="Selling Price (₹)"
                  type="number"
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
                <InputField
                  label="MRP / Original Price (₹)"
                  type="number"
                  min={0}
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Hanging Image & Visibility */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Hanging Garment Image *</CardTitle>
              <CardDescription>Transparent PNG or WEBP only</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept=".png,.webp,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="relative mx-auto flex aspect-[3/4] w-full max-w-[220px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-400 bg-slate-900 text-slate-300 transition hover:border-brand-400"
              >
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Rack garment preview"
                    className="h-full w-full object-contain p-2"
                  />
                ) : (
                  <>
                    <ImagePlus className="h-7 w-7" />
                    <span className="mt-2 text-xs font-medium">Upload PNG / WEBP</span>
                    <span className="mt-0.5 text-[11px] text-slate-400">
                      Transparent background
                    </span>
                  </>
                )}
              </button>

              {imagePreview && (
                <div className="flex items-center justify-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Replace Image
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    leftIcon={<Trash2 className="h-3.5 w-3.5 text-rose-500" />}
                    onClick={() => {
                      setImageFile(null)
                      setImagePreview('')
                    }}
                  >
                    Remove
                  </Button>
                </div>
              )}

              <SwitchField
                label="Show on Website Rack"
                description="Visible in The Wardrobe Rack section on the homepage."
                checked={isActive}
                onChange={setIsActive}
              />
            </CardContent>
          </Card>

          <div className="flex gap-2.5">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => navigate('/products/rack-products')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="flex-1"
              leftIcon={<Save className="h-4 w-4" />}
              isLoading={saveMutation.isPending}
              disabled={!title.trim()}
            >
              {isEdit ? 'Save Changes' : 'Add to Rack'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}

export function RackProductFormPage() {
  const { id } = useParams<{ id: string }>()
  const isEdit = Boolean(id)

  const { data: rackItems = [], isLoading: isLoadingRack } = useQuery({
    queryKey: ['rack-products-admin'],
    queryFn: () => rackProductService.listAdmin('all'),
  })

  const { data: productsData, isLoading: isLoadingProducts } = useQuery({
    queryKey: ['products', 'rack-link-options'],
    queryFn: () => productService.list({ page: 1, pageSize: 200 }),
  })

  const initialItem = isEdit ? rackItems.find((item) => item.id === id) : undefined

  if ((isEdit && isLoadingRack) || isLoadingProducts) {
    return <Skeleton className="h-96 w-full rounded-xl" />
  }

  return (
    <RackProductFormInner
      key={initialItem?.id ?? 'new'}
      isEdit={isEdit}
      rackId={id}
      initialItem={initialItem}
      defaultOrder={rackItems.length + 1}
      catalogProducts={productsData?.items ?? []}
    />
  )
}

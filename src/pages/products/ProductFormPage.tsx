import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ImagePlus, Plus, Star, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  InputField,
  SelectField,
  TextareaField,
} from '@/components/common'
import { productService } from '@/services/productService'
import { useToastStore } from '@/store/useToastStore'
import type { ProductStatus, ProductVariant } from '@/types'
import { CURRENCY_SYMBOL } from '@/utils/format'

const productSchema = z.object({
  name: z.string().min(3, 'Product name must be at least 3 characters'),
  sku: z.string().min(3, 'SKU is required'),
  brandId: z.string().optional(),
  categoryId: z.string().min(1, 'Select a category'),
  subCategoryId: z.string().optional(),
  hsnCode: z.string().optional(),
  gender: z.string().optional(),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  price: z.coerce.number().positive('Price must be greater than 0'),
  compareAtPrice: z.coerce.number().nonnegative().optional(),
  costPerItem: z.coerce.number().nonnegative('Cost must be 0 or greater'),
  stock: z.coerce.number().int().nonnegative('Stock must be 0 or greater'),
  lowStockThreshold: z.coerce.number().int().nonnegative(),
  status: z.enum(['active', 'draft', 'archived', 'out_of_stock']),
  tagsText: z.string().optional(),
})

type ProductFormValues = z.infer<typeof productSchema>

const MAX_PRODUCT_IMAGES = 10
const ACCEPTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const ACCEPTED_EXTENSIONS = /\.(jpe?g|png|webp)$/i

function isSupportedImageFile(file: File): boolean {
  if (file.size <= 0) return false
  if (ACCEPTED_MIME_TYPES.has(file.type)) return true
  return ACCEPTED_EXTENSIONS.test(file.name)
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error(`Unable to read "${file.name}".`))
      }
    }
    reader.onerror = () => reject(new Error(`Failed to load "${file.name}".`))
    reader.readAsDataURL(file)
  })
}

export function ProductFormPage() {
  const { id } = useParams<{ id: string }>()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)

  const [images, setImages] = useState<string[]>([
    'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=400&h=400&fit=crop',
  ])
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [mediaError, setMediaError] = useState<string | null>(null)
  const [variants, setVariants] = useState<ProductVariant[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const fileMapRef = useRef<Map<string, File>>(new Map())

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => productService.listCategories(),
  })

  const { data: brands = [] } = useQuery({
    queryKey: ['brands'],
    queryFn: () => productService.listBrands(),
  })

  const { data: existingProduct } = useQuery({
    queryKey: ['product', id],
    queryFn: () => productService.getById(id ?? ''),
    enabled: isEdit,
  })

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema) as never,
    defaultValues: {
      name: '',
      sku: '',
      brandId: '',
      categoryId: '',
      subCategoryId: '',
      hsnCode: '',
      gender: 'Men',
      description: '',
      price: 99,
      compareAtPrice: 0,
      costPerItem: 35,
      stock: 25,
      lowStockThreshold: 10,
      status: 'active',
      tagsText: '',
    },
  })

  const selectedCategoryId = useWatch({ control, name: 'categoryId', defaultValue: '' })

  const { data: subCategories = [] } = useQuery({
    queryKey: ['subcategories', selectedCategoryId],
    queryFn: () => productService.listSubCategories(selectedCategoryId),
    enabled: Boolean(selectedCategoryId),
  })

  useEffect(() => {
    if (existingProduct) {
      reset({
        name: existingProduct.name,
        sku: existingProduct.sku,
        categoryId: existingProduct.categoryId,
        description: existingProduct.description,
        price: existingProduct.price,
        compareAtPrice: existingProduct.compareAtPrice ?? 0,
        costPerItem: existingProduct.costPerItem,
        stock: existingProduct.stock,
        lowStockThreshold: existingProduct.lowStockThreshold,
        status: existingProduct.status,
        tagsText: existingProduct.tags.join(', '),
      })
      setImages(existingProduct.images)
      setVariants(existingProduct.variants)
    }
  }, [existingProduct, reset])

  const saveMutation = useMutation({
    mutationFn: async (values: ProductFormValues) => {
      const cat = categories.find((c) => c.id === values.categoryId)
      const tags = (values.tagsText ?? '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)

      if (isEdit && id) {
        return productService.update(id, {
          name: values.name,
          slug: values.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          sku: values.sku,
          categoryId: values.categoryId,
          categoryName: cat?.name ?? 'Essentials',
          description: values.description,
          price: values.price,
          compareAtPrice: values.compareAtPrice || undefined,
          costPerItem: values.costPerItem,
          stock: values.stock,
          lowStockThreshold: values.lowStockThreshold,
          status: values.status as ProductStatus,
          images,
          variants,
          tags,
        })
      }

      const files = images
        .map((url) => fileMapRef.current.get(url))
        .filter((f): f is File => Boolean(f))

      return productService.create({
        name: values.name,
        description: values.description,
        brandId: values.brandId || brands[0]?.id || '',
        categoryId: values.categoryId,
        subCategoryId: values.subCategoryId || subCategories[0]?.id || '',
        hsnCode: values.hsnCode || '6203',
        gender: values.gender || 'Men',
        status: values.status === 'draft' ? 'draft' : 'pending',
        keywords: tags.join(', '),
        sellingPrice: values.price,
        mrp: values.compareAtPrice || undefined,
        costPrice: values.costPerItem,
        stock: values.stock,
        lowStockThreshold: values.lowStockThreshold,
        sku: values.sku,
        files,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      addToast({
        variant: 'success',
        title: isEdit ? 'Product updated' : 'Product created',
      })
      navigate('/products')
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: 'Failed to save product',
        description: err instanceof Error ? err.message : 'Please check your inputs and try again.',
      })
    },
  })

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget
    const selectedFiles = Array.from(input.files ?? [])
    input.value = ''
    setMediaError(null)

    if (selectedFiles.length === 0) return

    const remainingSlots = MAX_PRODUCT_IMAGES - images.length
    if (remainingSlots <= 0) {
      const msg = `Maximum of ${MAX_PRODUCT_IMAGES} images per product reached. Remove an image before adding more.`
      setMediaError(msg)
      addToast({ variant: 'warning', title: msg })
      return
    }

    const validFiles: File[] = []
    const invalidNames: string[] = []

    for (const file of selectedFiles) {
      if (isSupportedImageFile(file)) {
        validFiles.push(file)
      } else {
        invalidNames.push(file.name)
      }
    }

    if (invalidNames.length > 0) {
      const msg = `Unsupported or invalid file(s): ${invalidNames.join(', ')}. Please upload JPG, JPEG, PNG, or WEBP images.`
      setMediaError(msg)
      addToast({ variant: 'error', title: 'Invalid image format', description: msg })
    }

    if (validFiles.length === 0) return

    let exceededLimit = false
    let filesToProcess = validFiles
    if (validFiles.length > remainingSlots) {
      exceededLimit = true
      filesToProcess = validFiles.slice(0, remainingSlots)
    }

    try {
      const dataUrls = await Promise.all(filesToProcess.map(readFileAsDataUrl))
      dataUrls.forEach((url, idx) => {
        const file = filesToProcess[idx]
        if (file) fileMapRef.current.set(url, file)
      })
      let duplicateCount = 0
      let addedCount = 0

      setImages((prev) => {
        const next = [...prev]
        for (const url of dataUrls) {
          if (next.length >= MAX_PRODUCT_IMAGES) break
          if (next.includes(url)) {
            duplicateCount += 1
          } else {
            next.push(url)
            addedCount += 1
          }
        }
        return next
      })

      if (duplicateCount > 0) {
        addToast({
          variant: 'info',
          title: 'Duplicate image skipped',
          description: `${duplicateCount} duplicate image${duplicateCount > 1 ? 's were' : ' was'} already added.`,
        })
      }

      if (exceededLimit) {
        const msg = `You can upload up to ${MAX_PRODUCT_IMAGES} images per product. Added ${addedCount} image${addedCount === 1 ? '' : 's'} to fill remaining slots.`
        setMediaError(msg)
        addToast({ variant: 'warning', title: 'Image limit reached', description: msg })
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to read selected image file(s).'
      setMediaError(msg)
      addToast({ variant: 'error', title: 'Upload failed', description: msg })
    }
  }

  const handleSetPrimaryImage = (index: number) => {
    if (index === 0) return
    setImages((prev) => {
      const target = prev[index]
      if (!target) return prev
      return [target, ...prev.filter((_, i) => i !== index)]
    })
    addToast({ variant: 'success', title: 'Primary product image updated' })
  }

  const handleRemoveImage = (index: number) => {
    setMediaError(null)
    setImages((prev) => prev.filter((_, i) => i !== index))
  }

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim()
    setMediaError(null)
    if (!trimmed) return

    if (images.length >= MAX_PRODUCT_IMAGES) {
      const msg = `Maximum of ${MAX_PRODUCT_IMAGES} images per product reached.`
      setMediaError(msg)
      addToast({ variant: 'warning', title: msg })
      return
    }

    try {
      const parsed = new URL(trimmed)
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        setMediaError('Image URL must start with https:// or http://')
        return
      }
    } catch {
      setMediaError('Enter a valid image URL.')
      return
    }

    if (images.includes(trimmed)) {
      setMediaError('This image URL is already added.')
      addToast({ variant: 'info', title: 'Duplicate image URL skipped' })
      return
    }

    setImages((prev) => [...prev, trimmed])
    setImageUrlInput('')
  }

  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      {
        id: `var-${Date.now()}`,
        name: 'Black / M',
        sku: `WR-VAR-${prev.length + 1}`,
        price: 99,
        stock: 10,
        attributes: { Color: 'Black', Size: 'M' },
      },
    ])
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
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
              {isEdit ? 'Edit Product' : 'Add New Product'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure catalog metadata, media, pricing, and variants.
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit((values) => saveMutation.mutate(values as ProductFormValues))}
        className="grid grid-cols-1 gap-6 lg:grid-cols-3"
      >
        {/* Left 2 columns */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>General Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <InputField
                label="Product Title"
                required
                placeholder="e.g. Merino Wool Oversized Coat"
                error={errors.name?.message}
                {...register('name')}
              />
              <TextareaField
                label="Description"
                required
                placeholder="Describe materials, fit, and care instructions..."
                error={errors.description?.message}
                {...register('description')}
              />
            </CardContent>
          </Card>

          {/* Media Upload UI */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Product Media</CardTitle>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Upload JPG, JPEG, PNG, or WEBP images. The first image is used as the primary cover.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-600 tabular-nums dark:text-slate-300">
                  {images.length}/{MAX_PRODUCT_IMAGES} Images Uploaded
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<ImagePlus className="h-3.5 w-3.5" />}
                  disabled={images.length >= MAX_PRODUCT_IMAGES}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Add Images
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFileUpload}
                className="hidden"
              />

              {mediaError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  {mediaError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {images.map((src, idx) => {
                  const isPrimary = idx === 0
                  return (
                    <div
                      key={`${src.slice(0, 48)}-${idx}`}
                      className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
                    >
                      <img
                        src={src}
                        alt={`Product ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />

                      {isPrimary && (
                        <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-md bg-brand-600 px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                          <Star className="h-2.5 w-2.5 fill-current" />
                          Primary
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        aria-label={`Remove image ${idx + 1}`}
                        className="absolute right-1.5 top-1.5 rounded-lg bg-slate-900/80 p-1.5 text-white opacity-100 transition hover:bg-rose-600 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>

                      {!isPrimary && (
                        <button
                          type="button"
                          onClick={() => handleSetPrimaryImage(idx)}
                          className="absolute inset-x-1.5 bottom-1.5 rounded-lg bg-slate-900/80 px-2 py-1 text-[10px] font-medium text-white opacity-100 transition hover:bg-brand-600 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                        >
                          Set Primary
                        </button>
                      )}
                    </div>
                  )
                })}

                {images.length < MAX_PRODUCT_IMAGES && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-2 text-center text-slate-500 transition hover:border-brand-500 hover:bg-brand-50/40 hover:text-brand-700 dark:border-slate-800 dark:bg-slate-950/40"
                  >
                    <ImagePlus className="h-5 w-5" />
                    <span className="text-[11px] font-medium">Add Images</span>
                    <span className="text-[10px] text-slate-400">JPG, PNG, WEBP</span>
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => {
                    setMediaError(null)
                    setImageUrlInput(e.target.value)
                  }}
                  placeholder={
                    images.length >= MAX_PRODUCT_IMAGES
                      ? `Maximum of ${MAX_PRODUCT_IMAGES} images reached`
                      : 'Or paste an image URL...'
                  }
                  disabled={images.length >= MAX_PRODUCT_IMAGES}
                  className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-brand-600 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={images.length >= MAX_PRODUCT_IMAGES}
                  onClick={handleAddImageUrl}
                >
                  Add URL
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Variants */}
          <Card>
            <CardHeader>
              <CardTitle>Product Variants</CardTitle>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={addVariantRow}
              >
                Add Variant
              </Button>
            </CardHeader>
            <CardContent>
              {variants.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No variants added. Click &ldquo;Add Variant&rdquo; to configure size or color options.
                </p>
              ) : (
                <div className="space-y-3">
                  {variants.map((v, idx) => (
                    <div
                      key={v.id}
                      className="grid grid-cols-1 gap-2 rounded-xl border border-slate-100 p-3 dark:border-slate-800 sm:grid-cols-12 sm:items-center"
                    >
                      <input
                        value={v.name}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, name: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder="Variant (e.g. Black / M)"
                        className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs dark:border-slate-800 dark:bg-slate-950 sm:col-span-4"
                      />
                      <input
                        value={v.sku}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, sku: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder="Variant SKU"
                        className="h-8 rounded-lg border border-slate-200 px-2.5 font-mono text-xs dark:border-slate-800 dark:bg-slate-950 sm:col-span-3"
                      />
                      <input
                        type="number"
                        value={v.price}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, price: Number(e.target.value) } : item,
                            ),
                          )
                        }
                        placeholder="Price"
                        className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs dark:border-slate-800 dark:bg-slate-950 sm:col-span-2"
                      />
                      <input
                        type="number"
                        value={v.stock}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, stock: Number(e.target.value) } : item,
                            ),
                          )
                        }
                        placeholder="Stock"
                        className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs dark:border-slate-800 dark:bg-slate-950 sm:col-span-2"
                      />
                      <button
                        type="button"
                        onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                        className="inline-flex justify-center text-rose-500 hover:text-rose-700 sm:col-span-1 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Status &amp; Organization</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <SelectField
                label="Status"
                options={[
                  { label: 'Active', value: 'active' },
                  { label: 'Draft', value: 'draft' },
                  { label: 'Out of Stock', value: 'out_of_stock' },
                  { label: 'Archived', value: 'archived' },
                ]}
                error={errors.status?.message}
                {...register('status')}
              />
              <SelectField
                label="Category"
                options={[
                  { label: 'Select category', value: '' },
                  ...categories.map((c) => ({ label: c.name, value: c.id })),
                ]}
                error={errors.categoryId?.message}
                {...register('categoryId')}
              />
              {subCategories.length > 0 && (
                <SelectField
                  label="Sub-Category"
                  options={[
                    { label: 'Select sub-category', value: '' },
                    ...subCategories.map((sc) => ({ label: sc.name, value: sc.id })),
                  ]}
                  {...register('subCategoryId')}
                />
              )}
              {brands.length > 0 && (
                <SelectField
                  label="Brand"
                  options={[
                    { label: 'Select brand', value: '' },
                    ...brands.map((b) => ({ label: b.name, value: b.id })),
                  ]}
                  {...register('brandId')}
                />
              )}
              <div className="grid grid-cols-2 gap-3">
                <InputField
                  label="HSN Code"
                  placeholder="6203"
                  {...register('hsnCode')}
                />
                <SelectField
                  label="Gender"
                  options={[
                    { label: 'Men', value: 'Men' },
                    { label: 'Women', value: 'Women' },
                    { label: 'Unisex', value: 'Unisex' },
                  ]}
                  {...register('gender')}
                />
              </div>
              <InputField
                label="Tags"
                placeholder="winter, merino, bestseller"
                hint="Comma-separated"
                {...register('tagsText')}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pricing &amp; Inventory</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <InputField
                label={`Selling Price (${CURRENCY_SYMBOL})`}
                type="number"
                step="0.01"
                required
                error={errors.price?.message}
                {...register('price')}
              />
              <InputField
                label={`Compare-at Price (${CURRENCY_SYMBOL})`}
                type="number"
                step="0.01"
                error={errors.compareAtPrice?.message}
                {...register('compareAtPrice')}
              />
              <InputField
                label={`Cost per Item (${CURRENCY_SYMBOL})`}
                type="number"
                step="0.01"
                error={errors.costPerItem?.message}
                {...register('costPerItem')}
              />
          
              <InputField
                label="SKU"
                required
                placeholder="WR-OUT-101"
                error={errors.sku?.message}
                {...register('sku')}
              />
              <div className="grid grid-cols-2 gap-3">
                <InputField
                  label="Stock Qty"
                  type="number"
                  required
                  error={errors.stock?.message}
                  {...register('stock')}
                />
                <InputField
                  label="Low Stock Alert"
                  type="number"
                  error={errors.lowStockThreshold?.message}
                  {...register('lowStockThreshold')}
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => navigate('/products')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="flex-1"
              isLoading={isSubmitting || saveMutation.isPending}
            >
              {isEdit ? 'Save Changes' : 'Create Product'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}

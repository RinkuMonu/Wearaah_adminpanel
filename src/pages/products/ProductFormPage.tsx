import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ImagePlus, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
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
  categoryId: z.string().min(1, 'Select a category'),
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

const MAX_PRODUCT_IMAGES = 5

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
  const [variants, setVariants] = useState<ProductVariant[]>([])

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => productService.listCategories(),
  })

  const { data: existingProduct } = useQuery({
    queryKey: ['product', id],
    queryFn: () => productService.getById(id ?? ''),
    enabled: isEdit,
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema) as never,
    defaultValues: {
      name: '',
      sku: '',
      categoryId: 'cat-1',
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
      const payload = {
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
        tags: (values.tagsText ?? '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      }
      if (isEdit && id) {
        return productService.update(id, payload)
      }
      return productService.create(payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      addToast({
        variant: 'success',
        title: isEdit ? 'Product updated' : 'Product created',
      })
      navigate('/products')
    },
  })

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    if (images.length >= MAX_PRODUCT_IMAGES) {
      addToast({ variant: 'warning', title: `A product can have up to ${MAX_PRODUCT_IMAGES} images` })
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImages((prev) =>
          prev.length < MAX_PRODUCT_IMAGES ? [...prev, reader.result as string] : prev,
        )
      }
    }
    reader.readAsDataURL(file)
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
              <CardTitle>Product Media</CardTitle>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {images.length} / {MAX_PRODUCT_IMAGES} images
              </span>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {images.map((src, idx) => (
                  <div
                    key={idx}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <img src={src} alt={`Product ${idx + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove image"
                      className="absolute right-1.5 top-1.5 rounded-lg bg-slate-900/75 p-1 text-white opacity-0 transition group-hover:opacity-100 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                {images.length < MAX_PRODUCT_IMAGES ? (
                  <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 text-slate-500 transition hover:border-brand-400 hover:text-brand-600 dark:border-slate-800 dark:bg-slate-950/40">
                    <ImagePlus className="h-5 w-5" />
                    <span className="text-[11px] font-medium">Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-orange-200 bg-orange-50/60 text-center text-orange-700 dark:border-orange-900/50 dark:bg-orange-950/20 dark:text-orange-300">
                    <ImagePlus className="h-5 w-5" />
                    <span className="px-3 text-[11px] font-medium">
                      Maximum of {MAX_PRODUCT_IMAGES} images reached
                    </span>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder={
                    images.length >= MAX_PRODUCT_IMAGES
                      ? `Maximum of ${MAX_PRODUCT_IMAGES} images reached`
                      : 'Or paste an image URL...'
                  }
                  disabled={images.length >= MAX_PRODUCT_IMAGES}
                  className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={images.length >= MAX_PRODUCT_IMAGES}
                  onClick={() => {
                    if (!imageUrlInput.trim()) return
                    if (images.length >= MAX_PRODUCT_IMAGES) {
                      addToast({
                        variant: 'warning',
                        title: `A product can have up to ${MAX_PRODUCT_IMAGES} images`,
                      })
                      return
                    }
                    setImages((prev) =>
                      prev.length < MAX_PRODUCT_IMAGES ? [...prev, imageUrlInput.trim()] : prev,
                    )
                    setImageUrlInput('')
                  }}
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
                options={categories.map((c) => ({ label: c.name, value: c.id }))}
                error={errors.categoryId?.message}
                {...register('categoryId')}
              />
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

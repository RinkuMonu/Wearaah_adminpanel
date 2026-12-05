import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  CircleDollarSign,
  ImagePlus,
  Layers3,
  Package,
  Plus,
  Tags,
  Trash2,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  InputField,
  SelectField,
  TextareaField,
} from '@/components/common'
import { productService } from '@/services/productService'
import { useToastStore } from '@/store/useToastStore'
import type { ProductStatus, ProductVariant } from '@/types'

const productSchema = z.object({
  name: z.string().min(3, 'Product name must be at least 3 characters'),
  sku: z.string().min(3, 'SKU is required'),
  categoryId: z.string().min(1, 'Select a category'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  price: z.coerce.number().positive('Price must be greater than 0'),
  discountAtPrice: z.coerce.number().nonnegative().optional(),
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
      discountAtPrice: 0,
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
        discountAtPrice: existingProduct.discountAtPrice ?? 0,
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
        discountAtPrice: values.discountAtPrice || undefined,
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
    <div className="space-y-6 pb-2">
        <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate('/products')}
          >
            Back
          </Button>
      <div className="relative overflow-hidden rounded-2xl border border-blue-300/20 bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-900 px-5 py-5 shadow-xl shadow-blue-950/15 sm:px-7 sm:py-6">
      
        <div className="pointer-events-none absolute -right-10 -top-24 h-64 w-64 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-72 rounded-full bg-indigo-400/15 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(96,165,250,0.22),transparent_55%)]" />
        
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          
          <div className="flex items-center gap-4">
        
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white shadow-lg shadow-blue-950/30 backdrop-blur-sm">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-200">
                Product catalog
              </p>
              <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
                {isEdit ? 'Edit Product' : 'Add New Product'}
              </h1>
              <p className="mt-1 text-xs text-blue-100/75 sm:text-sm">
                Bring your next best-seller to the storefront.
              </p>
            </div>
          </div>
          <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white shadow-sm backdrop-blur-sm">
            {isEdit ? 'Product editor' : 'New listing'}
          </span>
        </div>
      </div>

      <form
        onSubmit={handleSubmit((values) => saveMutation.mutate(values))}
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
      >
        <div className="space-y-5 lg:col-span-8">
          <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm dark:border-slate-800">
            <CardHeader className="px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
                  <Package className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <CardTitle>General Information</CardTitle>
                  <CardDescription className="mt-0.5">Start with the essentials shoppers need to know.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5 px-5 py-5 sm:px-6">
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

          <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm dark:border-slate-800">
            <CardHeader className="px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300">
                  <ImagePlus className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <CardTitle>Product Media</CardTitle>
                  <CardDescription className="mt-0.5">Showcase the details that make it special.</CardDescription>
                </div>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {images.length} / {MAX_PRODUCT_IMAGES} images
              </span>
            </CardHeader>
            <CardContent className="space-y-4 px-5 py-5 sm:px-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {images.map((src, idx) => (
                  <div
                    key={idx}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-sm dark:border-slate-800 dark:bg-slate-950"
                  >
                    <img
                      src={src}
                      alt={`Product ${idx + 1}`}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-slate-950/70 to-transparent px-3 pb-2.5 pt-8 text-[10px] font-semibold uppercase tracking-wider text-white">
                      <span>Image {idx + 1}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove image"
                      className="absolute right-2 top-2 rounded-lg bg-slate-950/70 p-2 text-white opacity-0 shadow-sm transition hover:bg-rose-600 focus:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white group-hover:opacity-100 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                {images.length < MAX_PRODUCT_IMAGES ? (
                  <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 text-slate-500 transition hover:border-indigo-400 hover:bg-indigo-50/60 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-950/40 dark:hover:border-indigo-500 dark:hover:bg-indigo-500/5 dark:hover:text-indigo-300">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-300">
                      <ImagePlus className="h-5 w-5" />
                    </span>
                    <span className="text-[11px] font-semibold">Upload image</span>
                    <span className="text-[10px] text-slate-400">JPG, PNG or WEBP</span>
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

              <div className="flex flex-col gap-2 sm:flex-row">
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
                  className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 disabled:cursor-not-allowed disabled:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:disabled:bg-slate-900"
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

          <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm dark:border-slate-800">
            <CardHeader className="px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300">
                  <Layers3 className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <CardTitle>Product Variants</CardTitle>
                  <CardDescription className="mt-0.5">Offer different sizes, colors, or configurations.</CardDescription>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={addVariantRow}
              >
                Add Variant
              </Button>
            </CardHeader>
            <CardContent className="px-5 py-5 sm:px-6">
              {variants.length === 0 ? (
                <div className="flex items-center gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-4 dark:border-slate-700 dark:bg-slate-950/40">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm dark:bg-slate-800 dark:text-slate-400">
                    <Layers3 className="h-4 w-4" />
                  </span>
                  <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    No variants yet. Add size or color options to give shoppers more ways to choose.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {variants.map((v, idx) => (
                    <div
                      key={v.id}
                      className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950/40 sm:grid-cols-12 sm:items-center"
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
                        className="h-9 min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-800 dark:bg-slate-900 sm:col-span-4"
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
                        className="h-9 min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs dark:border-slate-800 dark:bg-slate-900 sm:col-span-3"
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
                        className="h-9 min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-800 dark:bg-slate-900 sm:col-span-2"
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
                        className="h-9 min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-800 dark:bg-slate-900 sm:col-span-2"
                      />
                      <button
                        type="button"
                        onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                        className="inline-flex h-9 items-center justify-center rounded-lg text-rose-500 transition hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-500/10 sm:col-span-1 cursor-pointer"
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

        <div className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
          <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm dark:border-slate-800">
            <CardHeader className="px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300">
                  <Tags className="h-4 w-4" />
                </span>
                <div>
                  <CardTitle>Status &amp; Organization</CardTitle>
                  <CardDescription className="mt-0.5">Keep your catalog organized.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5 px-5 py-5">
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

          <Card className="overflow-hidden rounded-2xl border-slate-200/80 shadow-sm dark:border-slate-800">
            <CardHeader className="px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300">
                  <CircleDollarSign className="h-4 w-4" />
                </span>
                <div>
                  <CardTitle>Pricing &amp; Inventory</CardTitle>
                  <CardDescription className="mt-0.5">Set your price and stock levels.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5 px-5 py-5">
              <InputField
                label="Selling Price (₹)"
                type="number"
                step="0.01"
                required
                error={errors.price?.message}
                {...register('price')}
              />
              <InputField
                label="Discount on the Product (₹)"
                type="number"
                step="0.01"
                error={errors.discountAtPrice?.message}
                {...register('discountAtPrice')}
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

          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex gap-2.5">
            <Button
              variant="outline"
              className="h-10 flex-1 rounded-xl"
              onClick={() => navigate('/products')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="h-10 flex-1 rounded-xl shadow-md shadow-indigo-600/15"
              isLoading={isSubmitting || saveMutation.isPending}
            >
              {isEdit ? 'Save Changes' : 'Create Product'}
            </Button>
            </div>
            <p className="text-center text-[10px] text-slate-400 dark:text-slate-500">
              You can update your listing details at any time.
            </p>
          </div>
        </div>
      </form>
    </div>
  )
}

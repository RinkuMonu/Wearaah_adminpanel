import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CircleDollarSign, RefreshCw, Trash2 } from 'lucide-react'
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
  ConfirmModal,
  InputField,
  Modal,
  SelectField,
  TextareaField,
} from '@/components/common'
import {
  ColorVariantsManager,
  HEX_REGEX,
} from '@/components/products/ColorVariantsManager'
import { productService } from '@/services/productService'
import { useToastStore } from '@/store/useToastStore'
import type { ProductCollection, ProductColorVariant, ProductStatus } from '@/types'

const COLLECTION_OPTIONS = ['Winter', 'Summer', 'Both', 'None'] as const
type CollectionOption = (typeof COLLECTION_OPTIONS)[number]

function normalizeCollectionOption(
  collectionName?: string,
  collectionId?: string,
  collections: ProductCollection[] = [],
): CollectionOption {
  const matched = collectionId ? collections.find((c) => c.id === collectionId) : undefined
  const raw = (collectionName || matched?.name || '').trim()
  if (/winter/i.test(raw) || matched?.season === 'winter') return 'Winter'
  if (/summer/i.test(raw) || matched?.season === 'summer') return 'Summer'
  if (/^(both|all)$/i.test(raw) || /both|all\s*season/i.test(raw) || matched?.season === 'all') {
    return 'Both'
  }
  return 'None'
}
import { CURRENCY_SYMBOL } from '@/utils/format'

const productSchema = z.object({
  name: z.string().min(3, 'Product name must be at least 3 characters'),
  sku: z.string().min(3, 'SKU is required'),
  brandId: z.string().min(1, 'Select a brand'),
  categoryId: z.string().min(1, 'Select a category'),
  productType: z.string().optional(),
  collection: z.enum(COLLECTION_OPTIONS),
  isNewArrival: z.boolean().optional(),
  isTopRated: z.boolean().optional(),
  isTrending: z.boolean().optional(),
  isBestSelling: z.boolean().optional(),
  isTopCategory: z.boolean().optional(),
  isFiftyPercentDiscount: z.boolean().optional(),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  price: z.coerce.number().positive('Price must be greater than 0'),
  compareAtPrice: z.coerce.number().nonnegative().optional(),
  costPerItem: z.coerce.number().nonnegative('Cost must be 0 or greater').optional(),
  stock: z.coerce.number().int().nonnegative('Stock must be 0 or greater'),
  lowStockThreshold: z.coerce.number().int().nonnegative(),
  status: z.enum(['active', 'draft', 'archived', 'out_of_stock']),
  tagsText: z.string().optional(),
})

type ProductFormValues = z.infer<typeof productSchema>

const CATEGORY_PRODUCT_TYPES: Record<string, string[]> = {
  shirts: [
    'Formal Shirts',
    'Casual Shirts',
    'Printed Shirts',
    'Linen Shirts',
    'Checked Shirts',
    'Denim Shirts',
  ],
  tshirts: [
    'Round Neck T-Shirts',
    'Polo T-Shirts',
    'Oversized T-Shirts',
    'Printed T-Shirts',
    'Plain T-Shirts',
    'Premium T-Shirts',
  ],
  jeans: [
    'Slim Fit Jeans',
    'Regular Fit Jeans',
    'Straight Fit Jeans',
    'Baggy Fit Jeans',
    'Cargo Jeans',
    'Stretchable Jeans',
  ],
  trousers: [
    'Formal Trousers',
    'Casual Trousers',
    'Chinos',
    'Slim Fit Trousers',
    'Cotton Trousers',
  ],
  lowers: [
    'Track Pants',
    'Joggers',
    'Cargo Lowers',
    'Cotton Shorts',
    'Denim Shorts',
  ],
  winter: [
    'Hoodies',
    'Sweatshirts',
    'Casual Jackets',
    'Denim Jackets',
    'Sweaters',
  ],
}

function getProductTypesForCategory(categoryName?: string): string[] {
  const normalized = (categoryName ?? '').trim().toLowerCase()
  if (!normalized) return []
  if (normalized.includes('t-shirt') || normalized.includes('tshirt')) {
    return CATEGORY_PRODUCT_TYPES.tshirts
  }
  if (normalized.includes('shirt')) {
    return CATEGORY_PRODUCT_TYPES.shirts
  }
  if (normalized.includes('jean')) {
    return CATEGORY_PRODUCT_TYPES.jeans
  }
  if (normalized.includes('trouser') || normalized.includes('chino')) {
    return CATEGORY_PRODUCT_TYPES.trousers
  }
  if (
    normalized.includes('lower') ||
    normalized.includes('short') ||
    normalized.includes('track') ||
    normalized.includes('jogger')
  ) {
    return CATEGORY_PRODUCT_TYPES.lowers
  }
  if (
    normalized.includes('winter') ||
    normalized.includes('hoodie') ||
    normalized.includes('sweatshirt') ||
    normalized.includes('jacket')
  ) {
    return CATEGORY_PRODUCT_TYPES.winter
  }
  return []
}

function generateProductSku(name: string, categoryName?: string): string {
  const catPrefix = (categoryName || 'GEN')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, 'X')
  const namePrefix = (name || 'PRD')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, 'X')
  const suffix = Math.floor(100 + Math.random() * 900)
  return `WR-${catPrefix}-${namePrefix}-${suffix}`
}

function validateColorVariants(
  colorVariants: ProductColorVariant[],
  requireImages: boolean,
): string | null {
  if (colorVariants.length === 0) {
    return 'Add at least one color variant in Product Colors.'
  }

  const seenNames = new Set<string>()
  const seenHex = new Set<string>()

  for (let i = 0; i < colorVariants.length; i++) {
    const cv = colorVariants[i]
    const name = cv.colorName.trim()
    const hex = cv.colorCode.trim().toUpperCase()
    if (!name) return `Color variant #${i + 1} needs a color name.`
    if (!HEX_REGEX.test(hex)) return `Color "${name}" has an invalid HEX code (${hex}).`
    if (seenNames.has(name.toLowerCase())) return `Duplicate color name: "${name}".`
    if (seenHex.has(hex)) return `Duplicate color HEX code: ${hex}.`
    seenNames.add(name.toLowerCase())
    seenHex.add(hex)

    if (cv.images.length > 5) return `Color "${name}" cannot exceed 5 images.`
    if (requireImages && cv.images.length === 0) {
      return `Color "${name}" must have at least 1 image before publishing.`
    }
  }

  if (!colorVariants.some((c) => c.isDefault)) {
    return 'Mark at least one color variant as Default.'
  }
  return null
}

export function ProductFormPage() {
  const { id } = useParams<{ id: string }>()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)

  const [colorVariants, setColorVariants] = useState<ProductColorVariant[]>([
    {
      id: 'cv-initial-1',
      colorName: 'Black',
      colorCode: '#000000',
      isDefault: true,
      images: [],
    },
  ])
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [brandModalOpen, setBrandModalOpen] = useState(false)
  const [newBrandName, setNewBrandName] = useState('')
  const [newBrandTagline, setNewBrandTagline] = useState('')
  const [newBrandType, setNewBrandType] = useState<'own' | 'reseller'>('own')
  const [deleteBrandTarget, setDeleteBrandTarget] = useState<{ id: string; name: string } | null>(null)

  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategoryDesc, setNewCategoryDesc] = useState('')
  const [newCategoryImageFile, setNewCategoryImageFile] = useState<File | null>(null)
  const [newCategoryImagePreview, setNewCategoryImagePreview] = useState('')
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<{ id: string; name: string } | null>(null)
  const [skuManuallyEdited, setSkuManuallyEdited] = useState(false)
  const [discountType, setDiscountType] = useState<'fixed' | 'percentage'>('fixed')
  const [discountPercent, setDiscountPercent] = useState<number>(0)
  const [sizeType, setSizeType] = useState<'apparel' | 'numeric'>('apparel')
  const [selectedSizes, setSelectedSizes] = useState<string[]>(['M', 'L', 'XL', 'XXL'])

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => productService.listCategories(),
  })

  const { data: brands = [] } = useQuery({
    queryKey: ['brands'],
    queryFn: () => productService.listBrands(),
  })

  const { data: collections = [] } = useQuery({
    queryKey: ['collections'],
    queryFn: () => productService.listCollections(),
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
    watch,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema) as never,
    defaultValues: {
      name: '',
      sku: '',
      brandId: '',
      categoryId: '',
      productType: '',
      collection: 'None',
      isNewArrival: true,
      isTopRated: false,
      isTrending: false,
      isBestSelling: false,
      isTopCategory: false,
      isFiftyPercentDiscount: false,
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

  const selectedCategoryId = watch('categoryId')
  const selectedProductType = watch('productType')
  const selectedBrandId = watch('brandId')

  const selectedCategoryName =
    categories.find((c) => c.id === selectedCategoryId)?.name ??
    existingProduct?.categoryName ??
    ''
  const availableProductTypes = getProductTypesForCategory(selectedCategoryName)

  const watchedName = watch('name')
  const watchedPrice = watch('price')
  const watchedCompareAtPrice = watch('compareAtPrice')

  useEffect(() => {
    if (!isEdit && !skuManuallyEdited) {
      const catName = categories.find((c) => c.id === selectedCategoryId)?.name
      setValue('sku', generateProductSku(watchedName, catName))
    }
  }, [isEdit, skuManuallyEdited, watchedName, selectedCategoryId, categories, setValue])

  useEffect(() => {
    if (!isEdit && categories.length > 0 && !selectedCategoryId) {
      setValue('categoryId', categories[0].id)
    }
  }, [categories, isEdit, selectedCategoryId, setValue])

  useEffect(() => {
    if (isEdit) return
    const catName = categories.find((c) => c.id === selectedCategoryId)?.name || ''
    if (/jean|trouser|pant|bottom|jogger|chino|denim/i.test(catName)) {
      setSizeType('numeric')
      setSelectedSizes(['32', '34', '36'])
    } else if (catName) {
      setSizeType('apparel')
      setSelectedSizes(['M', 'L', 'XL', 'XXL'])
    }
  }, [isEdit, selectedCategoryId, categories])

  useEffect(() => {
    if (!isEdit && brands.length > 0 && !selectedBrandId) {
      setValue('brandId', brands[0].id)
    }
  }, [brands, isEdit, selectedBrandId, setValue])

  useEffect(() => {
    if (!selectedCategoryName) return
    if (selectedProductType && !availableProductTypes.includes(selectedProductType)) {
      setValue('productType', '')
    }
  }, [selectedCategoryId, selectedCategoryName, availableProductTypes, selectedProductType, setValue])

  useEffect(() => {
    if (existingProduct) {
      reset({
        name: existingProduct.name,
        sku: existingProduct.sku,
        brandId: existingProduct.brandId || brands[0]?.id || '',
        categoryId: existingProduct.categoryId,
        productType: existingProduct.productType || '',
        collection: normalizeCollectionOption(
          existingProduct.collectionName,
          existingProduct.collectionId,
          collections,
        ),
        isNewArrival: existingProduct.isNewArrival ?? true,
        isTopRated: existingProduct.isTopRated ?? false,
        isTrending: existingProduct.isTrending ?? false,
        isBestSelling: existingProduct.isBestSelling ?? false,
        isTopCategory: existingProduct.isTopCategory ?? false,
        isFiftyPercentDiscount: existingProduct.isFiftyPercentDiscount ?? false,
        description: existingProduct.description,
        price: existingProduct.price,
        compareAtPrice: existingProduct.compareAtPrice ?? 0,
        costPerItem: existingProduct.costPerItem,
        stock: existingProduct.stock,
        lowStockThreshold: existingProduct.lowStockThreshold,
        status: existingProduct.status,
        tagsText: existingProduct.tags.join(', '),
      })
      if (existingProduct.colorVariants && existingProduct.colorVariants.length > 0) {
        setColorVariants(existingProduct.colorVariants)
      } else if (existingProduct.images.length > 0) {
        setColorVariants([
          {
            id: 'cv-legacy-default',
            colorName: 'Default',
            colorCode: '#000000',
            isDefault: true,
            images: existingProduct.images.slice(0, 5).map((url, idx) => ({
              url,
              isPrimary: idx === 0,
              position: idx + 1,
            })),
          },
        ])
      }
    }
  }, [existingProduct, reset])

  const saveMutation = useMutation({
    mutationFn: async (values: ProductFormValues) => {
      if (availableProductTypes.length > 0 && !values.productType?.trim()) {
        setError('productType', {
          type: 'manual',
          message: 'Select a product type / style',
        })
        throw new Error('Select a product type / style for the chosen category.')
      }

      const validationError = validateColorVariants(
        colorVariants,
        values.status !== 'draft',
      )
      if (validationError) {
        throw new Error(validationError)
      }

      const sellingPrice = Number(values.price) || 0
      const resolvedCompareAtPrice =
        discountType === 'percentage' && discountPercent > 0 && discountPercent < 100
          ? Math.round(sellingPrice / (1 - discountPercent / 100))
          : values.compareAtPrice || undefined

      const defaultColor = colorVariants.find((c) => c.isDefault) ?? colorVariants[0]
      const cat = categories.find((c) => c.id === values.categoryId)
      const matchedCol =
        values.collection === 'None'
          ? undefined
          : collections.find((c) => {
              if (values.collection === 'Winter') {
                return c.season === 'winter' || /winter/i.test(c.name)
              }
              if (values.collection === 'Summer') {
                return c.season === 'summer' || /summer/i.test(c.name)
              }
              return c.season === 'all' || /both|all/i.test(c.name)
            })
      const payload = {
        name: values.name,
        slug: values.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        sku: values.sku,
        brandId: values.brandId,
        categoryId: values.categoryId,
        categoryName: cat?.name ?? 'Essentials',
        productType: values.productType?.trim() || undefined,
        subCategoryId: existingProduct?.subCategoryId,
        collectionId: matchedCol?.id || undefined,
        collectionName: values.collection === 'None' ? '' : values.collection,
        isNewArrival: Boolean(values.isNewArrival),
        isTopRated: Boolean(values.isTopRated),
        isTrending: Boolean(values.isTrending),
        isBestSelling: Boolean(values.isBestSelling),
        isTopCategory: Boolean(values.isTopCategory),
        isFiftyPercentDiscount: Boolean(values.isFiftyPercentDiscount),
        description: values.description,
        price: sellingPrice,
        compareAtPrice: resolvedCompareAtPrice,
        costPerItem: values.costPerItem ?? 0,
        stock: values.stock,
        lowStockThreshold: values.lowStockThreshold,
        status: values.status as ProductStatus,
        images: defaultColor.images.map((i) => i.url),
        colorVariants,
        sizes: selectedSizes.length > 0 ? selectedSizes : ['M', 'L', 'XL', 'XXL'],
        variants: existingProduct?.variants ?? [],
        tags: (values.tagsText ?? '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      }
      setUploadProgress(0)
      try {
        if (isEdit && id) {
          return await productService.update(id, payload, setUploadProgress)
        }
        return await productService.create(payload, setUploadProgress)
      } finally {
        setUploadProgress(null)
      }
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
        title: err instanceof Error ? err.message : 'Failed to save product',
      })
    },
  })

  const createBrandMutation = useMutation({
    mutationFn: () =>
      productService.createBrand({
        name: newBrandName.trim(),
        tagline: newBrandTagline.trim() || undefined,
        brandType: newBrandType,
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['brands'] })
      setValue('brandId', created.id)
      addToast({ variant: 'success', title: `Brand "${created.name}" added` })
      setBrandModalOpen(false)
      setNewBrandName('')
      setNewBrandTagline('')
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to create brand',
      })
    },
  })

  const deleteBrandMutation = useMutation({
    mutationFn: (brandId: string) => productService.deleteBrand(brandId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brands'] })
      setValue('brandId', '')
      addToast({ variant: 'success', title: 'Brand deleted' })
      setDeleteBrandTarget(null)
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to delete brand',
      })
    },
  })

  const createCategoryMutation = useMutation({
    mutationFn: () =>
      productService.createCategory({
        name: newCategoryName.trim(),
        slug: newCategoryName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description: newCategoryDesc.trim() || newCategoryName.trim(),
        status: 'active',
        showOnHome: true,
        imageFile: newCategoryImageFile,
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setValue('categoryId', created.id)
      addToast({ variant: 'success', title: `Category "${created.name}" added` })
      setCategoryModalOpen(false)
      setNewCategoryName('')
      setNewCategoryDesc('')
      setNewCategoryImageFile(null)
      setNewCategoryImagePreview('')
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to create category',
      })
    },
  })

  const deleteCategoryMutation = useMutation({
    mutationFn: (catId: string) => productService.deleteCategory(catId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setValue('categoryId', '')
      addToast({ variant: 'success', title: 'Category deleted' })
      setDeleteCategoryTarget(null)
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to delete category',
      })
    },
  })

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

          {/* Color-Wise Product Variants & Galleries */}
          <ColorVariantsManager
            value={colorVariants}
            onChange={setColorVariants}
            uploadProgress={uploadProgress}
          />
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
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Brand <span className="text-rose-500">*</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setBrandModalOpen(true)}
                    className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400 cursor-pointer"
                  >
                    + Add Brand
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    {...register('brandId')}
                    className="w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {brands.length === 0 ? (
                      <option value="">No brands available — add one</option>
                    ) : (
                      brands.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))
                    )}
                  </select>
                  {selectedBrandId && (
                    <button
                      type="button"
                      title="Delete selected brand"
                      aria-label="Delete selected brand"
                      onClick={() => {
                        const found = brands.find((b) => b.id === selectedBrandId)
                        if (found) setDeleteBrandTarget(found)
                      }}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-800 dark:hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                {errors.brandId?.message && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    {errors.brandId.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Category <span className="text-rose-500">*</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setCategoryModalOpen(true)}
                    className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400 cursor-pointer"
                  >
                    + Add Category
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    {...register('categoryId')}
                    className="w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {categories.length === 0 ? (
                      <option value="">No categories available — add one</option>
                    ) : (
                      categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))
                    )}
                  </select>
                  {selectedCategoryId && (
                    <button
                      type="button"
                      title="Delete selected category"
                      aria-label="Delete selected category"
                      onClick={() => {
                        const found = categories.find((c) => c.id === selectedCategoryId)
                        if (found) setDeleteCategoryTarget({ id: found.id, name: found.name })
                      }}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-800 dark:hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                {errors.categoryId?.message && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    {errors.categoryId.message}
                  </p>
                )}
              </div>

              {selectedCategoryId && availableProductTypes.length > 0 && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Product Type / Style <span className="text-rose-500">*</span>
                  </label>
                  <select
                    {...register('productType', {
                      onChange: () => clearErrors('productType'),
                    })}
                    className="w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="">Select product type / style</option>
                    {availableProductTypes.map((typeOption) => (
                      <option key={typeOption} value={typeOption}>
                        {typeOption}
                      </option>
                    ))}
                  </select>
                  {errors.productType?.message && (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      {errors.productType.message}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Collection
                  </span>
                  <select
                    {...register('collection')}
                    className="w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {COLLECTION_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Available Sizes
                  </p>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] dark:border-slate-800 dark:bg-slate-900">
                    <button
                      type="button"
                      onClick={() => {
                        setSizeType('apparel')
                        setSelectedSizes(['M', 'L', 'XL', 'XXL'])
                      }}
                      className={`rounded-md px-2 py-0.5 font-medium transition cursor-pointer ${
                        sizeType === 'apparel'
                          ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-slate-100'
                          : 'text-slate-500'
                      }`}
                    >
                      Shirt / Top
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSizeType('numeric')
                        setSelectedSizes(['32', '34', '36'])
                      }}
                      className={`rounded-md px-2 py-0.5 font-medium transition cursor-pointer ${
                        sizeType === 'numeric'
                          ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-slate-100'
                          : 'text-slate-500'
                      }`}
                    >
                      Jeans / Waist
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(sizeType === 'apparel'
                    ? ['S', 'M', 'L', 'XL', 'XXL']
                    : ['28', '30', '32', '34', '36', '38']
                  ).map((sz) => {
                    const active = selectedSizes.includes(sz)
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() =>
                          setSelectedSizes((prev) =>
                            prev.includes(sz)
                              ? prev.length > 1
                                ? prev.filter((item) => item !== sz)
                                : prev
                              : [...prev, sz],
                          )
                        }
                        className={`min-w-10 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                          active
                            ? 'border-brand-600 bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400'
                        }`}
                      >
                        {sz}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Show on Website Home Sections
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      {...register('isNewArrival')}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span>New Arrival</span>
                  </label>
                  <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      {...register('isTopRated')}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span>Top Products</span>
                  </label>
                  <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      {...register('isTrending')}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span>Trending</span>
                  </label>
                  <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      {...register('isBestSelling')}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span>Best Selling</span>
                  </label>
                  <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      {...register('isTopCategory')}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span>Top Categories</span>
                  </label>
                  <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      {...register('isFiftyPercentDiscount')}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span>50% Discount</span>
                  </label>
                </div>
              </div>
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
                label={`Selling Price (${CURRENCY_SYMBOL})`}
                type="number"
                step="0.01"
                required
                error={errors.price?.message}
                {...register('price')}
              />
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Discount ({discountType === 'percentage' ? '%' : CURRENCY_SYMBOL})
                  </label>
                  <select
                    value={discountType}
                    onChange={(e) => {
                      const next = e.target.value as 'fixed' | 'percentage'
                      setDiscountType(next)
                      const basePrice = Number(watchedPrice) || 0
                      if (next === 'percentage' && basePrice > 0 && Number(watchedCompareAtPrice) > basePrice) {
                        const pct = Math.round(
                          ((Number(watchedCompareAtPrice) - basePrice) / Number(watchedCompareAtPrice)) * 100,
                        )
                        setDiscountPercent(Math.min(95, Math.max(0, pct)))
                      }
                    }}
                    aria-label="Discount type"
                    className="h-7 cursor-pointer rounded-md border border-slate-200 bg-slate-50 px-2 text-xs font-medium text-slate-700 focus:border-brand-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <option value="fixed">Price ({CURRENCY_SYMBOL})</option>
                    <option value="percentage">Percentage (%)</option>
                  </select>
                </div>

                {discountType === 'fixed' ? (
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 1299"
                    {...register('compareAtPrice')}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  />
                ) : (
                  <input
                    type="number"
                    min={0}
                    max={95}
                    step="1"
                    value={discountPercent}
                    onChange={(e) => {
                      const pct = Math.min(95, Math.max(0, Number(e.target.value) || 0))
                      setDiscountPercent(pct)
                      const basePrice = Number(watchedPrice) || 0
                      if (basePrice > 0 && pct > 0 && pct < 100) {
                        setValue('compareAtPrice', Math.round(basePrice / (1 - pct / 100)))
                      } else {
                        setValue('compareAtPrice', 0)
                      }
                    }}
                    placeholder="e.g. 20"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  />
                )}

                {discountType === 'percentage' && discountPercent > 0 && Number(watchedPrice) > 0 && (
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                    MRP: {CURRENCY_SYMBOL}
                    {Math.round(Number(watchedPrice) / (1 - discountPercent / 100))} ({discountPercent}% off)
                  </p>
                )}
                {discountType === 'fixed' &&
                  Number(watchedCompareAtPrice) > Number(watchedPrice) &&
                  Number(watchedPrice) > 0 && (
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                      {Math.round(
                        ((Number(watchedCompareAtPrice) - Number(watchedPrice)) /
                          Number(watchedCompareAtPrice)) *
                          100,
                      )}
                      % off from {CURRENCY_SYMBOL}
                      {Number(watchedCompareAtPrice)}
                    </p>
                  )}
                {errors.compareAtPrice?.message && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    {errors.compareAtPrice.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    SKU <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const catName = categories.find((c) => c.id === selectedCategoryId)?.name
                      setSkuManuallyEdited(false)
                      setValue('sku', generateProductSku(watchedName, catName), {
                        shouldValidate: true,
                      })
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline dark:text-brand-400 cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Auto Generate
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="WR-OUT-101"
                  {...register('sku', {
                    onChange: () => setSkuManuallyEdited(true),
                  })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                />
                {errors.sku?.message && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    {errors.sku.message}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <InputField
                  label="Quantity"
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

          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col-reverse gap-2.5 sm:flex-row lg:flex-col xl:flex-row">
              <Button
                variant="outline"
                className="h-10 w-full rounded-xl whitespace-nowrap sm:flex-1 lg:w-full xl:flex-1"
                onClick={() => navigate('/products')}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                className="h-10 w-full rounded-xl whitespace-nowrap shadow-md shadow-indigo-600/15 sm:flex-1 lg:w-full xl:flex-1"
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

      <Modal
        open={brandModalOpen}
        onClose={() => setBrandModalOpen(false)}
        title="Add New Brand"
        description="Create an active brand and assign it to this product."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setBrandModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={createBrandMutation.isPending}
              onClick={() => {
                if (newBrandName.trim().length < 2) {
                  addToast({ variant: 'error', title: 'Brand name must be at least 2 characters' })
                  return
                }
                createBrandMutation.mutate()
              }}
            >
              Add Brand
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <InputField
            label="Brand Name"
            required
            value={newBrandName}
            onChange={(e) => setNewBrandName(e.target.value)}
            placeholder="e.g. Wearaah Studio"
          />
          <InputField
            label="Tagline"
            value={newBrandTagline}
            onChange={(e) => setNewBrandTagline(e.target.value)}
            placeholder="Optional short tagline"
          />
          <SelectField
            label="Brand Type"
            value={newBrandType}
            onChange={(e) => setNewBrandType(e.target.value as 'own' | 'reseller')}
            options={[
              { label: 'Own Brand', value: 'own' },
              { label: 'Reseller', value: 'reseller' },
            ]}
          />
        </div>
      </Modal>

      <Modal
        open={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        title="Add New Category"
        description="Create an active category and assign it to this product."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setCategoryModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={createCategoryMutation.isPending}
              onClick={() => {
                if (!newCategoryName.trim()) {
                  addToast({
                    variant: 'error',
                    title: 'Category name is required',
                  })
                  return
                }
                createCategoryMutation.mutate()
              }}
            >
              Add Category
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <label className="relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-slate-300 bg-slate-50 text-[10px] font-medium text-slate-500 hover:border-brand-500 dark:border-slate-700 dark:bg-slate-900">
              {newCategoryImagePreview ? (
                <img
                  src={newCategoryImagePreview}
                  alt="Category preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>+ Image</span>
              )}
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  e.currentTarget.value = ''
                  if (!file) return
                  setNewCategoryImageFile(file)
                  const reader = new FileReader()
                  reader.onload = () => {
                    if (typeof reader.result === 'string') setNewCategoryImagePreview(reader.result)
                  }
                  reader.readAsDataURL(file)
                }}
                className="hidden"
              />
            </label>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Upload circular category image for the website homepage.
            </div>
          </div>
          <InputField
            label="Category Name"
            required
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="e.g. Blazers & Coats"
          />
          <TextareaField
            label="Description"
            value={newCategoryDesc}
            onChange={(e) => setNewCategoryDesc(e.target.value)}
            placeholder="Short description for storefront category..."
          />
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteBrandTarget)}
        onClose={() => setDeleteBrandTarget(null)}
        onConfirm={() => deleteBrandTarget && deleteBrandMutation.mutate(deleteBrandTarget.id)}
        isLoading={deleteBrandMutation.isPending}
        title="Delete Brand"
        message={`Are you sure you want to delete brand "${deleteBrandTarget?.name}"?`}
        confirmLabel="Delete Brand"
      />

      <ConfirmModal
        open={Boolean(deleteCategoryTarget)}
        onClose={() => setDeleteCategoryTarget(null)}
        onConfirm={() =>
          deleteCategoryTarget && deleteCategoryMutation.mutate(deleteCategoryTarget.id)
        }
        isLoading={deleteCategoryMutation.isPending}
        title="Delete Category"
        message={`Are you sure you want to delete category "${deleteCategoryTarget?.name}"?`}
        confirmLabel="Delete Category"
      />

    </div>
  )
}

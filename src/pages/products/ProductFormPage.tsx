import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CircleDollarSign, Plus, RefreshCw, Trash2 } from 'lucide-react'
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
import type { CollectionSeason, ProductColorVariant, ProductStatus, ProductVariant } from '@/types'
import { CURRENCY_SYMBOL } from '@/utils/format'

const productSchema = z.object({
  name: z.string().min(3, 'Product name must be at least 3 characters'),
  sku: z.string().min(3, 'SKU is required'),
  brandId: z.string().min(1, 'Select a brand'),
  categoryId: z.string().min(1, 'Select a category'),
  subCategoryId: z.string().optional(),
  collectionId: z.string().optional(),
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
  const [variants, setVariants] = useState<ProductVariant[]>([])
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
  const [collectionModalOpen, setCollectionModalOpen] = useState(false)
  const [newCollectionName, setNewCollectionName] = useState('')
  const [newCollectionDesc, setNewCollectionDesc] = useState('')
  const [newCollectionSeason, setNewCollectionSeason] = useState<CollectionSeason>('summer')
  const [newCollectionImageFile, setNewCollectionImageFile] = useState<File | null>(null)
  const [newCollectionImagePreview, setNewCollectionImagePreview] = useState('')
  const [deleteCollectionTarget, setDeleteCollectionTarget] = useState<{ id: string; name: string } | null>(null)
  const [subCategoryModalOpen, setSubCategoryModalOpen] = useState(false)
  const [newSubCategoryName, setNewSubCategoryName] = useState('')
  const [deleteSubCategoryTarget, setDeleteSubCategoryTarget] = useState<{ id: string; name: string } | null>(null)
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
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema) as never,
    defaultValues: {
      name: '',
      sku: '',
      brandId: '',
      categoryId: '',
      subCategoryId: '',
      collectionId: '',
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
  const selectedSubCategoryId = watch('subCategoryId')
  const selectedBrandId = watch('brandId')
  const selectedCollectionId = watch('collectionId')

  const { data: subcategories = [] } = useQuery({
    queryKey: ['subcategories', selectedCategoryId],
    queryFn: () => productService.listSubCategories(selectedCategoryId),
    enabled: Boolean(selectedCategoryId),
  })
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
    if (existingProduct) {
      reset({
        name: existingProduct.name,
        sku: existingProduct.sku,
        brandId: existingProduct.brandId || brands[0]?.id || '',
        categoryId: existingProduct.categoryId,
        subCategoryId: existingProduct.subCategoryId || '',
        collectionId:
          existingProduct.collectionId ||
          collections.find((c) => c.name === existingProduct.collectionName)?.id ||
          '',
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
      setVariants(existingProduct.variants)
    }
  }, [existingProduct, reset])

  const saveMutation = useMutation({
    mutationFn: async (values: ProductFormValues) => {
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
      const col = collections.find((c) => c.id === values.collectionId)
      const payload = {
        name: values.name,
        slug: values.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        sku: values.sku,
        brandId: values.brandId,
        categoryId: values.categoryId,
        categoryName: cat?.name ?? 'Essentials',
        subCategoryId: values.subCategoryId || undefined,
        collectionId: col?.id || undefined,
        collectionName: col?.name || '',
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
        variants,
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

  const createCollectionMutation = useMutation({
    mutationFn: () =>
      productService.createCollection({
        name: newCollectionName.trim(),
        slug: newCollectionName.trim().toLowerCase().replace(/\s+/g, '-'),
        description: newCollectionDesc.trim() || `${newCollectionName.trim()} collection`,
        season: newCollectionSeason,
        status: 'active',
        showOnHome: true,
        imageFile: newCollectionImageFile,
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      setValue('collectionId', created.id)
      addToast({ variant: 'success', title: `Collection "${created.name}" added` })
      setCollectionModalOpen(false)
      setNewCollectionName('')
      setNewCollectionDesc('')
      setNewCollectionSeason('summer')
      setNewCollectionImageFile(null)
      setNewCollectionImagePreview('')
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to create collection',
      })
    },
  })

  const deleteCollectionMutation = useMutation({
    mutationFn: (colId: string) => productService.deleteCollection(colId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      setValue('collectionId', '')
      addToast({ variant: 'success', title: 'Collection deleted' })
      setDeleteCollectionTarget(null)
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to delete collection',
      })
    },
  })

  const createSubCategoryMutation = useMutation({
    mutationFn: () =>
      productService.createSubCategory({
        name: newSubCategoryName.trim(),
        categoryId: selectedCategoryId,
        sizeType: sizeType === 'numeric' ? 'numeric' : 'alpha',
        wearType: /jean|trouser|pant|lower|short|jogger|chino/i.test(
          categories.find((c) => c.id === selectedCategoryId)?.name || '',
        )
          ? 'bottomwear'
          : 'topwear',
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['subcategories', selectedCategoryId] })
      queryClient.invalidateQueries({ queryKey: ['subcategories-all'] })
      setValue('subCategoryId', created.id)
      addToast({ variant: 'success', title: `Subcategory "${created.name}" added` })
      setSubCategoryModalOpen(false)
      setNewSubCategoryName('')
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to create subcategory',
      })
    },
  })

  const deleteSubCategoryMutation = useMutation({
    mutationFn: (subId: string) => productService.deleteSubCategory(subId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subcategories', selectedCategoryId] })
      queryClient.invalidateQueries({ queryKey: ['subcategories-all'] })
      setValue('subCategoryId', '')
      addToast({ variant: 'success', title: 'Subcategory deleted' })
      setDeleteSubCategoryTarget(null)
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to delete subcategory',
      })
    },
  })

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

          {/* Color-Wise Product Variants & Galleries */}
          <ColorVariantsManager
            value={colorVariants}
            onChange={setColorVariants}
            uploadProgress={uploadProgress}
          />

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

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Subcategory
                  </span>
                  {selectedCategoryId && (
                    <button
                      type="button"
                      onClick={() => setSubCategoryModalOpen(true)}
                      className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400 cursor-pointer"
                    >
                      + Add Subcategory
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <select
                    {...register('subCategoryId')}
                    disabled={!selectedCategoryId}
                    className="w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="">
                      {subcategories.length === 0
                        ? 'No subcategories for this category'
                        : 'Select subcategory (optional)'}
                    </option>
                    {subcategories.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.name}
                      </option>
                    ))}
                  </select>
                  {selectedSubCategoryId && (
                    <button
                      type="button"
                      title="Delete selected subcategory"
                      aria-label="Delete selected subcategory"
                      onClick={() => {
                        const found = subcategories.find((s) => s.id === selectedSubCategoryId)
                        if (found) setDeleteSubCategoryTarget({ id: found.id, name: found.name })
                      }}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-800 dark:hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Collection
                  </span>
                  <button
                    type="button"
                    onClick={() => setCollectionModalOpen(true)}
                    className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400 cursor-pointer"
                  >
                    + Add Collection
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    {...register('collectionId')}
                    className="w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="">None (No collection)</option>
                    {collections.map((col) => (
                      <option key={col.id} value={col.id}>
                        {col.name}
                      </option>
                    ))}
                  </select>
                  {selectedCollectionId && (
                    <button
                      type="button"
                      title="Delete selected collection"
                      aria-label="Delete selected collection"
                      onClick={() => {
                        const found = collections.find((c) => c.id === selectedCollectionId)
                        if (found) setDeleteCollectionTarget({ id: found.id, name: found.name })
                      }}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-800 dark:hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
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

      <Modal
        open={collectionModalOpen}
        onClose={() => setCollectionModalOpen(false)}
        title="Add New Collection"
        footer={
          <>
            <Button variant="outline" onClick={() => setCollectionModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={createCollectionMutation.isPending}
              disabled={!newCollectionName.trim()}
              onClick={() => {
                if (!newCollectionName.trim()) {
                  addToast({ variant: 'error', title: 'Collection name is required' })
                  return
                }
                createCollectionMutation.mutate()
              }}
            >
              Add Collection
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <label className="relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-slate-300 bg-slate-50 text-[10px] font-medium text-slate-500 hover:border-brand-500 dark:border-slate-700 dark:bg-slate-900">
              {newCollectionImagePreview ? (
                <img
                  src={newCollectionImagePreview}
                  alt="Collection preview"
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
                  setNewCollectionImageFile(file)
                  const reader = new FileReader()
                  reader.onload = () => {
                    if (typeof reader.result === 'string') setNewCollectionImagePreview(reader.result)
                  }
                  reader.readAsDataURL(file)
                }}
                className="hidden"
              />
            </label>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Upload collection image for the website storefront.
            </div>
          </div>
          <InputField
            label="Collection Name"
            required
            value={newCollectionName}
            onChange={(e) => setNewCollectionName(e.target.value)}
            placeholder="e.g. Summer Collection, Winter Collection"
          />
          <SelectField
            label="Season"
            value={newCollectionSeason}
            onChange={(e) => setNewCollectionSeason(e.target.value as CollectionSeason)}
            options={[
              { label: 'Summer', value: 'summer' },
              { label: 'Winter', value: 'winter' },
              { label: 'All Seasons', value: 'all' },
            ]}
          />
          <TextareaField
            label="Description"
            value={newCollectionDesc}
            onChange={(e) => setNewCollectionDesc(e.target.value)}
            placeholder="Short description for storefront collection..."
          />
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteCollectionTarget)}
        onClose={() => setDeleteCollectionTarget(null)}
        onConfirm={() =>
          deleteCollectionTarget && deleteCollectionMutation.mutate(deleteCollectionTarget.id)
        }
        isLoading={deleteCollectionMutation.isPending}
        title="Delete Collection"
        message={`Are you sure you want to delete collection "${deleteCollectionTarget?.name}"?`}
        confirmLabel="Delete Collection"
      />

      <Modal
        open={subCategoryModalOpen}
        onClose={() => setSubCategoryModalOpen(false)}
        title="Add New Subcategory"
        footer={
          <>
            <Button variant="outline" onClick={() => setSubCategoryModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={createSubCategoryMutation.isPending}
              disabled={!newSubCategoryName.trim() || !selectedCategoryId}
              onClick={() => createSubCategoryMutation.mutate()}
            >
              Add Subcategory
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <InputField
            label="Subcategory Name"
            required
            value={newSubCategoryName}
            onChange={(e) => setNewSubCategoryName(e.target.value)}
            placeholder="e.g. Formal Shirts, Slim Fit Jeans"
          />
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteSubCategoryTarget)}
        onClose={() => setDeleteSubCategoryTarget(null)}
        onConfirm={() =>
          deleteSubCategoryTarget && deleteSubCategoryMutation.mutate(deleteSubCategoryTarget.id)
        }
        isLoading={deleteSubCategoryMutation.isPending}
        title="Delete Subcategory"
        message={`Are you sure you want to delete subcategory "${deleteSubCategoryTarget?.name}"?`}
        confirmLabel="Delete Subcategory"
      />
    </div>
  )
}

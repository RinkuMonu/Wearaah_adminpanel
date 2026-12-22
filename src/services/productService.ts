
import axios from 'axios'
import { API_BASE_URL, apiClient } from '@/services/apiClient'
import type {
  CollectionSeason,
  PaginatedResponse,
  Product,
  ProductCategory,
  ProductCollection,
  ProductColorVariant,
  ProductStatus,
  ProductSubCategory,
  SubCategorySizeType,
  SubCategoryWearType,
} from '@/types'

const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '')
const LIVE_MEDIA_ORIGIN = 'https://api.wearaah.com'

export function resolveMediaUrl(path?: string): string {
  if (!path) return ''
  let cleaned = path.trim().replace(/\\/g, '/')
  if (!cleaned) return ''
  if (cleaned.startsWith('data:') || cleaned.startsWith('blob:')) {
    return cleaned
  }
  cleaned = cleaned.replace(/^https?:\/\/[^/]+\/api\/uploads\//i, '/uploads/')
  if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
    return cleaned
  }
  if (/^\d+-[^/]+$/i.test(cleaned)) {
    cleaned = `/uploads/${cleaned}`
  }
  return `${BACKEND_ORIGIN}${cleaned.startsWith('/') ? cleaned : `/${cleaned}`}`
}

/**
 * When running locally against the shared MongoDB database, files uploaded on
 * production are not present in local `uploads/`. Fall back to the live origin once.
 */
export function tryLiveUploadFallback(
  target: HTMLImageElement | HTMLVideoElement,
): boolean {
  if (target.dataset.liveUploadTried === 'true') return false
  const src = target.getAttribute('src') || target.currentSrc || target.src || ''
  if (!src) return false
  const uploadIdx = src.toLowerCase().indexOf('/uploads/')
  if (uploadIdx === -1) return false
  const isLocal =
    /localhost|127\.0\.0\.1/i.test(src) ||
    (typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))
  if (!isLocal) return false

  target.dataset.liveUploadTried = 'true'
  const liveUrl = `${LIVE_MEDIA_ORIGIN}${src.slice(uploadIdx)}`
  if (target.src !== liveUrl) {
    target.src = liveUrl
    return true
  }
  return false
}

export interface ProductQueryParams {
  search?: string
  categoryId?: string
  status?: ProductStatus | 'all'
  page?: number
  pageSize?: number
}

export interface BrandOption {
  id: string
  name: string
}

export type LegacyProductCreatePayload = Omit<
  Product,
  'id' | 'createdAt' | 'updatedAt' | 'salesCount' | 'rating'
> & {
  colorVariants?: ProductColorVariant[]
}

function appendColorVariantsToFormData(
  formData: FormData,
  colorVariants: ProductColorVariant[],
): void {
  const serialized = colorVariants.map((cv, cIdx) => ({
    colorName: cv.colorName.trim(),
    colorCode: cv.colorCode.trim().toUpperCase(),
    isDefault: cv.isDefault,
    images: cv.images.map((img, iIdx) => {
      const uploadKey = `colorFile_${cIdx}_${iIdx}`
      if (img.file) {
        formData.append(uploadKey, img.file)
        return { uploadKey, isPrimary: iIdx === 0, position: iIdx + 1 }
      }
      if (img.url.startsWith('data:')) {
        const file = dataUrlToFile(img.url, `color-${cIdx}-${iIdx}.jpg`)
        if (file) {
          formData.append(uploadKey, file)
          return { uploadKey, isPrimary: iIdx === 0, position: iIdx + 1 }
        }
      }
      return {
        url: img.url.replace(BACKEND_ORIGIN, ''),
        isPrimary: iIdx === 0,
        position: iIdx + 1,
      }
    }),
  }))

  formData.append('colorVariants', JSON.stringify(serialized))
}

function dataUrlToFile(dataUrl: string, filename: string): File | null {
  try {
    const [header, base64] = dataUrl.split(',')
    if (!header || !base64) return null
    const mimeMatch = header.match(/data:(.*?);/)
    const mime = mimeMatch?.[1] || 'image/jpeg'
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
    return new File([bytes], filename, { type: mime })
  } catch {
    return null
  }
}

export interface SubCategoryOption {
  id: string
  name: string
  categoryId: string
}

export interface CreateProductPayload {
  name: string
  description: string
  brandId: string
  categoryId: string
  subCategoryId?: string
  productType?: string
  hsnCode?: string
  gender: string
  status: 'pending' | 'draft'
  keywords?: string
  sellingPrice: number
  mrp?: number
  costPrice?: number
  stock: number
  lowStockThreshold: number
  sku?: string
  sizes?: string[]
  files: File[]
}

interface BackendVariant {
  _id?: string
  sku?: string
  size?: string
  color?: string
  stock?: number
  pricing?: {
    sellingPrice?: number
    mrp?: number
  }
}

interface BackendProduct {
  _id: string
  name?: string
  slug?: string
  description?: string
  hsnCode?: string
  gender?: string[]
  categoryId?: string | { _id?: string; name?: string }
  subCategoryId?: string | { _id?: string; name?: string }
  brandId?: string | { _id?: string; name?: string }
  brand?: string
  category?: string
  categoryName?: string
  productType?: string
  productImage?: string[]
  productVideo?: {
    url?: string
    originalName?: string
    uploadedAt?: string
  } | null
  colorVariants?: Array<{
    _id?: string
    colorName?: string
    colorCode?: string
    isDefault?: boolean
    images?: Array<{
      url?: string
      isPrimary?: boolean
      position?: number
    }>
  }>
  keywords?: string[]
  status?: string
  isActive?: boolean
  startingPrice?: number
  mrp?: number
  totalStock?: number
  lowStockThreshold?: number
  sku?: string
  variants?: BackendVariant[]
  collectionId?: string | { _id: string; name?: string }
  collectionName?: string
  isNewArrival?: boolean
  isTopRated?: boolean
  isTrending?: boolean
  isBestSelling?: boolean
  isTopCategory?: boolean
  isFiftyPercentDiscount?: boolean
  createdAt?: string
  updatedAt?: string
}

/**
 * Product status mapping:
 * 1. Rejected / inactive products are archived.
 * 2. Zero-stock products are out of stock.
 * 3. Draft / pending products are drafts.
 * 4. Remaining products are active.
 */
function mapBackendProductStatus(
  p: BackendProduct,
  totalStock: number,
): ProductStatus {
  if (p.status === 'rejected' || p.isActive === false) {
    return 'archived'
  }

  if (
    (p.variants && p.variants.length > 0 && totalStock <= 0) ||
    (p.totalStock !== undefined && Number(p.totalStock) <= 0)
  ) {
    return 'out_of_stock'
  }

  if (p.status === 'draft' || p.status === 'pending') {
    return 'draft'
  }

  return 'active'
}

function toText(val: unknown): string {
  if (typeof val === 'string') return val
  if (typeof val === 'number') return String(val)
  if (typeof val === 'object' && val !== null && 'name' in val) {
    const n = (val as { name?: unknown }).name
    return typeof n === 'string' ? n : ''
  }
  return ''
}

function mapBackendProduct(p: BackendProduct, categoryMap?: Map<string, string>): Product {
  const catId =
    typeof p.categoryId === 'object' && p.categoryId !== null
      ? p.categoryId._id || ''
      : p.categoryId || ''

  const catName =
    toText(p.categoryName) ||
    toText(p.category) ||
    (typeof p.categoryId === 'object' && p.categoryId !== null
      ? toText(p.categoryId.name)
      : '') ||
    categoryMap?.get(catId) ||
    'Uncategorized'

  const variants = (p.variants ?? []).map((v, idx) => ({
    id: v._id || `${p._id}-var-${idx}`,
    name: [v.color, v.size].filter(Boolean).join(' / ') || `Variant ${idx + 1}`,
    sku: v.sku || p.hsnCode || '',
    price: Number(v.pricing?.sellingPrice ?? p.startingPrice ?? 0),
    stock: Number(v.stock ?? 0),
    attributes: {
      ...(v.color ? { Color: v.color } : {}),
      ...(v.size ? { Size: v.size } : {}),
    },
  }))

  const totalStock =
    p.totalStock !== undefined
      ? Number(p.totalStock)
      : variants.reduce((sum, v) => sum + v.stock, 0)

  const price = Number(p.startingPrice ?? variants[0]?.price ?? 0)
  const compareAtPrice = Number(p.mrp ?? p.variants?.[0]?.pricing?.mrp ?? 0) || undefined

  const colorVariants: ProductColorVariant[] = (p.colorVariants ?? []).map((cv, idx) => ({
    id: cv._id || `${p._id}-cv-${idx}`,
    colorName: cv.colorName || `Color ${idx + 1}`,
    colorCode: cv.colorCode || '#000000',
    isDefault: Boolean(cv.isDefault),
    images: (cv.images ?? [])
      .slice()
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
      .map((img, imgIdx) => ({
        url: resolveMediaUrl(img.url),
        isPrimary: img.isPrimary ?? imgIdx === 0,
        position: img.position ?? imgIdx + 1,
      }))
      .filter((img) => Boolean(img.url)),
  }))

  const defaultColor = colorVariants.find((c) => c.isDefault) ?? colorVariants[0]
  const fallbackImages = (p.productImage ?? []).map(resolveMediaUrl).filter(Boolean)

  const primaryImages =
    defaultColor && defaultColor.images.length > 0
      ? defaultColor.images.map((i) => i.url)
      : fallbackImages

  const brandId =
    typeof p.brandId === 'object' && p.brandId !== null
      ? p.brandId._id || ''
      : p.brandId || ''

  const brandName =
    toText(p.brand) ||
    (typeof p.brandId === 'object' && p.brandId !== null
      ? toText(p.brandId.name)
      : '') ||
    ''

  const PRODUCT_TYPE_STORAGE_KEY = 'wearaah_product_types_v1'
  let storedProductType: string | undefined
  let storedCollectionName: string | undefined
  try {
    const raw = window.localStorage.getItem(PRODUCT_TYPE_STORAGE_KEY)
    if (raw) {
      const map = JSON.parse(raw) as Record<string, string>
      storedProductType = map[p._id]
    }
    const rawCol = window.localStorage.getItem('wearaah_product_collections_v1')
    if (rawCol) {
      const colMap = JSON.parse(rawCol) as Record<string, string>
      storedCollectionName = colMap[p._id]
    }
  } catch {
    // Ignore storage errors
  }

  return {
    id: p._id,
    name: toText(p.name) || 'Untitled Product',
    slug: toText(p.slug),
    sku: toText(p.sku) || toText(variants[0]?.sku) || toText(p.hsnCode) || p._id.slice(-6).toUpperCase(),
    categoryId: catId,
    categoryName: catName,
    productType: toText(p.productType) || storedProductType || undefined,
    brandId: brandId || undefined,
    brandName: brandName || undefined,
    gender: Array.isArray(p.gender) ? p.gender[0] : p.gender,
    collectionId:
      typeof p.collectionId === 'object' && p.collectionId
        ? p.collectionId._id
        : toText(p.collectionId) || undefined,
    collectionName: storedCollectionName ?? toText(p.collectionName),
    isNewArrival: p.isNewArrival ?? true,
    isTopRated: p.isTopRated ?? false,
    isTrending: p.isTrending ?? false,
    isBestSelling: p.isBestSelling ?? false,
    isTopCategory: p.isTopCategory ?? false,
    isFiftyPercentDiscount: p.isFiftyPercentDiscount ?? false,
    description: toText(p.description),
    price,
    compareAtPrice,
    costPerItem: 0,
    stock: totalStock,
    lowStockThreshold: Number(p.lowStockThreshold ?? 10),
    status: mapBackendProductStatus(p, totalStock),
    images: primaryImages,
    productVideo: p.productVideo?.url
      ? {
        url: resolveMediaUrl(p.productVideo.url),
        originalName: p.productVideo.originalName,
        uploadedAt: p.productVideo.uploadedAt,
      }
      : null,
    colorVariants,
    variants,
    tags: p.keywords ?? [],
    salesCount: 0,
    rating: 0,
    createdAt: p.createdAt || new Date().toISOString(),
    updatedAt: p.updatedAt || p.createdAt || new Date().toISOString(),
  }
}

function extractError(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; error?: string }
      | undefined

    if (data?.message) return data.message
    if (data?.error) return data.error
  }

  if (error instanceof Error && error.message) return error.message
  return fallback
}

export const productService = {
  async list(params: ProductQueryParams = {}): Promise<PaginatedResponse<Product>> {
    const {
      search = '',
      categoryId = 'all',
      status = 'all',
      page = 1,
      pageSize = 8,
    } = params

    const query: Record<string, string | number> = {
      page: 1,
      limit: 1000,
    }

    if (search.trim()) query.search = search.trim()
    if (categoryId && categoryId !== 'all') query.category = categoryId

    const [prodRes, categories] = await Promise.all([
      apiClient.get<{
        success: boolean
        count?: number
        totalProducts?: number
        currentPage?: number
        totalPages?: number
        products?: BackendProduct[]
      }>('/product', { params: query }),

      this.listCategories().catch(() => [] as ProductCategory[]),
    ])

    const categoryMap = new Map(categories.map((c) => [c.id, c.name]))

    let items = (prodRes.data.products ?? []).map((p) =>
      mapBackendProduct(p, categoryMap),
    )

    if (status !== 'all') {
      items = items.filter((product) => product.status === status)
    }

    const total = items.length
    const totalPages = Math.max(1, Math.ceil(total / pageSize))
    const safePage = Math.min(Math.max(1, page), totalPages)
    const startIndex = (safePage - 1) * pageSize
    const paginatedItems = items.slice(startIndex, startIndex + pageSize)

    return {
      items: paginatedItems,
      total,
      page: safePage,
      pageSize,
      totalPages,
    }
  },

  async getById(id: string): Promise<Product | undefined> {
    try {
      const { data } = await apiClient.get<{
        success: boolean
        product?: BackendProduct
        variants?: BackendVariant[]
        pricing?: { sellingPrice?: number; mrp?: number }
      }>(`/product/${id}`, {
        params: { includeInactive: 'true' },
      })

      const p = data.product ?? (data as unknown as BackendProduct)
      if (!p?._id) return undefined

      const merged: BackendProduct = {
        ...p,
        variants: p.variants?.length ? p.variants : data.variants,
        startingPrice: p.startingPrice ?? data.pricing?.sellingPrice,
        mrp: p.mrp ?? data.pricing?.mrp,
      }

      return mapBackendProduct(merged)
    } catch {
      return undefined
    }
  },

  async create(
    payload: CreateProductPayload | LegacyProductCreatePayload,
    onUploadProgress?: (pct: number) => void,
  ): Promise<Product> {
    try {
      const formData = new FormData()
      const isLegacy = !('sellingPrice' in payload)

      formData.append('name', payload.name.trim())
      formData.append('description', payload.description.trim())
      formData.append('categoryId', payload.categoryId)

      if (isLegacy) {
        let resolvedBrandId = payload.brandId

        if (!resolvedBrandId) {
          const brands = await productService.listBrands().catch(() => [])
          resolvedBrandId = brands[0]?.id
        }

        if (resolvedBrandId) {
          formData.append('brandId', resolvedBrandId)
        }

        formData.append('gender', payload.gender || 'Men')
        formData.append(
          'status',
          payload.status === 'draft'
            ? 'draft'
            : payload.status === 'active'
              ? 'active'
              : 'pending',
        )

        if (payload.collectionId) {
          formData.append('collectionId', payload.collectionId)
        }
        if (payload.collectionName) {
          formData.append('collectionName', payload.collectionName)
        }
        if (payload.productType?.trim()) {
          formData.append('productType', payload.productType.trim())
        }
        formData.append('isNewArrival', String(payload.isNewArrival ?? true))
        formData.append('isTopRated', String(payload.isTopRated ?? false))
        formData.append('isTrending', String(payload.isTrending ?? false))
        formData.append('isBestSelling', String(payload.isBestSelling ?? false))
        formData.append('isTopCategory', String(payload.isTopCategory ?? false))
        formData.append('isFiftyPercentDiscount', String(payload.isFiftyPercentDiscount ?? false))
        formData.append('sellingPrice', String(payload.price))

        if (payload.compareAtPrice && payload.compareAtPrice > 0) {
          formData.append('mrp', String(payload.compareAtPrice))
        }

        if (payload.costPerItem >= 0) {
          formData.append('costPrice', String(payload.costPerItem))
        }

        formData.append('stock', String(payload.stock))
        formData.append('lowStockThreshold', String(payload.lowStockThreshold))

        if (payload.sku?.trim()) {
          formData.append('sku', payload.sku.trim())
        }

        if (payload.sizes && payload.sizes.length > 0) {
          formData.append('sizes', JSON.stringify(payload.sizes))
        }

        if (payload.tags.length > 0) {
          formData.append('keywords', payload.tags.join(','))
        }

        if (payload.colorVariants && payload.colorVariants.length > 0) {
          appendColorVariantsToFormData(formData, payload.colorVariants)
        } else {
          payload.images.forEach((img, idx) => {
            if (img.startsWith('data:')) {
              const file = dataUrlToFile(img, `product-${idx + 1}.jpg`)
              if (file) formData.append('productImage', file)
            }
          })
        }
      } else {
        formData.append('brandId', payload.brandId)

        if (payload.subCategoryId) {
          formData.append('subCategoryId', payload.subCategoryId)
        }
        if (payload.productType?.trim()) {
          formData.append('productType', payload.productType.trim())
        }
        if (payload.hsnCode?.trim()) {
          formData.append('hsnCode', payload.hsnCode.trim())
        }

        formData.append('gender', payload.gender)
        formData.append('status', payload.status)

        if (payload.keywords?.trim()) {
          formData.append('keywords', payload.keywords.trim())
        }

        formData.append('sellingPrice', String(payload.sellingPrice))

        if (payload.mrp && payload.mrp > 0) {
          formData.append('mrp', String(payload.mrp))
        }

        if (payload.costPrice !== undefined && payload.costPrice >= 0) {
          formData.append('costPrice', String(payload.costPrice))
        }

        formData.append('stock', String(payload.stock))
        formData.append('lowStockThreshold', String(payload.lowStockThreshold))

        if (payload.sku?.trim()) {
          formData.append('sku', payload.sku.trim())
        }

        if (payload.sizes && payload.sizes.length > 0) {
          formData.append('sizes', JSON.stringify(payload.sizes))
        }

        for (const file of payload.files) {
          formData.append('productImage', file)
        }
      }

      const { data } = await apiClient.post<{
        success: boolean
        message?: string
        product: BackendProduct
      }>('/product/products', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (onUploadProgress && evt.total) {
            onUploadProgress(Math.round((evt.loaded * 100) / evt.total))
          }
        },
      })
      const created = mapBackendProduct(data.product)
      const submittedType = 'productType' in payload ? payload.productType : undefined
      if (submittedType?.trim()) {
        try {
          const raw = window.localStorage.getItem('wearaah_product_types_v1')
          const map = raw ? (JSON.parse(raw) as Record<string, string>) : {}
          map[created.id] = submittedType.trim()
          window.localStorage.setItem('wearaah_product_types_v1', JSON.stringify(map))
        } catch {
          // Ignore storage errors
        }
        created.productType = submittedType.trim()
      }
      const submittedCollection = 'collectionName' in payload ? payload.collectionName : undefined
      if (submittedCollection !== undefined) {
        try {
          const rawCol = window.localStorage.getItem('wearaah_product_collections_v1')
          const colMap = rawCol ? (JSON.parse(rawCol) as Record<string, string>) : {}
          colMap[created.id] = submittedCollection
          window.localStorage.setItem('wearaah_product_collections_v1', JSON.stringify(colMap))
        } catch {
          // Ignore storage errors
        }
        created.collectionName = submittedCollection
      }
      return created
    } catch (error) {
      throw new Error(extractError(error, 'Failed to create product'))
    }
  },

  async update(
    id: string,
    payload: Partial<Product>,
    onUploadProgress?: (pct: number) => void,
  ): Promise<Product> {
    try {
      const formData = new FormData()

      if (payload.name !== undefined) formData.append('name', payload.name)
      if (payload.description !== undefined) formData.append('description', payload.description)
      if (payload.brandId !== undefined) formData.append('brandId', payload.brandId)
      if (payload.categoryId !== undefined) formData.append('categoryId', payload.categoryId)
      if (payload.subCategoryId !== undefined) formData.append('subCategoryId', payload.subCategoryId)
      if (payload.productType !== undefined) formData.append('productType', payload.productType)
      if (payload.gender !== undefined) formData.append('gender', payload.gender)
      if (payload.collectionId !== undefined) formData.append('collectionId', payload.collectionId)
      if (payload.collectionName !== undefined) formData.append('collectionName', payload.collectionName)
      if (payload.isNewArrival !== undefined) formData.append('isNewArrival', String(payload.isNewArrival))
      if (payload.isTopRated !== undefined) formData.append('isTopRated', String(payload.isTopRated))
      if (payload.isTrending !== undefined) formData.append('isTrending', String(payload.isTrending))
      if (payload.isBestSelling !== undefined) formData.append('isBestSelling', String(payload.isBestSelling))
      if (payload.isTopCategory !== undefined) formData.append('isTopCategory', String(payload.isTopCategory))
      if (payload.isFiftyPercentDiscount !== undefined) {
        formData.append('isFiftyPercentDiscount', String(payload.isFiftyPercentDiscount))
      }
      if (payload.status !== undefined) formData.append('status', payload.status)

      if (payload.lowStockThreshold !== undefined) {
        formData.append('lowStockThreshold', String(payload.lowStockThreshold))
      }

      if (payload.tags !== undefined) {
        formData.append('keywords', payload.tags.join(','))
      }

      if (payload.colorVariants !== undefined) {
        appendColorVariantsToFormData(formData, payload.colorVariants)
      }

      const { data } = await apiClient.put<{
        success: boolean
        product: BackendProduct
      }>(`/product/products/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (onUploadProgress && evt.total) {
            onUploadProgress(Math.round((evt.loaded * 100) / evt.total))
          }
        },
      })
      const updated = mapBackendProduct(data.product)
      if (payload.productType !== undefined) {
        try {
          const raw = window.localStorage.getItem('wearaah_product_types_v1')
          const map = raw ? (JSON.parse(raw) as Record<string, string>) : {}
          if (payload.productType.trim()) {
            map[updated.id] = payload.productType.trim()
          } else {
            delete map[updated.id]
          }
          window.localStorage.setItem('wearaah_product_types_v1', JSON.stringify(map))
        } catch {
          // Ignore storage errors
        }
        updated.productType = payload.productType.trim() || undefined
      }
      if (payload.collectionName !== undefined) {
        try {
          const rawCol = window.localStorage.getItem('wearaah_product_collections_v1')
          const colMap = rawCol ? (JSON.parse(rawCol) as Record<string, string>) : {}
          colMap[updated.id] = payload.collectionName
          window.localStorage.setItem('wearaah_product_collections_v1', JSON.stringify(colMap))
        } catch {
          // Ignore storage errors
        }
        updated.collectionName = payload.collectionName
      }
      return updated
    } catch (error) {
      throw new Error(extractError(error, 'Failed to update product'))
    }
  },

  async remove(id: string): Promise<void> {
    try {
      await apiClient.delete(`/product/products/${id}`)
    } catch (error) {
      throw new Error(extractError(error, 'Failed to delete product'))
    }
  },

  async updateStatus(id: string, status: ProductStatus): Promise<void> {
    try {
      // Out of Stock is inventory-based.
      // Use updateProduct so the backend can set all variant stocks to zero.
      if (status === 'out_of_stock') {
        await this.update(id, { status: 'out_of_stock' })
        return
      }

      const backendStatus =
        status === 'active'
          ? 'approved'
          : status === 'archived'
            ? 'rejected'
            : 'draft'

      await apiClient.put(`/product/admin/products/${id}`, {
        status: backendStatus,
        isActive: status !== 'archived',
      })
    } catch (error) {
      throw new Error(extractError(error, 'Failed to update product status'))
    }
  },

  async bulkUpdateStatus(ids: string[], status: ProductStatus): Promise<void> {
    await Promise.all(ids.map((id) => this.updateStatus(id, status)))
  },

  async bulkDelete(ids: string[]): Promise<void> {
    await Promise.all(ids.map((id) => this.remove(id)))
  },

  async listCategories(): Promise<ProductCategory[]> {
    const { data } = await apiClient.get<{
      success: boolean
      categories?: Array<{
        _id: string
        name: string
        slug?: string
        description?: string
        smallimage?: string
        showOnHome?: boolean
        productCount?: number
        isActive?: boolean
      }>
    }>('/category', { params: { limit: 100 } })

    const rawCategories = data.categories ?? []

    const needsFallbackCount = rawCategories.some(
      (cat) => typeof cat.productCount !== 'number',
    )

    const fallbackCountMap: Record<string, number> = {}

    if (needsFallbackCount && rawCategories.length > 0) {
      try {
        const prodRes = await apiClient.get<{
          success: boolean
          products?: Array<{ categoryId?: string | { _id?: string } }>
        }>('/product', { params: { page: 1, limit: 1000 } })

        for (const p of prodRes.data.products ?? []) {
          const cid =
            typeof p.categoryId === 'object' && p.categoryId
              ? p.categoryId._id
              : p.categoryId

          if (cid) {
            fallbackCountMap[String(cid)] = (fallbackCountMap[String(cid)] ?? 0) + 1
          }
        }
      } catch {
        // Ignore fallback error and use 0.
      }
    }

    return rawCategories.map((cat) => ({
      id: cat._id,
      name: cat.name,
      slug: cat.slug || '',
      description: cat.description || '',
      imageUrl: cat.smallimage ? resolveMediaUrl(cat.smallimage) : undefined,
      showOnHome: cat.showOnHome ?? true,
      productCount:
        typeof cat.productCount === 'number'
          ? cat.productCount
          : (fallbackCountMap[cat._id] ?? 0),
      status: cat.isActive === false ? 'hidden' : 'active',
    }))
  },

  async createBrand(payload: {
    name: string
    tagline?: string
    brandType?: 'own' | 'reseller'
  }): Promise<BrandOption> {
    try {
      const { data } = await apiClient.post<{
        success: boolean
        brand: { _id: string; name: string }
      }>('/brand/quick', payload)

      return { id: data.brand._id, name: data.brand.name }
    } catch (error) {
      throw new Error(extractError(error, 'Failed to create brand'))
    }
  },

  async deleteBrand(id: string): Promise<void> {
    try {
      await apiClient.delete(`/brand/${id}`)
    } catch (error) {
      throw new Error(extractError(error, 'Failed to delete brand'))
    }
  },

  async listSubCategories(categoryId: string): Promise<SubCategoryOption[]> {
    if (!categoryId) return []

    const { data } = await apiClient.get<{
      success: boolean
      subcategories?: Array<{ _id: string; name: string; categoryId?: string }>
    }>(`/subcategory/by-category/${categoryId}`)

    return (data.subcategories ?? []).map((sc) => ({
      id: sc._id,
      name: sc.name,
      categoryId: sc.categoryId || categoryId,
    }))
  },

  async listBrands(): Promise<BrandOption[]> {
    const { data } = await apiClient.get<{
      success: boolean
      brands?: Array<{ _id: string; name: string }>
    }>('/brand/nameonly')

    return (data.brands ?? []).map((b) => ({
      id: b._id,
      name: b.name,
    }))
  },

  async createCategory(
    payload: Omit<ProductCategory, 'id' | 'productCount'> & { imageFile?: File | null },
  ): Promise<ProductCategory> {
    try {
      const formData = new FormData()
      formData.append('name', payload.name)
      formData.append('description', payload.description || payload.name)
      formData.append('status', payload.status)
      formData.append('showOnHome', String(payload.showOnHome ?? true))

      if (payload.imageFile) {
        formData.append('smallimage', payload.imageFile)
      }

      const { data } = await apiClient.post<{
        success: boolean
        category: {
          _id: string
          name: string
          slug?: string
          description?: string
          smallimage?: string
          showOnHome?: boolean
          isActive?: boolean
        }
      }>('/category/quick', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      return {
        id: data.category._id,
        name: data.category.name,
        slug: data.category.slug || '',
        description: data.category.description || '',
        imageUrl: data.category.smallimage ? resolveMediaUrl(data.category.smallimage) : undefined,
        showOnHome: data.category.showOnHome ?? true,
        productCount: 0,
        status: data.category.isActive === false ? 'hidden' : 'active',
      }
    } catch (error) {
      throw new Error(extractError(error, 'Failed to create category'))
    }
  },

  async updateCategory(
    id: string,
    payload: Partial<Omit<ProductCategory, 'id' | 'productCount'>> & { imageFile?: File | null },
  ): Promise<ProductCategory> {
    try {
      const formData = new FormData()

      if (payload.name !== undefined) formData.append('name', payload.name)
      if (payload.description !== undefined) formData.append('description', payload.description)
      if (payload.status !== undefined) {
        formData.append('isActive', String(payload.status === 'active'))
      }
      if (payload.showOnHome !== undefined) {
        formData.append('showOnHome', String(payload.showOnHome))
      }
      if (payload.imageFile) {
        formData.append('smallimage', payload.imageFile)
      }

      const { data } = await apiClient.put<{
        success: boolean
        category: {
          _id: string
          name: string
          slug?: string
          description?: string
          smallimage?: string
          showOnHome?: boolean
          isActive?: boolean
        }
      }>(`/category/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      return {
        id: data.category._id,
        name: data.category.name,
        slug: data.category.slug || '',
        description: data.category.description || '',
        imageUrl: data.category.smallimage ? resolveMediaUrl(data.category.smallimage) : undefined,
        showOnHome: data.category.showOnHome ?? true,
        productCount: 0,
        status: data.category.isActive === false ? 'hidden' : 'active',
      }
    } catch (error) {
      throw new Error(extractError(error, 'Failed to update category'))
    }
  },

  async deleteCategory(id: string): Promise<void> {
    try {
      await apiClient.delete(`/category/${id}`)
    } catch (error) {
      throw new Error(extractError(error, 'Failed to delete category'))
    }
  },

  async listCollections(): Promise<ProductCollection[]> {
    const { data } = await apiClient.get<{
      success: boolean
      collections?: Array<{
        _id: string
        name: string
        slug?: string
        description?: string
        season?: CollectionSeason
        image?: string
        showOnHome?: boolean
        productCount?: number
        isActive?: boolean
      }>
    }>('/collection', { params: { limit: 100 } })

    return (data.collections ?? []).map((col) => ({
      id: col._id,
      name: col.name,
      slug: col.slug || '',
      description: col.description || '',
      season: col.season || 'all',
      imageUrl: col.image ? resolveMediaUrl(col.image) : undefined,
      showOnHome: col.showOnHome ?? true,
      productCount: col.productCount ?? 0,
      status: col.isActive === false ? 'hidden' : 'active',
    }))
  },

  async createCollection(
    payload: Omit<ProductCollection, 'id' | 'productCount'> & { imageFile?: File | null },
  ): Promise<ProductCollection> {
    try {
      const formData = new FormData()
      formData.append('name', payload.name)
      formData.append('description', payload.description || payload.name)
      formData.append('season', payload.season || 'all')
      formData.append('status', payload.status)
      formData.append('showOnHome', String(payload.showOnHome ?? true))

      if (payload.imageFile) {
        formData.append('image', payload.imageFile)
      }

      const { data } = await apiClient.post<{
        success: boolean
        collection: {
          _id: string
          name: string
          slug?: string
          description?: string
          season?: CollectionSeason
          image?: string
          showOnHome?: boolean
          isActive?: boolean
        }
      }>('/collection', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      return {
        id: data.collection._id,
        name: data.collection.name,
        slug: data.collection.slug || '',
        description: data.collection.description || '',
        season: data.collection.season || 'all',
        imageUrl: data.collection.image ? resolveMediaUrl(data.collection.image) : undefined,
        showOnHome: data.collection.showOnHome ?? true,
        productCount: 0,
        status: data.collection.isActive === false ? 'hidden' : 'active',
      }
    } catch (error) {
      throw new Error(extractError(error, 'Failed to create collection'))
    }
  },

  async updateCollection(
    id: string,
    payload: Partial<Omit<ProductCollection, 'id' | 'productCount'>> & { imageFile?: File | null },
  ): Promise<ProductCollection> {
    try {
      const formData = new FormData()

      if (payload.name !== undefined) formData.append('name', payload.name)
      if (payload.description !== undefined) formData.append('description', payload.description)
      if (payload.season !== undefined) formData.append('season', payload.season)
      if (payload.status !== undefined) formData.append('status', payload.status)

      if (payload.showOnHome !== undefined) {
        formData.append('showOnHome', String(payload.showOnHome))
      }

      if (payload.imageFile) {
        formData.append('image', payload.imageFile)
      }

      const { data } = await apiClient.put<{
        success: boolean
        collection: {
          _id: string
          name: string
          slug?: string
          description?: string
          season?: CollectionSeason
          image?: string
          showOnHome?: boolean
          isActive?: boolean
        }
      }>(`/collection/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      return {
        id: data.collection._id,
        name: data.collection.name,
        slug: data.collection.slug || '',
        description: data.collection.description || '',
        season: data.collection.season || 'all',
        imageUrl: data.collection.image ? resolveMediaUrl(data.collection.image) : undefined,
        showOnHome: data.collection.showOnHome ?? true,
        productCount: 0,
        status: data.collection.isActive === false ? 'hidden' : 'active',
      }
    } catch (error) {
      throw new Error(extractError(error, 'Failed to update collection'))
    }
  },

  async deleteCollection(id: string): Promise<void> {
    try {
      await apiClient.delete(`/collection/${id}`)
    } catch (error) {
      throw new Error(extractError(error, 'Failed to delete collection'))
    }
  },

  async getProductVideo(productId: string): Promise<{
    url: string
    originalName?: string
    uploadedAt?: string
  } | null> {
    try {
      const { data } = await apiClient.get<{
        success: boolean
        productVideo?: {
          url?: string
          originalName?: string
          uploadedAt?: string
        } | null
      }>(`/admin/video/products/${productId}/video`)

      if (!data.productVideo?.url) return null

      return {
        url: resolveMediaUrl(data.productVideo.url),
        originalName: data.productVideo.originalName,
        uploadedAt: data.productVideo.uploadedAt,
      }
    } catch {
      return null
    }
  },

  async uploadProductVideo(
    productId: string,
    file: File,
    onProgress?: (percent: number) => void,
  ): Promise<{ url: string; originalName?: string; uploadedAt?: string }> {
    try {
      const formData = new FormData()
      formData.append('video', file)

      const { data } = await apiClient.post<{
        success: boolean
        productVideo: {
          url: string
          originalName?: string
          uploadedAt?: string
        }
      }>(`/admin/video/products/${productId}/video`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000,
        onUploadProgress: (evt) => {
          if (onProgress && evt.total) {
            onProgress(Math.round((evt.loaded * 100) / evt.total))
          }
        },
      })

      return {
        url: resolveMediaUrl(data.productVideo.url),
        originalName: data.productVideo.originalName,
        uploadedAt: data.productVideo.uploadedAt,
      }
    } catch (error) {
      throw new Error(extractError(error, 'Failed to upload product video'))
    }
  },

  async deleteProductVideo(productId: string): Promise<void> {
    try {
      await apiClient.delete(`/admin/video/products/${productId}/video`)
    } catch (error) {
      throw new Error(extractError(error, 'Failed to delete product video'))
    }
  },

  async listAllSubCategories(categoryId?: string): Promise<ProductSubCategory[]> {
    const params: Record<string, unknown> = { limit: 200 }
    if (categoryId && categoryId !== 'all') params.categoryId = categoryId
    const { data } = await apiClient.get<{
      success: boolean
      categories?: Array<{
        _id: string
        name: string
        slug?: string
        categoryId?: string | { _id: string; name?: string }
        sizeType?: SubCategorySizeType
        wearType?: SubCategoryWearType
        gender?: string[]
        smallimage?: string
        showOnHome?: boolean
        displayOrder?: number
        productCount?: number
        isActive?: boolean
      }>
    }>('/subcategory', { params })

    return (data.categories ?? []).map((sc) => ({
      id: sc._id,
      name: sc.name,
      slug: sc.slug || '',
      categoryId:
        typeof sc.categoryId === 'object' && sc.categoryId
          ? sc.categoryId._id
          : toText(sc.categoryId),
      categoryName:
        typeof sc.categoryId === 'object' && sc.categoryId
          ? toText(sc.categoryId.name)
          : '',
      sizeType: sc.sizeType || 'alpha',
      wearType: sc.wearType || 'topwear',
      gender: Array.isArray(sc.gender) && sc.gender.length > 0 ? sc.gender : ['Men'],
      imageUrl: sc.smallimage ? resolveMediaUrl(sc.smallimage) : undefined,
      showOnHome: sc.showOnHome ?? true,
      displayOrder: sc.displayOrder ?? 0,
      productCount: sc.productCount ?? 0,
      status: sc.isActive === false ? 'hidden' : 'active',
    }))
  },

  async createSubCategory(payload: {
    name: string
    categoryId: string
    sizeType?: SubCategorySizeType
    wearType?: SubCategoryWearType
    gender?: string[]
    showOnHome?: boolean
    imageFile?: File | null
  }): Promise<ProductSubCategory> {
    try {
      const formData = new FormData()
      formData.append('name', payload.name)
      formData.append('categoryId', payload.categoryId)
      formData.append('sizeType', payload.sizeType || 'alpha')
      formData.append('wearType', payload.wearType || 'topwear')
      formData.append('gender', JSON.stringify(payload.gender?.length ? payload.gender : ['Men']))
      formData.append('showOnHome', String(payload.showOnHome ?? true))
      if (payload.imageFile) {
        formData.append('smallimage', payload.imageFile)
      }

      const { data } = await apiClient.post<{
        success: boolean
        subCategory: {
          _id: string
          name: string
          slug?: string
          categoryId?: string
          sizeType?: SubCategorySizeType
          wearType?: SubCategoryWearType
          gender?: string[]
          smallimage?: string
          showOnHome?: boolean
          displayOrder?: number
          isActive?: boolean
        }
      }>('/subcategory', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      const sc = data.subCategory
      return {
        id: sc._id,
        name: sc.name,
        slug: sc.slug || '',
        categoryId: sc.categoryId || payload.categoryId,
        categoryName: '',
        sizeType: sc.sizeType || payload.sizeType || 'alpha',
        wearType: sc.wearType || payload.wearType || 'topwear',
        gender: sc.gender || ['Men'],
        imageUrl: sc.smallimage ? resolveMediaUrl(sc.smallimage) : undefined,
        showOnHome: sc.showOnHome ?? true,
        displayOrder: sc.displayOrder ?? 1,
        productCount: 0,
        status: sc.isActive === false ? 'hidden' : 'active',
      }
    } catch (error) {
      throw new Error(extractError(error, 'Failed to create subcategory'))
    }
  },

  async updateSubCategory(
    id: string,
    payload: {
      name?: string
      categoryId?: string
      sizeType?: SubCategorySizeType
      wearType?: SubCategoryWearType
      showOnHome?: boolean
      status?: 'active' | 'hidden'
      imageFile?: File | null
    },
  ): Promise<void> {
    try {
      const formData = new FormData()
      if (payload.name !== undefined) formData.append('name', payload.name)
      if (payload.categoryId !== undefined) formData.append('categoryId', payload.categoryId)
      if (payload.sizeType !== undefined) formData.append('sizeType', payload.sizeType)
      if (payload.wearType !== undefined) formData.append('wearType', payload.wearType)
      if (payload.showOnHome !== undefined) formData.append('showOnHome', String(payload.showOnHome))
      if (payload.status !== undefined) formData.append('isActive', String(payload.status === 'active'))
      if (payload.imageFile) formData.append('smallimage', payload.imageFile)

      await apiClient.put(`/subcategory/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    } catch (error) {
      throw new Error(extractError(error, 'Failed to update subcategory'))
    }
  },

  async deleteSubCategory(id: string): Promise<void> {
    try {
      await apiClient.delete(`/subcategory/${id}`)
    } catch (error) {
      throw new Error(extractError(error, 'Failed to delete subcategory'))
    }
  },

  async seedSubCategories(): Promise<{ createdCount: number; total: number; message: string }> {
    try {
      const { data } = await apiClient.post<{
        success: boolean
        createdCount: number
        total: number
        message: string
      }>('/subcategory/seed')
      return data
    } catch (error) {
      throw new Error(extractError(error, 'Failed to sync catalog subcategories'))
    }
  },
}

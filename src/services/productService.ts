import axios from 'axios'
import { apiClient } from '@/services/apiClient'
import type {
  PaginatedResponse,
  Product,
  ProductCategory,
  ProductStatus,
} from '@/types'

const BACKEND_ORIGIN = (
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5001/api'
).replace(/\/api\/?$/, '')

export function resolveMediaUrl(path?: string): string {
  if (!path) return ''
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path
  }
  return `${BACKEND_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`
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
>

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
  category?: string
  categoryName?: string
  productImage?: string[]
  keywords?: string[]
  status?: string
  isActive?: boolean
  startingPrice?: number
  mrp?: number
  totalStock?: number
  lowStockThreshold?: number
  sku?: string
  variants?: BackendVariant[]
  createdAt?: string
  updatedAt?: string
}

function mapBackendProductStatus(p: BackendProduct, totalStock: number): ProductStatus {
  if (p.status === 'rejected' || p.isActive === false) return 'archived'
  if (p.status === 'draft' || p.status === 'pending') return 'draft'
  if ((p.variants && p.variants.length > 0 && totalStock <= 0) || (p.totalStock !== undefined && p.totalStock <= 0)) {
    return 'out_of_stock'
  }
  return 'active'
}

function mapBackendProduct(p: BackendProduct, categoryMap?: Map<string, string>): Product {
  const catId =
    typeof p.categoryId === 'object' && p.categoryId !== null
      ? p.categoryId._id || ''
      : p.categoryId || ''
  const catName =
    p.categoryName ||
    p.category ||
    (typeof p.categoryId === 'object' && p.categoryId !== null ? p.categoryId.name : undefined) ||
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

  return {
    id: p._id,
    name: p.name || 'Untitled Product',
    slug: p.slug || '',
    sku: p.sku || variants[0]?.sku || p.hsnCode || p._id.slice(-6).toUpperCase(),
    categoryId: catId,
    categoryName: catName,
    description: p.description || '',
    price,
    compareAtPrice,
    costPerItem: 0,
    stock: totalStock,
    lowStockThreshold: Number(p.lowStockThreshold ?? 10),
    status: mapBackendProductStatus(p, totalStock),
    images: (p.productImage ?? []).map(resolveMediaUrl).filter(Boolean),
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
    const data = error.response?.data as { message?: string; error?: string } | undefined
    if (data?.message) return data.message
    if (data?.error) return data.error
  }
  if (error instanceof Error && error.message) return error.message
  return fallback
}

export const productService = {
  async list(params: ProductQueryParams = {}): Promise<PaginatedResponse<Product>> {
    const { search = '', categoryId = 'all', status = 'all', page = 1, pageSize = 8 } = params
    const query: Record<string, string | number> = {
      page,
      limit: pageSize,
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
    let items = (prodRes.data.products ?? []).map((p) => mapBackendProduct(p, categoryMap))

    if (status !== 'all') {
      items = items.filter((p) => p.status === status)
    }

    const total = status !== 'all' ? items.length : Number(prodRes.data.totalProducts ?? prodRes.data.count ?? items.length)
    const totalPages = Math.max(1, Number(prodRes.data.totalPages ?? Math.ceil(total / pageSize)))

    return {
      items,
      total,
      page: Number(prodRes.data.currentPage ?? page),
      pageSize,
      totalPages,
    }
  },

  async getById(id: string): Promise<Product | undefined> {
    try {
      const { data } = await apiClient.get<{ success: boolean; product?: BackendProduct }>(
        `/product/${id}`,
      )
      const p = data.product ?? (data as unknown as BackendProduct)
      return p?._id ? mapBackendProduct(p) : undefined
    } catch {
      return undefined
    }
  },

  async create(payload: CreateProductPayload | LegacyProductCreatePayload): Promise<Product> {
    try {
      const formData = new FormData()
      const isLegacy = !('sellingPrice' in payload)

      formData.append('name', payload.name.trim())
      formData.append('description', payload.description.trim())
      formData.append('categoryId', payload.categoryId)

      if (isLegacy) {
        const brands = await productService.listBrands().catch(() => [])
        if (brands[0]?.id) {
          formData.append('brandId', brands[0].id)
        }
        formData.append('gender', 'Unisex')
        formData.append('status', payload.status === 'draft' ? 'draft' : 'pending')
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
        if (payload.tags.length > 0) {
          formData.append('keywords', payload.tags.join(','))
        }
        payload.images.forEach((img, idx) => {
          if (img.startsWith('data:')) {
            const file = dataUrlToFile(img, `product-${idx + 1}.jpg`)
            if (file) formData.append('productImage', file)
          }
        })
      } else {
        formData.append('brandId', payload.brandId)
        if (payload.subCategoryId) {
          formData.append('subCategoryId', payload.subCategoryId)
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
      })
      return mapBackendProduct(data.product)
    } catch (error) {
      throw new Error(extractError(error, 'Failed to create product'))
    }
  },

  async update(id: string, payload: Partial<Product>): Promise<Product> {
    try {
      const body: Record<string, unknown> = {}
      if (payload.name !== undefined) body.name = payload.name
      if (payload.description !== undefined) body.description = payload.description
      if (payload.tags !== undefined) body.keywords = payload.tags.join(',')

      const { data } = await apiClient.put<{ success: boolean; product: BackendProduct }>(
        `/product/products/${id}`,
        body,
      )
      return mapBackendProduct(data.product)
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

  async bulkUpdateStatus(ids: string[], status: ProductStatus): Promise<void> {
    const backendStatus = status === 'active' ? 'approved' : status === 'archived' ? 'rejected' : 'pending'
    await Promise.all(
      ids.map((id) =>
        apiClient.put(`/product/admin/products/${id}`, {
          status: backendStatus,
          isActive: status === 'active',
        }),
      ),
    )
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
        isActive?: boolean
      }>
    }>('/category', { params: { limit: 100 } })

    return (data.categories ?? []).map((cat) => ({
      id: cat._id,
      name: cat.name,
      slug: cat.slug || '',
      description: cat.description || '',
      productCount: 0,
      status: cat.isActive === false ? 'hidden' : 'active',
    }))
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
    payload: Omit<ProductCategory, 'id' | 'productCount'>,
  ): Promise<ProductCategory> {
    const { data } = await apiClient.post<{
      success: boolean
      category: { _id: string; name: string; slug?: string; description?: string; isActive?: boolean }
    }>('/category', {
      name: payload.name,
      description: payload.description,
    })
    return {
      id: data.category._id,
      name: data.category.name,
      slug: data.category.slug || '',
      description: data.category.description || '',
      productCount: 0,
      status: data.category.isActive === false ? 'hidden' : 'active',
    }
  },

  async deleteCategory(id: string): Promise<void> {
    await apiClient.delete(`/category/${id}`)
  },
}

import { apiClient } from '@/services/apiClient'
import { resolveMediaUrl } from '@/services/productService'

export type RackCategory = 'shirts' | 'tshirts' | 'jeans'

export interface RackProduct {
  id: string
  rackCategory: RackCategory
  title: string
  productId?: string
  linkedProductName?: string
  rackImage: string
  price: number
  originalPrice: number
  displayOrder: number
  isActive: boolean
  updatedAt: string
}

interface BackendRackProduct {
  _id: string
  rackCategory: RackCategory
  title: string
  productId?:
    | string
    | {
        _id: string
        name?: string
        startingPrice?: number
        mrp?: number
      }
    | null
  rackImage: string
  price?: number
  originalPrice?: number
  displayOrder?: number
  isActive?: boolean
  updatedAt?: string
  createdAt?: string
}

function mapRackProduct(raw: BackendRackProduct): RackProduct {
  const prodObj = typeof raw.productId === 'object' && raw.productId !== null ? raw.productId : null
  const productId = prodObj?._id ?? (typeof raw.productId === 'string' ? raw.productId : undefined)
  const price = Number(raw.price || prodObj?.startingPrice || 0)
  const originalPrice = Number(raw.originalPrice || prodObj?.mrp || price)

  return {
    id: raw._id,
    rackCategory: raw.rackCategory,
    title: raw.title,
    productId: productId || undefined,
    linkedProductName: prodObj?.name || undefined,
    rackImage: resolveMediaUrl(raw.rackImage),
    price,
    originalPrice,
    displayOrder: Number(raw.displayOrder ?? 0),
    isActive: raw.isActive ?? true,
    updatedAt: raw.updatedAt || raw.createdAt || new Date().toISOString(),
  }
}

export const rackProductService = {
  async listAdmin(category?: RackCategory | 'all'): Promise<RackProduct[]> {
    const params = category && category !== 'all' ? { category } : undefined
    const { data } = await apiClient.get<{
      success: boolean
      items?: BackendRackProduct[]
    }>('/rack-products/admin', { params })
    return (data.items ?? []).map(mapRackProduct)
  },

  async create(payload: {
    rackCategory: RackCategory
    title: string
    productId?: string
    price?: number
    originalPrice?: number
    displayOrder?: number
    isActive?: boolean
    imageFile?: File | null
    imageUrl?: string
  }): Promise<RackProduct> {
    const formData = new FormData()
    formData.append('rackCategory', payload.rackCategory)
    formData.append('title', payload.title.trim())
    if (payload.productId) formData.append('productId', payload.productId)
    if (payload.price !== undefined) formData.append('price', String(payload.price))
    if (payload.originalPrice !== undefined) {
      formData.append('originalPrice', String(payload.originalPrice))
    }
    if (payload.displayOrder !== undefined) {
      formData.append('displayOrder', String(payload.displayOrder))
    }
    formData.append('isActive', String(payload.isActive ?? true))
    if (payload.imageFile) {
      formData.append('rackImage', payload.imageFile)
    } else if (payload.imageUrl) {
      formData.append('imageUrl', payload.imageUrl)
    }

    const { data } = await apiClient.post<{
      success: boolean
      item: BackendRackProduct
    }>('/rack-products', formData)
    return mapRackProduct(data.item)
  },

  async update(
    id: string,
    payload: {
      rackCategory?: RackCategory
      title?: string
      productId?: string
      price?: number
      originalPrice?: number
      displayOrder?: number
      isActive?: boolean
      imageFile?: File | null
      imageUrl?: string
    },
  ): Promise<RackProduct> {
    const formData = new FormData()
    if (payload.rackCategory !== undefined) formData.append('rackCategory', payload.rackCategory)
    if (payload.title !== undefined) formData.append('title', payload.title.trim())
    if (payload.productId !== undefined) formData.append('productId', payload.productId)
    if (payload.price !== undefined) formData.append('price', String(payload.price))
    if (payload.originalPrice !== undefined) {
      formData.append('originalPrice', String(payload.originalPrice))
    }
    if (payload.displayOrder !== undefined) {
      formData.append('displayOrder', String(payload.displayOrder))
    }
    if (payload.isActive !== undefined) formData.append('isActive', String(payload.isActive))
    if (payload.imageFile) {
      formData.append('rackImage', payload.imageFile)
    } else if (payload.imageUrl !== undefined) {
      formData.append('imageUrl', payload.imageUrl)
    }

    const { data } = await apiClient.put<{
      success: boolean
      item: BackendRackProduct
    }>(`/rack-products/${id}`, formData)
    return mapRackProduct(data.item)
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/rack-products/${id}`)
  },
}

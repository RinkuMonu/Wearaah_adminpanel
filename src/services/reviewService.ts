import { apiClient } from '@/services/apiClient'
import { resolveMediaUrl } from '@/services/productService'
import type { ProductReview, ReviewStatus } from '@/types'

interface BackendReview {
  _id: string
  userId?: { _id?: string; name?: string; email?: string } | string
  productId?: { _id?: string; name?: string; productImage?: string[] } | string
  rating?: number
  title?: string
  comment?: string
  rvImages?: string[]
  isActive?: boolean
  moderationStatus?: ReviewStatus
  createdAt?: string
}

function mapReview(r: BackendReview): ProductReview {
  const userObj = typeof r.userId === 'object' && r.userId !== null ? r.userId : undefined
  const prodObj = typeof r.productId === 'object' && r.productId !== null ? r.productId : undefined

  const status: ReviewStatus =
    r.moderationStatus ?? (r.isActive === false ? 'rejected' : 'approved')

  const rawRating = Math.min(5, Math.max(1, Math.round(r.rating ?? 5))) as 1 | 2 | 3 | 4 | 5

  return {
    id: r._id,
    customerName: userObj?.name || 'Customer',
    customerEmail: userObj?.email || '',
    productId: prodObj?._id || (typeof r.productId === 'string' ? r.productId : ''),
    productName: prodObj?.name || 'Product',
    productImage: resolveMediaUrl(prodObj?.productImage?.[0]) || '',
    rating: rawRating,
    title: r.title || 'Customer Review',
    comment: r.comment || '',
    photos: (r.rvImages ?? []).map((img) => resolveMediaUrl(img)).filter(Boolean),
    status,
    verifiedPurchase: true,
    createdAt: r.createdAt || new Date().toISOString(),
  }
}

export const reviewService = {
  async list(): Promise<ProductReview[]> {
    const { data } = await apiClient.get<{ success: boolean; reviews?: BackendReview[] }>(
      '/review/admin/all',
    )
    return (data.reviews ?? []).map(mapReview)
  },

  async updateStatus(id: string, status: ReviewStatus): Promise<ProductReview> {
    const { data } = await apiClient.put<{ success: boolean; review: BackendReview }>(
      `/review/admin/${id}/status`,
      { status },
    )
    return mapReview(data.review)
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/review/admin/${id}`)
  },
}

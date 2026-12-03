import { MOCK_REVIEWS } from '@/services/mockData'
import type { ProductReview, ReviewStatus } from '@/types'

let reviewsStore: ProductReview[] = structuredClone(MOCK_REVIEWS)

const delay = (ms = 140) => new Promise((resolve) => setTimeout(resolve, ms))

export const reviewService = {
  async list(): Promise<ProductReview[]> {
    await delay()
    return structuredClone(reviewsStore)
  },

  async updateStatus(id: string, status: ReviewStatus): Promise<ProductReview> {
    await delay(120)
    const target = reviewsStore.find((r) => r.id === id)
    if (!target) {
      throw new Error('Review not found')
    }
    const updated: ProductReview = { ...target, status }
    reviewsStore = reviewsStore.map((r) => (r.id === id ? updated : r))
    return structuredClone(updated)
  },

  async remove(id: string): Promise<void> {
    await delay(120)
    reviewsStore = reviewsStore.filter((r) => r.id !== id)
  },
}

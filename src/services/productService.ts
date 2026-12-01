import {
  MOCK_CATEGORIES,
  MOCK_PRODUCTS,
} from '@/services/mockData'
import type {
  PaginatedResponse,
  Product,
  ProductCategory,
  ProductStatus,
} from '@/types'

let productsStore: Product[] = [...MOCK_PRODUCTS]
let categoriesStore: ProductCategory[] = [...MOCK_CATEGORIES]

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms))

export interface ProductQueryParams {
  search?: string
  categoryId?: string
  status?: ProductStatus | 'all'
  page?: number
  pageSize?: number
}

export const productService = {
  async list(params: ProductQueryParams = {}): Promise<PaginatedResponse<Product>> {
    await delay()
    const { search = '', categoryId = 'all', status = 'all', page = 1, pageSize = 8 } = params
    const q = search.trim().toLowerCase()

    const filtered = productsStore.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
      const matchesCategory = categoryId === 'all' || p.categoryId === categoryId
      const matchesStatus = status === 'all' || p.status === status
      return matchesSearch && matchesCategory && matchesStatus
    })

    const total = filtered.length
    const totalPages = Math.max(1, Math.ceil(total / pageSize))
    const safePage = Math.min(page, totalPages)
    const start = (safePage - 1) * pageSize
    return {
      items: filtered.slice(start, start + pageSize),
      total,
      page: safePage,
      pageSize,
      totalPages,
    }
  },

  async getById(id: string): Promise<Product | undefined> {
    await delay(120)
    return productsStore.find((p) => p.id === id)
  },

  async create(
    payload: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'salesCount' | 'rating'>,
  ): Promise<Product> {
    await delay()
    const now = new Date().toISOString()
    const created: Product = {
      ...payload,
      id: `prod-${Date.now()}`,
      salesCount: 0,
      rating: 5.0,
      createdAt: now,
      updatedAt: now,
    }
    productsStore = [created, ...productsStore]
    return created
  },

  async update(id: string, payload: Partial<Product>): Promise<Product> {
    await delay()
    const existing = productsStore.find((p) => p.id === id)
    if (!existing) throw new Error('Product not found')
    const updated: Product = {
      ...existing,
      ...payload,
      updatedAt: new Date().toISOString(),
    }
    productsStore = productsStore.map((p) => (p.id === id ? updated : p))
    return updated
  },

  async remove(id: string): Promise<void> {
    await delay()
    productsStore = productsStore.filter((p) => p.id !== id)
  },

  async bulkUpdateStatus(ids: string[], status: ProductStatus): Promise<void> {
    await delay()
    const now = new Date().toISOString()
    productsStore = productsStore.map((p) =>
      ids.includes(p.id) ? { ...p, status, updatedAt: now } : p,
    )
  },

  async bulkDelete(ids: string[]): Promise<void> {
    await delay()
    productsStore = productsStore.filter((p) => !ids.includes(p.id))
  },

  async listCategories(): Promise<ProductCategory[]> {
    await delay(100)
    return categoriesStore.map((cat) => ({
      ...cat,
      productCount: productsStore.filter((p) => p.categoryId === cat.id).length,
    }))
  },

  async createCategory(
    payload: Omit<ProductCategory, 'id' | 'productCount'>,
  ): Promise<ProductCategory> {
    await delay()
    const created: ProductCategory = {
      ...payload,
      id: `cat-${Date.now()}`,
      productCount: 0,
    }
    categoriesStore = [created, ...categoriesStore]
    return created
  },

  async deleteCategory(id: string): Promise<void> {
    await delay()
    categoriesStore = categoriesStore.filter((c) => c.id !== id)
  },
}

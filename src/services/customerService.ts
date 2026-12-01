import { MOCK_CUSTOMERS, MOCK_ORDERS } from '@/services/mockData'
import type { Customer, CustomerStatus, Order, PaginatedResponse } from '@/types'

let customersStore: Customer[] = [...MOCK_CUSTOMERS]
const delay = (ms = 160) => new Promise((resolve) => setTimeout(resolve, ms))

export interface CustomerQueryParams {
  search?: string
  status?: CustomerStatus | 'all'
  page?: number
  pageSize?: number
}

export const customerService = {
  async list(params: CustomerQueryParams = {}): Promise<PaginatedResponse<Customer>> {
    await delay()
    const { search = '', status = 'all', page = 1, pageSize = 8 } = params
    const q = search.trim().toLowerCase()

    const filtered = customersStore.filter((c) => {
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q)
      const matchesStatus = status === 'all' || c.status === status
      return matchesSearch && matchesStatus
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

  async getById(id: string): Promise<{ customer: Customer; orders: Order[] } | undefined> {
    await delay(120)
    const customer = customersStore.find((c) => c.id === id)
    if (!customer) return undefined
    const orders = MOCK_ORDERS.filter((o) => o.customerId === id)
    return { customer, orders }
  },

  async updateStatus(id: string, status: CustomerStatus): Promise<Customer> {
    await delay()
    const existing = customersStore.find((c) => c.id === id)
    if (!existing) throw new Error('Customer not found')
    const updated = { ...existing, status }
    customersStore = customersStore.map((c) => (c.id === id ? updated : c))
    return updated
  },
}

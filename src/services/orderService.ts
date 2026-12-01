import { MOCK_ORDERS } from '@/services/mockData'
import type { Order, OrderStatus, PaginatedResponse, PaymentStatus } from '@/types'

let ordersStore: Order[] = [...MOCK_ORDERS]

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms))

export interface OrderQueryParams {
  search?: string
  status?: OrderStatus | 'all'
  paymentStatus?: PaymentStatus | 'all'
  page?: number
  pageSize?: number
}

export const orderService = {
  async list(params: OrderQueryParams = {}): Promise<PaginatedResponse<Order>> {
    await delay()
    const {
      search = '',
      status = 'all',
      paymentStatus = 'all',
      page = 1,
      pageSize = 8,
    } = params
    const q = search.trim().toLowerCase()

    const filtered = ordersStore.filter((o) => {
      const matchesSearch =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q)
      const matchesStatus = status === 'all' || o.status === status
      const matchesPayment = paymentStatus === 'all' || o.paymentStatus === paymentStatus
      return matchesSearch && matchesStatus && matchesPayment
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

  async getById(id: string): Promise<Order | undefined> {
    await delay(120)
    return ordersStore.find((o) => o.id === id)
  },

  async updateStatus(
    id: string,
    status: OrderStatus,
    trackingNumber?: string,
    carrier?: string,
  ): Promise<Order> {
    await delay()
    const existing = ordersStore.find((o) => o.id === id)
    if (!existing) throw new Error('Order not found')
    const updated: Order = {
      ...existing,
      status,
      trackingNumber: trackingNumber ?? existing.trackingNumber,
      carrier: carrier ?? existing.carrier,
      updatedAt: new Date().toISOString(),
    }
    ordersStore = ordersStore.map((o) => (o.id === id ? updated : o))
    return updated
  },

  async processRefund(id: string, amount: number, reason: string): Promise<Order> {
    await delay()
    const existing = ordersStore.find((o) => o.id === id)
    if (!existing) throw new Error('Order not found')
    const isFull = amount >= existing.total
    const updated: Order = {
      ...existing,
      status: 'refunded',
      paymentStatus: isFull ? 'refunded' : 'partially_refunded',
      refundAmount: amount,
      returnReason: reason || existing.returnReason,
      updatedAt: new Date().toISOString(),
    }
    ordersStore = ordersStore.map((o) => (o.id === id ? updated : o))
    return updated
  },
}

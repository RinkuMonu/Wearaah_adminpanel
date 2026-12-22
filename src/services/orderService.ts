import { apiClient } from '@/services/apiClient'
import { resolveMediaUrl } from '@/services/productService'
import type { Order, OrderStatus, PaginatedResponse, PaymentStatus } from '@/types'

export interface OrderQueryParams {
  search?: string
  status?: OrderStatus | 'all'
  paymentStatus?: PaymentStatus | 'all'
  page?: number
  pageSize?: number
}

interface BackendOrderItem {
  _id?: string
  productId?: string | { _id?: string; name?: string }
  variantId?: string | { _id?: string; sku?: string }
  productName?: string
  size?: string
  color?: string
  sku?: string
  quantity?: number
  price?: number
  sellingPrice?: number
  total?: number
  image?: string
}

export interface BackendOrder {
  _id: string
  orderNumber?: string
  customerId?: string | { _id?: string; name?: string; email?: string; mobile?: string | number }
  orderStatus?: string
  paymentStatus?: string
  paymentMethod?: string
  isPaid?: boolean
  gatewayAmount?: number
  finalAmoutAfterCoinDeliverycharges?: number
  totalAmount?: number
  subtotal?: number
  shippingFee?: number
  tax?: number
  discount?: number
  carrier?: string
  trackingNumber?: string
  items?: BackendOrderItem[]
  shippingAddress?: {
    fullName?: string
    mobile?: string
    street?: string
    landmark?: string
    city?: string
    state?: string
    pincode?: string
  }
  cancelReason?: string
  createdAt?: string
  updatedAt?: string
}

function mapOrderStatus(status?: string): OrderStatus {
  switch (status) {
    case 'pending':
    case 'placed':
      return 'pending'
    case 'accepted_by_seller':
    case 'packed':
    case 'ready_for_pickup':
    case 'assigned_to_rider':
      return 'processing'
    case 'picked':
    case 'out_for_delivery':
    case 'shipped':
      return 'shipped'
    case 'delivered':
      return 'delivered'
    case 'cancelled':
      return 'cancelled'
    case 'returned':
      return 'return_requested'
    default:
      return 'pending'
  }
}

function toBackendOrderStatus(status: OrderStatus): string {
  switch (status) {
    case 'pending':
      return 'pending'
    case 'processing':
      return 'packed'
    case 'shipped':
      return 'shipped'
    case 'delivered':
      return 'delivered'
    case 'cancelled':
      return 'cancelled'
    case 'return_requested':
    case 'refunded':
      return 'returned'
    default:
      return 'pending'
  }
}

function mapPaymentStatus(status?: string, isPaid?: boolean): PaymentStatus {
  if (status === 'paid' || status === 'refunded' || status === 'failed') {
    return status
  }
  if (isPaid) return 'paid'
  if (status === 'pending') return 'pending'
  return 'pending'
}

export function mapBackendOrder(o: BackendOrder): Order {
  const customerObj = typeof o.customerId === 'object' && o.customerId !== null ? o.customerId : null
  const customerId = customerObj?._id ?? (typeof o.customerId === 'string' ? o.customerId : '')
  const total = Number(
    o.totalAmount ?? o.finalAmoutAfterCoinDeliverycharges ?? o.gatewayAmount ?? o.subtotal ?? 0,
  )
  const subtotal = Number(o.subtotal ?? total)

  return {
    id: o._id,
    orderNumber: o.orderNumber || o._id,
    customerId,
    customerName: customerObj?.name || o.shippingAddress?.fullName || 'Customer',
    customerEmail: customerObj?.email || (customerObj?.mobile ? String(customerObj.mobile) : ''),
    status: mapOrderStatus(o.orderStatus),
    paymentStatus: mapPaymentStatus(o.paymentStatus, o.isPaid),
    paymentMethod: (o.paymentMethod as Order['paymentMethod']) || 'UPI',
    shippingMethod: 'Standard',
    carrier: o.carrier || undefined,
    trackingNumber: o.trackingNumber || undefined,
    subtotal,
    shippingCost: Number(o.shippingFee ?? 0),
    tax: Number(o.tax ?? 0),
    discount: Number(o.discount ?? 0),
    total,
    items: (o.items ?? []).map((item, idx) => ({
      id: item._id || `${o._id}-item-${idx}`,
      productId:
        typeof item.productId === 'object' && item.productId !== null
          ? item.productId._id || ''
          : item.productId || '',
      productName: item.productName || 'Product',
      variantName: [item.size, item.color].filter(Boolean).join(' / ') || undefined,
      sku:
        item.sku ||
        (typeof item.variantId === 'object' && item.variantId !== null ? item.variantId.sku || '' : ''),
      quantity: Number(item.quantity ?? 1),
      unitPrice: Number(item.sellingPrice ?? item.price ?? 0),
      total: Number(item.total ?? Number(item.sellingPrice ?? item.price ?? 0) * Number(item.quantity ?? 1)),
      imageUrl: resolveMediaUrl(item.image),
    })),
    shippingAddress: {
      fullName: o.shippingAddress?.fullName || customerObj?.name || 'Customer',
      phone: o.shippingAddress?.mobile || (customerObj?.mobile ? String(customerObj.mobile) : ''),
      line1: o.shippingAddress?.street || '',
      line2: o.shippingAddress?.landmark || undefined,
      city: o.shippingAddress?.city || '',
      state: o.shippingAddress?.state || '',
      postalCode: o.shippingAddress?.pincode || '',
      country: 'India',
    },
    returnReason: o.cancelReason,
    createdAt: o.createdAt || new Date().toISOString(),
    updatedAt: o.updatedAt || o.createdAt || new Date().toISOString(),
  }
}

export const orderService = {
  async list(params: OrderQueryParams = {}): Promise<PaginatedResponse<Order>> {
    const { search = '', status = 'all', paymentStatus = 'all', page = 1, pageSize = 8 } = params
    const query: Record<string, string | number> = {
      page,
      limit: pageSize,
    }
    if (search.trim()) query.search = search.trim()
    if (status !== 'all') query.orderStatus = toBackendOrderStatus(status)
    if (paymentStatus !== 'all' && paymentStatus !== 'partially_refunded') {
      query.paymentStatus = paymentStatus
    }

    const { data } = await apiClient.get<{
      success: boolean
      totalOrders: number
      currentPage: number
      totalPages: number
      orders: BackendOrder[]
    }>('/admin/orders', { params: query })

    return {
      items: (data.orders ?? []).map(mapBackendOrder),
      total: data.totalOrders ?? 0,
      page: data.currentPage ?? page,
      pageSize,
      totalPages: Math.max(1, data.totalPages ?? 1),
    }
  },

  async getById(id: string): Promise<Order | undefined> {
    const { data } = await apiClient.get<{ success: boolean; order: BackendOrder }>(`/admin/orders/${id}`)
    return data.order ? mapBackendOrder(data.order) : undefined
  },

  async updateStatus(
    id: string,
    status: OrderStatus,
    trackingNumber?: string,
    carrier?: string,
    paymentStatus?: PaymentStatus,
  ): Promise<Order> {
    const body: Record<string, unknown> = {
      orderStatus: toBackendOrderStatus(status),
    }
    if (trackingNumber !== undefined) body.trackingNumber = trackingNumber
    if (carrier !== undefined) body.carrier = carrier
    if (paymentStatus && paymentStatus !== 'partially_refunded') {
      body.paymentStatus = paymentStatus
    }
    const { data } = await apiClient.put<{ success: boolean; order: BackendOrder }>(
      `/admin/orders/${id}/status`,
      body,
    )
    return mapBackendOrder(data.order)
  },

  async processRefund(id: string, amount: number, reason: string): Promise<Order> {
    const { data } = await apiClient.put<{ success: boolean; order: BackendOrder }>(
      `/admin/orders/${id}/status`,
      {
        orderStatus: 'returned',
        paymentStatus: 'refunded',
        refundAmount: amount,
        cancelReason: reason,
      },
    )
    return mapBackendOrder(data.order)
  },
}

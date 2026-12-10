
import { apiClient } from '@/services/apiClient'
import { resolveMediaUrl } from '@/services/productService'
import type {
  Coupon,
  CouponStatus,
  DateRangePreset,
  DiscountType,
  InventoryLog,
  OrderStatus,
  PaymentTransaction,
  RevenuePoint,
  RoleDefinition,
  StaffMember,
  StaffRole,
  StockAdjustmentReason,
  StockMovementType,
  StoreSettings,
} from '@/types'

interface BackendDashboardResponse {
  success: boolean
  message?: string
  filters?: {
    period: string
    startDate: string
    endDate: string
  }
  dashboard?: {
    performance?: {
      totalRevenue?: number
      totalOrders?: number
      totalCustomers?: number
      activeProducts?: number
      newCustomers?: number
    }
    orders?: {
      total?: number
      pending?: number
      placed?: number
      processing?: number
      shipped?: number
      delivered?: number
      cancelled?: number
      returned?: number
    }
    revenueChart?: Array<{
      date?: string
      label?: string
      revenue?: number
      orders?: number
    }>
    recentOrders?: Array<Record<string, any>>
    topProducts?: Array<Record<string, any>>
    lowStockAlerts?: Array<Record<string, any>>
  }
}

function getNumber(value: unknown): number {
  const number = Number(value ?? 0)
  return Number.isFinite(number) ? number : 0
}

function getString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function getId(value: any): string {
  if (typeof value === 'string') return value
  return value?._id || value?.id || ''
}

function getImages(value: any): string[] {
  const images = value?.productImage || value?.images || value?.image || []

  if (typeof images === 'string') {
    const resolved = resolveMediaUrl(images)
    return resolved ? [resolved] : []
  }

  if (!Array.isArray(images)) return []

  return images
    .map((image: any) =>
      resolveMediaUrl(
        typeof image === 'string' ? image : image?.url || image?.secure_url || '',
      ),
    )
    .filter(Boolean)
}

interface BackendCoupon {
  _id: string
  code: string
  description?: string
  discountType: DiscountType
  discountValue: number
  minimumOrderValue?: number
  maxDiscountAmount?: number
  totalUsedCount?: number
  usageLimit?: number
  startDate?: string
  expiryDate?: string
  isActive?: boolean
}

function mapCoupon(c: BackendCoupon): Coupon {
  const now = new Date()
  const startsAt = c.startDate || now.toISOString()
  const expiresAt = c.expiryDate || now.toISOString()
  let status: CouponStatus = 'active'
  if (c.isActive === false) status = 'disabled'
  else if (new Date(expiresAt) < now) status = 'expired'
  else if (new Date(startsAt) > now) status = 'scheduled'

  return {
    id: c._id,
    code: c.code,
    description: c.description || '',
    discountType: c.discountType,
    discountValue: c.discountValue,
    minOrderAmount: c.minimumOrderValue ?? 0,
    maxDiscountAmount: c.maxDiscountAmount,
    usageCount: c.totalUsedCount ?? 0,
    usageLimit: c.usageLimit ?? 0,
    startsAt,
    expiresAt,
    status,
  }
}

export const dashboardService = {
  async getOverview(range: DateRangePreset) {
    const { data } = await apiClient.get<BackendDashboardResponse>(
      '/admin/dashboard',
      {
        params: { period: range },
      },
    )

    if (!data.success) {
      throw new Error(data.message || 'Dashboard data could not be loaded')
    }

    const dashboard: NonNullable<BackendDashboardResponse['dashboard']> =
      data.dashboard ?? {}
    const performance = dashboard.performance ?? {}
    const orders = dashboard.orders ?? {}

    const series: RevenuePoint[] = (dashboard.revenueChart ?? []).map((item) => {
      return {
        label: getString(item.date || item.label),
        revenue: getNumber(item.revenue),
        orders: getNumber(item.orders),
        profit: 0,
      }
    })

    const orderStatusBreakdown = [
      {
        status: 'pending' as OrderStatus,
        label: 'Pending',
        count: getNumber(orders.pending) + getNumber(orders.placed),
      },
      {
        status: 'processing' as OrderStatus,
        label: 'Processing',
        count: getNumber(orders.processing),
      },
      {
        status: 'shipped' as OrderStatus,
        label: 'Shipped',
        count: getNumber(orders.shipped),
      },
      {
        status: 'delivered' as OrderStatus,
        label: 'Delivered',
        count: getNumber(orders.delivered),
      },
      {
        status: 'return_requested' as OrderStatus,
        label: 'Returns',
        count: getNumber(orders.returned),
      },
    ]

    const recentOrders = (dashboard.recentOrders ?? []).map((order) => {
      const customer = order.customerId || order.customer || {}

      return {
        id: getId(order),
        orderNumber: getString(order.orderNumber, 'N/A'),
        customerName: getString(customer.name, 'Customer'),
        customerEmail: getString(customer.email),
        createdAt: getString(order.createdAt),
        status: getString(order.orderStatus || order.status, 'pending'),
        total: getNumber(
          order.finalAmoutAfterCoinDeliverycharges ?? order.totalAmount,
        ),
      }
    })

    const topProducts = (dashboard.topProducts ?? []).map((product) => {
      const salesCount = getNumber(
        product.totalQuantity ?? product.totalSold ?? product.salesCount ?? product.quantity,
      )

      const totalRevenue = getNumber(
        product.totalRevenue ?? product.revenue,
      )

      return {
        id: getId(product.productId) || getId(product),
        name: getString(
          product.name || product.productName || product.productId?.name,
          'Product',
        ),
        images: getImages(product.productId || product),
        salesCount,
        price: getNumber(
          product.averagePrice ??
          product.price ??
          (salesCount > 0 ? totalRevenue / salesCount : 0),
        ),
      }
    })

    const lowStockProducts = (dashboard.lowStockAlerts ?? []).map((item) => {
      const product = item.productId || item.product || item

      return {
        id: getId(product) || getId(item),
        name: getString(
          item.productName || product.name || item.name,
          'Product',
        ),
        sku: getString(item.sku || product.sku, 'N/A'),
        stock: getNumber(item.totalStock ?? item.stock ?? item.currentStock),
        lowStockThreshold: getNumber(
          item.lowStockThreshold ?? item.threshold ?? product.lowStockThreshold,
        ),
      }
    })

    return {
      kpis: {
        totalRevenue: getNumber(performance.totalRevenue),
        totalOrders: getNumber(performance.totalOrders),
        totalCustomers: getNumber(performance.totalCustomers),
        totalProducts: getNumber(performance.activeProducts),
      },
      series,
      recentOrders,
      topProducts,
      lowStockProducts,
      orderStatusBreakdown,
    }
  },

  async getReports(
    period: DateRangePreset,
    startDate?: string,
    endDate?: string,
  ) {
    const response = await apiClient.get('/admin/dashboard/reports', {
      params: {
        period,
        ...(startDate && endDate ? { startDate, endDate } : {}),
      },
    })

    return response.data
  },
}

export const inventoryService = {
  async listLogs(): Promise<InventoryLog[]> {
    const { data } = await apiClient.get<{
      success: boolean
      logs?: Array<InventoryLog & { _id?: string }>
    }>('/admin/inventory/logs')
    return (data.logs ?? []).map((l) => ({
      ...l,
      id: l.id || l._id || `inv-${Date.now()}`,
    }))
  },

  async adjustStock(params: {
    productId: string
    variantId?: string
    mode?: 'add' | 'remove' | 'set'
    quantity?: number
    change?: number
    reason: StockAdjustmentReason
    movementType?: StockMovementType
    note: string
    performedBy: string
  }): Promise<InventoryLog> {
    const { data } = await apiClient.post<{
      success: boolean
      log: InventoryLog & { _id?: string }
    }>('/admin/inventory/adjust', params)
    return {
      ...data.log,
      id: data.log.id || data.log._id || `inv-${Date.now()}`,
    }
  },

  async updateThreshold(productId: string, lowStockThreshold: number): Promise<void> {
    await apiClient.put(`/admin/inventory/threshold/${productId}`, { lowStockThreshold })
  },
}

export const couponService = {
  async list(): Promise<Coupon[]> {
    const { data } = await apiClient.get<{ success: boolean; coupons?: BackendCoupon[] }>(
      '/coupon',
    )
    return (data.coupons ?? []).map(mapCoupon)
  },

  async create(payload: Omit<Coupon, 'id' | 'usageCount'>): Promise<Coupon> {
    const { data } = await apiClient.post<{ success: boolean; coupon: BackendCoupon }>(
      '/coupon',
      {
        code: payload.code,
        description: payload.description,
        discountType: payload.discountType,
        discountValue: payload.discountValue,
        minimumOrderValue: payload.minOrderAmount,
        maxDiscountAmount: payload.maxDiscountAmount,
        usageLimit: payload.usageLimit,
        startDate: payload.startsAt,
        expiryDate: payload.expiresAt,
        isActive: payload.status !== 'disabled',
      },
    )
    return mapCoupon(data.coupon)
  },

  async update(id: string, payload: Partial<Coupon>): Promise<Coupon> {
    const body: Record<string, unknown> = {}
    if (payload.code !== undefined) body.code = payload.code
    if (payload.description !== undefined) body.description = payload.description
    if (payload.discountType !== undefined) body.discountType = payload.discountType
    if (payload.discountValue !== undefined) body.discountValue = payload.discountValue
    if (payload.minOrderAmount !== undefined) body.minimumOrderValue = payload.minOrderAmount
    if (payload.usageLimit !== undefined) body.usageLimit = payload.usageLimit
    if (payload.expiresAt !== undefined) body.expiryDate = payload.expiresAt
    if (payload.status !== undefined) body.isActive = payload.status !== 'disabled'

    const { data } = await apiClient.put<{ success: boolean; coupon: BackendCoupon }>(
      `/coupon/${id}`,
      body,
    )
    return mapCoupon(data.coupon)
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/coupon/${id}`)
  },
}

export const paymentService = {
  async listTransactions(): Promise<PaymentTransaction[]> {
    const { data } = await apiClient.get<{
      success: boolean
      transactions?: PaymentTransaction[]
    }>('/admin/payments')
    return data.transactions ?? []
  },
}

export const staffService = {
  async listStaff(): Promise<StaffMember[]> {
    const { data } = await apiClient.get<{
      success: boolean
      staff?: Array<StaffMember & { _id?: string; createdAt?: string }>
    }>('/admin/staff')
    return (data.staff ?? []).map((m) => ({
      ...m,
      id: m.id || m._id || '',
      joinedAt: m.joinedAt || m.createdAt || new Date().toISOString(),
      lastActiveAt: m.lastActiveAt || m.createdAt || new Date().toISOString(),
    }))
  },

  async inviteStaff(payload: {
    name: string
    email: string
    role: StaffRole
    department: string
  }): Promise<StaffMember> {
    const { data } = await apiClient.post<{
      success: boolean
      member: StaffMember & { _id?: string; createdAt?: string }
    }>('/admin/staff/invite', payload)
    const m = data.member
    return {
      ...m,
      id: m.id || m._id || '',
      joinedAt: m.joinedAt || m.createdAt || new Date().toISOString(),
      lastActiveAt: m.lastActiveAt || m.createdAt || new Date().toISOString(),
    }
  },

  async updateStaffRole(id: string, role: StaffRole): Promise<StaffMember> {
    const { data } = await apiClient.put<{
      success: boolean
      member: StaffMember & { _id?: string; createdAt?: string }
    }>(`/admin/staff/${id}/role`, { role })
    const m = data.member
    return {
      ...m,
      id: m.id || m._id || '',
      joinedAt: m.joinedAt || m.createdAt || new Date().toISOString(),
      lastActiveAt: m.lastActiveAt || m.createdAt || new Date().toISOString(),
    }
  },

  async listRoles(): Promise<RoleDefinition[]> {
    const { data } = await apiClient.get<{
      success: boolean
      roles?: Array<RoleDefinition & { _id?: string }>
    }>('/admin/roles')
    return (data.roles ?? []).map((r) => ({ ...r, id: r.id || r._id || '' }))
  },

  async toggleRolePermission(
    roleId: string,
    permission: RoleDefinition['permissions'][number],
  ): Promise<RoleDefinition> {
    const { data } = await apiClient.put<{
      success: boolean
      role: RoleDefinition & { _id?: string }
    }>(`/admin/roles/${roleId}/permission`, { permission })
    return { ...data.role, id: data.role.id || data.role._id || '' }
  },
}

export const settingsService = {
  async get(): Promise<StoreSettings> {
    const { data } = await apiClient.get<{ success: boolean; settings: StoreSettings }>(
      '/admin/settings',
    )
    return data.settings
  },

  async update(next: StoreSettings): Promise<StoreSettings> {
    const { data } = await apiClient.put<{ success: boolean; settings: StoreSettings }>(
      '/admin/settings',
      next,
    )
    return data.settings
  },
}

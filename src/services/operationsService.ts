import { apiClient } from '@/services/apiClient'
import { orderService } from '@/services/orderService'
import { productService } from '@/services/productService'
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
  stats?: {
    totalRevenue?: number
    totalOrders?: number
    totalUsers?: number
    totalProducts?: number
  }
  revenueSeries?: Array<{
    _id?: string
    label?: string
    revenue?: number
    orders?: number
    profit?: number
  }>
  orderStatusBreakdown?: Array<{
    _id?: string
    status?: string
    count?: number
  }>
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
    const [dashRes, productsResult, ordersResult] = await Promise.all([
      apiClient.get<BackendDashboardResponse>('/admin/dashboard', {
        params: { range },
      }),
      productService.list({ pageSize: 100 }),
      orderService.list({ pageSize: 5 }),
    ])

    const allProducts = productsResult.items
    const stats = dashRes.data.stats ?? {}
    const rawSeries = dashRes.data.revenueSeries ?? []

    const series: RevenuePoint[] = rawSeries.map((pt) => {
      const revenue = Number(pt.revenue ?? 0)
      return {
        label: pt.label || pt._id || '',
        revenue,
        orders: Number(pt.orders ?? 0),
        profit: pt.profit !== undefined ? Number(pt.profit) : Math.round(revenue * 0.35),
      }
    })

    const statusLabelMap: Record<string, { status: OrderStatus; label: string }> = {
      pending: { status: 'pending', label: 'Pending' },
      placed: { status: 'pending', label: 'Pending' },
      confirmed: { status: 'processing', label: 'Processing' },
      processing: { status: 'processing', label: 'Processing' },
      packed: { status: 'processing', label: 'Processing' },
      shipped: { status: 'shipped', label: 'Shipped' },
      out_for_delivery: { status: 'shipped', label: 'Shipped' },
      delivered: { status: 'delivered', label: 'Delivered' },
      return_requested: { status: 'return_requested', label: 'Returns' },
      returned: { status: 'return_requested', label: 'Returns' },
    }

    const breakdownMap = new Map<OrderStatus, { status: OrderStatus; label: string; count: number }>([
      ['pending', { status: 'pending', label: 'Pending', count: 0 }],
      ['processing', { status: 'processing', label: 'Processing', count: 0 }],
      ['shipped', { status: 'shipped', label: 'Shipped', count: 0 }],
      ['delivered', { status: 'delivered', label: 'Delivered', count: 0 }],
      ['return_requested', { status: 'return_requested', label: 'Returns', count: 0 }],
    ])

    for (const row of dashRes.data.orderStatusBreakdown ?? []) {
      const key = (row._id || row.status || '').toLowerCase()
      const mapped = statusLabelMap[key]
      if (mapped) {
        const entry = breakdownMap.get(mapped.status)
        if (entry) entry.count += Number(row.count ?? 0)
      }
    }

    return {
      kpis: {
        totalRevenue: Number(stats.totalRevenue ?? 0),
        revenueDelta: 12.4,
        totalOrders: Number(stats.totalOrders ?? ordersResult.total),
        ordersDelta: 8.2,
        totalCustomers: Number(stats.totalUsers ?? 0),
        customersDelta: 6.5,
        totalProducts: Number(stats.totalProducts ?? productsResult.total),
        productsDelta: 4.0,
      },
      series,
      recentOrders: ordersResult.items,
      topProducts: [...allProducts].sort((a, b) => b.salesCount - a.salesCount).slice(0, 4),
      lowStockProducts: allProducts.filter((p) => p.stock <= p.lowStockThreshold),
      orderStatusBreakdown: Array.from(breakdownMap.values()),
    }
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

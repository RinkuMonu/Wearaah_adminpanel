import { apiClient } from '@/services/apiClient'
import { mapBackendOrder, type BackendOrder } from '@/services/orderService'
import {
  MOCK_AUDIT_LOGS,
  MOCK_COUPONS,
  MOCK_INVENTORY_LOGS,
  MOCK_REVENUE_SERIES,
  MOCK_ROLES,
  MOCK_SETTINGS,
  MOCK_STAFF,
  MOCK_TRANSACTIONS,
} from '@/services/mockData'
import { productService } from '@/services/productService'
import type {
  AuditCategory,
  AuditLog,
  Coupon,
  DateRangePreset,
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

let inventoryLogsStore: InventoryLog[] = [...MOCK_INVENTORY_LOGS]
let couponsStore: Coupon[] = [...MOCK_COUPONS]
const transactionsStore: PaymentTransaction[] = [...MOCK_TRANSACTIONS]
let staffStore: StaffMember[] = [...MOCK_STAFF]
let rolesStore: RoleDefinition[] = [...MOCK_ROLES]
const SETTINGS_STORAGE_KEY = 'wearaah_store_settings_v1'

function loadStoredSettings(): StoreSettings {
  const defaults = structuredClone(MOCK_SETTINGS)
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw) as Partial<StoreSettings>
    return {
      general: { ...defaults.general, ...parsed.general },
      shipping: { ...defaults.shipping, ...parsed.shipping },
      tax: { ...defaults.tax, ...parsed.tax },
      payments: { ...defaults.payments, ...parsed.payments },
      notifications: { ...defaults.notifications, ...parsed.notifications },
      security: { ...defaults.security, ...parsed.security },
    }
  } catch {
    return defaults
  }
}

let settingsStore: StoreSettings = loadStoredSettings()
const auditLogsStore: AuditLog[] = [...MOCK_AUDIT_LOGS]

const delay = (ms = 160) => new Promise((resolve) => setTimeout(resolve, ms))

export const dashboardService = {
  async getOverview(range: DateRangePreset) {
    const [{ data }, productsResult] = await Promise.all([
      apiClient.get<{
        success: boolean
        dashboard: {
          users: { total: number; customers: number; sellers: number; deliveryPartners: number; active: number; inactive: number }
          products: { total: number; approved: number; pending: number; rejected: number; active: number }
          orders: { total: number; pending: number; placed: number; delivered: number; cancelled: number; returned: number }
          payments: { paid: number; pending: number; refunded: number; totalRevenue: number }
          recentOrders: BackendOrder[]
        }
      }>('/admin/dashboard'),
      productService.list({ pageSize: 100 }),
    ])

    const d = data.dashboard
    const allProducts = productsResult.items
    const series: RevenuePoint[] = MOCK_REVENUE_SERIES[range]

    const orderStatusBreakdown: Array<{ status: OrderStatus; label: string; count: number }> = [
      { status: 'pending', label: 'Pending', count: d.orders.pending },
      { status: 'processing', label: 'Placed', count: d.orders.placed },
      { status: 'delivered', label: 'Delivered', count: d.orders.delivered },
      { status: 'cancelled', label: 'Cancelled', count: d.orders.cancelled },
      { status: 'return_requested', label: 'Returned', count: d.orders.returned },
    ]

    return {
      kpis: {
        totalRevenue: d.payments.totalRevenue,
        revenueDelta: 0,
        totalOrders: d.orders.total,
        ordersDelta: 0,
        totalCustomers: d.users.total,
        customersDelta: 0,
        totalProducts: d.products.total,
        productsDelta: 0,
      },
      series,
      recentOrders: (d.recentOrders ?? []).map(mapBackendOrder),
      topProducts: [...allProducts].sort((a, b) => b.salesCount - a.salesCount).slice(0, 4),
      lowStockProducts: allProducts.filter((p) => p.stock <= p.lowStockThreshold),
      orderStatusBreakdown,
    }
  },
}

export const inventoryService = {
  async listLogs(): Promise<InventoryLog[]> {
    await delay()
    return structuredClone(inventoryLogsStore)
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
    await delay()
    const product = await productService.getById(params.productId)
    if (!product) throw new Error('Product not found')

    const mode = params.mode ?? 'add'
    let previousStock = product.stock
    let targetSku = product.sku
    let variantLabel: string | undefined
    let nextVariants = product.variants

    if (params.variantId) {
      const variant = product.variants.find((v) => v.id === params.variantId)
      if (!variant) throw new Error('Product variant not found')
      previousStock = variant.stock
      targetSku = variant.sku
      const size = variant.attributes.Size ?? variant.attributes.size
      const color = variant.attributes.Color ?? variant.attributes.Colour ?? variant.attributes.color
      variantLabel = [size, color].filter(Boolean).join(' / ') || variant.name
    }

    let nextStock = previousStock
    if (params.quantity !== undefined) {
      if (mode === 'add') nextStock = previousStock + params.quantity
      else if (mode === 'remove') nextStock = previousStock - params.quantity
      else nextStock = params.quantity
    } else if (params.change !== undefined) {
      nextStock = previousStock + params.change
    }

    if (nextStock < 0) {
      throw new Error('Cannot remove more stock than is currently available.')
    }

    let totalProductStock = nextStock
    if (params.variantId) {
      nextVariants = product.variants.map((v) =>
        v.id === params.variantId ? { ...v, stock: nextStock } : v,
      )
      totalProductStock = nextVariants.reduce((sum, v) => sum + v.stock, 0)
    }

    await productService.update(product.id, {
      stock: totalProductStock,
      variants: nextVariants,
      status:
        totalProductStock === 0
          ? 'out_of_stock'
          : product.status === 'out_of_stock'
            ? 'active'
            : product.status,
    })

    const delta = nextStock - previousStock
    const resolvedMovement: StockMovementType =
      params.movementType ??
      (mode === 'set'
        ? 'manual_adjustment'
        : delta > 0
          ? params.reason === 'returned'
            ? 'order_returned'
            : 'stock_added'
          : delta < 0
            ? 'stock_removed'
            : 'manual_adjustment')

    const log: InventoryLog = {
      id: `inv-${Date.now()}`,
      productId: product.id,
      productName: product.name,
      sku: targetSku,
      variantId: params.variantId,
      variantLabel,
      previousStock,
      change: delta,
      newStock: nextStock,
      movementType: resolvedMovement,
      reason: params.reason,
      note: params.note,
      performedBy: params.performedBy,
      createdAt: new Date().toISOString(),
    }
    inventoryLogsStore = [log, ...inventoryLogsStore]
    return log
  },

  async updateThreshold(productId: string, lowStockThreshold: number): Promise<void> {
    await delay(100)
    await productService.update(productId, { lowStockThreshold })
  },
}

export const couponService = {
  async list(): Promise<Coupon[]> {
    await delay()
    return couponsStore
  },

  async create(payload: Omit<Coupon, 'id' | 'usageCount'>): Promise<Coupon> {
    await delay()
    const created: Coupon = {
      ...payload,
      id: `cpn-${Date.now()}`,
      usageCount: 0,
    }
    couponsStore = [created, ...couponsStore]
    return created
  },

  async update(id: string, payload: Partial<Coupon>): Promise<Coupon> {
    await delay()
    const existing = couponsStore.find((c) => c.id === id)
    if (!existing) throw new Error('Coupon not found')
    const updated = { ...existing, ...payload }
    couponsStore = couponsStore.map((c) => (c.id === id ? updated : c))
    return updated
  },

  async remove(id: string): Promise<void> {
    await delay()
    couponsStore = couponsStore.filter((c) => c.id !== id)
  },
}

export const paymentService = {
  async listTransactions(): Promise<PaymentTransaction[]> {
    await delay()
    return transactionsStore
  },
}

export const staffService = {
  async listStaff(): Promise<StaffMember[]> {
    await delay()
    return staffStore
  },

  async inviteStaff(payload: {
    name: string
    email: string
    role: StaffRole
    department: string
  }): Promise<StaffMember> {
    await delay()
    const now = new Date().toISOString()
    const member: StaffMember = {
      id: `stf-${Date.now()}`,
      ...payload,
      status: 'invited',
      lastActiveAt: now,
      joinedAt: now,
    }
    staffStore = [member, ...staffStore]
    return member
  },

  async updateStaffRole(id: string, role: StaffRole): Promise<StaffMember> {
    await delay()
    const existing = staffStore.find((s) => s.id === id)
    if (!existing) throw new Error('Staff member not found')
    const updated = { ...existing, role }
    staffStore = staffStore.map((s) => (s.id === id ? updated : s))
    return updated
  },

  async listRoles(): Promise<RoleDefinition[]> {
    await delay(100)
    return rolesStore
  },

  async toggleRolePermission(roleId: string, permission: RoleDefinition['permissions'][number]): Promise<RoleDefinition> {
    await delay(100)
    const role = rolesStore.find((r) => r.id === roleId)
    if (!role) throw new Error('Role not found')
    const has = role.permissions.includes(permission)
    const updated: RoleDefinition = {
      ...role,
      permissions: has
        ? role.permissions.filter((p) => p !== permission)
        : [...role.permissions, permission],
    }
    rolesStore = rolesStore.map((r) => (r.id === roleId ? updated : r))
    return updated
  },
}

export const settingsService = {
  async get(): Promise<StoreSettings> {
    await delay(100)
    return structuredClone(settingsStore)
  },

  async update(next: StoreSettings): Promise<StoreSettings> {
    await delay(260)
    settingsStore = structuredClone(next)
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settingsStore))
    } catch {
      // Ignore storage quota errors in restricted environments
    }
    return structuredClone(settingsStore)
  },
}

export const auditService = {
  async list(params: { search?: string; category?: AuditCategory | 'all' } = {}): Promise<AuditLog[]> {
    await delay()
    const q = (params.search ?? '').trim().toLowerCase()
    const cat = params.category ?? 'all'
    return auditLogsStore.filter((log) => {
      const matchesSearch =
        !q ||
        log.actorName.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.target.toLowerCase().includes(q)
      const matchesCat = cat === 'all' || log.category === cat
      return matchesSearch && matchesCat
    })
  },
}

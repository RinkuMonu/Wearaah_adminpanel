import { apiClient } from '@/services/apiClient'
import type { Customer, CustomerStatus, Order, PaginatedResponse } from '@/types'

export interface CustomerQueryParams {
  search?: string
  status?: CustomerStatus | 'all'
  page?: number
  pageSize?: number
}

interface BackendUser {
  _id: string
  platformId?: string
  name?: string
  email?: string
  mobile?: string | number
  role?: string
  isActive?: boolean
  createdAt?: string
  lastLogin?: string
}

function mapBackendUserToCustomer(u: BackendUser): Customer {
  return {
    id: u._id,
    name: u.name || (u.mobile ? `User ${u.mobile}` : 'Customer'),
    email: u.email || '',
    phone: u.mobile ? String(u.mobile) : '',
    status: u.isActive === false ? 'blocked' : 'active',
    ordersCount: 0,
    totalSpent: 0,
    averageOrderValue: 0,
    lastOrderAt: u.lastLogin || u.createdAt || new Date().toISOString(),
    joinedAt: u.createdAt || new Date().toISOString(),
    location: u.platformId || 'India',
    tags: u.role ? [u.role] : [],
    activity: [],
  }
}

export const customerService = {
  async list(params: CustomerQueryParams = {}): Promise<PaginatedResponse<Customer>> {
    const { search = '', status = 'all', page = 1, pageSize = 8 } = params
    const query: Record<string, string | number> = {
      page,
      limit: pageSize,
    }
    if (search.trim()) query.search = search.trim()
    if (status === 'blocked') query.isActive = 'false'
    if (status === 'active') query.isActive = 'true'

    const { data } = await apiClient.get<{
      success: boolean
      totalUsers: number
      currentPage: number
      totalPages: number
      users: BackendUser[]
    }>('/admin/users', { params: query })

    return {
      items: (data.users ?? []).map(mapBackendUserToCustomer),
      total: data.totalUsers ?? 0,
      page: data.currentPage ?? page,
      pageSize,
      totalPages: Math.max(1, data.totalPages ?? 1),
    }
  },

  async getById(id: string): Promise<{ customer: Customer; orders: Order[] } | undefined> {
    const { data } = await apiClient.get<{ success: boolean; user: BackendUser }>(`/admin/users/${id}`)
    if (!data.user) return undefined
    return { customer: mapBackendUserToCustomer(data.user), orders: [] }
  },

  async updateStatus(id: string, status: CustomerStatus): Promise<Customer> {
    await apiClient.put(`/admin/users/${id}/status`, {
      isActive: status !== 'blocked',
    })
    const { data } = await apiClient.get<{ success: boolean; user: BackendUser }>(`/admin/users/${id}`)
    return mapBackendUserToCustomer(data.user)
  },
}

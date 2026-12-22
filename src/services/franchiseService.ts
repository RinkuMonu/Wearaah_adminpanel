
import { apiClient } from '@/services/apiClient'

export type FranchiseStatus =
    | 'New'
    | 'Contacted'
    | 'In Progress'
    | 'Approved'
    | 'Rejected'

export interface FranchiseEnquiry {
    _id: string
    fullName: string
    mobile: string
    email: string
    city: string
    state: string
    preferredLocation?: string
    ownsBusiness?: string
    budget?: string
    message?: string
    status: FranchiseStatus
    adminNotes?: string
    createdAt: string
    updatedAt?: string
}

export interface FranchiseQuery {
    search?: string
    status?: FranchiseStatus | 'all'
    page?: number
    pageSize?: number
}

export interface FranchiseResponse {
    items: FranchiseEnquiry[]
    total: number
    page: number
    pageSize: number
    totalPages: number
}

interface BackendFranchiseResponse {
    success: boolean
    data: FranchiseEnquiry[]
    pagination: {
        total: number
        page: number
        limit: number
        totalPages: number
    }
}

export const franchiseService = {
    async list(params: FranchiseQuery = {}): Promise<FranchiseResponse> {
        const {
            search = '',
            status = 'all',
            page = 1,
            pageSize = 8,
        } = params

        const query: Record<string, string | number> = {
            page,
            limit: pageSize,
        }

        if (search.trim()) {
            query.search = search.trim()
        }

        if (status !== 'all') {
            query.status = status
        }

        const { data } = await apiClient.get<BackendFranchiseResponse>(
            '/franchise/admin',
            { params: query },
        )

        return {
            items: data.data ?? [],
            total: data.pagination?.total ?? 0,
            page: data.pagination?.page ?? page,
            pageSize: data.pagination?.limit ?? pageSize,
            totalPages: Math.max(1, data.pagination?.totalPages ?? 1),
        }
    },

    async update(
        id: string,
        status: FranchiseStatus,
    ): Promise<FranchiseEnquiry> {
        const { data } = await apiClient.patch<{
            success: boolean
            data: FranchiseEnquiry
        }>(`/franchise/admin/${id}`, { status })

        return data.data
    },

    async delete(id: string): Promise<void> {
        await apiClient.delete(`/franchise/admin/${id}`)
    },
}

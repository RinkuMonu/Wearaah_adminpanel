
import { apiClient } from '@/services/apiClient'

export type ContactLeadStatus = 'new' | 'contacted' | 'closed'

export interface ContactUsLead {
    _id: string
    name: string
    email: string
    mobile: string
    subject: string
    message: string
    status: ContactLeadStatus
    notes?: string
    createdAt: string
    updatedAt?: string
}

export interface ContactUsLeadQuery {
    search?: string
    status?: ContactLeadStatus | 'all'
    page?: number
    pageSize?: number
}

export interface ContactUsLeadResponse {
    items: ContactUsLead[]
    total: number
    page: number
    pageSize: number
    totalPages: number
}

interface BackendLeadListResponse {
    success: boolean
    total: number
    page: number
    limit: number
    totalPages: number
    leads: ContactUsLead[]
}

export const contactUsLeadService = {
    async list(params: ContactUsLeadQuery = {}): Promise<ContactUsLeadResponse> {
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

        const { data } = await apiClient.get<BackendLeadListResponse>(
            '/contact-leads/admin',
            { params: query },
        )

        return {
            items: data.leads ?? [],
            total: data.total ?? 0,
            page: data.page ?? page,
            pageSize: data.limit ?? pageSize,
            totalPages: Math.max(1, data.totalPages ?? 1),
        }
    },

    async getById(id: string): Promise<ContactUsLead> {
        const { data } = await apiClient.get<{
            success: boolean
            lead: ContactUsLead
        }>(`/contact-leads/admin/${id}`)

        return data.lead
    },

    async updateStatus(
        id: string,
        status: ContactLeadStatus,
        notes?: string,
    ): Promise<ContactUsLead> {
        const { data } = await apiClient.patch<{
            success: boolean
            message: string
            lead: ContactUsLead
        }>(`/contact-leads/admin/${id}/status`, {
            status,
            ...(notes !== undefined ? { notes } : {}),
        })

        return data.lead
    },

    async delete(id: string): Promise<void> {
        await apiClient.delete(`/contact-leads/admin/${id}`)
    },
}

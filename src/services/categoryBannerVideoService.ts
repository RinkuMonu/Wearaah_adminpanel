import axios from 'axios'
import { apiClient } from '@/services/apiClient'
import { computeBannerStatus } from '@/services/bannerService'
import { resolveMediaUrl } from '@/services/productService'
import type { StorefrontBanner } from '@/types'

interface RawCategoryBannerVideo {
  _id?: string
  id?: string
  category?: string
  clothingItem?: string
  videoUrl?: string
  url?: string
  placement?: string
  displayOrder?: number
  startDate?: string | null
  endDate?: string | null
  isActive?: boolean
  createdAt?: string
  updatedAt?: string
}

function extractApiError(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; error?: string } | undefined
    return data?.message || data?.error || error.message || fallback
  }
  return error instanceof Error ? error.message : fallback
}

function mapCategoryBannerVideo(raw: RawCategoryBannerVideo): StorefrontBanner {
  const category = raw.category || 'Menswear'
  const clothingItem = raw.clothingItem || ''
  const videoUrl = resolveMediaUrl(raw.videoUrl || raw.url || '')
  const enabled = raw.isActive ?? true
  const startDate = raw.startDate ? String(raw.startDate).slice(0, 10) : undefined
  const endDate = raw.endDate ? String(raw.endDate).slice(0, 10) : undefined

  return {
    id: String(raw._id || raw.id || ''),
    title: [category, clothingItem].filter(Boolean).join(' - ') || 'Category Banner Video',
    description: '',
    bannerType: 'collection',
    desktopImage: videoUrl,
    mobileImage: videoUrl,
    category,
    clothingItem,
    heading: clothingItem,
    subheading: category,
    ctaText: '',
    ctaLink: '',
    hideOverlayContent: false,
    placement: 'category_page',
    displayOrder: typeof raw.displayOrder === 'number' ? raw.displayOrder : 1,
    startDate,
    endDate,
    enabled,
    status: computeBannerStatus(enabled, startDate, endDate),
    updatedAt: raw.updatedAt || raw.createdAt || new Date().toISOString(),
    source: 'category_video',
  }
}

export interface CreateCategoryBannerVideoPayload {
  video: File
  category: string
  clothingItem: string
  displayOrder: number
  startDate?: string
  endDate?: string
  isActive: boolean
}

export interface UpdateCategoryBannerVideoPayload {
  category: string
  clothingItem: string
  displayOrder: number
  startDate?: string
  endDate?: string
  isActive: boolean
}

export const categoryBannerVideoService = {
  async listAdmin(): Promise<StorefrontBanner[]> {
    try {
      const { data } = await apiClient.get<{
        success?: boolean
        banners?: RawCategoryBannerVideo[]
        categoryBannerVideos?: RawCategoryBannerVideo[]
        videos?: RawCategoryBannerVideo[]
        data?: RawCategoryBannerVideo[]
      }>('/banner-videos/category/admin/all')
      const list = data.banners ?? data.categoryBannerVideos ?? data.videos ?? data.data ?? []
      return list.map(mapCategoryBannerVideo).sort((a, b) => a.displayOrder - b.displayOrder)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to load category banner videos'))
    }
  },

  async getById(id: string): Promise<StorefrontBanner | undefined> {
    try {
      const { data } = await apiClient.get<{
        success?: boolean
        banner?: RawCategoryBannerVideo
        categoryBannerVideo?: RawCategoryBannerVideo
        video?: RawCategoryBannerVideo
        data?: RawCategoryBannerVideo
      }>(`/banner-videos/category/${id}`)
      const item = data.banner ?? data.categoryBannerVideo ?? data.video ?? data.data
      return item ? mapCategoryBannerVideo(item) : undefined
    } catch {
      return undefined
    }
  },

  async create(payload: CreateCategoryBannerVideoPayload): Promise<StorefrontBanner> {
    try {
      const formData = new FormData()
      formData.append('video', payload.video)
      formData.append('category', payload.category || 'Menswear')
      formData.append('clothingItem', payload.clothingItem)
      formData.append('placement', 'category_page')
      formData.append('displayOrder', String(payload.displayOrder ?? 1))
      if (payload.startDate) formData.append('startDate', payload.startDate)
      if (payload.endDate) formData.append('endDate', payload.endDate)
      formData.append('isActive', String(payload.isActive ?? true))

      const { data } = await apiClient.post<{
        success?: boolean
        banner?: RawCategoryBannerVideo
        categoryBannerVideo?: RawCategoryBannerVideo
        video?: RawCategoryBannerVideo
        data?: RawCategoryBannerVideo
      }>('/banner-videos/category', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 180000,
      })
      const item = data.banner ?? data.categoryBannerVideo ?? data.video ?? data.data
      if (!item) throw new Error('Unexpected response from server')
      return mapCategoryBannerVideo(item)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to create category banner video'))
    }
  },

  async updateDetails(
    id: string,
    payload: UpdateCategoryBannerVideoPayload,
  ): Promise<StorefrontBanner> {
    try {
      const { data } = await apiClient.put<{
        success?: boolean
        banner?: RawCategoryBannerVideo
        categoryBannerVideo?: RawCategoryBannerVideo
        video?: RawCategoryBannerVideo
        data?: RawCategoryBannerVideo
      }>(`/banner-videos/category/${id}`, {
        category: payload.category || 'Menswear',
        clothingItem: payload.clothingItem,
        placement: 'category_page',
        displayOrder: payload.displayOrder,
        startDate: payload.startDate || null,
        endDate: payload.endDate || null,
        isActive: payload.isActive,
      })
      const item = data.banner ?? data.categoryBannerVideo ?? data.video ?? data.data
      if (!item) throw new Error('Unexpected response from server')
      return mapCategoryBannerVideo(item)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to update category banner video'))
    }
  },

  async replaceVideo(id: string, file: File): Promise<StorefrontBanner> {
    try {
      const formData = new FormData()
      formData.append('video', file)

      const { data } = await apiClient.put<{
        success?: boolean
        banner?: RawCategoryBannerVideo
        categoryBannerVideo?: RawCategoryBannerVideo
        video?: RawCategoryBannerVideo
        data?: RawCategoryBannerVideo
      }>(`/banner-videos/category/${id}/video`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 180000,
      })
      const item = data.banner ?? data.categoryBannerVideo ?? data.video ?? data.data
      if (!item) throw new Error('Unexpected response from server')
      return mapCategoryBannerVideo(item)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to replace category banner video'))
    }
  },

  async toggleStatus(id: string, isActive: boolean): Promise<StorefrontBanner> {
    try {
      const { data } = await apiClient.patch<{
        success?: boolean
        banner?: RawCategoryBannerVideo
        categoryBannerVideo?: RawCategoryBannerVideo
        video?: RawCategoryBannerVideo
        data?: RawCategoryBannerVideo
      }>(`/banner-videos/category/${id}/status`, { isActive })
      const item = data.banner ?? data.categoryBannerVideo ?? data.video ?? data.data
      if (!item) throw new Error('Unexpected response from server')
      return mapCategoryBannerVideo(item)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to update category banner video status'))
    }
  },

  async remove(id: string): Promise<void> {
    try {
      await apiClient.delete(`/banner-videos/category/${id}`)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to delete category banner video'))
    }
  },
}

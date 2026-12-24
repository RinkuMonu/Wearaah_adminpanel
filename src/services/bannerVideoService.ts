import axios from 'axios'
import { apiClient } from '@/services/apiClient'
import { resolveMediaUrl } from '@/services/productService'

export interface BannerVideo {
  id: string
  videoUrl: string
  title: string
  subtitle: string
  ctaText: string
  ctaLink: string
  displayOrder: number
  isActive: boolean
  createdAt?: string
  updatedAt?: string
}

export interface UploadBannerVideoPayload {
  video: File
  title: string
  subtitle: string
  ctaText: string
  ctaLink: string
  displayOrder: number
  isActive: boolean
}

export interface UpdateBannerVideoDetailsPayload {
  title: string
  subtitle: string
  ctaText: string
  ctaLink: string
  displayOrder: number
  isActive: boolean
}

interface RawBannerVideo {
  _id?: string
  id?: string
  videoUrl?: string
  url?: string
  video?: string | { url?: string; secure_url?: string }
  mediaUrl?: string
  fileUrl?: string
  title?: string
  subtitle?: string
  ctaText?: string
  ctaLink?: string
  displayOrder?: number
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

function mapBannerVideo(raw: RawBannerVideo): BannerVideo {
  const rawVideoPath =
    raw.videoUrl ||
    raw.url ||
    raw.mediaUrl ||
    raw.fileUrl ||
    (typeof raw.video === 'string' ? raw.video : raw.video?.secure_url || raw.video?.url) ||
    ''

  return {
    id: String(raw._id || raw.id || ''),
    videoUrl: resolveMediaUrl(rawVideoPath),
    title: raw.title || '',
    subtitle: raw.subtitle || '',
    ctaText: raw.ctaText || '',
    ctaLink: raw.ctaLink || '',
    displayOrder: typeof raw.displayOrder === 'number' ? raw.displayOrder : 1,
    isActive: raw.isActive ?? true,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  }
}

export const bannerVideoService = {
  async listAdmin(): Promise<BannerVideo[]> {
    try {
      let data: {
        success?: boolean
        bannerVideos?: RawBannerVideo[]
        videos?: RawBannerVideo[]
        data?: RawBannerVideo[]
      }
      try {
        const res = await apiClient.get<typeof data>('/admin/banner-videos/admin/all')
        data = res.data
      } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 404) {
          const fallbackRes = await apiClient.get<typeof data>('/admin/banner-videos')
          data = fallbackRes.data
        } else {
          throw err
        }
      }
      const list = data.bannerVideos ?? data.videos ?? data.data ?? []
      return list.map(mapBannerVideo).sort((a, b) => a.displayOrder - b.displayOrder)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to load banner videos'))
    }
  },

  async getById(id: string): Promise<BannerVideo> {
    try {
      const { data } = await apiClient.get<{
        success?: boolean
        bannerVideo?: RawBannerVideo
        video?: RawBannerVideo
        data?: RawBannerVideo
      }>(`/admin/banner-videos/${id}`)
      const item = data.bannerVideo ?? data.video ?? data.data
      if (!item) throw new Error('Banner video not found')
      return mapBannerVideo(item)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to fetch banner video'))
    }
  },

  async upload(
    payload: UploadBannerVideoPayload,
    onUploadProgress?: (pct: number) => void,
  ): Promise<BannerVideo> {
    try {
      const formData = new FormData()
      formData.append('video', payload.video)
      if (payload.title.trim()) formData.append('title', payload.title.trim())
      if (payload.subtitle.trim()) formData.append('subtitle', payload.subtitle.trim())
      if (payload.ctaText.trim()) formData.append('ctaText', payload.ctaText.trim())
      if (payload.ctaLink.trim()) formData.append('ctaLink', payload.ctaLink.trim())
      formData.append('displayOrder', String(payload.displayOrder))
      formData.append('isActive', String(payload.isActive))

      const { data } = await apiClient.post<{
        success?: boolean
        bannerVideo?: RawBannerVideo
        video?: RawBannerVideo
        data?: RawBannerVideo
      }>('/admin/banner-videos', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 180000,
        onUploadProgress: (evt) => {
          if (onUploadProgress && evt.total) {
            onUploadProgress(Math.round((evt.loaded * 100) / evt.total))
          }
        },
      })
      const item = data.bannerVideo ?? data.video ?? data.data
      if (!item) throw new Error('Unexpected response from server')
      return mapBannerVideo(item)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to upload banner video'))
    }
  },

  async updateDetails(
    id: string,
    payload: UpdateBannerVideoDetailsPayload,
  ): Promise<BannerVideo> {
    try {
      const { data } = await apiClient.put<{
        success?: boolean
        bannerVideo?: RawBannerVideo
        video?: RawBannerVideo
        data?: RawBannerVideo
      }>(`/admin/banner-videos/${id}`, {
        title: payload.title.trim(),
        subtitle: payload.subtitle.trim(),
        ctaText: payload.ctaText.trim(),
        ctaLink: payload.ctaLink.trim(),
        displayOrder: payload.displayOrder,
        isActive: payload.isActive,
      })
      const item = data.bannerVideo ?? data.video ?? data.data
      if (!item) throw new Error('Unexpected response from server')
      return mapBannerVideo(item)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to update banner video details'))
    }
  },

  async replaceVideo(
    id: string,
    file: File,
    onUploadProgress?: (pct: number) => void,
  ): Promise<BannerVideo> {
    try {
      const formData = new FormData()
      formData.append('video', file)

      const { data } = await apiClient.put<{
        success?: boolean
        bannerVideo?: RawBannerVideo
        video?: RawBannerVideo
        data?: RawBannerVideo
      }>(`/admin/banner-videos/${id}/video`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 180000,
        onUploadProgress: (evt) => {
          if (onUploadProgress && evt.total) {
            onUploadProgress(Math.round((evt.loaded * 100) / evt.total))
          }
        },
      })
      const item = data.bannerVideo ?? data.video ?? data.data
      if (!item) throw new Error('Unexpected response from server')
      return mapBannerVideo(item)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to replace banner video'))
    }
  },

  async toggleStatus(id: string, isActive: boolean): Promise<BannerVideo> {
    try {
      const { data } = await apiClient.patch<{
        success?: boolean
        bannerVideo?: RawBannerVideo
        video?: RawBannerVideo
        data?: RawBannerVideo
      }>(`/admin/banner-videos/${id}/status`, { isActive })
      const item = data.bannerVideo ?? data.video ?? data.data
      if (!item) throw new Error('Unexpected response from server')
      return mapBannerVideo(item)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to update banner video status'))
    }
  },

  async remove(id: string): Promise<void> {
    try {
      await apiClient.delete(`/admin/banner-videos/${id}`)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to delete banner video'))
    }
  },
}

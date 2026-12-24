import axios from 'axios'
import { apiClient } from '@/services/apiClient'
import { resolveMediaUrl } from '@/services/productService'
import type { NavbarMenuBannerKey } from '@/types'

export type NavbarMediaType = 'image' | 'video'

export interface AdminNavbarMenuBanner {
  id: string
  menuType: NavbarMenuBannerKey
  mediaType: NavbarMediaType
  mediaUrl: string
  originalName: string
  mimeType: string
  fileSize: number
  isActive: boolean
  createdAt?: string
  updatedAt?: string
}

interface RawNavbarMenuBanner {
  _id?: string
  id?: string
  menuType?: NavbarMenuBannerKey
  mediaType?: NavbarMediaType
  mediaUrl?: string
  url?: string
  originalName?: string
  mimeType?: string
  fileSize?: number
  isActive?: boolean
  createdAt?: string
  updatedAt?: string
}

export const MAX_NAVBAR_IMAGE_BYTES = 10 * 1024 * 1024 // 10 MB
export const MAX_NAVBAR_VIDEO_BYTES = 100 * 1024 * 1024 // 100 MB

const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])
const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp)$/i

const VIDEO_MIME_TYPES = new Set(['video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v'])
const VIDEO_EXT_REGEX = /\.(mp4|mov|webm|m4v)$/i

export function validateNavbarMediaFile(
  file: File,
  expectedType: NavbarMediaType,
): string | null {
  if (file.size <= 0) {
    return 'Selected file is empty.'
  }

  if (expectedType === 'image') {
    const validMime = IMAGE_MIME_TYPES.has(file.type.toLowerCase())
    const validExt = IMAGE_EXT_REGEX.test(file.name)
    if (!validMime && !validExt) {
      return 'Unsupported image format. Allowed: JPG, JPEG, PNG, WEBP.'
    }
    if (file.size > MAX_NAVBAR_IMAGE_BYTES) {
      return 'Image size must not exceed 10 MB.'
    }
    return null
  }

  const validMime = VIDEO_MIME_TYPES.has(file.type.toLowerCase())
  const validExt = VIDEO_EXT_REGEX.test(file.name)
  if (!validMime && !validExt) {
    return 'Unsupported video format. Allowed: MP4, MOV, WEBM, M4V.'
  }
  if (file.size > MAX_NAVBAR_VIDEO_BYTES) {
    return 'Video size must not exceed 100 MB.'
  }
  return null
}

function extractApiError(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; error?: string } | undefined
    return data?.message || data?.error || error.message || fallback
  }
  return error instanceof Error ? error.message : fallback
}

function mapNavbarBanner(raw: RawNavbarMenuBanner): AdminNavbarMenuBanner {
  return {
    id: String(raw._id || raw.id || ''),
    menuType: raw.menuType || 'mens',
    mediaType: raw.mediaType === 'video' ? 'video' : 'image',
    mediaUrl: resolveMediaUrl(raw.mediaUrl || raw.url || ''),
    originalName: raw.originalName || '',
    mimeType: raw.mimeType || '',
    fileSize: typeof raw.fileSize === 'number' ? raw.fileSize : 0,
    isActive: raw.isActive ?? true,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  }
}

export const navbarMenuBannerService = {
  async listAdmin(): Promise<Record<NavbarMenuBannerKey, AdminNavbarMenuBanner | null>> {
    try {
      const { data } = await apiClient.get<{
        success?: boolean
        banners?: RawNavbarMenuBanner[]
        data?: RawNavbarMenuBanner[]
      }>('/admin/navbar-menu-banners')

      const list = data.banners ?? data.data ?? []
      const map: Record<NavbarMenuBannerKey, AdminNavbarMenuBanner | null> = {
        mens: null,
        new_arrivals: null,
        sale: null,
        combos: null,
      }

      for (const raw of list) {
        const mapped = mapNavbarBanner(raw)
        if (mapped.menuType in map) {
          map[mapped.menuType] = mapped
        }
      }
      return map
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to load navbar menu banners'))
    }
  },

  async getById(id: string): Promise<AdminNavbarMenuBanner> {
    try {
      const { data } = await apiClient.get<{
        success?: boolean
        banner?: RawNavbarMenuBanner
        data?: RawNavbarMenuBanner
      }>(`/admin/navbar-menu-banners/${id}`)
      const item = data.banner ?? data.data
      if (!item) throw new Error('Navbar menu banner not found')
      return mapNavbarBanner(item)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to fetch navbar menu banner'))
    }
  },

  async create(
    payload: {
      menuType: NavbarMenuBannerKey
      mediaType: NavbarMediaType
      media: File
      isActive: boolean
    },
    onUploadProgress?: (pct: number) => void,
  ): Promise<AdminNavbarMenuBanner> {
    try {
      const formData = new FormData()
      formData.append('media', payload.media)
      formData.append('menuType', payload.menuType)
      formData.append('mediaType', payload.mediaType)
      formData.append('isActive', String(payload.isActive))

      const { data } = await apiClient.post<{
        success?: boolean
        banner?: RawNavbarMenuBanner
        data?: RawNavbarMenuBanner
      }>('/admin/navbar-menu-banners', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 180000,
        onUploadProgress: (evt) => {
          if (onUploadProgress && evt.total) {
            onUploadProgress(Math.round((evt.loaded * 100) / evt.total))
          }
        },
      })
      const item = data.banner ?? data.data
      if (!item) throw new Error('Unexpected response from server')
      return mapNavbarBanner(item)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to upload navbar menu banner'))
    }
  },

  async updateDetails(
    id: string,
    payload: {
      menuType: NavbarMenuBannerKey
      mediaType: NavbarMediaType
      isActive: boolean
    },
  ): Promise<AdminNavbarMenuBanner> {
    try {
      const { data } = await apiClient.put<{
        success?: boolean
        banner?: RawNavbarMenuBanner
        data?: RawNavbarMenuBanner
      }>(`/admin/navbar-menu-banners/${id}`, payload)
      const item = data.banner ?? data.data
      if (!item) throw new Error('Unexpected response from server')
      return mapNavbarBanner(item)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to update navbar menu banner'))
    }
  },

  async replaceMedia(
    id: string,
    file: File,
    mediaType: NavbarMediaType,
    onUploadProgress?: (pct: number) => void,
  ): Promise<AdminNavbarMenuBanner> {
    try {
      const formData = new FormData()
      formData.append('media', file)
      formData.append('mediaType', mediaType)

      const { data } = await apiClient.put<{
        success?: boolean
        banner?: RawNavbarMenuBanner
        data?: RawNavbarMenuBanner
      }>(`/admin/navbar-menu-banners/${id}/media`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 180000,
        onUploadProgress: (evt) => {
          if (onUploadProgress && evt.total) {
            onUploadProgress(Math.round((evt.loaded * 100) / evt.total))
          }
        },
      })
      const item = data.banner ?? data.data
      if (!item) throw new Error('Unexpected response from server')
      return mapNavbarBanner(item)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to replace navbar menu media'))
    }
  },

  async toggleStatus(id: string, isActive: boolean): Promise<AdminNavbarMenuBanner> {
    try {
      const { data } = await apiClient.patch<{
        success?: boolean
        banner?: RawNavbarMenuBanner
        data?: RawNavbarMenuBanner
      }>(`/admin/navbar-menu-banners/${id}/status`, { isActive })
      const item = data.banner ?? data.data
      if (!item) throw new Error('Unexpected response from server')
      return mapNavbarBanner(item)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to update navbar menu banner status'))
    }
  },

  async remove(id: string): Promise<void> {
    try {
      await apiClient.delete(`/admin/navbar-menu-banners/${id}`)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to delete navbar menu banner'))
    }
  },
}

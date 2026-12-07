import { apiClient } from '@/services/apiClient'
import { productService, resolveMediaUrl } from '@/services/productService'
import type { BannerPlacement, BannerStatus, BannerType, StorefrontBanner } from '@/types'

export function computeBannerStatus(
  enabled: boolean,
  startDate?: string,
  endDate?: string,
): BannerStatus {
  if (!enabled) return 'draft'
  const today = new Date().toISOString().slice(0, 10)
  if (endDate && endDate < today) return 'expired'
  if (startDate && startDate > today) return 'scheduled'
  return 'active'
}

interface BackendBanner {
  _id: string
  bannerName?: string
  description?: string
  heading?: string
  subheading?: string
  hideOverlayContent?: boolean
  deviceType?: 'mobile' | 'desktop' | 'both'
  images?: string | string[]
  position?: string
  ctaText?: string
  ctaLink?: string
  redirectType?: string
  displayOrder?: number
  startDate?: string
  endDate?: string
  isActive?: boolean
  updatedAt?: string
  createdAt?: string
}

const POSITION_TO_PLACEMENT: Record<string, BannerPlacement> = {
  'homepage-top': 'homepage_hero',
  'homepage-bottom': 'homepage_bottom',
  'summer-sale': 'homepage_promo',
  delivery: 'homepage_middle',
  sidebar: 'homepage_promo',
  footer: 'homepage_bottom',
  custom: 'homepage_hero',
}

const PLACEMENT_TO_POSITION: Record<BannerPlacement, string> = {
  homepage_hero: 'homepage-top',
  homepage_promo: 'summer-sale',
  homepage_middle: 'delivery',
  homepage_bottom: 'homepage-bottom',
  category_page: 'sidebar',
  sale_promo: 'summer-sale',
}

function mapBanner(b: BackendBanner): StorefrontBanner {
  const rawImg = Array.isArray(b.images) ? b.images[0] : b.images
  const imgUrl = resolveMediaUrl(rawImg)
  const enabled = b.isActive ?? true
  const startDate = b.startDate ? b.startDate.slice(0, 10) : undefined
  const endDate = b.endDate ? b.endDate.slice(0, 10) : undefined
  const placement: BannerPlacement = POSITION_TO_PLACEMENT[b.position || ''] ?? 'homepage_hero'
  const bannerType: BannerType = placement === 'homepage_hero' ? 'hero' : 'promotional'

  return {
    id: b._id,
    title: b.bannerName || 'Untitled Banner',
    description: b.description || '',
    bannerType,
    desktopImage: imgUrl,
    mobileImage: imgUrl,
    heading: b.heading || b.bannerName || '',
    subheading: b.subheading || b.description || '',
    ctaText: b.ctaText || 'Shop Now',
    ctaLink: b.ctaLink || '',
    hideOverlayContent: Boolean(b.hideOverlayContent),
    placement,
    displayOrder: b.displayOrder ?? 0,
    startDate,
    endDate,
    enabled,
    status: computeBannerStatus(enabled, startDate, endDate),
    updatedAt: b.updatedAt || b.createdAt || new Date().toISOString(),
  }
}

function dataUrlToFile(dataUrl: string, filename: string): File | null {
  try {
    const [header, base64] = dataUrl.split(',')
    if (!header || !base64) return null
    const mimeMatch = header.match(/data:(.*?);/)
    const mime = mimeMatch?.[1] || 'image/jpeg'
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return new File([bytes], filename, { type: mime })
  } catch {
    return null
  }
}

export const bannerService = {
  async list(): Promise<StorefrontBanner[]> {
    const { data } = await apiClient.get<{ success: boolean; banners?: BackendBanner[] }>(
      '/banner/admin/all',
      { params: { limit: 100 } },
    )
    return (data.banners ?? []).map(mapBanner).sort((a, b) => a.displayOrder - b.displayOrder)
  },

  async getById(id: string): Promise<StorefrontBanner | undefined> {
    try {
      const { data } = await apiClient.get<{ success: boolean; banner?: BackendBanner }>(
        `/banner/${id}`,
      )
      return data.banner ? mapBanner(data.banner) : undefined
    } catch {
      return undefined
    }
  },

  async create(
    payload: Omit<StorefrontBanner, 'id' | 'status' | 'updatedAt'>,
  ): Promise<StorefrontBanner> {
    const categories = await productService.listCategories().catch(() => [])
    const categoryId = categories[0]?.id || ''

    const formData = new FormData()
    formData.append('bannerName', payload.title)
    if (payload.description) formData.append('description', payload.description)
    if (payload.heading) formData.append('heading', payload.heading)
    if (payload.subheading) formData.append('subheading', payload.subheading)
    formData.append('hideOverlayContent', String(Boolean(payload.hideOverlayContent)))
    formData.append('position', PLACEMENT_TO_POSITION[payload.placement] ?? 'homepage-top')
    if (categoryId) formData.append('category', categoryId)
    if (payload.ctaText) formData.append('ctaText', payload.ctaText)
    if (payload.ctaLink) formData.append('ctaLink', payload.ctaLink)
    formData.append('displayOrder', String(payload.displayOrder ?? 0))
    if (payload.startDate) formData.append('startDate', payload.startDate)
    if (payload.endDate) formData.append('endDate', payload.endDate)
    formData.append('isActive', String(payload.enabled ?? true))

    const img = payload.desktopImage || payload.mobileImage
    if (img.startsWith('data:')) {
      const file = dataUrlToFile(img, 'banner.jpg')
      if (file) formData.append('image', file)
    } else if (img) {
      formData.append('imageUrl', img)
    }

    const { data } = await apiClient.post<{ success: boolean; banner: BackendBanner }>(
      '/banner',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    )
    return mapBanner(data.banner)
  },

  async update(
    id: string,
    payload: Partial<Omit<StorefrontBanner, 'id'>>,
  ): Promise<StorefrontBanner> {
    const formData = new FormData()
    if (payload.title !== undefined) formData.append('bannerName', payload.title)
    if (payload.description !== undefined) formData.append('description', payload.description)
    if (payload.heading !== undefined) formData.append('heading', payload.heading)
    if (payload.subheading !== undefined) formData.append('subheading', payload.subheading)
    if (payload.hideOverlayContent !== undefined) {
      formData.append('hideOverlayContent', String(Boolean(payload.hideOverlayContent)))
    }
    if (payload.placement !== undefined) {
      formData.append('position', PLACEMENT_TO_POSITION[payload.placement] ?? 'homepage-top')
    }
    if (payload.ctaText !== undefined) formData.append('ctaText', payload.ctaText)
    if (payload.ctaLink !== undefined) formData.append('ctaLink', payload.ctaLink)
    if (payload.displayOrder !== undefined) {
      formData.append('displayOrder', String(payload.displayOrder))
    }
    if (payload.startDate !== undefined) formData.append('startDate', payload.startDate || '')
    if (payload.endDate !== undefined) formData.append('endDate', payload.endDate || '')
    if (payload.enabled !== undefined) formData.append('isActive', String(payload.enabled))

    const img = payload.desktopImage || payload.mobileImage
    if (img?.startsWith('data:')) {
      const file = dataUrlToFile(img, 'banner.jpg')
      if (file) formData.append('image', file)
    }

    const { data } = await apiClient.put<{ success: boolean; banner: BackendBanner }>(
      `/banner/${id}`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    )
    return mapBanner(data.banner)
  },

  async duplicate(id: string): Promise<StorefrontBanner> {
    const existing = await bannerService.getById(id)
    if (!existing) throw new Error('Banner not found')
    return bannerService.create({
      ...existing,
      title: `${existing.title} (Copy)`,
      enabled: false,
      displayOrder: existing.displayOrder + 1,
    })
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/banner/${id}`)
  },

  async moveOrder(id: string, direction: 'up' | 'down'): Promise<StorefrontBanner[]> {
    const sorted = await bannerService.list()
    const idx = sorted.findIndex((b) => b.id === id)
    if (idx === -1) return sorted
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1
    if (targetIdx < 0 || targetIdx >= sorted.length) return sorted

    const current = sorted[idx]
    const neighbor = sorted[targetIdx]
    await Promise.all([
      bannerService.update(current.id, { displayOrder: neighbor.displayOrder }),
      bannerService.update(neighbor.id, { displayOrder: current.displayOrder }),
    ])
    return bannerService.list()
  },
}

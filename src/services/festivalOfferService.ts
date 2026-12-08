import { apiClient } from '@/services/apiClient'
import { resolveMediaUrl } from '@/services/productService'

export type FestivalOfferPlacement =
  | 'after-hero'
  | 'after-categories-strip'
  | 'after-top-products'
  | 'after-top-categories'
  | 'after-trending'
  | 'after-popular'
  | 'after-joggers'
  | 'after-hoodies'
  | 'after-trousers'
  | 'after-blazers'
  | 'after-shirts'
  | 'before-faq'

export interface FestivalOfferData {
  id: string
  badgeText: string
  title: string
  description: string
  ctaText: string
  ctaLink: string
  accentColor: string
  backgroundColor: string
  backgroundImage: string
  placement: FestivalOfferPlacement
  endDate: string
  isActive: boolean
  updatedAt?: string
}

interface BackendFestivalOffer {
  _id: string
  badgeText?: string
  title?: string
  description?: string
  ctaText?: string
  ctaLink?: string
  accentColor?: string
  backgroundColor?: string
  backgroundImage?: string
  placement?: FestivalOfferPlacement
  endDate?: string
  isActive?: boolean
  updatedAt?: string
}

function mapOffer(raw: BackendFestivalOffer): FestivalOfferData {
  return {
    id: raw._id,
    badgeText: raw.badgeText || 'FLASH DEAL ENDS SOON',
    title: raw.title || 'BLACK FRIDAY',
    description:
      raw.description ||
      "Don't miss an additional 10% off your order when you spend ₹500 or more",
    ctaText: raw.ctaText || 'Shop Black Friday Deals',
    ctaLink: raw.ctaLink || '/productlist?category=sale',
    accentColor: raw.accentColor || '#ED1C24',
    backgroundColor: raw.backgroundColor || '#000000',
    backgroundImage: raw.backgroundImage ? resolveMediaUrl(raw.backgroundImage) : '',
    placement: raw.placement || 'after-joggers',
    endDate: raw.endDate || new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    isActive: raw.isActive ?? true,
    updatedAt: raw.updatedAt,
  }
}

export const festivalOfferService = {
  async getAdmin(): Promise<FestivalOfferData> {
    const { data } = await apiClient.get<{
      success: boolean
      offer: BackendFestivalOffer
    }>('/festival-offer/admin')
    return mapOffer(data.offer)
  },

  async save(
    payload: Omit<FestivalOfferData, 'id' | 'updatedAt'> & { imageFile?: File | null },
  ): Promise<FestivalOfferData> {
    const formData = new FormData()
    formData.append('badgeText', payload.badgeText)
    formData.append('title', payload.title)
    formData.append('description', payload.description)
    formData.append('ctaText', payload.ctaText)
    formData.append('ctaLink', payload.ctaLink)
    formData.append('accentColor', payload.accentColor)
    formData.append('backgroundColor', payload.backgroundColor)
    formData.append('placement', payload.placement)
    formData.append('endDate', payload.endDate)
    formData.append('isActive', String(payload.isActive))

    if (payload.imageFile) {
      formData.append('backgroundImage', payload.imageFile)
    } else if (payload.backgroundImage !== undefined) {
      formData.append('backgroundImage', payload.backgroundImage)
    }

    const { data } = await apiClient.put<{
      success: boolean
      offer: BackendFestivalOffer
    }>('/festival-offer', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })

    return mapOffer(data.offer)
  },
}

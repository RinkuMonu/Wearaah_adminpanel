import type { BannerPlacement, BannerType, NavbarMenuBannerKey } from '@/types'

export const PLACEMENT_OPTIONS: Array<{ label: string; value: BannerPlacement }> = [
  { label: 'Homepage Hero Banner', value: 'homepage_hero' },
  { label: 'Homepage Promotional Banner', value: 'homepage_promo' },
  { label: 'Homepage Middle Banner', value: 'homepage_middle' },
  { label: 'Homepage Bottom Banner', value: 'homepage_bottom' },
  { label: 'Category Page Banner', value: 'category_page' },
  { label: 'Sale / Promotional Banner', value: 'sale_promo' },
  { label: 'Login Banner', value: 'login_banner' },
  { label: 'Navbar Menu Banner', value: 'navbar_menu_banner' },
]

export const PLACEMENT_LABELS: Record<BannerPlacement, string> = {
  homepage_hero: 'Homepage Hero Banner',
  homepage_promo: 'Homepage Promotional Banner',
  homepage_middle: 'Homepage Middle Banner',
  homepage_bottom: 'Homepage Bottom Banner',
  category_page: 'Category Page Banner',
  sale_promo: 'Sale / Promotional Banner',
  login_banner: 'Login Banner',
  navbar_menu_banner: 'Navbar Menu Banner',
}

export const NAVBAR_MENU_SLOT_OPTIONS: Array<{ label: string; value: NavbarMenuBannerKey }> = [
  { label: "MEN'S", value: 'mens' },
  { label: 'NEW ARRIVALS', value: 'new_arrivals' },
  { label: 'SALE', value: 'sale' },
  { label: 'COMBOS', value: 'combos' },
]

export const BANNER_TYPE_OPTIONS: Array<{ label: string; value: BannerType }> = [
  { label: 'Hero Campaign', value: 'hero' },
  { label: 'Promotional', value: 'promotional' },
  { label: 'Collection Spotlight', value: 'collection' },
  { label: 'Sale / Offer', value: 'sale' },
]

export const BANNER_TYPE_LABELS: Record<BannerType, string> = {
  hero: 'Hero Campaign',
  promotional: 'Promotional',
  collection: 'Collection Spotlight',
  sale: 'Sale / Offer',
}

export const DEFAULT_BANNER_CATEGORY = 'Menswear'

export const CLOTHING_ITEM_OPTIONS: Array<{ label: string; value: string }> = [
  { label: 'Jeans', value: 'Jeans' },
  { label: 'Shirt', value: 'Shirt' },
  { label: 'T-Shirt', value: 'T-Shirt' },
  { label: 'Formal Pant', value: 'Formal Pant' },
  { label: 'Blazer', value: 'Blazer' },
  { label: 'Jacket', value: 'Jacket' },
  { label: 'Track Pant & Joggers', value: 'Track Pant & Joggers' },
  { label: 'Cargo Pant', value: 'Cargo Pant' },
]

const ACCEPTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const ACCEPTED_EXTENSIONS = /\.(jpe?g|png|webp)$/i

export function isSupportedBannerImage(file: File): boolean {
  if (file.size <= 0) return false
  if (ACCEPTED_MIME_TYPES.has(file.type)) return true
  return ACCEPTED_EXTENSIONS.test(file.name)
}

export function readBannerFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error(`Unable to read "${file.name}".`))
      }
    }
    reader.onerror = () => reject(new Error(`Failed to load "${file.name}".`))
    reader.readAsDataURL(file)
  })
}

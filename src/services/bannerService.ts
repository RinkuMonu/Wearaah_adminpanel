import { MOCK_BANNERS } from '@/services/mockData'
import type { BannerStatus, StorefrontBanner } from '@/types'

const BANNERS_STORAGE_KEY = 'wearaah_banners_v1'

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

function loadInitialBanners(): StorefrontBanner[] {
  try {
    const raw = window.localStorage.getItem(BANNERS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as StorefrontBanner[]
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
      }
    }
  } catch {
    // Fallback to mock banners
  }
  return structuredClone(MOCK_BANNERS)
}

let bannersStore: StorefrontBanner[] = loadInitialBanners()

function persistBanners(): void {
  try {
    window.localStorage.setItem(BANNERS_STORAGE_KEY, JSON.stringify(bannersStore))
  } catch {
    // Ignore storage quota errors
  }
}

const delay = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms))

export const bannerService = {
  async list(): Promise<StorefrontBanner[]> {
    await delay()
    return structuredClone(bannersStore).sort((a, b) => a.displayOrder - b.displayOrder)
  },

  async getById(id: string): Promise<StorefrontBanner | undefined> {
    await delay(80)
    const found = bannersStore.find((b) => b.id === id)
    return found ? structuredClone(found) : undefined
  },

  async create(
    payload: Omit<StorefrontBanner, 'id' | 'status' | 'updatedAt'>,
  ): Promise<StorefrontBanner> {
    await delay()
    const created: StorefrontBanner = {
      ...payload,
      id: `ban-${Date.now()}`,
      status: computeBannerStatus(payload.enabled, payload.startDate, payload.endDate),
      updatedAt: new Date().toISOString(),
    }
    bannersStore = [...bannersStore, created].sort((a, b) => a.displayOrder - b.displayOrder)
    persistBanners()
    return structuredClone(created)
  },

  async update(
    id: string,
    payload: Partial<Omit<StorefrontBanner, 'id'>>,
  ): Promise<StorefrontBanner> {
    await delay()
    const existing = bannersStore.find((b) => b.id === id)
    if (!existing) throw new Error('Banner not found')

    const merged = { ...existing, ...payload }
    const updated: StorefrontBanner = {
      ...merged,
      status: computeBannerStatus(merged.enabled, merged.startDate, merged.endDate),
      updatedAt: new Date().toISOString(),
    }
    bannersStore = bannersStore
      .map((b) => (b.id === id ? updated : b))
      .sort((a, b) => a.displayOrder - b.displayOrder)
    persistBanners()
    return structuredClone(updated)
  },

  async duplicate(id: string): Promise<StorefrontBanner> {
    await delay()
    const existing = bannersStore.find((b) => b.id === id)
    if (!existing) throw new Error('Banner not found')

    const maxOrder = bannersStore.reduce((m, b) => Math.max(m, b.displayOrder), 0)
    const copy: StorefrontBanner = {
      ...structuredClone(existing),
      id: `ban-${Date.now()}`,
      title: `${existing.title} (Copy)`,
      displayOrder: maxOrder + 1,
      enabled: false,
      status: 'draft',
      updatedAt: new Date().toISOString(),
    }
    bannersStore = [...bannersStore, copy]
    persistBanners()
    return structuredClone(copy)
  },

  async remove(id: string): Promise<void> {
    await delay()
    bannersStore = bannersStore.filter((b) => b.id !== id)
    persistBanners()
  },

  async moveOrder(id: string, direction: 'up' | 'down'): Promise<StorefrontBanner[]> {
    await delay(80)
    const sorted = [...bannersStore].sort((a, b) => a.displayOrder - b.displayOrder)
    const idx = sorted.findIndex((b) => b.id === id)
    if (idx === -1) return structuredClone(sorted)

    const targetIdx = direction === 'up' ? idx - 1 : idx + 1
    if (targetIdx < 0 || targetIdx >= sorted.length) return structuredClone(sorted)

    const current = sorted[idx]
    const neighbor = sorted[targetIdx]
    const tempOrder = current.displayOrder
    current.displayOrder = neighbor.displayOrder === current.displayOrder
      ? (direction === 'up' ? tempOrder - 1 : tempOrder + 1)
      : neighbor.displayOrder
    neighbor.displayOrder = tempOrder

    current.updatedAt = new Date().toISOString()
    neighbor.updatedAt = new Date().toISOString()

    bannersStore = sorted.sort((a, b) => a.displayOrder - b.displayOrder)
    persistBanners()
    return structuredClone(bannersStore)
  },
}

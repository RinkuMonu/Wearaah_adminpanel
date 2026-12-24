import axios from 'axios'
import { apiClient } from '@/services/apiClient'

export interface AnnouncementMessage {
  _id?: string
  text: string
  link: string
  isActive: boolean
  order: number
}

export interface AnnouncementBarData {
  isVisible: boolean
  messages: AnnouncementMessage[]
}

interface RawAnnouncementMessage {
  _id?: string
  text?: string
  link?: string
  to?: string
  isActive?: boolean
  order?: number
}

interface AdminAnnouncementBarResponse {
  success?: boolean
  isVisible?: boolean
  messages?: RawAnnouncementMessage[]
  announcementBar?: {
    isVisible?: boolean
    messages?: RawAnnouncementMessage[]
  }
}

export function isValidAnnouncementLink(rawLink: string): boolean {
  const link = rawLink.trim()
  if (!link || /\s/.test(link)) return false

  if (link.startsWith('/')) {
    if (link.startsWith('//')) return false
    try {
      const parsed = new URL(link, 'https://wearaah.com')
      return parsed.pathname.startsWith('/')
    } catch {
      return false
    }
  }

  try {
    const parsed = new URL(link)
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      Boolean(parsed.hostname) &&
      parsed.hostname.includes('.')
    )
  } catch {
    return false
  }
}

function extractApiError(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; error?: string } | undefined
    return data?.message || data?.error || error.message || fallback
  }
  return error instanceof Error ? error.message : fallback
}

function normalizeMessages(rawList?: RawAnnouncementMessage[]): AnnouncementMessage[] {
  if (!Array.isArray(rawList)) return []
  return rawList
    .map((item, idx) => ({
      ...(item._id ? { _id: item._id } : {}),
      text: String(item.text ?? '').trim(),
      link: String(item.link ?? item.to ?? '').trim(),
      isActive: item.isActive ?? true,
      order: typeof item.order === 'number' && Number.isFinite(item.order) ? item.order : idx + 1,
    }))
    .sort((a, b) => a.order - b.order)
}

function mapResponse(data: AdminAnnouncementBarResponse): AnnouncementBarData {
  const bar = data.announcementBar
  const isVisible = data.isVisible ?? bar?.isVisible ?? true
  const rawMessages = data.messages ?? bar?.messages ?? []
  return {
    isVisible: Boolean(isVisible),
    messages: normalizeMessages(rawMessages),
  }
}

export const announcementService = {
  async getAdmin(): Promise<AnnouncementBarData> {
    try {
      const { data } = await apiClient.get<AdminAnnouncementBarResponse>('/admin/announcement-bar')
      return mapResponse(data)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to fetch announcement bar configuration'))
    }
  },

  async save(payload: AnnouncementBarData): Promise<AnnouncementBarData> {
    try {
      const { data } = await apiClient.put<AdminAnnouncementBarResponse>('/admin/announcement-bar', {
        isVisible: payload.isVisible,
        messages: payload.messages.map((item, idx) => ({
          ...(item._id ? { _id: item._id } : {}),
          text: item.text.trim(),
          link: item.link.trim(),
          isActive: item.isActive,
          order: idx + 1,
        })),
      })
      return mapResponse(data)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to save announcement bar'))
    }
  },

  async toggleStatus(isVisible: boolean): Promise<AnnouncementBarData> {
    try {
      const { data } = await apiClient.patch<AdminAnnouncementBarResponse>(
        '/admin/announcement-bar/status',
        { isVisible },
      )
      return mapResponse(data)
    } catch (error) {
      throw new Error(extractApiError(error, 'Failed to update announcement bar visibility'))
    }
  },
}

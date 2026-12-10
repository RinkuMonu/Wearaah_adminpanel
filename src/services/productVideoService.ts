
import { apiClient } from '@/services/apiClient'

export interface ProductVideo {
    url: string
    publicId: string
    originalName: string
    uploadedAt: string | null
}

export interface ProductVideoItem {
    _id: string
    name: string
    productVideo: ProductVideo
}

interface GetAllVideosResponse {
    success: boolean
    count: number
    videos: ProductVideoItem[]
}

const resolveVideoUrl = (url: string) => {
    if (!url || url.startsWith('http')) return url

    const baseURL = apiClient.defaults.baseURL || window.location.origin
    return new URL(url, baseURL).toString()
}

export const productVideoService = {
    // Get all uploaded product videos
    async getAll(): Promise<GetAllVideosResponse> {
        const { data } = await apiClient.get('/admin/video')

        return {
            ...data,
            videos: (data.videos || []).map((item: ProductVideoItem) => ({
                ...item,
                productVideo: {
                    ...item.productVideo,
                    url: resolveVideoUrl(item.productVideo.url),
                },
            })),
        }
    },

    // Upload video
    async upload(id: string, file: File) {
        const formData = new FormData()
        formData.append('video', file)

        const { data } = await apiClient.post(
            `/admin/video/products/${id}/video`,
            formData,
            {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 120000,
            },
        )

        return data
    },

    // Get one product video
    async get(id: string) {
        const { data } = await apiClient.get(
            `/admin/video/products/${id}/video`,
        )
        return data
    },

    // Update video
    async update(id: string, file: File) {
        const formData = new FormData()
        formData.append('video', file)

        const { data } = await apiClient.put(
            `/admin/video/products/${id}/video`,
            formData,
            {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 120000,
            },
        )

        return data
    },

    // Delete video
    async remove(id: string) {
        const { data } = await apiClient.delete(
            `/admin/video/products/${id}/video`,
        )

        return data
    },
}


import { apiClient } from '@/services/apiClient'

export interface ProductVideo {
    url: string
    publicId: string
    originalName: string
    uploadedAt: string | null
}

export const productVideoService = {
    // Upload video
    async upload(id: string, file: File) {
        const formData = new FormData()
        formData.append('video', file)

        const { data } = await apiClient.post(
            `/admin/video/products/${id}/video`,
            formData,
            {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            },
        )

        return data
    },

    // Get video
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
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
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

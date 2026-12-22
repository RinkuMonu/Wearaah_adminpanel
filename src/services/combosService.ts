
import { apiClient } from '@/services/apiClient'
import { resolveMediaUrl } from '@/services/productService'

export interface ComboProduct {
    _id: string
    name: string
    productImage: string[]
    status?: string
    isActive?: boolean
}

export interface ProductCombo {
    _id: string
    name: string
    slug: string
    products: ComboProduct[]
    image: string
    isActive: boolean
    createdAt?: string
}

interface ProductsResponse {
    success: boolean
    count: number
    products: ComboProduct[]
}

interface CombosResponse {
    success: boolean
    count: number
    combos: ProductCombo[]
}

const normalizeProduct = (product: ComboProduct): ComboProduct => ({
    ...product,
    productImage: (product.productImage || []).map((url) => resolveMediaUrl(url)),
})

const normalizeCombo = (combo: ProductCombo): ProductCombo => ({
    ...combo,
    image: resolveMediaUrl(combo.image),
    products: (combo.products || []).map(normalizeProduct),
})

export const combosService = {

    // Get existing products
    async getProducts(): Promise<ProductsResponse> {
        const { data } = await apiClient.get('/admin/combos/products')

        return {
            ...data,
            products: (data.products || []).map(normalizeProduct),
        }
    },

    // Get all combos
    async getAll(): Promise<CombosResponse> {
        const { data } = await apiClient.get('/admin/combos')

        return {
            ...data,
            combos: (data.combos || []).map(normalizeCombo),
        }
    },

    // Create combo
    async create(payload: {
        name: string
        products: string[]
        image?: string
        isActive?: boolean
    }) {
        const { data } = await apiClient.post('/admin/combos', payload)
        return data
    },

    // Update combo
    async update(id: string, payload: {
        name?: string
        products?: string[]
        image?: string
        isActive?: boolean
    }) {
        const { data } = await apiClient.put(
            `/admin/combos/${id}`,
            payload,
        )
        return data
    },

    // Delete combo
    async remove(id: string) {
        const { data } = await apiClient.delete(`/admin/combos/${id}`)
        return data
    },
}

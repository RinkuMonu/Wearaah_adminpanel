import type { BadgeTone } from '@/components/common/StatusBadge'
import type { Product, ProductVariant, StockMovementType } from '@/types'

export type StockHealth = 'in_stock' | 'low_stock' | 'out_of_stock'

export function getVariantSize(variant: ProductVariant): string {
  return variant.attributes.Size ?? variant.attributes.size ?? 'One Size'
}

export function getVariantColour(variant: ProductVariant): string {
  return variant.attributes.Color ?? variant.attributes.Colour ?? variant.attributes.color ?? '—'
}

export function getProductAvailableStock(product: Product): number {
  if (product.variants.length > 0) {
    return product.variants.reduce((sum, v) => sum + v.stock, 0)
  }
  return product.stock
}

export function getProductReservedStock(product: Product): number {
  if (product.variants.length > 0) {
    return product.variants.reduce((sum, v) => sum + (v.reservedStock ?? 0), 0)
  }
  return product.reservedStock ?? 0
}

export function getProductTotalStock(product: Product): number {
  return getProductAvailableStock(product) + getProductReservedStock(product)
}

export function getProductStockValue(product: Product): number {
  if (product.variants.length > 0) {
    return product.variants.reduce((sum, v) => sum + v.price * v.stock, 0)
  }
  return product.price * product.stock
}

export function getStockHealth(available: number, threshold: number): StockHealth {
  if (available <= 0) return 'out_of_stock'
  if (available <= threshold) return 'low_stock'
  return 'in_stock'
}

export function getProductSizesLabel(product: Product): string {
  if (product.variants.length === 0) return 'One Size'
  const sizes = Array.from(new Set(product.variants.map(getVariantSize)))
  return sizes.join(', ')
}

export function getProductColoursLabel(product: Product): string {
  if (product.variants.length === 0) return '—'
  const colours = Array.from(new Set(product.variants.map(getVariantColour))).filter(
    (c) => c !== '—',
  )
  return colours.length > 0 ? colours.join(', ') : '—'
}

export const MOVEMENT_META: Record<
  StockMovementType,
  { label: string; tone: BadgeTone }
> = {
  stock_added: { label: 'Stock Added', tone: 'success' },
  stock_removed: { label: 'Stock Removed', tone: 'danger' },
  manual_adjustment: { label: 'Manual Adjustment', tone: 'brand' },
  order_reserved: { label: 'Order Reserved', tone: 'warning' },
  order_released: { label: 'Order Cancelled / Stock Released', tone: 'info' },
  order_returned: { label: 'Order Returned / Stock Restored', tone: 'success' },
}

import { ArrowDownUp } from 'lucide-react'
import { Button, Modal, StatusBadge } from '@/components/common'
import {
  getProductAvailableStock,
  getProductReservedStock,
  getProductStockValue,
  getProductTotalStock,
  getStockHealth,
  getVariantColour,
  getVariantSize,
} from '@/pages/inventory/inventoryUtils'
import type { StockUpdateTarget } from '@/pages/inventory/StockUpdateModal'
import type { Product } from '@/types'
import { formatCurrency } from '@/utils/format'

export interface ProductStockModalProps {
  product: Product | null
  onClose: () => void
  onUpdateStock: (target: StockUpdateTarget) => void
}

export function ProductStockModal({
  product,
  onClose,
  onUpdateStock,
}: ProductStockModalProps) {
  const availableTotal = product ? getProductAvailableStock(product) : 0
  const reservedTotal = product ? getProductReservedStock(product) : 0
  const grandTotal = product ? getProductTotalStock(product) : 0
  const stockValue = product ? getProductStockValue(product) : 0

  return (
    <Modal
      open={Boolean(product)}
      onClose={onClose}
      title="Product Stock Details"
      description={product ? `${product.categoryName} • SKU: ${product.sku}` : undefined}
      size="lg"
      footer={
        <Button variant="outline" size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      {product && (
        <div className="space-y-5">
          {/* Product Header */}
          <div className="flex flex-col gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <img
                src={product.images[0]}
                alt={product.name}
                className="h-14 w-14 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
              />
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {product.name}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {product.categoryName} • <span className="font-mono">{product.sku}</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 text-left sm:text-right">
              <div>
                <p className="text-[11px] text-slate-400">Available</p>
                <p className="text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {availableTotal}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Reserved / Total</p>
                <p className="text-sm font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                  {reservedTotal} / {grandTotal}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Stock Value</p>
                <p className="text-sm font-semibold text-brand-700 tabular-nums dark:text-brand-300">
                  {formatCurrency(stockValue)}
                </p>
              </div>
            </div>
          </div>

          {/* Variant-wise Stock Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-3 py-3">Colour</th>
                  <th className="px-3 py-3">SKU</th>
                  <th className="px-3 py-3 text-right">Available</th>
                  <th className="px-3 py-3 text-right">Reserved</th>
                  <th className="px-3 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {product.variants.length > 0 ? (
                  product.variants.map((variant) => {
                    const available = variant.stock
                    const reserved = variant.reservedStock ?? 0
                    const total = available + reserved
                    const health = getStockHealth(available, product.lowStockThreshold)
                    return (
                      <tr key={variant.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                          {getVariantSize(variant)}
                        </td>
                        <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                          {getVariantColour(variant)}
                        </td>
                        <td className="px-3 py-3 font-mono text-[11px] text-slate-500">
                          {variant.sku}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold tabular-nums">
                          <span className="mr-2">{available}</span>
                          {health === 'out_of_stock' && (
                            <StatusBadge status="out_of_stock" label="Out" showDot={false} />
                          )}
                          {health === 'low_stock' && (
                            <StatusBadge status="pending" label="Low" showDot={false} />
                          )}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums text-slate-500">
                          {reserved}
                        </td>
                        <td className="px-3 py-3 text-right font-medium tabular-nums text-slate-700 dark:text-slate-300">
                          {total}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            leftIcon={<ArrowDownUp className="h-3 w-3" />}
                            onClick={() =>
                              onUpdateStock({
                                product,
                                variant,
                                defaultMode: available === 0 ? 'add' : 'set',
                              })
                            }
                          >
                            Update Stock
                          </Button>
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                      One Size
                    </td>
                    <td className="px-3 py-3 text-slate-500">—</td>
                    <td className="px-3 py-3 font-mono text-[11px] text-slate-500">
                      {product.sku}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">
                      {availableTotal}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-slate-500">
                      {reservedTotal}
                    </td>
                    <td className="px-3 py-3 text-right font-medium tabular-nums">
                      {grandTotal}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<ArrowDownUp className="h-3 w-3" />}
                        onClick={() =>
                          onUpdateStock({
                            product,
                            defaultMode: availableTotal === 0 ? 'add' : 'set',
                          })
                        }
                      >
                        Update Stock
                      </Button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  )
}

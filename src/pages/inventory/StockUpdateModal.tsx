import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { Button, InputField, Modal, SelectField, TextareaField } from '@/components/common'
import {
  getVariantColour,
  getVariantSize,
} from '@/pages/inventory/inventoryUtils'
import { inventoryService } from '@/services/operationsService'
import { useAuthStore } from '@/store/useAuthStore'
import { useToastStore } from '@/store/useToastStore'
import type { Product, ProductVariant, StockAdjustmentReason } from '@/types'

export type AdjustmentMode = 'add' | 'remove' | 'set'

export interface StockUpdateTarget {
  product: Product
  variant?: ProductVariant
  defaultMode?: AdjustmentMode
}

export interface StockUpdateModalProps {
  target: StockUpdateTarget | null
  onClose: () => void
  onUpdated?: () => void
}

const REASON_OPTIONS: Array<{ label: string; value: StockAdjustmentReason }> = [
  { label: 'Restock / New Shipment', value: 'restock' },
  { label: 'Customer Return', value: 'returned' },
  { label: 'Damaged / Defective', value: 'damaged' },
  { label: 'Audit / Cycle Count Correction', value: 'audit_correction' },
  { label: 'Order Fulfillment', value: 'order_fulfillment' },
]

export function StockUpdateModal({ target, onClose, onUpdated }: StockUpdateModalProps) {
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const addToast = useToastStore((s) => s.addToast)

  const [mode, setMode] = useState<AdjustmentMode>(target?.defaultMode ?? 'add')
  const [quantity, setQuantity] = useState('10')
  const [reason, setReason] = useState<StockAdjustmentReason>('restock')
  const [note, setNote] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const currentAvailable = target?.variant
    ? target.variant.stock
    : (target?.product.stock ?? 0)

  const variantLabel = target?.variant
    ? `${getVariantSize(target.variant)} / ${getVariantColour(target.variant)}`
    : 'One Size / Default'

  const parsedQty = Number(quantity)
  const isValidQty =
    quantity.trim() !== '' && Number.isInteger(parsedQty) && parsedQty >= 0

  const nextAvailable = !isValidQty
    ? currentAvailable
    : mode === 'add'
      ? currentAvailable + parsedQty
      : mode === 'remove'
        ? currentAvailable - parsedQty
        : parsedQty

  const mutation = useMutation({
    mutationFn: () =>
      inventoryService.adjustStock({
        productId: target?.product.id ?? '',
        variantId: target?.variant?.id,
        mode,
        quantity: parsedQty,
        reason,
        note: note.trim() || 'Manual stock update',
        performedBy: user?.name || user?.username || 'Admin',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-products'] })
      queryClient.invalidateQueries({ queryKey: ['inventory-logs'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      addToast({
        variant: 'success',
        title: 'Stock updated',
        description: `${target?.product.name} (${variantLabel}) updated to ${nextAvailable} units.`,
      })
      setConfirming(false)
      setError(null)
      onUpdated?.()
      onClose()
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : 'Unable to update stock.'
      setError(msg)
      setConfirming(false)
    },
  })

  const handleReviewConfirm = () => {
    setError(null)
    if (!isValidQty) {
      setError('Quantity must be a valid non-negative whole number.')
      return
    }
    if (mode === 'remove' && parsedQty > currentAvailable) {
      setError(`Cannot remove ${parsedQty} units. Only ${currentAvailable} available in stock.`)
      return
    }
    if ((mode === 'add' || mode === 'remove') && parsedQty === 0) {
      setError('Enter a quantity greater than 0 to add or remove stock.')
      return
    }
    setConfirming(true)
  }

  return (
    <Modal
      open={Boolean(target)}
      onClose={() => {
        if (!mutation.isPending) {
          setConfirming(false)
          setError(null)
          onClose()
        }
      }}
      title={confirming ? 'Confirm Stock Update' : 'Update Stock'}
      description={
        target
          ? `${target.product.name} • ${variantLabel}`
          : undefined
      }
      size="md"
      footer={
        confirming ? (
          <>
            <Button
              variant="outline"
              disabled={mutation.isPending}
              onClick={() => setConfirming(false)}
            >
              Back
            </Button>
            <Button
              variant="primary"
              isLoading={mutation.isPending}
              onClick={() => mutation.mutate()}
            >
              Confirm &amp; Save
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleReviewConfirm}>
              Update Stock
            </Button>
          </>
        )
      }
    >
      {target && (
        <div className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Read-only context */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950/50 sm:grid-cols-3">
            <div>
              <p className="text-slate-400">Product</p>
              <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                {target.product.name}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Variant (Size / Colour)</p>
              <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                {variantLabel}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Current Available</p>
              <p className="mt-0.5 font-semibold text-brand-700 tabular-nums dark:text-brand-300">
                {currentAvailable} units
              </p>
            </div>
          </div>

          {confirming ? (
            <div className="space-y-3 rounded-xl border border-brand-200/80 bg-brand-50/60 p-4 dark:border-brand-500/30 dark:bg-brand-500/10">
              <div className="flex items-center gap-2 text-xs font-semibold text-brand-800 dark:text-brand-200">
                <CheckCircle2 className="h-4 w-4" />
                Review stock adjustment before saving
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Previous Available:</span>
                  <p className="font-semibold tabular-nums">{currentAvailable} units</p>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Updated Available:</span>
                  <p className="font-semibold text-brand-700 tabular-nums dark:text-brand-300">
                    {nextAvailable} units ({nextAvailable - currentAvailable >= 0 ? `+${nextAvailable - currentAvailable}` : nextAvailable - currentAvailable})
                  </p>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-500 dark:text-slate-400">Reason:</span>
                  <p className="font-medium">
                    {REASON_OPTIONS.find((r) => r.value === reason)?.label}
                    {note.trim() ? ` — ${note.trim()}` : ''}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SelectField
                  label="Adjustment Type"
                  value={mode}
                  onChange={(e) => {
                    setError(null)
                    setMode(e.target.value as AdjustmentMode)
                  }}
                  options={[
                    { label: 'Add Stock', value: 'add' },
                    { label: 'Remove Stock', value: 'remove' },
                    { label: 'Set Stock', value: 'set' },
                  ]}
                />
                <InputField
                  label="Quantity"
                  type="number"
                  min={0}
                  step={1}
                  value={quantity}
                  onChange={(e) => {
                    setError(null)
                    setQuantity(e.target.value)
                  }}
                  hint={
                    isValidQty
                      ? `New available stock: ${Math.max(0, nextAvailable)} units`
                      : 'Enter a non-negative integer'
                  }
                />
              </div>

              <SelectField
                label="Reason"
                value={reason}
                onChange={(e) => setReason(e.target.value as StockAdjustmentReason)}
                options={REASON_OPTIONS}
              />

              <TextareaField
                label="Note (Optional)"
                placeholder="e.g. Received restock shipment #45"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </>
          )}
        </div>
      )}
    </Modal>
  )
}

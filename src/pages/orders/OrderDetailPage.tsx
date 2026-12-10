import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  FileText,
  Printer,
  RotateCcw,
  Truck,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  InputField,
  Modal,
  SelectField,
  Skeleton,
  StatusBadge,
  TextareaField,
} from '@/components/common'
import { orderService } from '@/services/orderService'
import { useToastStore } from '@/store/useToastStore'
import type { OrderStatus, PaymentStatus } from '@/types'
import { CURRENCY_SYMBOL, formatCurrency, formatDateTime } from '@/utils/format'

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)

  const [nextStatus, setNextStatus] = useState<OrderStatus>('pending')
  const [nextPaymentStatus, setNextPaymentStatus] = useState<PaymentStatus>('pending')
  const [carrier, setCarrier] = useState('')
  const [trackingNumber, setTrackingNumber] = useState('')
  const [invoiceOpen, setInvoiceOpen] = useState(false)
  const [refundOpen, setRefundOpen] = useState(false)
  const [refundAmount, setRefundAmount] = useState('')
  const [refundReason, setRefundReason] = useState('')

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => orderService.getById(id ?? ''),
    enabled: Boolean(id),
  })

  useEffect(() => {
    if (order) {
      setNextStatus(order.status)
      setNextPaymentStatus(order.paymentStatus)
      setCarrier(order.carrier ?? 'Delhivery / BlueDart')
      setTrackingNumber(order.trackingNumber ?? '')
      setRefundAmount(String(order.total))
    }
  }, [order])

  const updateMutation = useMutation({
    mutationFn: () =>
      orderService.updateStatus(
        id ?? '',
        nextStatus,
        trackingNumber,
        carrier,
        nextPaymentStatus,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', id] })
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      addToast({ variant: 'success', title: 'Fulfillment & payment status updated' })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to update order',
      })
    },
  })

  const refundMutation = useMutation({
    mutationFn: () =>
      orderService.processRefund(id ?? '', Number(refundAmount), refundReason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', id] })
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      addToast({ variant: 'success', title: 'Refund processed successfully' })
      setRefundOpen(false)
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to process refund',
      })
    },
  })

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-52" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    )
  }

  if (!order) {
    return (
      <Card>
        <EmptyState
          title="Order not found"
          description="We could not locate this order."
          action={<Button onClick={() => navigate('/orders')}>Back to Orders</Button>}
        />
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate('/orders')}
          >
            Orders
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-xl font-semibold text-slate-900 dark:text-slate-100">
                {order.orderNumber}
              </h1>
              <StatusBadge status={order.status} />
              <StatusBadge status={order.paymentStatus} />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Placed on {formatDateTime(order.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            leftIcon={<FileText className="h-4 w-4" />}
            onClick={() => setInvoiceOpen(true)}
          >
            Invoice Preview
          </Button>
          {order.paymentStatus !== 'refunded' && (
            <Button
              variant="danger"
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={() => setRefundOpen(true)}
            >
              Issue Refund
            </Button>
          )}
        </div>
      </div>

      {order.returnReason && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-500/10 dark:text-amber-300">
          <span className="font-semibold">Return / Cancellation Note: </span>
          {order.returnReason}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Items + Totals */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Order Items ({order.items.length})</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0 dark:divide-slate-800">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center gap-4 px-5 py-4">
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="h-14 w-14 rounded-xl border border-slate-200 object-cover dark:border-slate-800"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {item.productName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.variantName ? `${item.variantName} • ` : ''}
                      <span className="font-mono">{item.sku}</span>
                    </p>
                  </div>
                  <div className="text-right text-xs tabular-nums">
                    <p className="text-slate-500">
                      {item.quantity} × {formatCurrency(item.unitPrice)}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {formatCurrency(item.total)}
                    </p>
                  </div>
                </div>
              ))}

              <div className="space-y-2 bg-slate-50/60 px-5 py-4 text-xs dark:bg-slate-950/40">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatCurrency(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Shipping ({order.shippingMethod})</span>
                  <span className="tabular-nums">{formatCurrency(order.shippingCost)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Estimated Tax</span>
                  <span className="tabular-nums">{formatCurrency(order.tax)}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Discount</span>
                    <span className="tabular-nums">-{formatCurrency(order.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-semibold text-slate-900 dark:border-slate-800 dark:text-slate-100">
                  <span>Total</span>
                  <span className="tabular-nums">{formatCurrency(order.total)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Fulfillment & Status Update */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-slate-400" />
                Fulfillment &amp; Status Management
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SelectField
                label="Fulfillment Status"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                options={[
                  { label: 'Pending', value: 'pending' },
                  { label: 'Processing', value: 'processing' },
                  { label: 'Shipped', value: 'shipped' },
                  { label: 'Delivered', value: 'delivered' },
                  { label: 'Return Requested', value: 'return_requested' },
                  { label: 'Cancelled', value: 'cancelled' },
                ]}
              />
              <SelectField
                label="Payment Status"
                value={nextPaymentStatus}
                onChange={(e) => setNextPaymentStatus(e.target.value as PaymentStatus)}
                options={[
                  { label: 'Pending', value: 'pending' },
                  { label: 'Paid', value: 'paid' },
                  { label: 'Failed', value: 'failed' },
                  { label: 'Refunded', value: 'refunded' },
                ]}
              />
              <InputField
                label="Shipping Carrier"
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                placeholder="Delhivery / BlueDart"
              />
              <InputField
                label="Tracking Number"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="AWB123456789..."
              />
              <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                <Button
                  variant="primary"
                  isLoading={updateMutation.isPending}
                  onClick={() => updateMutation.mutate()}
                >
                  Update Fulfillment
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Customer, Shipping & Payment */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Customer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {order.customerName}
              </p>
              <p className="text-slate-500">{order.customerEmail}</p>
              <p className="text-slate-500">{order.shippingAddress.phone}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Shipping Address</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <p className="font-medium text-slate-900 dark:text-slate-100">
                {order.shippingAddress.fullName}
              </p>
              <p>{order.shippingAddress.line1}</p>
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                {order.shippingAddress.postalCode}
              </p>
              <p>{order.shippingAddress.country}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payment Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Method</span>
                <span className="font-medium">{order.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <StatusBadge status={order.paymentStatus} />
              </div>
              {order.refundAmount !== undefined && (
                <div className="flex justify-between text-rose-600">
                  <span>Refunded</span>
                  <span className="font-semibold tabular-nums">
                    {formatCurrency(order.refundAmount)}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Invoice Modal */}
      <Modal
        open={invoiceOpen}
        onClose={() => setInvoiceOpen(false)}
        title={`Invoice — ${order.orderNumber}`}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setInvoiceOpen(false)}>
              Close
            </Button>
            <Button
              variant="primary"
              leftIcon={<Printer className="h-4 w-4" />}
              onClick={() => window.print()}
            >
              Print Invoice
            </Button>
          </>
        }
      >
        <div className="space-y-5 text-xs">
          <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                Wearaah Studio
              </p>
              <p className="text-slate-500">support@wearaah.com • US-EIN-88-4120934</p>
            </div>
            <div className="text-right">
              <p className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                {order.orderNumber}
              </p>
              <p className="text-slate-500">{formatDateTime(order.createdAt)}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="font-semibold text-slate-400 uppercase">Billed To</p>
              <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                {order.customerName}
              </p>
              <p className="text-slate-500">{order.customerEmail}</p>
            </div>
            <div>
              <p className="font-semibold text-slate-400 uppercase">Ship To</p>
              <p className="mt-1 text-slate-700 dark:text-slate-300">
                {order.shippingAddress.line1}, {order.shippingAddress.city},{' '}
                {order.shippingAddress.state} {order.shippingAddress.postalCode}
              </p>
            </div>
          </div>

          <table className="w-full text-left">
            <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
              <tr>
                <th className="py-2">Item</th>
                <th className="py-2 text-right">Qty</th>
                <th className="py-2 text-right">Price</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 font-medium">{item.productName}</td>
                  <td className="py-2.5 text-right tabular-nums">{item.quantity}</td>
                  <td className="py-2.5 text-right tabular-nums">
                    {formatCurrency(item.unitPrice)}
                  </td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">
                    {formatCurrency(item.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end border-t border-slate-200 pt-3 dark:border-slate-800">
            <div className="w-56 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span>{formatCurrency(order.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Shipping &amp; Tax</span>
                <span>{formatCurrency(order.shippingCost + order.tax)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-slate-100">
                <span>Total Paid</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {/* Refund Modal */}
      <Modal
        open={refundOpen}
        onClose={() => setRefundOpen(false)}
        title="Process Refund"
        description={`Issue a full or partial refund for ${order.orderNumber}.`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setRefundOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              isLoading={refundMutation.isPending}
              onClick={() => refundMutation.mutate()}
            >
              Confirm Refund
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <InputField
            label={`Refund Amount (${CURRENCY_SYMBOL})`}
            type="number"
            step="0.01"
            max={order.total}
            value={refundAmount}
            onChange={(e) => setRefundAmount(e.target.value)}
          />
          <TextareaField
            label="Reason"
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            placeholder="e.g. Customer returned item in original packaging"
          />
        </div>
      </Modal>
    </div>
  )
}

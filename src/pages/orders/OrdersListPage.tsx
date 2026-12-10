import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Card,
  DataTable,
  FilterDropdown,
  Pagination,
  SearchInput,
  StatusBadge,
  type ColumnDef,
} from '@/components/common'
import { useDebounce } from '@/hooks/useDebounce'
import { orderService } from '@/services/orderService'
import { useToastStore } from '@/store/useToastStore'
import type { Order, OrderStatus, PaymentStatus } from '@/types'
import { cn, formatCurrency, formatDateTime } from '@/utils/format'

const ORDER_TABS: Array<{ label: string; value: OrderStatus | 'all' }> = [
  { label: 'All Orders', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Processing', value: 'processing' },
  { label: 'Shipped', value: 'shipped' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'Returns & Refunds', value: 'return_requested' },
]

export function OrdersListPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 250)
  const [status, setStatus] = useState<OrderStatus | 'all'>('all')
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | 'all'>('all')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['orders', debouncedSearch, status, paymentStatus, page],
    queryFn: () =>
      orderService.list({
        search: debouncedSearch,
        status,
        paymentStatus,
        page,
        pageSize: 6,
      }),
  })

  const quickFulfillmentMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: OrderStatus }) =>
      orderService.updateStatus(id, nextStatus),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      addToast({ variant: 'success', title: 'Fulfillment status updated' })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to update fulfillment',
      })
    },
  })

  const columns: ColumnDef<Order>[] = [
    {
      key: 'orderNumber',
      header: 'Order',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-brand-600 dark:text-brand-400">
          {row.orderNumber}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => (
        <div>
          <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
            {row.customerName}
          </p>
          <p className="text-[11px] text-slate-400">{row.customerEmail}</p>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Placed At',
      render: (row) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Fulfillment',
      render: (row) => (
        <div
          className="flex items-center gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <StatusBadge status={row.status} />
          <select
            aria-label={`Change fulfillment for ${row.orderNumber}`}
            value={row.status}
            disabled={quickFulfillmentMutation.isPending}
            onChange={(e) =>
              quickFulfillmentMutation.mutate({
                id: row.id,
                nextStatus: e.target.value as OrderStatus,
              })
            }
            className="cursor-pointer rounded-md border border-slate-200 bg-white px-1.5 py-1 text-[11px] text-slate-700 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="return_requested">Return Requested</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      ),
    },
    {
      key: 'payment',
      header: 'Payment',
      render: (row) => <StatusBadge status={row.paymentStatus} />,
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-slate-900 tabular-nums dark:text-slate-100">
          {formatCurrency(row.total)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Eye className="h-3.5 w-3.5" />}
          onClick={(e) => {
            e.stopPropagation()
            navigate(`/orders/${row.id}`)
          }}
        >
          View
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Orders
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Track shipments, manage fulfillment statuses, invoices, and refunds.
        </p>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3 dark:border-slate-800">
        {ORDER_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setStatus(tab.value)
              setPage(1)
            }}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer',
              status === tab.value
                ? 'brand-gradient border border-blue-300/25 text-white shadow-sm shadow-blue-950/20'
                : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val)
              setPage(1)
            }}
            placeholder="Search order #, customer name or email..."
            className="sm:w-80"
          />

          <FilterDropdown
            value={paymentStatus}
            onChange={(val) => {
              setPaymentStatus(val as PaymentStatus | 'all')
              setPage(1)
            }}
            options={[
              { label: 'All Payments', value: 'all' },
              { label: 'Paid', value: 'paid' },
              { label: 'Pending', value: 'pending' },
              { label: 'Refunded', value: 'refunded' },
              { label: 'Failed', value: 'failed' },
            ]}
          />
        </div>

        <DataTable
          data={data?.items ?? []}
          columns={columns}
          keyExtractor={(r) => r.id}
          isLoading={isLoading}
          onRowClick={(row) => navigate(`/orders/${row.id}`)}
        />

        {data && (
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            pageSize={data.pageSize}
            onPageChange={setPage}
          />
        )}
      </Card>
    </div>
  )
}

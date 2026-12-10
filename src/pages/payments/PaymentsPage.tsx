import { useQuery } from '@tanstack/react-query'
import { CreditCard, IndianRupee, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Card,
  DataTable,
  FilterDropdown,
  SearchInput,
  StatCard,
  StatusBadge,
  type ColumnDef,
} from '@/components/common'
import { paymentService } from '@/services/operationsService'
import type { PaymentTransaction, TransactionStatus } from '@/types'
import { formatCurrency, formatDateTime } from '@/utils/format'

export function PaymentsPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<TransactionStatus | 'all'>('all')

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => paymentService.listTransactions(),
  })

  const filtered = transactions.filter((t) => {
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      t.transactionId.toLowerCase().includes(q) ||
      t.orderNumber.toLowerCase().includes(q) ||
      t.customerName.toLowerCase().includes(q) ||
      (t.customerEmail || '').toLowerCase().includes(q) ||
      (t.productsSummary || '').toLowerCase().includes(q)
    const matchesStatus = status === 'all' || t.status === status
    return matchesSearch && matchesStatus
  })

  const grossVolume = transactions
    .filter((t) => t.status === 'succeeded')
    .reduce((acc, t) => acc + t.amount, 0)
  const netVolume = transactions
    .filter((t) => t.status === 'succeeded')
    .reduce((acc, t) => acc + t.netAmount, 0)
  const refundedTotal = transactions
    .filter((t) => t.status === 'refunded')
    .reduce((acc, t) => acc + t.amount, 0)

  const columns: ColumnDef<PaymentTransaction>[] = [
    {
      key: 'txn',
      header: 'Transaction ID',
      render: (row) => (
        <span className="font-mono text-xs text-slate-700 dark:text-slate-300">
          {row.transactionId}
        </span>
      ),
    },
    {
      key: 'order',
      header: 'Order',
      render: (row) => (
        <button
          type="button"
          onClick={() => navigate(`/orders/${row.orderId}`)}
          className="font-mono text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400 cursor-pointer"
        >
          {row.orderNumber}
        </button>
      ),
    },
    {
      key: 'customer',
      header: 'Customer & Items',
      render: (row) => (
        <div className="max-w-[220px]">
          <p className="text-xs font-medium text-slate-900 dark:text-slate-100">{row.customerName}</p>
          {row.customerEmail && (
            <p className="truncate text-[11px] text-slate-400">{row.customerEmail}</p>
          )}
          {typeof row.itemsCount === 'number' && (
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400" title={row.productsSummary}>
              {row.itemsCount} product{row.itemsCount === 1 ? '' : 's'}
              {row.productsSummary ? ` • ${row.productsSummary}` : ''}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'method',
      header: 'Method & Gateway',
      render: (row) => (
        <div className="max-w-[200px]">
          <p className="text-xs font-medium text-slate-800 dark:text-slate-200">{row.method}</p>
          <p className="text-[11px] text-slate-400">{row.gateway}</p>
          {row.responseMessage && (
            <p className="truncate text-[11px] text-slate-400" title={row.responseMessage}>
              {row.responseMessage}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'amount',
      header: 'Gross / Net',
      align: 'right',
      render: (row) => (
        <div className="tabular-nums">
          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            {formatCurrency(row.amount)}
          </p>
          <p className="text-[11px] text-slate-400">Net {formatCurrency(row.netAmount)}</p>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Date',
      render: (row) => <span className="text-xs text-slate-400">{formatDateTime(row.createdAt)}</span>,
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Payments &amp; Transactions
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Track payment gateways, settlement fees, and refund statuses.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Gross Settled Volume"
          value={formatCurrency(grossVolume)}
          icon={<IndianRupee className="h-5 w-5" />}
        />
        <StatCard
          title="Net Payouts"
          value={formatCurrency(netVolume)}
          icon={<CreditCard className="h-5 w-5" />}
          iconBgClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
        />
        <StatCard
          title="Refunded Volume"
          value={formatCurrency(refundedTotal)}
          icon={<RotateCcw className="h-5 w-5" />}
          iconBgClass="bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"
        />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search transaction ID, order #, or customer..."
            className="sm:w-80"
          />
          <FilterDropdown
            value={status}
            onChange={(val) => setStatus(val as TransactionStatus | 'all')}
            options={[
              { label: 'All Statuses', value: 'all' },
              { label: 'Succeeded', value: 'succeeded' },
              { label: 'Pending', value: 'pending' },
              { label: 'Refunded', value: 'refunded' },
              { label: 'Failed', value: 'failed' },
            ]}
          />
        </div>

        <DataTable
          data={filtered}
          columns={columns}
          keyExtractor={(r) => r.id}
          isLoading={isLoading}
        />
      </Card>
    </div>
  )
}

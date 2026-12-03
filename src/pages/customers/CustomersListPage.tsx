import { useQuery } from '@tanstack/react-query'
import { Download, Eye } from 'lucide-react'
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
import { customerService } from '@/services/customerService'
import { useToastStore } from '@/store/useToastStore'
import type { Customer, CustomerStatus } from '@/types'
import { exportToCsv, formatCurrency, formatDate } from '@/utils/format'

export function CustomersListPage() {
  const navigate = useNavigate()
  const addToast = useToastStore((s) => s.addToast)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 250)
  const [status, setStatus] = useState<CustomerStatus | 'all'>('all')
  const [page, setPage] = useState(1)
  const [isExporting, setIsExporting] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['customers', debouncedSearch, status, page],
    queryFn: () => customerService.list({ search: debouncedSearch, status, page, pageSize: 8 }),
  })

  const handleExportCsv = async () => {
    if (isExporting) return
    setIsExporting(true)
    try {
      const result = await customerService.list({
        search: debouncedSearch,
        status,
        page: 1,
        pageSize: Number.MAX_SAFE_INTEGER,
      })

      if (result.items.length === 0) {
        addToast({
          variant: 'warning',
          title: 'No customers to export',
          description: 'No customer records match your current search or filter.',
        })
        return
      }

      const rows = result.items.map((c) => ({
        'Customer ID': c.id ?? '',
        'Customer Name': c.name ?? '',
        Email: c.email ?? '',
        'Phone Number': c.phone ?? '',
        'Total Orders': c.ordersCount ?? 0,
        'Total Spent': formatCurrency(c.totalSpent ?? 0),
        'Registration Date': c.joinedAt ? formatDate(c.joinedAt) : '',
        'Last Order Date': c.lastOrderAt ? formatDate(c.lastOrderAt) : '',
        'Customer Status':
          c.status === 'vip' ? 'VIP' : c.status === 'blocked' ? 'Blocked' : 'Active',
      }))

      const now = new Date()
      const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      const filename = `wearaah_customers_${dateStr}.csv`
      exportToCsv(filename, rows)

      addToast({
        variant: 'success',
        title: 'Customers exported',
        description: `Exported ${rows.length} customer record${rows.length === 1 ? '' : 's'} to ${filename}.`,
      })
    } catch (err) {
      addToast({
        variant: 'error',
        title: 'Export failed',
        description: err instanceof Error ? err.message : 'Unable to export customer records.',
      })
    } finally {
      setIsExporting(false)
    }
  }

  const columns: ColumnDef<Customer>[] = [
    {
      key: 'name',
      header: 'Customer',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
            {row.name
              .split(' ')
              .map((p) => p[0])
              .join('')}
          </div>
          <div>
            <p className="font-medium text-slate-900 dark:text-slate-100">{row.name}</p>
            <p className="text-[11px] text-slate-400">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      render: (row) => <span className="text-xs text-slate-500">{row.location}</span>,
    },
    {
      key: 'orders',
      header: 'Orders',
      align: 'right',
      render: (row) => <span className="tabular-nums">{row.ordersCount}</span>,
    },
    {
      key: 'spent',
      header: 'Total Spent',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-slate-900 tabular-nums dark:text-slate-100">
          {formatCurrency(row.totalSpent)}
        </span>
      ),
    },
    {
      key: 'lastOrder',
      header: 'Last Order',
      render: (row) => <span className="text-xs text-slate-500">{formatDate(row.lastOrderAt)}</span>,
    },
    {
      key: 'status',
      header: 'Segment',
      render: (row) => <StatusBadge status={row.status} />,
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
            navigate(`/customers/${row.id}`)
          }}
        >
          Profile
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Customers
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            View customer profiles, lifetime value, and purchase history.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          leftIcon={<Download className="h-4 w-4" />}
          isLoading={isExporting}
          disabled={isExporting || isLoading}
          onClick={handleExportCsv}
          className="self-start sm:self-auto"
        >
          {isExporting ? 'Exporting...' : 'Export CSV'}
        </Button>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val)
              setPage(1)
            }}
            placeholder="Search by name, email, or city..."
            className="sm:w-72"
          />

          <FilterDropdown
            value={status}
            onChange={(val) => {
              setStatus(val as CustomerStatus | 'all')
              setPage(1)
            }}
            options={[
              { label: 'All Segments', value: 'all' },
              { label: 'VIP', value: 'vip' },
              { label: 'Active', value: 'active' },
              { label: 'Blocked', value: 'blocked' },
            ]}
          />
        </div>

        <DataTable
          data={data?.items ?? []}
          columns={columns}
          keyExtractor={(r) => r.id}
          isLoading={isLoading}
          onRowClick={(row) => navigate(`/customers/${row.id}`)}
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

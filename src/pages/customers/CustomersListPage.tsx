import { useQuery } from '@tanstack/react-query'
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
import { customerService } from '@/services/customerService'
import type { Customer, CustomerStatus } from '@/types'
import { formatCurrency, formatDate } from '@/utils/format'

export function CustomersListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 250)
  const [status, setStatus] = useState<CustomerStatus | 'all'>('all')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['customers', debouncedSearch, status, page],
    queryFn: () => customerService.list({ search: debouncedSearch, status, page, pageSize: 8 }),
  })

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
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Customers
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          View customer profiles, lifetime value, and purchase history.
        </p>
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

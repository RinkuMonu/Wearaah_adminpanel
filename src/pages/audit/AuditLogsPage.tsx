import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import {
  Card,
  DataTable,
  FilterDropdown,
  SearchInput,
  StatusBadge,
  type ColumnDef,
} from '@/components/common'
import { useDebounce } from '@/hooks/useDebounce'
import { auditService } from '@/services/operationsService'
import type { AuditCategory, AuditLog } from '@/types'
import { formatDateTime } from '@/utils/format'

export function AuditLogsPage() {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 250)
  const [category, setCategory] = useState<AuditCategory | 'all'>('all')

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['audit-logs', debouncedSearch, category],
    queryFn: () => auditService.list({ search: debouncedSearch, category }),
  })

  const columns: ColumnDef<AuditLog>[] = [
    {
      key: 'actor',
      header: 'Actor',
      render: (row) => (
        <div>
          <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
            {row.actorName}
          </p>
          <p className="text-[11px] text-slate-400">
            {row.actorEmail} • {row.actorRole}
          </p>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => <StatusBadge status="neutral" label={row.category} showDot={false} />,
    },
    {
      key: 'action',
      header: 'Action & Target',
      render: (row) => (
        <div>
          <p className="text-xs font-medium text-slate-800 dark:text-slate-200">{row.action}</p>
          <p className="font-mono text-[11px] text-slate-400">{row.target}</p>
        </div>
      ),
    },
    {
      key: 'ip',
      header: 'IP & Client',
      render: (row) => (
        <div>
          <p className="font-mono text-xs text-slate-600 dark:text-slate-300">{row.ipAddress}</p>
          <p className="text-[11px] text-slate-400">{row.userAgent}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Outcome',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'date',
      header: 'Timestamp',
      render: (row) => (
        <span className="text-xs text-slate-400">{formatDateTime(row.createdAt)}</span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Audit Logs
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Security trail of admin logins, catalog edits, role changes, and system events.
        </p>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search actor, action, or target..."
            className="sm:w-80"
          />

          <FilterDropdown
            value={category}
            onChange={(val) => setCategory(val as AuditCategory | 'all')}
            options={[
              { label: 'All Categories', value: 'all' },
              { label: 'Authentication', value: 'auth' },
              { label: 'Products', value: 'product' },
              { label: 'Orders', value: 'order' },
              { label: 'Coupons', value: 'coupon' },
              { label: 'Settings', value: 'settings' },
            ]}
          />
        </div>

        <DataTable
          data={logs}
          columns={columns}
          keyExtractor={(r) => r.id}
          isLoading={isLoading}
        />
      </Card>
    </div>
  )
}

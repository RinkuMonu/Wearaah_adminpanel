import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Mail, MapPin, Phone } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  SelectField,
  Skeleton,
  StatusBadge,
} from '@/components/common'
import { customerService } from '@/services/customerService'
import { useToastStore } from '@/store/useToastStore'
import type { CustomerStatus } from '@/types'
import { formatCurrency, formatDate, formatDateTime } from '@/utils/format'

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)

  const { data, isLoading } = useQuery({
    queryKey: ['customer', id],
    queryFn: () => customerService.getById(id ?? ''),
    enabled: Boolean(id),
  })

  const statusMutation = useMutation({
    mutationFn: (status: CustomerStatus) => customerService.updateStatus(id ?? '', status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer', id] })
      queryClient.invalidateQueries({ queryKey: ['customers'] })
      addToast({ variant: 'success', title: 'Customer segment updated' })
    },
  })

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (!data) {
    return (
      <Card>
        <EmptyState
          title="Customer not found"
          description="The requested customer profile could not be found."
          action={<Button onClick={() => navigate('/customers')}>Back to Customers</Button>}
        />
      </Card>
    )
  }

  const { customer, orders } = data

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate('/customers')}
          >
            Customers
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                {customer.name}
              </h1>
              <StatusBadge status={customer.status} />
            </div>
            <p className="text-xs text-slate-500">Customer since {formatDate(customer.joinedAt)}</p>
          </div>
        </div>

        <div className="w-44">
          <SelectField
            label="Segment Status"
            value={customer.status}
            onChange={(e) => statusMutation.mutate(e.target.value as CustomerStatus)}
            options={[
              { label: 'Active', value: 'active' },
              { label: 'VIP', value: 'vip' },
              { label: 'Blocked', value: 'blocked' },
            ]}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Purchase History & Activity */}
        <div className="space-y-6 lg:col-span-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card className="p-4">
              <p className="text-xs text-slate-500">Lifetime Spent</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">
                {formatCurrency(customer.totalSpent)}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Total Orders</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{customer.ordersCount}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Avg. Order Value</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">
                {formatCurrency(customer.averageOrderValue)}
              </p>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Purchase History</CardTitle>
            </CardHeader>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {orders.length === 0 ? (
                <p className="p-5 text-xs text-slate-500">No recent orders found.</p>
              ) : (
                orders.map((order) => (
                  <div
                    key={order.id}
                    onClick={() => navigate(`/orders/${order.id}`)}
                    className="flex cursor-pointer items-center justify-between px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <div>
                      <p className="font-mono text-xs font-semibold text-brand-600 dark:text-brand-400">
                        {order.orderNumber}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {formatDateTime(order.createdAt)} • {order.items.length} item(s)
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={order.status} />
                      <span className="text-xs font-semibold tabular-nums">
                        {formatCurrency(order.total)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Customer Activity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {customer.activity.map((act) => (
                <div key={act.id} className="flex items-start justify-between gap-4 text-xs">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">{act.action}</p>
                    <p className="text-slate-500">{act.detail}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-400">
                    {formatDateTime(act.timestamp)}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right: Contact details */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Contact Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
              <Mail className="h-4 w-4 text-slate-400" />
              <span>{customer.email}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
              <Phone className="h-4 w-4 text-slate-400" />
              <span>{customer.phone}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
              <MapPin className="h-4 w-4 text-slate-400" />
              <span>{customer.location}</span>
            </div>

            <div className="pt-2">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Tags
              </p>
              <div className="flex flex-wrap gap-1.5">
                {customer.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

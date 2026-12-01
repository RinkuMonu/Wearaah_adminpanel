import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowRight,
  DollarSign,
  Package,
  ShoppingBag,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FilterDropdown,
  Skeleton,
  StatCard,
  StatusBadge,
} from '@/components/common'
import { SalesChartCard } from '@/components/dashboard/SalesChartCard'
import { dashboardService } from '@/services/operationsService'
import type { DateRangePreset } from '@/types'
import { formatCompactNumber, formatCurrency, formatDate } from '@/utils/format'

const DATE_OPTIONS: Array<{ label: string; value: DateRangePreset }> = [
  { label: 'Last 7 days', value: '7d' },
  { label: 'Last 30 days', value: '30d' },
  { label: 'Last 90 days', value: '90d' },
  { label: 'Last 12 months', value: '12m' },
]

export function DashboardPage() {
  const navigate = useNavigate()
  const [dateRange, setDateRange] = useState<DateRangePreset>('7d')

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-overview', dateRange],
    queryFn: () => dashboardService.getOverview(dateRange),
  })

  const totalOrdersCount =
    data?.orderStatusBreakdown.reduce((acc, item) => acc + item.count, 0) || 1

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Dashboard Overview
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real-time store performance, fulfillment pipeline, and inventory health.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <FilterDropdown
            value={dateRange}
            onChange={(val) => setDateRange(val as DateRangePreset)}
            options={DATE_OPTIONS}
          />
          <Button variant="primary" size="md" onClick={() => navigate('/products/new')}>
            Add Product
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      {isLoading || !data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Revenue"
            value={formatCurrency(data.kpis.totalRevenue)}
            delta={data.kpis.revenueDelta}
            icon={<DollarSign className="h-5 w-5" />}
            iconBgClass="bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"
          />
          <StatCard
            title="Total Orders"
            value={formatCompactNumber(data.kpis.totalOrders)}
            delta={data.kpis.ordersDelta}
            icon={<ShoppingBag className="h-5 w-5" />}
            iconBgClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
          />
          <StatCard
            title="Total Customers"
            value={formatCompactNumber(data.kpis.totalCustomers)}
            delta={data.kpis.customersDelta}
            icon={<Users className="h-5 w-5" />}
            iconBgClass="bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400"
          />
          <StatCard
            title="Active Products"
            value={String(data.kpis.totalProducts)}
            delta={data.kpis.productsDelta}
            icon={<Package className="h-5 w-5" />}
            iconBgClass="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
          />
        </div>
      )}

      {/* Charts + Order Status */}
      {data && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <SalesChartCard data={data.series} />

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Order Status Overview</CardTitle>
                <CardDescription>Current fulfillment distribution</CardDescription>
              </div>
              <Link
                to="/orders"
                className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
              >
                View all
              </Link>
            </CardHeader>
            <CardContent className="space-y-4">
              {data.orderStatusBreakdown.map((item) => {
                const pct = Math.round((item.count / totalOrdersCount) * 100)
                return (
                  <div key={item.status} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <StatusBadge status={item.status} label={item.label} />
                      <span className="font-medium text-slate-700 tabular-nums dark:text-slate-300">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-brand-600 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}

              <div className="mt-4 rounded-xl border border-amber-200/70 bg-amber-50/60 p-3.5 dark:border-amber-900/40 dark:bg-amber-500/5">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="h-4 w-4" />
                  Low-Stock Attention Needed
                </div>
                <p className="mt-1 text-xs text-amber-700/90 dark:text-amber-400/90">
                  {data.lowStockProducts.length} SKUs are at or below threshold.
                </p>
                <Link
                  to="/inventory"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-amber-900 hover:underline dark:text-amber-300"
                >
                  Restock Inventory <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Bottom Grid: Recent Orders + Top Selling + Low Stock */}
      {data && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          {/* Recent Orders */}
          <Card className="xl:col-span-2">
            <CardHeader>
              <div>
                <CardTitle>Recent Orders</CardTitle>
                <CardDescription>Latest customer purchases across channels</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => navigate('/orders')}>
                Manage Orders
              </Button>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                    <th className="px-5 py-3">Order</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.recentOrders.map((order) => (
                    <tr
                      key={order.id}
                      onClick={() => navigate(`/orders/${order.id}`)}
                      className="cursor-pointer transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-brand-600 dark:text-brand-400">
                        {order.orderNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                          {order.customerName}
                        </p>
                        <p className="text-[11px] text-slate-400">{order.customerEmail}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(order.createdAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                        {formatCurrency(order.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Top Products & Low Stock */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Top-Selling Products</CardTitle>
                <Link
                  to="/products"
                  className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
                >
                  All products
                </Link>
              </CardHeader>
              <CardContent className="space-y-3.5">
                {data.topProducts.map((product) => (
                  <div
                    key={product.id}
                    onClick={() => navigate(`/products/${product.id}`)}
                    className="flex cursor-pointer items-center gap-3 rounded-xl p-1.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="h-10 w-10 rounded-lg border border-slate-200 object-cover dark:border-slate-800"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {product.name}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {product.salesCount} sold • {formatCurrency(product.price)}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Low-Stock Alerts</CardTitle>
                <Link
                  to="/inventory"
                  className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
                >
                  Adjust
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.lowStockProducts.length === 0 ? (
                  <p className="text-xs text-slate-500">All SKUs are well stocked.</p>
                ) : (
                  data.lowStockProducts.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2 dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                          {item.name}
                        </p>
                        <p className="font-mono text-[10px] text-slate-400">{item.sku}</p>
                      </div>
                      <StatusBadge
                        status={item.stock === 0 ? 'out_of_stock' : 'pending'}
                        label={`${item.stock} left`}
                      />
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}

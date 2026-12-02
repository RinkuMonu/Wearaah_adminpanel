
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowRight,
  DollarSign,
  Package,
  Plus,
  ShoppingBag,
  Sparkles,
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
    <div className="dashboard-page space-y-7">

      {/* Hero Section */}
      <section className="dashboard-enter relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-brand-800 px-6 py-7 text-white shadow-xl shadow-indigo-950/10 sm:px-8 sm:py-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -right-16 -top-32 h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl" />
          <div className="absolute bottom-[-9rem] right-[22%] h-64 w-64 rounded-full bg-violet-400/15 blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.12)_1px,transparent_0)] [background-size:22px_22px] opacity-30" />
        </div>

        <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium tracking-wide text-indigo-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              STORE PERFORMANCE
            </div>

            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Your store, at a glance
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-indigo-100/80">
              Track sales, orders, and inventory from one clear view. Here’s what’s happening
              across your store.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <FilterDropdown
              value={dateRange}
              onChange={(val) => setDateRange(val as DateRangePreset)}
              options={DATE_OPTIONS}
              className="[&_select]:h-10 [&_select]:rounded-xl [&_select]:border-white/20 [&_select]:bg-white/10 [&_select]:text-white [&_select]:backdrop-blur [&_select]:focus:border-white/50 [&_svg]:text-indigo-100"
            />

            <Button
              variant="outline"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => navigate('/products/new')}
              className="h-10 rounded-xl border-white bg-white px-4 text-slate-900 shadow-lg shadow-slate-950/10 hover:border-white hover:bg-indigo-50 hover:text-indigo-950"
            >
              Add Product
            </Button>
          </div>
        </div>
      </section>

      {/* Performance Snapshot */}
      <section aria-label="Store performance metrics" className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Performance snapshot
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Key metrics compared with the previous period
            </p>
          </div>
        </div>

        {isLoading || !data ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-36 rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <div className="dashboard-enter dashboard-stat" style={{ animationDelay: '50ms' }}>
              <StatCard
                title="Total Revenue"
                value={formatCurrency(data.kpis.totalRevenue)}
                delta={data.kpis.revenueDelta}
                icon={<DollarSign className="h-5 w-5" />}
                className="!border-amber-100 !bg-amber-50/90 dark:!border-amber-900/40 dark:!bg-amber-950/30"
                iconBgClass="bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"
              />
            </div>

            <div className="dashboard-enter dashboard-stat" style={{ animationDelay: '100ms' }}>
              <StatCard
                title="Total Orders"
                value={formatCompactNumber(data.kpis.totalOrders)}
                delta={data.kpis.ordersDelta}
                icon={<ShoppingBag className="h-5 w-5" />}
                className="!border-rose-100 !bg-rose-50/90 dark:!border-rose-900/40 dark:!bg-rose-950/30"
                iconBgClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
              />
            </div>

            <div className="dashboard-enter dashboard-stat" style={{ animationDelay: '150ms' }}>
              <StatCard
                title="Total Customers"
                value={formatCompactNumber(data.kpis.totalCustomers)}
                delta={data.kpis.customersDelta}
                icon={<Users className="h-5 w-5" />}
                className="!border-emerald-100 !bg-emerald-50/90 dark:!border-emerald-900/40 dark:!bg-emerald-950/30"
                iconBgClass="bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400"
              />
            </div>

            <div className="dashboard-enter dashboard-stat" style={{ animationDelay: '200ms' }}>
              <StatCard
                title="Active Products"
                value={String(data.kpis.totalProducts)}
                delta={data.kpis.productsDelta}
                icon={<Package className="h-5 w-5" />}
                className="!border-sky-100 !bg-sky-50/90 dark:!border-sky-900/40 dark:!bg-sky-950/30"
                iconBgClass="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
              />
            </div>

          </div>
        )}
      </section>

      {/* Charts + Order Status */}
      {data && (
        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-3">

          <div className="dashboard-enter lg:col-span-2" style={{ animationDelay: '100ms' }}>
            <SalesChartCard data={data.series} />
          </div>

          <Card
            className="dashboard-enter h-full overflow-hidden rounded-2xl shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/50 dark:hover:shadow-black/20"
            style={{ animationDelay: '150ms' }}
          >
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

            <CardContent className="space-y-5">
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
                        className="h-full rounded-full bg-gradient-to-r from-brand-600 to-violet-500 transition-all duration-700 ease-out"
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
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">

          {/* Top Products & Low Stock */}
          <div className="order-2 space-y-5 lg:contents">

            {/* Top Selling Products */}
            <Card
              className="dashboard-enter overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-slate-950 via-indigo-950 to-brand-800 text-white shadow-sm lg:col-start-1 lg:row-start-2"
              style={{ animationDelay: '150ms' }}
            >
              <CardHeader className="border-white/10">
                <CardTitle className="!text-white">Top-Selling Products</CardTitle>

                <Link
                  to="/products"
                  className="text-xs font-medium text-indigo-100 hover:text-white hover:underline"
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
                      className="h-10 w-10 rounded-lg border border-white/20 object-cover"
                    />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-white">
                        {product.name}
                      </p>

                      <p className="text-[11px] text-indigo-100/70">
                        {product.salesCount} sold • {formatCurrency(product.price)}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Low Stock Alerts */}
            <Card
              className="dashboard-enter overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-slate-950 via-indigo-950 to-brand-800 text-white shadow-sm lg:col-start-2 lg:row-start-2"
              style={{ animationDelay: '200ms' }}
            >
              <CardHeader className="border-white/10">
                <CardTitle className="!text-white">Low-Stock Alerts</CardTitle>

                <Link
                  to="/inventory"
                  className="text-xs font-medium text-indigo-100 hover:text-white hover:underline"
                >
                  Adjust
                </Link>
              </CardHeader>

              <CardContent className="space-y-3">
                {data.lowStockProducts.length === 0 ? (
                  <p className="text-xs text-indigo-100/75">
                    All SKUs are well stocked.
                  </p>
                ) : (
                  data.lowStockProducts.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-white">
                          {item.name}
                        </p>

                        <p className="font-mono text-[10px] text-indigo-100/70">
                          {item.sku}
                        </p>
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

          {/* Recent Orders - Redesigned */}
          <Card
            className="dashboard-enter order-1 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm lg:col-span-2 lg:col-start-1 lg:row-start-1"
            style={{ animationDelay: '100ms' }}
          >
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 bg-slate-50/70 px-5 py-5 sm:px-6">
              <div>
                <CardTitle className="text-base font-semibold text-slate-800">
                  Recent Orders
                </CardTitle>

                <CardDescription className="mt-1 text-xs text-slate-500">
                  Monitor your latest customer purchases and transactions
                </CardDescription>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/orders')}
                className="rounded-lg border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-100"
              >
                Manage Orders
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </CardHeader>

           <CardContent className="p-0 overflow-visible">
  <div className="w-full overflow-x-auto overflow-y-visible">
              <table className="w-full min-w-[750px] border-collapse text-left">

                  {/* Table Header */}
                  <thead>
                    <tr className="bg-slate-100/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-4 sm:px-6">
                        Order Details
                      </th>
                      <th className="px-4 py-4">
                        Customer
                      </th>
                      <th className="px-4 py-4">
                        Order Date
                      </th>
                      <th className="px-4 py-4">
                        Status
                      </th>
                      <th className="px-5 py-4 text-right sm:px-6">
                        Amount
                      </th>
                    </tr>
                  </thead>

                  {/* Table Body */}
               <tbody className="divide-y divide-slate-100">
  {data.recentOrders.map((order, index) => (
                      <tr
                        key={order.id}
                        onClick={() => navigate(`/orders/${order.id}`)}
                        className="group cursor-pointer bg-white transition-all duration-200 hover:bg-slate-50"
                      >
                        {/* Order Details */}
                        <td className="px-5 py-4 sm:px-6">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-600 transition-colors group-hover:bg-slate-200">
                              <ShoppingBag className="h-4 w-4" />
                            </div>

                            <div>
                              <p className="text-xs font-semibold text-slate-800 transition-colors group-hover:text-brand-600">
                                {order.orderNumber}
                              </p>

                              <p className="mt-0.5 text-[10px] text-slate-400">
                                Order #{index + 1}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Customer */}
                        <td className="px-4 py-4">
                          <div className="flex min-w-[150px] items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[11px] font-semibold uppercase text-slate-600">
                              {order.customerName?.charAt(0) || 'C'}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-slate-700">
                                {order.customerName}
                              </p>

                              <p className="mt-0.5 max-w-[150px] truncate text-[10px] text-slate-400">
                                {order.customerEmail}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Order Date */}
                        <td className="whitespace-nowrap px-4 py-4">
                          <p className="text-xs font-medium text-slate-600">
                            {formatDate(order.createdAt)}
                          </p>
                        </td>

                        {/* Status */}
                        <td className="px-4 py-4">
                          <StatusBadge status={order.status} />
                        </td>

                        {/* Amount */}
                        <td className="whitespace-nowrap px-5 py-4 text-right sm:px-6">
                          <p className="text-sm font-semibold tabular-nums text-slate-800">
                            {formatCurrency(order.total)}
                          </p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Empty State */}
                {data.recentOrders.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-12">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100">
                      <ShoppingBag className="h-5 w-5 text-slate-400" />
                    </div>

                    <p className="text-sm font-semibold text-slate-700">
                      No recent orders
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Your latest orders will appear here.
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

        </div>
      )}
    </div>
  )
}


import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  IndianRupee,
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
import {
  formatCompactNumber,
  formatCurrency,
  formatDate,
} from '@/utils/format'

const DATE_OPTIONS: Array<{
  label: string
  value: DateRangePreset
}> = [
    { label: 'Last 7 days', value: '7d' },
    { label: 'Last 30 days', value: '30d' },
    { label: 'Last 90 days', value: '90d' },
  ]

export function DashboardPage() {
  const navigate = useNavigate()

  const [dateRange, setDateRange] = useState<DateRangePreset>('7d')

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['dashboard-overview', dateRange],
    queryFn: () => dashboardService.getOverview(dateRange),
  })

  const totalOrdersCount = Math.max(
    data?.orderStatusBreakdown.reduce(
      (total, item) => total + item.count,
      0,
    ) ?? 0,
    1,
  )

  return (
    <div className="dashboard-page space-y-7">
      {/* Hero Section */}
      <section className="dashboard-enter relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-brand-900 via-brand-800 to-brand-600 px-6 py-7 text-white shadow-xl shadow-brand-900/15 sm:px-8 sm:py-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -right-16 -top-32 h-80 w-80 rounded-full bg-brand-400/20 blur-3xl" />

          <div className="absolute bottom-[-9rem] right-[22%] h-64 w-64 rounded-full bg-brand-300/15 blur-3xl" />

          <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.12)_1px,transparent_0)] [background-size:22px_22px] opacity-30" />
        </div>

        <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium tracking-wide text-brand-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              STORE PERFORMANCE
            </div>

            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Your store, at a glance
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-brand-100/85">
              Track sales, orders, and inventory from one clear view.
              Here’s what’s happening across your store.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <FilterDropdown
              value={dateRange}
              onChange={(value) =>
                setDateRange(value as DateRangePreset)
              }
              options={DATE_OPTIONS}
              variant="hero"
            />

            <Button
              variant="outline"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => navigate('/products/new')}
              className="h-10 rounded-xl border-white bg-white px-4 text-brand-900 shadow-lg shadow-brand-900/10 hover:border-white hover:bg-brand-50 hover:text-brand-900"
            >
              Add Product
            </Button>
          </div>
        </div>
      </section>

      {/* Performance Metrics */}
      <section
        aria-label="Store performance metrics"
        className="space-y-3"
      >
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Performance snapshot
            </h2>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Store performance for the selected period
            </p>
          </div>

          <span className="hidden text-xs text-slate-400 sm:inline">
            {DATE_OPTIONS.find(
              (option) => option.value === dateRange,
            )?.label}
          </span>
        </div>

        {isLoading || !data ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton
                key={index}
                className="h-36 rounded-2xl"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div
              className="dashboard-enter dashboard-stat"
              style={{ animationDelay: '50ms' }}
            >
              <StatCard
                title="Total revenue"
                value={formatCurrency(data.kpis.totalRevenue)}
                icon={<IndianRupee className="h-5 w-5" />}
                className="!rounded-2xl !border-brand-100 !bg-brand-50/50 dark:!border-brand-500/20 dark:!bg-brand-500/10"
                iconBgClass="bg-brand-50 text-brand-600 dark:bg-brand-500/20 dark:text-brand-300"
              />
            </div>

            <div
              className="dashboard-enter dashboard-stat"
              style={{ animationDelay: '100ms' }}
            >
              <StatCard
                title="Total orders"
                value={formatCompactNumber(data.kpis.totalOrders)}
                icon={<ShoppingBag className="h-5 w-5" />}
                iconBgClass="bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300"
              />
            </div>

            <div
              className="dashboard-enter dashboard-stat"
              style={{ animationDelay: '150ms' }}
            >
              <StatCard
                title="Total customers"
                value={formatCompactNumber(data.kpis.totalCustomers)}
                icon={<Users className="h-5 w-5" />}
                iconBgClass="bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300"
              />
            </div>

            <div
              className="dashboard-enter dashboard-stat"
              style={{ animationDelay: '200ms' }}
            >
              <StatCard
                title="Active products"
                value={String(data.kpis.totalProducts)}
                icon={<Package className="h-5 w-5" />}
                iconBgClass="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
              />
            </div>
          </div>
        )}
      </section>

      {/* Error State */}
      {isError && (
        <Card className="rounded-2xl border-red-200 dark:border-red-900/50">
          <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
            <AlertTriangle className="h-8 w-8 text-red-500" />

            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Unable to load dashboard
              </p>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {error instanceof Error
                  ? error.message
                  : 'Something went wrong while fetching dashboard data.'}
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
            >
              Try again
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Dashboard Content */}
      {data && !isError ? (
        <>
          {/* Sales Analytics */}
          <section
            aria-label="Sales analytics"
            className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-3"
          >
            <div
              className="dashboard-enter xl:col-span-2"
              style={{ animationDelay: '100ms' }}
            >
              <SalesChartCard data={data.series} />
            </div>

            <Card
              className="dashboard-enter h-full overflow-hidden rounded-2xl transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/60 dark:hover:shadow-black/20"
              style={{ animationDelay: '150ms' }}
            >
              <CardHeader>
                <div>
                  <CardTitle>Order status</CardTitle>
                  <CardDescription>
                    Fulfillment across all orders
                  </CardDescription>
                </div>

                <Link
                  to="/orders"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700 hover:underline dark:text-brand-300"
                >
                  View orders
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardHeader>

              <CardContent className="space-y-5">
                {data.orderStatusBreakdown.map((item) => {
                  const percentage = Math.round(
                    (item.count / totalOrdersCount) * 100,
                  )

                  return (
                    <div
                      key={item.status}
                      className="space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <StatusBadge
                          status={item.status}
                          label={item.label}
                        />

                        <span className="font-medium tabular-nums text-slate-600 dark:text-slate-300">
                          {item.count}{' '}
                          <span className="text-slate-400">
                            ({percentage}%)
                          </span>
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-brand-600 transition-all duration-700 ease-out"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  )
                })}

                {data.orderStatusBreakdown.length === 0 && (
                  <p className="py-4 text-center text-xs text-slate-400">
                    No order status data available.
                  </p>
                )}

                {/* Low Stock Summary */}
                <div className="rounded-xl border border-orange-200/70 bg-orange-50/70 p-3.5 dark:border-orange-900/40 dark:bg-orange-500/5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-orange-900 dark:text-orange-300">
                    <AlertTriangle className="h-4 w-4" />
                    Stock needs attention
                  </div>

                  <p className="mt-1 text-xs leading-5 text-orange-800/80 dark:text-orange-300/80">
                    {data.lowStockProducts.length} products are at or
                    below their stock threshold.
                  </p>

                  <Link
                    to="/inventory"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-orange-900 hover:underline dark:text-orange-300"
                  >
                    Review inventory
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Recent Store Activity */}
          <section
            aria-label="Recent store activity"
            className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3"
          >
            {/* Recent Orders */}
            <Card
              className="dashboard-enter overflow-hidden rounded-2xl xl:col-span-2"
              style={{ animationDelay: '100ms' }}
            >
              <CardHeader className="border-b border-slate-100 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/30">
                <div>
                  <CardTitle>Recent orders</CardTitle>

                  <CardDescription className="mt-1">
                    The latest purchases from your customers
                  </CardDescription>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/orders')}
                  className="rounded-lg"
                  rightIcon={
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  }
                >
                  Manage orders
                </Button>
              </CardHeader>

              <CardContent className="p-0">
                <div className="w-full overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left">
                    <thead>
                      <tr className="bg-slate-50/70 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400 dark:bg-slate-800/20">
                        <th className="px-5 py-3.5 sm:px-6">
                          Order
                        </th>

                        <th className="px-4 py-3.5">
                          Customer
                        </th>

                        <th className="px-4 py-3.5">
                          Date
                        </th>

                        <th className="px-4 py-3.5">
                          Status
                        </th>

                        <th className="px-5 py-3.5 text-right sm:px-6">
                          Total
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {data.recentOrders.map((order) => (
                        <tr
                          key={order.id}
                          onClick={() =>
                            navigate(`/orders/${order.id}`)
                          }
                          className="group cursor-pointer transition-colors hover:bg-orange-50/50 dark:hover:bg-orange-500/5"
                        >
                          <td className="px-5 py-4 sm:px-6">
                            <div className="flex items-center gap-3">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-700 transition-colors group-hover:bg-orange-100 dark:bg-orange-500/10 dark:text-orange-300 dark:group-hover:bg-orange-500/20">
                                <ShoppingBag className="h-4 w-4" />
                              </span>

                              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                                {order.orderNumber}
                              </span>
                            </div>
                          </td>

                          <td className="px-4 py-4">
                            <div className="flex min-w-[150px] items-center gap-2.5">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                {order.customerName?.charAt(0) || 'C'}
                              </span>

                              <span className="min-w-0">
                                <span className="block truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                                  {order.customerName}
                                </span>

                                <span className="mt-0.5 block max-w-[150px] truncate text-[10px] text-slate-400">
                                  {order.customerEmail || 'No email'}
                                </span>
                              </span>
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500 dark:text-slate-400">
                            {formatDate(order.createdAt)}
                          </td>

                          <td className="px-4 py-4">
                            <StatusBadge status={order.status} />
                          </td>

                          <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-semibold tabular-nums text-slate-800 dark:text-slate-100 sm:px-6">
                            {formatCurrency(order.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {data.recentOrders.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-12">
                      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
                        <ShoppingBag className="h-5 w-5 text-slate-400" />
                      </span>

                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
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

            {/* Right Side Cards */}
            <div className="space-y-5">
              {/* Top Products */}
              <Card
                className="dashboard-enter overflow-hidden rounded-2xl"
                style={{ animationDelay: '150ms' }}
              >
                <CardHeader>
                  <div>
                    <CardTitle>Top products</CardTitle>

                    <CardDescription>
                      Best-selling products this period
                    </CardDescription>
                  </div>

                  <Link
                    to="/products"
                    className="text-xs font-semibold text-orange-700 hover:underline dark:text-orange-300"
                  >
                    All products
                  </Link>
                </CardHeader>

                <CardContent className="space-y-3">
                  {data.topProducts.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 px-3 py-4 text-center text-xs text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                      No top-selling products available yet.
                    </p>
                  ) : (
                    data.topProducts.map((product, index) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() =>
                          navigate(`/products/${product.id}`)
                        }
                        className="group flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-orange-50/70 dark:hover:bg-orange-500/5"
                      >
                        <span className="relative flex h-11 w-11 shrink-0 items-center justify-center">
                          {product.images?.[0] ? (
                            <img
                              src={product.images[0]}
                              alt={product.name}
                              className="h-11 w-11 rounded-xl border border-slate-100 object-cover dark:border-slate-700"
                            />
                          ) : (
                            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-100 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                              <Package className="h-5 w-5 text-slate-400" />
                            </span>
                          )}

                          <span className="absolute -left-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-slate-900 text-[9px] font-semibold text-white dark:border-slate-900">
                            {index + 1}
                          </span>
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-semibold text-slate-800 group-hover:text-orange-700 dark:text-slate-100 dark:group-hover:text-orange-300">
                            {product.name}
                          </span>

                          <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">
                            {product.salesCount} sold
                          </span>
                        </span>

                        <span className="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                          {formatCurrency(product.price)}
                        </span>
                      </button>
                    ))
                  )}
                </CardContent>
              </Card>

              {/* Low Stock Products */}
              <Card
                className="dashboard-enter overflow-hidden rounded-2xl"
                style={{ animationDelay: '200ms' }}
              >
                <CardHeader>
                  <div>
                    <CardTitle>Low-stock alerts</CardTitle>

                    <CardDescription>
                      Items to replenish soon
                    </CardDescription>
                  </div>

                  <Link
                    to="/inventory"
                    className="text-xs font-semibold text-orange-700 hover:underline dark:text-orange-300"
                  >
                    Inventory
                  </Link>
                </CardHeader>

                <CardContent className="space-y-2.5">
                  {data.lowStockProducts.length === 0 ? (
                    <p className="rounded-xl bg-emerald-50 px-3 py-3 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                      Everything is well stocked.
                    </p>
                  ) : (
                    data.lowStockProducts.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3 py-2.5 dark:border-slate-800"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-slate-800 dark:text-slate-100">
                            {item.name}
                          </p>

                          <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                            {item.sku}
                          </p>
                        </div>

                        <StatusBadge
                          status={
                            item.stock === 0
                              ? 'out_of_stock'
                              : 'pending'
                          }
                          label={`${item.stock} left`}
                        />
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </section>
        </>
      ) : (
        !isError && (
          <section
            aria-label="Sales analytics"
            className="grid grid-cols-1 gap-5 xl:grid-cols-3"
          >
            <Skeleton className="h-[390px] rounded-2xl xl:col-span-2" />
            <Skeleton className="h-[390px] rounded-2xl" />
          </section>
        )
      )}
    </div>
  )
}

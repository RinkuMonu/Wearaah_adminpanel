
import { useQuery } from '@tanstack/react-query'
import {
  Download,
  FileSpreadsheet,
  Printer,
  IndianRupee,
  ShoppingBag,
  CreditCard,
  TrendingUp,
  RefreshCw,
} from 'lucide-react'
import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DatePicker,
  FilterDropdown,
} from '@/components/common'

import { dashboardService } from '@/services/operationsService'
import { useToastStore } from '@/store/useToastStore'
import type { DateRangePreset } from '@/types'
import {
  exportToCsv,
  formatCompactCurrency,
  formatCurrency,
} from '@/utils/format'

const STATUS_COLORS = [
  '#2563eb',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ef4444',
  '#64748b',
  '#06b6d4',
]

type ReportProduct = {
  _id: string
  productName?: string
  totalSold?: number
  totalRevenue?: number
}

type ReportResponse = {
  success: boolean
  summary: {
    totalOrders: number
    paidOrders: number
    totalRevenue: number
    gatewayCollection: number
    walletCollection: number
    platformCommission: number
  }
  revenueChart: {
    date: string
    revenue: number
    platformCommission: number
    orders: number
  }[]
  orderStatus: {
    status: string
    count: number
  }[]
  topProducts: ReportProduct[]
}

const formatDate = (date: string) => {
  if (!date) return ''

  const parsed = date.includes('T')
    ? new Date(date)
    : new Date(`${date}T00:00:00`)

  if (Number.isNaN(parsed.getTime())) return date

  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  })
}

const formatStatus = (status: string) =>
  status
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())

export function ReportsPage() {
  const addToast = useToastStore((s) => s.addToast)

  const [preset, setPreset] = useState<DateRangePreset>('12m')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const hasInvalidDateRange = Boolean(startDate && endDate && startDate > endDate)

  const {
    data: report,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery<ReportResponse>({
    queryKey: ['admin-reports', preset, startDate, endDate],
    queryFn: () =>
      dashboardService.getReports(
        preset,
        startDate || undefined,
        endDate || undefined,
      ),
    enabled: !hasInvalidDateRange,
  })

  const summary = report?.summary

  const revenueChart = (report?.revenueChart ?? []).map((item) => ({
    ...item,
    label: formatDate(item.date),
  }))

  const orderStatus = report?.orderStatus ?? []
  const topProducts = report?.topProducts ?? []

  const handlePresetChange = (value: string) => {
    setPreset(value as DateRangePreset)
    setStartDate('')
    setEndDate('')
  }

  const handleExportCsv = () => {
    if (!report) {
      addToast({
        variant: 'error',
        title: 'Report not available',
        description: 'Please wait until report data loads.',
      })
      return
    }

    const rows = topProducts.map((product) => ({
      Product: product.productName || 'Unknown Product',
      UnitsSold: product.totalSold ?? 0,
      Revenue: product.totalRevenue ?? 0,
    }))

    if (rows.length === 0) {
      addToast({
        variant: 'error',
        title: 'No product data',
        description: 'There are no top-selling products in this date range.',
      })
      return
    }

    exportToCsv(
      `wearaah-sales-report-${startDate || preset}-to-${endDate || 'current'}.csv`,
      rows,
    )

    addToast({
      variant: 'success',
      title: 'CSV report exported',
      description: 'Your actual product sales report has been downloaded.',
    })
  }

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Reports &amp; Analytics
          </h1>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Monitor revenue, orders, payments and product performance.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-end gap-2.5">
          <DatePicker
            label="From"
            value={startDate}
            onChange={setStartDate}
          />

          <DatePicker
            label="To"
            value={endDate}
            onChange={setEndDate}
          />

          <FilterDropdown
            value={preset}
            onChange={handlePresetChange}
            options={[
              { label: '7 Days', value: '7d' },
              { label: '30 Days', value: '30d' },
              { label: '90 Days', value: '90d' },
              { label: '12 Months', value: '12m' },
            ]}
          />

          <Button
            variant="outline"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => refetch()}
            disabled={isFetching}
          >
            Refresh
          </Button>

          <Button
            variant="outline"
            leftIcon={<FileSpreadsheet className="h-4 w-4" />}
            onClick={handleExportCsv}
            disabled={!report || isLoading}
          >
            Export CSV
          </Button>

          <Button
            variant="primary"
            leftIcon={<Printer className="h-4 w-4" />}
            onClick={() => window.print()}
          >
            Export PDF
          </Button>
        </div>
      </div>

      {/* Date Validation */}
      {hasInvalidDateRange && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          Start date cannot be later than end date.
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
          <p className="mt-3 text-sm text-slate-500">
            Loading reports...
          </p>
        </div>
      )}

      {/* Error */}
      {isError && !isLoading && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950/30">
          <p className="text-sm font-medium text-red-700 dark:text-red-300">
            Unable to load reports.
          </p>
          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
            Please check your connection and admin authorization.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="mt-4"
          >
            Try Again
          </Button>
        </div>
      )}

      {!isLoading && !isError && report && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <Card>
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Total Revenue
                  </p>
                  <h3 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
                    {formatCurrency(summary?.totalRevenue ?? 0)}
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-500">
                    From paid orders
                  </p>
                </div>
                <div className="rounded-xl bg-blue-50 p-3 dark:bg-blue-950/40">
                  <IndianRupee className="h-5 w-5 text-blue-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Total Orders
                  </p>
                  <h3 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
                    {(summary?.totalOrders ?? 0).toLocaleString('en-IN')}
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-500">
                    All order statuses
                  </p>
                </div>
                <div className="rounded-xl bg-violet-50 p-3 dark:bg-violet-950/40">
                  <ShoppingBag className="h-5 w-5 text-violet-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Paid Orders
                  </p>
                  <h3 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
                    {(summary?.paidOrders ?? 0).toLocaleString('en-IN')}
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Successfully paid
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/40">
                  <CreditCard className="h-5 w-5 text-emerald-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Platform Commission
                  </p>
                  <h3 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
                    {formatCurrency(summary?.platformCommission ?? 0)}
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Commission from paid orders
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50 p-3 dark:bg-amber-950/40">
                  <TrendingUp className="h-5 w-5 text-amber-600" />
                </div>
              </CardContent>
            </Card>

          </div>

          {/* Revenue Chart + Order Status */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

            <Card className="xl:col-span-2">
              <CardHeader>
                <div>
                  <CardTitle>Revenue &amp; Commission Trend</CardTitle>
                  <CardDescription>
                    Actual paid order revenue and platform commission
                  </CardDescription>
                </div>
              </CardHeader>

              <CardContent>
                {revenueChart.length > 0 ? (
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={revenueChart}
                        margin={{ top: 10, right: 10, left: 5, bottom: 5 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#e2e8f0"
                          vertical={false}
                        />

                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: '#64748b' }}
                          axisLine={false}
                          tickLine={false}
                          minTickGap={20}
                        />

                        <YAxis
                          tick={{ fontSize: 11, fill: '#64748b' }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(value: number) =>
                            formatCompactCurrency(value)
                          }
                        />

                        <Tooltip
                          formatter={(value, name) => [
                            formatCurrency(Number(value ?? 0)),
                            name,
                          ]}
                          labelFormatter={(label) => `Date: ${label}`}
                        />

                        <Bar
                          dataKey="revenue"
                          name="Revenue"
                          fill="#2563eb"
                          radius={[5, 5, 0, 0]}
                        />

                        <Bar
                          dataKey="platformCommission"
                          name="Platform Commission"
                          fill="#10b981"
                          radius={[5, 5, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex h-[300px] items-center justify-center text-sm text-slate-400">
                    No revenue data available for this period.
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Order Status */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Order Status</CardTitle>
                  <CardDescription>
                    Orders grouped by current status
                  </CardDescription>
                </div>
              </CardHeader>

              <CardContent>
                {orderStatus.length > 0 ? (
                  <>
                    <div className="h-[210px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={orderStatus}
                            dataKey="count"
                            nameKey="status"
                            innerRadius={55}
                            outerRadius={82}
                            paddingAngle={3}
                          >
                            {orderStatus.map((entry, index) => (
                              <Cell
                                key={entry.status}
                                fill={STATUS_COLORS[index % STATUS_COLORS.length]}
                              />
                            ))}
                          </Pie>

                          <Tooltip
                            formatter={(value, name) => [
                              Number(value ?? 0),
                              formatStatus(String(name ?? '')),
                            ]}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="mt-3 space-y-2">
                      {orderStatus.map((item, index) => (
                        <div
                          key={item.status}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{
                                backgroundColor:
                                  STATUS_COLORS[index % STATUS_COLORS.length],
                              }}
                            />
                            <span className="truncate text-slate-600 dark:text-slate-300">
                              {formatStatus(item.status)}
                            </span>
                          </div>

                          <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                            {item.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="flex h-[260px] items-center justify-center text-sm text-slate-400">
                    No order status data available.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Payment Collection */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Payment Collection</CardTitle>
                <CardDescription>
                  Breakdown of collected amount by payment source
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-xs text-slate-500">
                    Gateway Collection
                  </p>
                  <p className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                    {formatCurrency(summary?.gatewayCollection ?? 0)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-xs text-slate-500">
                    Wallet Collection
                  </p>
                  <p className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                    {formatCurrency(summary?.walletCollection ?? 0)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Top Products */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Product Performance</CardTitle>
                <CardDescription>
                  Top 10 products ranked by units sold
                </CardDescription>
              </div>

              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Download className="h-3.5 w-3.5" />}
                onClick={handleExportCsv}
              >
                Download CSV
              </Button>
            </CardHeader>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-900/60">
                  <tr>
                    <th className="px-5 py-3">#</th>
                    <th className="px-5 py-3">Product</th>
                    <th className="px-4 py-3 text-right">Units Sold</th>
                    <th className="px-5 py-3 text-right">Gross Revenue</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {topProducts.length > 0 ? (
                    topProducts.map((product, index) => (
                      <tr key={product._id}>
                        <td className="px-5 py-4 text-slate-400">
                          {index + 1}
                        </td>

                        <td className="px-5 py-4 font-medium text-slate-900 dark:text-slate-100">
                          {product.productName || 'Unknown Product'}
                        </td>

                        <td className="px-4 py-4 text-right tabular-nums text-slate-600 dark:text-slate-300">
                          {(product.totalSold ?? 0).toLocaleString('en-IN')}
                        </td>

                        <td className="px-5 py-4 text-right font-semibold tabular-nums text-slate-900 dark:text-white">
                          {formatCurrency(product.totalRevenue ?? 0)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-5 py-10 text-center text-slate-400"
                      >
                        No product sales found for this period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  )
}

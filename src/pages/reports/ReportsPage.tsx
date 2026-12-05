import { useQuery } from '@tanstack/react-query'
import { Download, FileSpreadsheet, Printer } from 'lucide-react'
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
import { productService } from '@/services/productService'
import { useToastStore } from '@/store/useToastStore'
import type { DateRangePreset } from '@/types'
import { exportToCsv, formatCompactCurrency, formatCurrency } from '@/utils/format'

const CHANNEL_DATA = [
  { name: 'Direct Storefront', value: 62, color: 'var(--color-brand-600)' },
  { name: 'Mobile App', value: 24, color: '#10b981' },
  { name: 'Instagram Shop', value: 14, color: '#f59e0b' },
]

export function ReportsPage() {
  const addToast = useToastStore((s) => s.addToast)
  const [preset, setPreset] = useState<DateRangePreset>('12m')
  const [startDate, setStartDate] = useState('2026-01-01')
  const [endDate, setEndDate] = useState('2026-12-01')

  const { data: overview } = useQuery({
    queryKey: ['reports-overview', preset],
    queryFn: () => dashboardService.getOverview(preset),
  })

  const { data: productsData } = useQuery({
    queryKey: ['reports-products'],
    queryFn: () => productService.list({ pageSize: 50 }),
  })

  const handleExportCsv = () => {
    const rows = (productsData?.items ?? []).map((p) => ({
      SKU: p.sku,
      Name: p.name,
      Category: p.categoryName,
      Price: p.price,
      UnitsSold: p.salesCount,
      Revenue: Number((p.price * p.salesCount).toFixed(2)),
      StockRemaining: p.stock,
    }))
    exportToCsv(`wearaah-sales-report-${startDate}-to-${endDate}.csv`, rows)
    addToast({
      variant: 'success',
      title: 'CSV report exported',
      description: 'Downloaded product performance & revenue breakdown.',
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Reports &amp; Analytics
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Sales velocity, product performance, customer cohorts, and exportable statements.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-end gap-2.5">
          <DatePicker label="From" value={startDate} onChange={setStartDate} />
          <DatePicker label="To" value={endDate} onChange={setEndDate} />
          <FilterDropdown
            value={preset}
            onChange={(val) => setPreset(val as DateRangePreset)}
            options={[
              { label: '7 Days', value: '7d' },
              { label: '30 Days', value: '30d' },
              { label: '90 Days', value: '90d' },
              { label: '12 Months', value: '12m' },
            ]}
          />
          <Button
            variant="outline"
            leftIcon={<FileSpreadsheet className="h-4 w-4" />}
            onClick={handleExportCsv}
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Revenue & Order Volume */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Revenue &amp; Orders Trend</CardTitle>
              <CardDescription>
                Period: {startDate} to {endDate}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview?.series ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickFormatter={(v: number) => formatCompactCurrency(v)}
                  />
                  <Tooltip formatter={(value) => formatCurrency(Number(value ?? 0))} />
                  <Bar dataKey="revenue" name="Revenue" fill="var(--color-brand-600)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="profit" name="Profit" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Sales by Channel */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Sales by Channel</CardTitle>
              <CardDescription>Order attribution split</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={CHANNEL_DATA}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {CHANNEL_DATA.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `${v}%`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 space-y-2">
              {CHANNEL_DATA.map((ch) => (
                <div key={ch.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: ch.color }}
                    />
                    <span className="text-slate-600 dark:text-slate-300">{ch.name}</span>
                  </div>
                  <span className="font-semibold tabular-nums">{ch.value}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Product Performance Table */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Product Performance Breakdown</CardTitle>
            <CardDescription>Top performing SKUs by revenue generated</CardDescription>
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
                <th className="px-5 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Units Sold</th>
                <th className="px-4 py-3 text-right">Unit Price</th>
                <th className="px-5 py-3 text-right">Gross Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(productsData?.items ?? [])
                .slice()
                .sort((a, b) => b.salesCount * b.price - a.salesCount * a.price)
                .map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">
                      {p.name}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{p.categoryName}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{p.salesCount}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCurrency(p.price)}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums">
                      {formatCurrency(p.salesCount * p.price)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

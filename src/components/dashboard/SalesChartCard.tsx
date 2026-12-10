
import { useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/common'
import type { RevenuePoint } from '@/types'
import { cn, formatCompactCurrency, formatCurrency } from '@/utils/format'

interface SalesChartCardProps {
  data: RevenuePoint[]
}

export function SalesChartCard({ data }: SalesChartCardProps) {
  const [chartType, setChartType] = useState<'area' | 'bar'>('area')

  const hasData = Array.isArray(data) && data.length > 0

  return (
    <Card className="h-full overflow-hidden rounded-2xl shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/50 dark:hover:shadow-black/20">
      <CardHeader>
        <div>
          <CardTitle className="text-[15px]">
            Revenue &amp; Sales Overview
          </CardTitle>
          <CardDescription>
            Revenue generated across the selected period
          </CardDescription>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-800 dark:bg-slate-950">
          <button
            type="button"
            onClick={() => setChartType('area')}
            className={cn(
              'cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition',
              chartType === 'area'
                ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400',
            )}
          >
            Trend
          </button>

          <button
            type="button"
            onClick={() => setChartType('bar')}
            className={cn(
              'cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition',
              chartType === 'bar'
                ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400',
            )}
          >
            Bars
          </button>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        <div className="mb-3 flex items-center gap-4 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-orange-600" />
            Revenue
          </span>
        </div>

        <div className="h-[250px] w-full sm:h-[285px]">
          {!hasData ? (
            <div className="flex h-full flex-col items-center justify-center rounded-xl bg-slate-50/70 dark:bg-slate-800/20">
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                No revenue data available
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Revenue will appear here when paid orders are recorded.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'area' ? (
                <AreaChart
                  data={data}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="revFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="var(--color-brand-600)"
                        stopOpacity={0.22}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--color-brand-600)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>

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
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)',
                      fontSize: '12px',
                    }}
                    formatter={(value) =>
                      formatCurrency(Number(value ?? 0))
                    }
                  />

                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue"
                    stroke="var(--color-brand-600)"
                    strokeWidth={2.2}
                    fill="url(#revFill)"
                  />
                </AreaChart>
              ) : (
                <BarChart
                  data={data}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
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
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                    formatter={(value) =>
                      formatCurrency(Number(value ?? 0))
                    }
                  />

                  <Bar
                    dataKey="revenue"
                    name="Revenue"
                    fill="var(--color-brand-600)"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

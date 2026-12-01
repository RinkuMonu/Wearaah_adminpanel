import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, ArrowDownUp, Boxes, CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  DataTable,
  FilterDropdown,
  InputField,
  Modal,
  SearchInput,
  SelectField,
  StatCard,
  StatusBadge,
  TextareaField,
  type ColumnDef,
} from '@/components/common'
import { useAuthStore } from '@/store/useAuthStore'
import { useToastStore } from '@/store/useToastStore'
import { inventoryService } from '@/services/operationsService'
import { productService } from '@/services/productService'
import type { InventoryLog, Product, StockAdjustmentReason } from '@/types'
import { formatDateTime } from '@/utils/format'

export function InventoryPage() {
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const addToast = useToastStore((s) => s.addToast)

  const [search, setSearch] = useState('')
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all')
  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null)
  const [changeQty, setChangeQty] = useState('10')
  const [reason, setReason] = useState<StockAdjustmentReason>('restock')
  const [note, setNote] = useState('')

  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ['inventory-products'],
    queryFn: () => productService.list({ pageSize: 100 }),
  })

  const { data: logs = [], isLoading: logsLoading } = useQuery({
    queryKey: ['inventory-logs'],
    queryFn: () => inventoryService.listLogs(),
  })

  const adjustMutation = useMutation({
    mutationFn: () =>
      inventoryService.adjustStock({
        productId: adjustProduct?.id ?? '',
        change: Number(changeQty),
        reason,
        note: note || 'Manual stock adjustment',
        performedBy: user?.name ?? 'Admin',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-products'] })
      queryClient.invalidateQueries({ queryKey: ['inventory-logs'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      addToast({ variant: 'success', title: 'Inventory updated' })
      setAdjustProduct(null)
      setNote('')
    },
  })

  const allProducts = productsData?.items ?? []
  const lowStockCount = allProducts.filter(
    (p) => p.stock > 0 && p.stock <= p.lowStockThreshold,
  ).length
  const outOfStockCount = allProducts.filter((p) => p.stock === 0).length
  const totalUnits = allProducts.reduce((sum, p) => sum + p.stock, 0)

  const filteredProducts = allProducts.filter((p) => {
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
    const matchesStock =
      stockFilter === 'all'
        ? true
        : stockFilter === 'low'
          ? p.stock > 0 && p.stock <= p.lowStockThreshold
          : p.stock === 0
    return matchesSearch && matchesStock
  })

  const productColumns: ColumnDef<Product>[] = [
    {
      key: 'product',
      header: 'Product',
      render: (row) => (
        <div className="flex items-center gap-3">
          <img
            src={row.images[0]}
            alt={row.name}
            className="h-9 w-9 rounded-lg border border-slate-200 object-cover dark:border-slate-800"
          />
          <div>
            <p className="text-xs font-medium text-slate-900 dark:text-slate-100">{row.name}</p>
            <p className="font-mono text-[11px] text-slate-400">{row.sku}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'threshold',
      header: 'Threshold',
      align: 'right',
      render: (row) => <span className="text-xs tabular-nums">{row.lowStockThreshold}</span>,
    },
    {
      key: 'stock',
      header: 'Available',
      align: 'right',
      render: (row) => (
        <span className="font-semibold tabular-nums">{row.stock}</span>
      ),
    },
    {
      key: 'health',
      header: 'Health',
      render: (row) => {
        if (row.stock === 0) return <StatusBadge status="out_of_stock" label="Out of Stock" />
        if (row.stock <= row.lowStockThreshold)
          return <StatusBadge status="pending" label="Low Stock" />
        return <StatusBadge status="active" label="Healthy" />
      },
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      render: (row) => (
        <Button
          variant="outline"
          size="sm"
          leftIcon={<ArrowDownUp className="h-3.5 w-3.5" />}
          onClick={() => {
            setAdjustProduct(row)
            setChangeQty('10')
          }}
        >
          Adjust Stock
        </Button>
      ),
    },
  ]

  const logColumns: ColumnDef<InventoryLog>[] = [
    {
      key: 'product',
      header: 'SKU / Product',
      render: (row) => (
        <div>
          <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
            {row.productName}
          </p>
          <p className="font-mono text-[11px] text-slate-400">{row.sku}</p>
        </div>
      ),
    },
    {
      key: 'change',
      header: 'Change',
      render: (row) => (
        <span
          className={
            row.change >= 0
              ? 'font-mono text-xs font-semibold text-emerald-600'
              : 'font-mono text-xs font-semibold text-rose-600'
          }
        >
          {row.change >= 0 ? `+${row.change}` : row.change} ({row.previousStock} → {row.newStock})
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (row) => <StatusBadge status="neutral" label={row.reason.replace(/_/g, ' ')} showDot={false} />,
    },
    {
      key: 'by',
      header: 'Performed By',
      render: (row) => <span className="text-xs text-slate-500">{row.performedBy}</span>,
    },
    {
      key: 'date',
      header: 'Date',
      render: (row) => <span className="text-xs text-slate-400">{formatDateTime(row.createdAt)}</span>,
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Inventory Management
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Monitor warehouse stock levels, replenish low-stock SKUs, and audit adjustments.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Units in Stock"
          value={String(totalUnits)}
          icon={<Boxes className="h-5 w-5" />}
        />
        <StatCard
          title="Low-Stock SKUs"
          value={String(lowStockCount)}
          icon={<AlertTriangle className="h-5 w-5" />}
          iconBgClass="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
        />
        <StatCard
          title="Out of Stock"
          value={String(outOfStockCount)}
          icon={<CheckCircle2 className="h-5 w-5" />}
          iconBgClass="bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"
        />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search SKU or product..."
            className="sm:w-72"
          />
          <FilterDropdown
            value={stockFilter}
            onChange={(val) => setStockFilter(val as 'all' | 'low' | 'out')}
            options={[
              { label: 'All Stock Levels', value: 'all' },
              { label: 'Low Stock Only', value: 'low' },
              { label: 'Out of Stock', value: 'out' },
            ]}
          />
        </div>
        <DataTable
          data={filteredProducts}
          columns={productColumns}
          keyExtractor={(r) => r.id}
          isLoading={productsLoading}
        />
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Inventory Adjustment History</CardTitle>
        </CardHeader>
        <DataTable
          data={logs}
          columns={logColumns}
          keyExtractor={(r) => r.id}
          isLoading={logsLoading}
        />
      </Card>

      <Modal
        open={Boolean(adjustProduct)}
        onClose={() => setAdjustProduct(null)}
        title={`Adjust Stock — ${adjustProduct?.name ?? ''}`}
        description={`Current available stock: ${adjustProduct?.stock ?? 0} units`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setAdjustProduct(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={adjustMutation.isPending}
              onClick={() => adjustMutation.mutate()}
            >
              Apply Adjustment
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <InputField
            label="Quantity Change (+/-)"
            type="number"
            value={changeQty}
            onChange={(e) => setChangeQty(e.target.value)}
            hint="Use positive numbers to add stock, negative to deduct."
          />
          <SelectField
            label="Adjustment Reason"
            value={reason}
            onChange={(e) => setReason(e.target.value as StockAdjustmentReason)}
            options={[
              { label: 'Warehouse Restock', value: 'restock' },
              { label: 'Customer Return', value: 'returned' },
              { label: 'Damaged / Defective', value: 'damaged' },
              { label: 'Audit Correction', value: 'audit_correction' },
            ]}
          />
          <TextareaField
            label="Audit Note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional reference or batch number..."
          />
        </div>
      </Modal>
    </div>
  )
}

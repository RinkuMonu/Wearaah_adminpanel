import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Edit3,
  Info,
  Layers,
  Plus,
  Trash2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Card,
  ConfirmModal,
  DataTable,
  StatusBadge,
  type ColumnDef,
} from '@/components/common'
import {
  rackProductService,
  type RackCategory,
  type RackProduct,
} from '@/services/rackProductService'
import { useToastStore } from '@/store/useToastStore'
import { formatCurrency } from '@/utils/format'

const RACK_CATEGORY_OPTIONS: Array<{ label: string; value: RackCategory }> = [
  { label: 'Shirts', value: 'shirts' },
  { label: 'T-Shirts', value: 'tshirts' },
  { label: 'Jeans', value: 'jeans' },
]

const CATEGORY_LABELS: Record<RackCategory, string> = {
  shirts: 'Shirts',
  tshirts: 'T-Shirts',
  jeans: 'Jeans',
}

export function RackProductsPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)

  const [categoryFilter, setCategoryFilter] = useState<'all' | RackCategory>('all')
  const [deleteTarget, setDeleteTarget] = useState<RackProduct | null>(null)

  const { data: rackItems = [], isLoading } = useQuery({
    queryKey: ['rack-products-admin'],
    queryFn: () => rackProductService.listAdmin('all'),
  })

  const filteredItems = useMemo(() => {
    if (categoryFilter === 'all') return rackItems
    return rackItems.filter((item) => item.rackCategory === categoryFilter)
  }, [rackItems, categoryFilter])

  const deleteMutation = useMutation({
    mutationFn: (id: string) => rackProductService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rack-products-admin'] })
      setDeleteTarget(null)
      addToast({ variant: 'success', title: 'Rack product deleted' })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to delete rack product',
      })
    },
  })

  const columns: ColumnDef<RackProduct>[] = [
    {
      key: 'garment',
      header: 'Garment',
      render: (item) => (
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-900 p-1 dark:border-slate-700">
            <img
              src={item.rackImage}
              alt={item.title}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
              {item.title}
            </p>
            {item.linkedProductName && (
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                Linked: {item.linkedProductName}
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Rack Tab',
      render: (item) => (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          <Layers className="h-3 w-3" />
          {CATEGORY_LABELS[item.rackCategory]}
        </span>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      render: (item) => (
        <div className="text-xs tabular-nums">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {item.price > 0 ? formatCurrency(item.price) : '—'}
          </span>
          {item.originalPrice > item.price && (
            <span className="ml-1.5 text-slate-400 line-through">
              {formatCurrency(item.originalPrice)}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'order',
      header: 'Order',
      render: (item) => <span className="font-mono text-xs">{item.displayOrder}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (item) => <StatusBadge status={item.isActive ? 'active' : 'hidden'} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (item) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => navigate(`/products/rack-products/${item.id}/edit`)}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10 cursor-pointer"
            title="Edit rack item"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(item)}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 cursor-pointer"
            title="Delete rack item"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate('/products')}
          >
            Products
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              The Wardrobe Rack Products
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Manage hanging garments displayed in The Wardrobe Rack section on the website (Shirts, T-Shirts, Jeans).
            </p>
          </div>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => navigate('/products/rack-products/new')}
        >
          Add Rack Product
        </Button>
      </div>

      {/* Transparent Image Note */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-500/10 dark:text-amber-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <div>
          <span className="font-semibold">Note (Background-Removed Transparent Image Only): </span>
          Please upload only background-removed transparent <span className="font-mono font-semibold">.PNG</span> or{' '}
          <span className="font-mono font-semibold">.WEBP</span> garment images so products hang cleanly on The Wardrobe Rack without a box background.
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        {[
          { label: `All (${rackItems.length})`, value: 'all' as const },
          ...RACK_CATEGORY_OPTIONS.map((opt) => ({
            label: `${opt.label} (${rackItems.filter((i) => i.rackCategory === opt.value).length})`,
            value: opt.value,
          })),
        ].map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setCategoryFilter(tab.value)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              categoryFilter === tab.value
                ? 'brand-gradient border border-blue-300/25 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <Card>
        <DataTable
          data={filteredItems}
          columns={columns}
          keyExtractor={(r) => r.id}
          isLoading={isLoading}
          emptyTitle="No rack products yet"
          emptyDescription="Add transparent PNG/WEBP hanging garments for Shirts, T-Shirts, or Jeans."
        />
      </Card>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        isLoading={deleteMutation.isPending}
        title="Delete Rack Product"
        message={`Are you sure you want to remove "${deleteTarget?.title}" from The Wardrobe Rack?`}
        confirmLabel="Delete"
      />
    </div>
  )
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Edit3, Eye, FolderTree, Layers, Package, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Card,
  ConfirmModal,
  DataTable,
  FilterDropdown,
  Pagination,
  SearchInput,
  StatusBadge,
  type ColumnDef,
} from '@/components/common'
import { useDebounce } from '@/hooks/useDebounce'
import { productService, tryLiveUploadFallback } from '@/services/productService'
import { useToastStore } from '@/store/useToastStore'
import type { Product, ProductStatus } from '@/types'
import { formatCurrency } from '@/utils/format'

export function ProductsListPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 250)
  const [categoryId, setCategoryId] = useState('all')
  const [status, setStatus] = useState<ProductStatus | 'all'>('all')
  const [page, setPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null)
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => productService.listCategories(),
  })

  const { data, isLoading } = useQuery({
    queryKey: ['products', debouncedSearch, categoryId, status, page],
    queryFn: () =>
      productService.list({
        search: debouncedSearch,
        categoryId,
        status,
        page,
        pageSize: 6,
      }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      addToast({ variant: 'success', title: 'Product deleted' })
      setDeleteTarget(null)
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to delete product',
      })
    },
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: ProductStatus }) =>
      productService.updateStatus(id, nextStatus),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      addToast({ variant: 'success', title: 'Product status updated' })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to update status',
      })
    },
  })

  const bulkStatusMutation = useMutation({
    mutationFn: ({ ids, nextStatus }: { ids: string[]; nextStatus: ProductStatus }) =>
      productService.bulkUpdateStatus(ids, nextStatus),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      addToast({ variant: 'success', title: 'Bulk status updated' })
      setSelectedIds([])
    },
  })

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) => productService.bulkDelete(ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      addToast({ variant: 'success', title: 'Selected products deleted' })
      setSelectedIds([])
      setBulkDeleteOpen(false)
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to delete selected products',
      })
    },
  })

  const columns: ColumnDef<Product>[] = [
    {
      key: 'product',
      header: 'Product',
      render: (row) => (
        <div className="flex items-center gap-3">
          <img
            src={row.images[0] || 'https://via.placeholder.com/80'}
            alt={row.name}
            className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-800"
          />
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900 dark:text-slate-100">{row.name}</p>
            <p className="font-mono text-[11px] text-slate-400">{row.sku}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">{row.categoryName}</span>
      ),
    },
    {
      key: 'colors',
      header: 'Colors & Gallery',
      render: (row) => {
        const colors = row.colorVariants ?? []
        const totalImages =
          colors.length > 0
            ? colors.reduce((sum, c) => sum + c.images.length, 0)
            : row.images.length
        const variantCount = colors.length > 0 ? colors.length : row.variants.length
        return (
          <div className="space-y-1">
            {colors.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {colors.slice(0, 4).map((c) => (
                  <span
                    key={c.id}
                    title={`${c.colorName} (${c.colorCode})`}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-slate-300 dark:border-slate-600"
                      style={{ backgroundColor: c.colorCode }}
                    />
                    {c.colorName}
                  </span>
                ))}
                {colors.length > 4 && (
                  <span className="text-[10px] text-slate-400">+{colors.length - 4}</span>
                )}
              </div>
            ) : (
              <span className="text-xs text-slate-400">Single gallery</span>
            )}
            <p className="text-[11px] text-slate-400 tabular-nums">
              {variantCount} variant{variantCount === 1 ? '' : 's'} • {totalImages} image
              {totalImages === 1 ? '' : 's'}
            </p>
          </div>
        )
      },
    },
    {
      key: 'price',
      header: 'Price',
      align: 'right',
      render: (row) => (
        <span className="font-medium text-slate-900 tabular-nums dark:text-slate-100">
          {formatCurrency(row.price)}
        </span>
      ),
    },
    {
      key: 'stock',
      header: 'Stock',
      align: 'right',
      render: (row) => (
        <span
          className={
            row.stock <= row.lowStockThreshold
              ? 'font-semibold text-amber-600 tabular-nums dark:text-amber-400'
              : 'text-slate-600 tabular-nums dark:text-slate-300'
          }
        >
          {row.stock} units
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div
          className="flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            title={row.status !== 'active' ? 'Set Active' : 'Set Draft'}
            aria-label={row.status !== 'active' ? 'Set Active' : 'Set Draft'}
            onClick={() =>
              statusMutation.mutate({
                id: row.id,
                nextStatus: row.status !== 'active' ? 'active' : 'draft',
              })
            }
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-500/10 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="View Details"
            aria-label="View Details"
            onClick={() => navigate(`/products/${row.id}`)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Edit Product"
            aria-label="Edit Product"
            onClick={() => navigate(`/products/${row.id}/edit`)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10 cursor-pointer"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Delete Product"
            aria-label="Delete Product"
            onClick={() => setDeleteTarget(row)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white px-5 py-4 shadow-2xs dark:border-slate-800/90 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Products
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage catalog SKUs, variants, pricing, and availability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <Button
            variant="outline"
            leftIcon={<FolderTree className="h-4 w-4" />}
            onClick={() => navigate('/products/categories')}
          >
            Categories
          </Button>
          <Button
            variant="outline"
            leftIcon={<FolderTree className="h-4 w-4" />}
            onClick={() => navigate('/products/subcategories')}
          >
            Subcategories
          </Button>
          <Button
            variant="outline"
            leftIcon={<Layers className="h-4 w-4" />}
            onClick={() => navigate('/products/collections')}
          >
            Collections
          </Button>
          <Button
            variant="outline"
            leftIcon={<Layers className="h-4 w-4" />}
            onClick={() => navigate('/products/rack-products')}
          >
            Rack Products
          </Button>
          <Button
            variant="primary"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => navigate('/products/new')}
          >
            Add Product
          </Button>
        </div>
      </div>

      {/* Category Product Statistics */}
      {categories.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
          <button
            type="button"
            onClick={() => {
              setCategoryId('all')
              setPage(1)
            }}
            className={`group flex items-center gap-3 rounded-xl border p-3.5 text-left transition cursor-pointer ${
              categoryId === 'all'
                ? 'border-brand-500 bg-brand-50/70 ring-2 ring-brand-500/20 dark:border-brand-400 dark:bg-brand-500/10'
                : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
            }`}
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                categoryId === 'all'
                  ? 'bg-brand-600 text-white dark:bg-brand-500'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Package className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                All Categories
              </p>
              <p className="text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {categories.reduce((sum, c) => sum + (c.productCount || 0), 0)}
              </p>
            </div>
          </button>

          {categories.map((cat) => {
            const isSelected = categoryId === cat.id
            const count = cat.productCount ?? 0
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategoryId(isSelected ? 'all' : cat.id)
                  setPage(1)
                }}
                className={`group flex items-center gap-3 rounded-xl border p-3.5 text-left transition cursor-pointer ${
                  isSelected
                    ? 'border-brand-500 bg-brand-50/70 ring-2 ring-brand-500/20 dark:border-brand-400 dark:bg-brand-500/10'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                }`}
              >
                {cat.imageUrl ? (
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    onError={(e) => {
                      if (tryLiveUploadFallback(e.currentTarget)) return
                      e.currentTarget.style.display = 'none'
                      const fallback = e.currentTarget.nextElementSibling as HTMLElement | null
                      if (fallback) fallback.style.display = 'flex'
                    }}
                    className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                  />
                ) : null}
                <div
                  style={{ display: cat.imageUrl ? 'none' : 'flex' }}
                  className="h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                >
                  {cat.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                    {cat.name}
                  </p>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {count}
                    </span>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500">
                      {count === 1 ? 'product' : 'products'}
                    </span>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val)
              setPage(1)
            }}
            placeholder="Search by name, SKU, or category..."
            className="sm:w-72"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <FilterDropdown
              value={categoryId}
              onChange={(val) => {
                setCategoryId(val)
                setPage(1)
              }}
              options={[
                { label: 'All Categories', value: 'all' },
                ...categories.map((c) => ({ label: c.name, value: c.id })),
              ]}
            />
            <FilterDropdown
              value={status}
              onChange={(val) => {
                setStatus(val as ProductStatus | 'all')
                setPage(1)
              }}
              options={[
                { label: 'All Statuses', value: 'all' },
                { label: 'Active', value: 'active' },
                { label: 'Draft', value: 'draft' },
                { label: 'Out of Stock', value: 'out_of_stock' },
                { label: 'Archived', value: 'archived' },
              ]}
            />
          </div>
        </div>

        {/* Bulk action bar */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-100 bg-brand-50/70 px-5 py-2.5 text-xs dark:border-brand-900/40 dark:bg-brand-500/10">
            <span className="font-semibold text-brand-800 dark:text-brand-300">
              {selectedIds.length} product{selectedIds.length > 1 ? 's' : ''} selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  bulkStatusMutation.mutate({ ids: selectedIds, nextStatus: 'active' })
                }
              >
                Set Active
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  bulkStatusMutation.mutate({ ids: selectedIds, nextStatus: 'archived' })
                }
              >
                Archive
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => setBulkDeleteOpen(true)}
              >
                Delete Selected
              </Button>
            </div>
          </div>
        )}

        <DataTable
          data={data?.items ?? []}
          columns={columns}
          keyExtractor={(row) => row.id}
          isLoading={isLoading}
          selectable
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          onRowClick={(row) => navigate(`/products/${row.id}`)}
        />

        {data && (
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            pageSize={data.pageSize}
            onPageChange={setPage}
          />
        )}
      </Card>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        isLoading={deleteMutation.isPending}
        title="Delete product"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmLabel="Delete Product"
      />

      <ConfirmModal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={() => bulkDeleteMutation.mutate(selectedIds)}
        isLoading={bulkDeleteMutation.isPending}
        title="Delete selected products"
        message={`Delete ${selectedIds.length} selected products permanently?`}
        confirmLabel="Delete All"
      />
    </div>
  )
}

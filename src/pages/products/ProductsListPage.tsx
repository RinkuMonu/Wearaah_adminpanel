import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Edit3, Eye, FolderTree, MoreVertical, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Card,
  ConfirmModal,
  DataTable,
  DropdownMenu,
  FilterDropdown,
  Pagination,
  SearchInput,
  StatusBadge,
  type ColumnDef,
} from '@/components/common'
import { useDebounce } from '@/hooks/useDebounce'
import { productService } from '@/services/productService'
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
      addToast({ variant: 'success', title: 'Product deleted' })
      setDeleteTarget(null)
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
      addToast({ variant: 'success', title: 'Selected products deleted' })
      setSelectedIds([])
      setBulkDeleteOpen(false)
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
      header: '',
      align: 'right',
      render: (row) => (
        <DropdownMenu
          trigger={
            <button
              type="button"
              aria-label="Product actions"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 cursor-pointer"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          }
          items={[
            {
              label: 'View Details',
              icon: <Eye className="h-3.5 w-3.5" />,
              onClick: () => navigate(`/products/${row.id}`),
            },
            {
              label: 'Edit Product',
              icon: <Edit3 className="h-3.5 w-3.5" />,
              onClick: () => navigate(`/products/${row.id}/edit`),
            },
            {
              label: 'Delete',
              icon: <Trash2 className="h-3.5 w-3.5" />,
              danger: true,
              onClick: () => setDeleteTarget(row),
            },
          ]}
        />
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between  bg-orange-50 rounded-lg py-5 px-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-brand-700 dark:text-slate-100">
            Products
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage catalog SKUs, variants, pricing, and availability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            leftIcon={<FolderTree className="h-4 w-4" />}
            onClick={() => navigate('/products/categories')}
          >
            Categories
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

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowDownUp,
  Boxes,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Eye,
  FolderTree,
  History,
  IndianRupee,
  Package,
  PackageX,
  SlidersHorizontal,
} from 'lucide-react'
import { Fragment, useMemo, useState } from 'react'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FilterDropdown,
  InputField,
  Modal,
  Pagination,
  SearchInput,
  Skeleton,
  StatusBadge,
} from '@/components/common'
import { useDebounce } from '@/hooks/useDebounce'
import {
  getProductAvailableStock,
  getProductColoursLabel,
  getProductReservedStock,
  getProductSizesLabel,
  getProductStockValue,
  getProductTotalStock,
  getStockHealth,
  getVariantColour,
  getVariantSize,
  MOVEMENT_META,
  type StockHealth,
} from '@/pages/inventory/inventoryUtils'
import { ProductStockModal } from '@/pages/inventory/ProductStockModal'
import { StockUpdateModal, type StockUpdateTarget } from '@/pages/inventory/StockUpdateModal'
import { inventoryService } from '@/services/operationsService'
import { productService } from '@/services/productService'
import { useToastStore } from '@/store/useToastStore'
import type { Product, ProductVariant, StockMovementType } from '@/types'
import { cn, formatCurrency, formatDateTime } from '@/utils/format'

type InventoryTab = 'all' | 'low_stock' | 'out_of_stock' | 'movement' | 'categories'
type SortOption = 'updated_desc' | 'name_asc' | 'stock_asc' | 'stock_desc'
type DateRangeFilter = 'all' | '7d' | '30d'

interface VariantEntry {
  key: string
  product: Product
  variant?: ProductVariant
  size: string
  colour: string
  sku: string
  available: number
  reserved: number
  total: number
  threshold: number
}

function OverviewCard({
  title,
  value,
  description,
  icon,
  iconClass,
}: {
  title: string
  value: string
  description: string
  icon: React.ReactNode
  iconClass: string
}) {
  return (
    <Card className="p-5 transition-all duration-150 hover:border-slate-300/90 dark:hover:border-slate-700">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-50">
            {value}
          </p>
          <p className="truncate text-[11px] text-slate-400 dark:text-slate-500">{description}</p>
        </div>
        <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', iconClass)}>
          {icon}
        </div>
      </div>
    </Card>
  )
}

export function InventoryPage() {
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)

  const [activeTab, setActiveTab] = useState<InventoryTab>('all')
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 200)
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | StockHealth>('all')
  const [sizeFilter, setSizeFilter] = useState('all')
  const [colourFilter, setColourFilter] = useState('all')
  const [sortBy, setSortBy] = useState<SortOption>('updated_desc')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(6)
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})

  // Stock Movement filters
  const [movementDate, setMovementDate] = useState<DateRangeFilter>('all')
  const [movementProduct, setMovementProduct] = useState('all')
  const [movementType, setMovementType] = useState<'all' | StockMovementType>('all')
  const [referenceNow] = useState(() => Date.now())

  // Modals
  const [detailProductId, setDetailProductId] = useState<string | null>(null)
  const [updateTarget, setUpdateTarget] = useState<StockUpdateTarget | null>(null)
  const [thresholdTarget, setThresholdTarget] = useState<Product | null>(null)
  const [thresholdValue, setThresholdValue] = useState('10')

  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ['inventory-products'],
    queryFn: () => productService.list({ pageSize: 200 }),
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['inventory-categories'],
    queryFn: () => productService.listCategories(),
  })

  const { data: logs = [], isLoading: logsLoading } = useQuery({
    queryKey: ['inventory-logs'],
    queryFn: () => inventoryService.listLogs(),
  })

  const thresholdMutation = useMutation({
    mutationFn: () =>
      inventoryService.updateThreshold(
        thresholdTarget?.id ?? '',
        Math.max(0, Number(thresholdValue) || 0),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-products'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      addToast({ variant: 'success', title: 'Low-stock threshold updated' })
      setThresholdTarget(null)
    },
  })

  const products = useMemo(() => productsData?.items ?? [], [productsData])

  const detailProduct = useMemo(
    () => products.find((p) => p.id === detailProductId) ?? null,
    [products, detailProductId],
  )

  // Flatten variants (or product if no variants) for Low Stock & Out of Stock views
  const variantEntries = useMemo<VariantEntry[]>(() => {
    const entries: VariantEntry[] = []
    for (const product of products) {
      if (product.variants.length > 0) {
        for (const variant of product.variants) {
          const available = variant.stock
          const reserved = variant.reservedStock ?? 0
          entries.push({
            key: `${product.id}-${variant.id}`,
            product,
            variant,
            size: getVariantSize(variant),
            colour: getVariantColour(variant),
            sku: variant.sku,
            available,
            reserved,
            total: available + reserved,
            threshold: product.lowStockThreshold,
          })
        }
      } else {
        const available = product.stock
        const reserved = product.reservedStock ?? 0
        entries.push({
          key: product.id,
          product,
          size: 'One Size',
          colour: '—',
          sku: product.sku,
          available,
          reserved,
          total: available + reserved,
          threshold: product.lowStockThreshold,
        })
      }
    }
    return entries
  }, [products])

  const lowStockEntries = useMemo(
    () => variantEntries.filter((e) => e.available > 0 && e.available <= e.threshold),
    [variantEntries],
  )

  const outOfStockEntries = useMemo(
    () => variantEntries.filter((e) => e.available === 0),
    [variantEntries],
  )

  // Summary metrics
  const overview = useMemo(() => {
    const totalProducts = products.length
    const totalAvailable = products.reduce((sum, p) => sum + getProductAvailableStock(p), 0)
    const totalReserved = products.reduce((sum, p) => sum + getProductReservedStock(p), 0)
    const totalUnits = totalAvailable + totalReserved
    const inStockProducts = products.filter(
      (p) => getProductAvailableStock(p) > p.lowStockThreshold,
    ).length
    const lowStockProducts = products.filter((p) => {
      const avail = getProductAvailableStock(p)
      return avail > 0 && avail <= p.lowStockThreshold
    }).length
    const outOfStockProducts = products.filter((p) => getProductAvailableStock(p) === 0).length
    const stockValue = products.reduce((sum, p) => sum + getProductStockValue(p), 0)

    return {
      totalProducts,
      totalAvailable,
      totalReserved,
      totalUnits,
      inStockProducts,
      lowStockProducts,
      outOfStockProducts,
      stockValue,
    }
  }, [products])

  // Dynamic size & colour filter options from existing variants
  const sizeOptions = useMemo(() => {
    const set = new Set<string>()
    for (const p of products) {
      if (p.variants.length === 0) set.add('One Size')
      for (const v of p.variants) set.add(getVariantSize(v))
    }
    return [
      { label: 'All Sizes', value: 'all' },
      ...Array.from(set).map((s) => ({ label: s, value: s })),
    ]
  }, [products])

  const colourOptions = useMemo(() => {
    const set = new Set<string>()
    for (const p of products) {
      for (const v of p.variants) {
        const c = getVariantColour(v)
        if (c !== '—') set.add(c)
      }
    }
    return [
      { label: 'All Colours', value: 'all' },
      ...Array.from(set).map((c) => ({ label: c, value: c })),
    ]
  }, [products])

  const categoryOptions = useMemo(
    () => [
      { label: 'All Categories', value: 'all' },
      ...categories.map((c) => ({ label: c.name, value: c.id })),
    ],
    [categories],
  )

  // Filtered & sorted products for All Inventory
  const filteredProducts = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    const filtered = products.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.variants.some((v) => v.sku.toLowerCase().includes(q))

      const matchesCategory = categoryFilter === 'all' || p.categoryId === categoryFilter

      const avail = getProductAvailableStock(p)
      const health = getStockHealth(avail, p.lowStockThreshold)
      const matchesStatus = statusFilter === 'all' || health === statusFilter

      const matchesSize =
        sizeFilter === 'all' ||
        (p.variants.length === 0
          ? sizeFilter === 'One Size'
          : p.variants.some((v) => getVariantSize(v) === sizeFilter))

      const matchesColour =
        colourFilter === 'all' ||
        p.variants.some((v) => getVariantColour(v) === colourFilter)

      return matchesSearch && matchesCategory && matchesStatus && matchesSize && matchesColour
    })

    return filtered.slice().sort((a, b) => {
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name)
      if (sortBy === 'stock_asc')
        return getProductAvailableStock(a) - getProductAvailableStock(b)
      if (sortBy === 'stock_desc')
        return getProductAvailableStock(b) - getProductAvailableStock(a)
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    })
  }, [products, debouncedSearch, categoryFilter, statusFilter, sizeFilter, colourFilter, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredProducts.slice(start, start + pageSize)
  }, [filteredProducts, safePage, pageSize])

  const hasActiveFilters =
    Boolean(search.trim()) ||
    categoryFilter !== 'all' ||
    statusFilter !== 'all' ||
    sizeFilter !== 'all' ||
    colourFilter !== 'all'

  const resetFilters = () => {
    setSearch('')
    setCategoryFilter('all')
    setStatusFilter('all')
    setSizeFilter('all')
    setColourFilter('all')
    setPage(1)
  }

  // Filtered Stock Movements
  const filteredLogs = useMemo(() => {
    const dayMs = 86_400_000
    const cutoff =
      movementDate === '7d'
        ? referenceNow - 7 * dayMs
        : movementDate === '30d'
          ? referenceNow - 30 * dayMs
          : null

    return logs.filter((log) => {
      const matchesProduct = movementProduct === 'all' || log.productId === movementProduct
      const resolvedType: StockMovementType =
        log.movementType ?? (log.change >= 0 ? 'stock_added' : 'stock_removed')
      const matchesType = movementType === 'all' || resolvedType === movementType
      const matchesDate = cutoff === null || new Date(log.createdAt).getTime() >= cutoff
      return matchesProduct && matchesType && matchesDate
    })
  }, [logs, movementDate, movementProduct, movementType, referenceNow])

  // Category-wise summary using existing product categories
  const categorySummaries = useMemo(() => {
    return categories.map((cat) => {
      const catProducts = products.filter((p) => p.categoryId === cat.id)
      const totalStockUnits = catProducts.reduce((sum, p) => sum + getProductTotalStock(p), 0)
      const lowStockCount = catProducts.filter((p) => {
        const avail = getProductAvailableStock(p)
        return avail > 0 && avail <= p.lowStockThreshold
      }).length
      const outOfStockCount = catProducts.filter(
        (p) => getProductAvailableStock(p) === 0,
      ).length
      return {
        id: cat.id,
        name: cat.name,
        productCount: catProducts.length,
        totalStockUnits,
        lowStockCount,
        outOfStockCount,
      }
    })
  }, [categories, products])

  const toggleExpanded = (productId: string) => {
    setExpandedIds((prev) => ({ ...prev, [productId]: !prev[productId] }))
  }

  const tabs: Array<{ id: InventoryTab; label: string; count?: number; icon: typeof Boxes }> = [
    { id: 'all', label: 'All Inventory', icon: Boxes },
    { id: 'low_stock', label: 'Low Stock', count: lowStockEntries.length, icon: AlertTriangle },
    { id: 'out_of_stock', label: 'Out of Stock', count: outOfStockEntries.length, icon: PackageX },
    { id: 'movement', label: 'Stock Movement', icon: History },
    { id: 'categories', label: 'Categories', icon: FolderTree },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Inventory Management
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Monitor variant-level stock across sizes and colours, manage reorder thresholds, and track movements.
        </p>
      </div>

      {/* 1. Inventory Dashboard Overview (6 Summary Cards) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <OverviewCard
          title="Total Products"
          value={String(overview.totalProducts)}
          description="Distinct products in catalog"
          icon={<Package className="h-5 w-5" />}
          iconClass="bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300"
        />
        <OverviewCard
          title="Total Stock Units"
          value={String(overview.totalUnits)}
          description={`${overview.totalAvailable} available • ${overview.totalReserved} reserved`}
          icon={<Boxes className="h-5 w-5" />}
          iconClass="bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400"
        />
        <OverviewCard
          title="In Stock"
          value={String(overview.inStockProducts)}
          description="Products above reorder threshold"
          icon={<CheckCircle2 className="h-5 w-5" />}
          iconClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
        />
        <OverviewCard
          title="Low Stock"
          value={String(overview.lowStockProducts)}
          description={`${lowStockEntries.length} variants need restock`}
          icon={<AlertTriangle className="h-5 w-5" />}
          iconClass="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
        />
        <OverviewCard
          title="Out of Stock"
          value={String(overview.outOfStockProducts)}
          description={`${outOfStockEntries.length} variants at zero units`}
          icon={<PackageX className="h-5 w-5" />}
          iconClass="bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"
        />
        <OverviewCard
          title="Stock Value"
          value={formatCurrency(overview.stockValue)}
          description="Selling price × available units"
          icon={<IndianRupee className="h-5 w-5" />}
          iconClass="bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300"
        />
      </div>

      {/* 2. Inventory Navigation / Tabs */}
      <div className="flex gap-1.5 overflow-x-auto rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-2xs dark:border-slate-800/90 dark:bg-slate-900">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer',
                isActive
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100',
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* TAB 1: ALL INVENTORY */}
      {activeTab === 'all' && (
        <Card>
          <div className="space-y-3 border-b border-slate-100 p-4 dark:border-slate-800">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <SearchInput
                value={search}
                onChange={(val) => {
                  setSearch(val)
                  setPage(1)
                }}
                placeholder="Search by product name or SKU..."
                className="lg:max-w-xs"
              />
              <div className="flex flex-wrap items-center gap-2">
                <FilterDropdown
                  value={categoryFilter}
                  onChange={(val) => {
                    setCategoryFilter(val)
                    setPage(1)
                  }}
                  options={categoryOptions}
                />
                <FilterDropdown
                  value={statusFilter}
                  onChange={(val) => {
                    setStatusFilter(val as 'all' | StockHealth)
                    setPage(1)
                  }}
                  options={[
                    { label: 'All Statuses', value: 'all' },
                    { label: 'In Stock', value: 'in_stock' },
                    { label: 'Low Stock', value: 'low_stock' },
                    { label: 'Out of Stock', value: 'out_of_stock' },
                  ]}
                />
                <FilterDropdown
                  value={sizeFilter}
                  onChange={(val) => {
                    setSizeFilter(val)
                    setPage(1)
                  }}
                  options={sizeOptions}
                />
                <FilterDropdown
                  value={colourFilter}
                  onChange={(val) => {
                    setColourFilter(val)
                    setPage(1)
                  }}
                  options={colourOptions}
                />
                <FilterDropdown
                  label="Sort"
                  value={sortBy}
                  onChange={(val) => setSortBy(val as SortOption)}
                  options={[
                    { label: 'Recently Updated', value: 'updated_desc' },
                    { label: 'Product Name (A–Z)', value: 'name_asc' },
                    { label: 'Stock: Low to High', value: 'stock_asc' },
                    { label: 'Stock: High to Low', value: 'stock_desc' },
                  ]}
                />
                {hasActiveFilters && (
                  <Button variant="ghost" size="sm" onClick={resetFilters}>
                    Clear
                  </Button>
                )}
              </div>
            </div>
          </div>

          {productsLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <EmptyState
              icon={<Boxes className="h-6 w-6" />}
              title="No matching inventory found"
              description="Try adjusting your search query, category, size, colour, or stock status filter."
              action={
                hasActiveFilters ? (
                  <Button variant="outline" size="sm" onClick={resetFilters}>
                    Reset Filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                      <th className="w-8 px-3 py-3" aria-label="Expand" />
                      <th className="px-3 py-3">Product</th>
                      <th className="px-3 py-3">SKU</th>
                      <th className="px-3 py-3">Category</th>
                      <th className="px-3 py-3">Size</th>
                      <th className="px-3 py-3">Colour</th>
                      <th className="px-3 py-3 text-right">Available</th>
                      <th className="px-3 py-3 text-right">Reserved</th>
                      <th className="px-3 py-3 text-right">Total</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {paginatedProducts.map((product) => {
                      const available = getProductAvailableStock(product)
                      const reserved = getProductReservedStock(product)
                      const total = getProductTotalStock(product)
                      const health = getStockHealth(available, product.lowStockThreshold)
                      const hasVariants = product.variants.length > 0
                      const isExpanded = Boolean(expandedIds[product.id])

                      return (
                        <Fragment key={product.id}>
                          <tr
                            onClick={() => setDetailProductId(product.id)}
                            className="cursor-pointer transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                          >
                            <td
                              className="px-3 py-3.5"
                              onClick={(e) => {
                                e.stopPropagation()
                                if (hasVariants) toggleExpanded(product.id)
                              }}
                            >
                              {hasVariants && (
                                <button
                                  type="button"
                                  aria-label={isExpanded ? 'Collapse variants' : 'Expand variants'}
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 cursor-pointer"
                                >
                                  {isExpanded ? (
                                    <ChevronDown className="h-3.5 w-3.5" />
                                  ) : (
                                    <ChevronRight className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              )}
                            </td>
                            <td className="px-3 py-3.5">
                              <div className="flex items-center gap-3">
                                <img
                                  src={product.images[0]}
                                  alt={product.name}
                                  className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-800"
                                />
                                <div className="min-w-0">
                                  <p className="max-w-[180px] truncate font-semibold text-slate-900 dark:text-slate-100">
                                    {product.name}
                                  </p>
                                  {hasVariants && (
                                    <p className="text-[11px] text-slate-400">
                                      {product.variants.length} variants
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-3.5 font-mono text-[11px] text-slate-500">
                              {product.sku}
                            </td>
                            <td className="px-3 py-3.5 text-slate-600 dark:text-slate-300">
                              {product.categoryName}
                            </td>
                            <td className="px-3 py-3.5 text-slate-600 dark:text-slate-300">
                              {getProductSizesLabel(product)}
                            </td>
                            <td className="px-3 py-3.5 text-slate-600 dark:text-slate-300">
                              {getProductColoursLabel(product)}
                            </td>
                            <td className="px-3 py-3.5 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                              {available}
                            </td>
                            <td className="px-3 py-3.5 text-right tabular-nums text-slate-500">
                              {reserved}
                            </td>
                            <td className="px-3 py-3.5 text-right font-medium tabular-nums text-slate-700 dark:text-slate-300">
                              {total}
                            </td>
                            <td className="px-3 py-3.5">
                              {health === 'out_of_stock' ? (
                                <StatusBadge status="out_of_stock" label="Out of Stock" />
                              ) : health === 'low_stock' ? (
                                <StatusBadge status="pending" label="Low Stock" />
                              ) : (
                                <StatusBadge status="active" label="In Stock" />
                              )}
                            </td>
                            <td
                              className="px-4 py-3.5 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center gap-1.5">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  leftIcon={<Eye className="h-3.5 w-3.5" />}
                                  onClick={() => setDetailProductId(product.id)}
                                >
                                  Details
                                </Button>
                                {!hasVariants && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    leftIcon={<ArrowDownUp className="h-3.5 w-3.5" />}
                                    onClick={() =>
                                      setUpdateTarget({
                                        product,
                                        defaultMode: available === 0 ? 'add' : 'set',
                                      })
                                    }
                                  >
                                    Update
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>

                          {/* Expanded Variant Rows */}
                          {isExpanded &&
                            product.variants.map((variant) => {
                              const vAvail = variant.stock
                              const vRes = variant.reservedStock ?? 0
                              const vTot = vAvail + vRes
                              const vHealth = getStockHealth(vAvail, product.lowStockThreshold)
                              return (
                                <tr
                                  key={variant.id}
                                  className="bg-slate-50/60 dark:bg-slate-950/40"
                                >
                                  <td />
                                  <td className="px-3 py-2.5 pl-8 text-[11px] font-medium text-slate-500">
                                    ↳ Variant
                                  </td>
                                  <td className="px-3 py-2.5 font-mono text-[11px] text-slate-500">
                                    {variant.sku}
                                  </td>
                                  <td className="px-3 py-2.5 text-slate-400">—</td>
                                  <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                                    {getVariantSize(variant)}
                                  </td>
                                  <td className="px-3 py-2.5 text-slate-700 dark:text-slate-300">
                                    {getVariantColour(variant)}
                                  </td>
                                  <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                                    {vAvail}
                                  </td>
                                  <td className="px-3 py-2.5 text-right tabular-nums text-slate-500">
                                    {vRes}
                                  </td>
                                  <td className="px-3 py-2.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                                    {vTot}
                                  </td>
                                  <td className="px-3 py-2.5">
                                    {vHealth === 'out_of_stock' ? (
                                      <StatusBadge status="out_of_stock" label="Out of Stock" />
                                    ) : vHealth === 'low_stock' ? (
                                      <StatusBadge status="pending" label="Low Stock" />
                                    ) : (
                                      <StatusBadge status="active" label="In Stock" />
                                    )}
                                  </td>
                                  <td className="px-4 py-2.5 text-right">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      leftIcon={<ArrowDownUp className="h-3 w-3" />}
                                      onClick={() =>
                                        setUpdateTarget({
                                          product,
                                          variant,
                                          defaultMode: vAvail === 0 ? 'add' : 'set',
                                        })
                                      }
                                    >
                                      Update Stock
                                    </Button>
                                  </td>
                                </tr>
                              )
                            })}
                        </Fragment>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col gap-2 border-t border-slate-100 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2 px-5 pt-3 sm:py-0">
                  <FilterDropdown
                    label="Rows"
                    value={String(pageSize)}
                    onChange={(val) => {
                      setPageSize(Number(val))
                      setPage(1)
                    }}
                    options={[
                      { label: '6 / page', value: '6' },
                      { label: '10 / page', value: '10' },
                      { label: '20 / page', value: '20' },
                    ]}
                  />
                </div>
                <div className="flex-1 [&>div]:border-t-0">
                  <Pagination
                    page={safePage}
                    totalPages={totalPages}
                    total={filteredProducts.length}
                    pageSize={pageSize}
                    onPageChange={setPage}
                  />
                </div>
              </div>
            </>
          )}
        </Card>
      )}

      {/* TAB 2: LOW STOCK */}
      {activeTab === 'low_stock' && (
        <div className="space-y-4">
          {lowStockEntries.length > 0 && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="font-semibold">
                  {lowStockEntries.length} item{lowStockEntries.length === 1 ? '' : 's'} below low-stock threshold
                </p>
                <p className="mt-0.5 text-amber-800/80 dark:text-amber-300/80">
                  Restock these sizes/colours soon or adjust their reorder thresholds.
                </p>
              </div>
            </div>
          )}

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Low Stock Management</CardTitle>
                <CardDescription>
                  Variants with available stock above 0 and at or below the configured threshold
                </CardDescription>
              </div>
            </CardHeader>

            {lowStockEntries.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-6 w-6" />}
                title="No low-stock items"
                description="All active variants are currently above their reorder thresholds."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                      <th className="px-4 py-3">Product</th>
                      <th className="px-3 py-3">Size</th>
                      <th className="px-3 py-3">Colour</th>
                      <th className="px-3 py-3 text-right">Available Qty</th>
                      <th className="px-3 py-3 text-right">Low-Stock Threshold</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {lowStockEntries.map((entry) => (
                      <tr key={entry.key} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={entry.product.images[0]}
                              alt={entry.product.name}
                              className="h-9 w-9 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                            />
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-slate-100">
                                {entry.product.name}
                              </p>
                              <p className="font-mono text-[11px] text-slate-400">{entry.sku}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 font-medium">{entry.size}</td>
                        <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                          {entry.colour}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-700 tabular-nums ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300">
                            {entry.available} left
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums text-slate-600 dark:text-slate-300">
                          {entry.threshold}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" />}
                              onClick={() => {
                                setThresholdTarget(entry.product)
                                setThresholdValue(String(entry.product.lowStockThreshold))
                              }}
                            >
                              Threshold
                            </Button>
                            <Button
                              variant="primary"
                              size="sm"
                              leftIcon={<ArrowDownUp className="h-3.5 w-3.5" />}
                              onClick={() =>
                                setUpdateTarget({
                                  product: entry.product,
                                  variant: entry.variant,
                                  defaultMode: 'add',
                                })
                              }
                            >
                              Update Stock
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 3: OUT OF STOCK */}
      {activeTab === 'out_of_stock' && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Out of Stock Items</CardTitle>
              <CardDescription>
                Products and variants with zero available units requiring immediate restock
              </CardDescription>
            </div>
          </CardHeader>

          {outOfStockEntries.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-6 w-6" />}
              title="No out-of-stock items"
              description="Every product and variant currently has available stock."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                    <th className="px-4 py-3">Product</th>
                    <th className="px-3 py-3">SKU</th>
                    <th className="px-3 py-3">Size</th>
                    <th className="px-3 py-3">Colour</th>
                    <th className="px-3 py-3">Last Stock Update</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {outOfStockEntries.map((entry) => (
                    <tr key={entry.key} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={entry.product.images[0]}
                            alt={entry.product.name}
                            className="h-9 w-9 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                          />
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                              {entry.product.name}
                            </p>
                            <StatusBadge status="out_of_stock" label="Out of Stock" className="mt-1" />
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 font-mono text-[11px] text-slate-500">{entry.sku}</td>
                      <td className="px-3 py-3 font-medium">{entry.size}</td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                        {entry.colour}
                      </td>
                      <td className="px-3 py-3 text-slate-500">
                        {formatDateTime(entry.product.updatedAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="primary"
                          size="sm"
                          leftIcon={<ArrowDownUp className="h-3.5 w-3.5" />}
                          onClick={() =>
                            setUpdateTarget({
                              product: entry.product,
                              variant: entry.variant,
                              defaultMode: 'add',
                            })
                          }
                        >
                          Restock
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* TAB 4: STOCK MOVEMENT */}
      {activeTab === 'movement' && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Stock Movement History</CardTitle>
              <CardDescription>
                Audit trail of stock additions, removals, order reservations, and manual adjustments
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <FilterDropdown
                value={movementDate}
                onChange={(val) => setMovementDate(val as DateRangeFilter)}
                options={[
                  { label: 'All Time', value: 'all' },
                  { label: 'Last 7 Days', value: '7d' },
                  { label: 'Last 30 Days', value: '30d' },
                ]}
              />
              <FilterDropdown
                value={movementProduct}
                onChange={setMovementProduct}
                options={[
                  { label: 'All Products', value: 'all' },
                  ...products.map((p) => ({ label: p.name, value: p.id })),
                ]}
              />
              <FilterDropdown
                value={movementType}
                onChange={(val) => setMovementType(val as 'all' | StockMovementType)}
                options={[
                  { label: 'All Movement Types', value: 'all' },
                  { label: 'Stock Added', value: 'stock_added' },
                  { label: 'Stock Removed', value: 'stock_removed' },
                  { label: 'Manual Adjustment', value: 'manual_adjustment' },
                  { label: 'Order Reserved', value: 'order_reserved' },
                  { label: 'Order Cancelled / Stock Released', value: 'order_released' },
                  { label: 'Order Returned / Stock Restored', value: 'order_returned' },
                ]}
              />
            </div>
          </CardHeader>

          {logsLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full rounded-lg" />
              ))}
            </div>
          ) : filteredLogs.length === 0 ? (
            <EmptyState
              icon={<History className="h-6 w-6" />}
              title="No stock movements found"
              description="No movement records match the selected date, product, or movement type."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                    <th className="px-4 py-3">Date &amp; Time</th>
                    <th className="px-3 py-3">Product</th>
                    <th className="px-3 py-3">SKU</th>
                    <th className="px-3 py-3">Variant</th>
                    <th className="px-3 py-3 text-right">Previous</th>
                    <th className="px-3 py-3 text-right">Change</th>
                    <th className="px-3 py-3 text-right">Updated</th>
                    <th className="px-3 py-3">Movement / Reason</th>
                    <th className="px-4 py-3">Updated By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredLogs.map((log) => {
                    const resolvedType: StockMovementType =
                      log.movementType ?? (log.change >= 0 ? 'stock_added' : 'stock_removed')
                    const meta = MOVEMENT_META[resolvedType]
                    return (
                      <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                          {formatDateTime(log.createdAt)}
                        </td>
                        <td className="px-3 py-3 font-medium text-slate-900 dark:text-slate-100">
                          {log.productName}
                        </td>
                        <td className="px-3 py-3 font-mono text-[11px] text-slate-500">{log.sku}</td>
                        <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                          {log.variantLabel ?? 'Default'}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums text-slate-500">
                          {log.previousStock}
                        </td>
                        <td
                          className={cn(
                            'px-3 py-3 text-right font-mono font-semibold tabular-nums',
                            log.change >= 0 ? 'text-emerald-600' : 'text-rose-600',
                          )}
                        >
                          {log.change >= 0 ? `+${log.change}` : log.change}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {log.newStock}
                        </td>
                        <td className="px-3 py-3">
                          <div className="space-y-1">
                            <StatusBadge status={resolvedType} tone={meta.tone} label={meta.label} />
                            {log.note && (
                              <p className="max-w-[210px] truncate text-[11px] text-slate-400">
                                {log.note}
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {log.performedBy}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* TAB 5: CATEGORIES */}
      {activeTab === 'categories' && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Category-Wise Inventory</CardTitle>
              <CardDescription>
                Stock summary grouped by existing product categories
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                    <th className="px-5 py-3">Category Name</th>
                    <th className="px-4 py-3 text-right">Number of Products</th>
                    <th className="px-4 py-3 text-right">Total Stock Units</th>
                    <th className="px-4 py-3 text-right">Low-Stock Products</th>
                    <th className="px-5 py-3 text-right">Out-of-Stock Products</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {categorySummaries.map((cat) => (
                    <tr
                      key={cat.id}
                      onClick={() => {
                        setCategoryFilter(cat.id)
                        setActiveTab('all')
                        setPage(1)
                      }}
                      className="cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-slate-100">
                        {cat.name}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums text-slate-700 dark:text-slate-300">
                        {cat.productCount}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {cat.totalStockUnits}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        {cat.lowStockCount > 0 ? (
                          <span className="font-semibold text-amber-600">{cat.lowStockCount}</span>
                        ) : (
                          <span className="text-slate-400">0</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums">
                        {cat.outOfStockCount > 0 ? (
                          <span className="font-semibold text-rose-600">{cat.outOfStockCount}</span>
                        ) : (
                          <span className="text-slate-400">0</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Product Stock Details Modal */}
      <ProductStockModal
        product={detailProduct}
        onClose={() => setDetailProductId(null)}
        onUpdateStock={(target) => setUpdateTarget(target)}
      />

      {/* Stock Update Modal */}
      <StockUpdateModal
        key={updateTarget ? `${updateTarget.product.id}-${updateTarget.variant?.id ?? 'base'}-${updateTarget.defaultMode ?? 'add'}` : 'closed'}
        target={updateTarget}
        onClose={() => setUpdateTarget(null)}
      />

      {/* Configure Low-Stock Threshold Modal */}
      <Modal
        open={Boolean(thresholdTarget)}
        onClose={() => setThresholdTarget(null)}
        title="Configure Low-Stock Threshold"
        description={thresholdTarget?.name}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setThresholdTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={thresholdMutation.isPending}
              onClick={() => thresholdMutation.mutate()}
            >
              Save Threshold
            </Button>
          </>
        }
      >
        <InputField
          label="Low-Stock Threshold (Units)"
          type="number"
          min={0}
          step={1}
          value={thresholdValue}
          onChange={(e) => setThresholdValue(e.target.value)}
          hint="Variants at or below this quantity will be flagged as Low Stock."
        />
      </Modal>
    </div>
  )
}

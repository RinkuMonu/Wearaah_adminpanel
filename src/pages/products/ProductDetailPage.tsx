import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Edit3, Package, Star } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
  StatusBadge,
} from '@/components/common'
import { productService } from '@/services/productService'
import { formatCurrency, formatDate } from '@/utils/format'

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', id],
    queryFn: () => productService.getById(id ?? ''),
    enabled: Boolean(id),
  })

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    )
  }

  if (!product) {
    return (
      <Card>
        <EmptyState
          title="Product not found"
          description="The requested product could not be located."
          action={<Button onClick={() => navigate('/products')}>Back to Products</Button>}
        />
      </Card>
    )
  }

  const margin = product.price > 0 ? ((product.price - product.costPerItem) / product.price) * 100 : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate('/products')}
          >
            Back
          </Button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                {product.name}
              </h1>
              <StatusBadge status={product.status} />
            </div>
            <p className="font-mono text-xs text-slate-400">
              {product.sku} • {product.categoryName}
            </p>
          </div>
        </div>

        <Button
          variant="primary"
          leftIcon={<Edit3 className="h-4 w-4" />}
          onClick={() => navigate(`/products/${product.id}/edit`)}
        >
          Edit Product
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Product Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {product.images.map((img, i) => (
                <img
                  key={i}
                  src={img}
                  alt={product.name}
                  className="aspect-square w-full rounded-xl border border-slate-200 object-cover dark:border-slate-800"
                />
              ))}
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Description
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {product.description}
              </p>
            </div>

            {product.variants.length > 0 && (
              <div>
                <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Variants ({product.variants.length})
                </h4>
                <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                      <tr>
                        <th className="px-4 py-2.5">Variant</th>
                        <th className="px-4 py-2.5">SKU</th>
                        <th className="px-4 py-2.5 text-right">Price</th>
                        <th className="px-4 py-2.5 text-right">Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {product.variants.map((v) => (
                        <tr key={v.id}>
                          <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                            {v.name}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-slate-500">{v.sku}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums">
                            {formatCurrency(v.price)}
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums">{v.stock}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Economics &amp; Stock</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Selling Price</span>
                <span className="font-semibold tabular-nums">{formatCurrency(product.price)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Cost per Item</span>
                <span className="tabular-nums">{formatCurrency(product.costPerItem)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Gross Margin</span>
                <span className="font-semibold text-emerald-600 tabular-nums">
                  {margin.toFixed(1)}%
                </span>
              </div>
              <div className="my-2 border-t border-slate-100 dark:border-slate-800" />
              <div className="flex justify-between">
                <span className="text-slate-500">Available Stock</span>
                <span className="font-semibold tabular-nums">{product.stock} units</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Sold</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Package className="h-3.5 w-3.5 text-slate-400" />
                  {product.salesCount}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Rating</span>
                <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {product.rating}
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>Last Updated</span>
                <span>{formatDate(product.updatedAt)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

import { Card } from '@/components/common'

const combos = [
  {
    id: 'tshirt-jeans',
    name: 'T-shirt + Jeans',
    products: ['T-shirt', 'Jeans'],
    image:
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'shirt-pants',
    name: 'Shirt + Pants',
    products: ['Shirt', 'Pants'],
    image:
      'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80',
  },
]

export function CombosPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Product Combos
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Browse ready-to-wear outfit pairings for your storefront.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {combos.map((combo) => (
          <Card key={combo.id} className="overflow-hidden">
            <div className="relative aspect-[4/5] overflow-hidden bg-slate-100 dark:bg-slate-800">
              <img
                src={combo.image}
                alt={combo.name}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
              />
              <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-sm dark:bg-slate-900/90 dark:text-slate-100">
                Outfit combo
              </span>
            </div>
            <div className="space-y-3 p-4">
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-slate-100">{combo.name}</h2>
                <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                  {combo.id}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {combo.products.map((product) => (
                  <span
                    key={product}
                    className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {product}
                  </span>
                ))}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}

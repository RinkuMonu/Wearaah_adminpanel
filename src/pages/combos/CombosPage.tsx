import { Card } from '@/components/common'

const combos = [
  { id: 'tshirt-jeans', products: 'T-shirt + Jeans' },
  { id: 'shirt-pants', products: 'Shirt + Pants' },
]

export function CombosPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Product Combos
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Browse outfit pairings available for your storefront.
        </p>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                <th scope="col" className="px-4 py-3 font-semibold">
                  Combo
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Products
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {combos.map((combo) => (
                <tr key={combo.id}>
                  <td className="px-4 py-4 font-mono font-medium text-slate-900 dark:text-slate-100">
                    {combo.id}
                  </td>
                  <td className="px-4 py-4 text-slate-600 dark:text-slate-300">
                    {combo.products}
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

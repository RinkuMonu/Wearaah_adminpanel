
import { type FormEvent, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, X, Package } from 'lucide-react'
import { Card } from '@/components/common'
import {
  combosService,
  type ComboProduct,
  type ProductCombo,
} from '@/services/combosService'

interface ComboPayload {
  name: string
  products: string[]
  isActive?: boolean
}

export function CombosPage() {
  const queryClient = useQueryClient()

  const [showModal, setShowModal] = useState(false)
  const [editingCombo, setEditingCombo] = useState<ProductCombo | null>(null)

  const [name, setName] = useState('')
  const [productOne, setProductOne] = useState('')
  const [productTwo, setProductTwo] = useState('')

  // Get all combos
  const {
    data: combosData,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['product-combos'],
    queryFn: combosService.getAll,
  })

  // Get existing products
  const {
    data: productsData,
    isLoading: productsLoading,
  } = useQuery({
    queryKey: ['combo-products'],
    queryFn: combosService.getProducts,
  })

  const combos = Array.isArray(combosData?.combos)
    ? combosData.combos
    : []

  const products = Array.isArray(productsData?.products)
    ? productsData.products
    : []

  // Get product image
  const getProductImage = (product?: ComboProduct) => {
    return product?.productImage?.[0] || ''
  }

  // Reset form
  const resetForm = () => {
    setName('')
    setProductOne('')
    setProductTwo('')
    setEditingCombo(null)
    setShowModal(false)
  }

  // Refresh combo list
  const refreshCombos = () => {
    queryClient.invalidateQueries({
      queryKey: ['product-combos'],
    })
  }

  // Create combo
  const createMutation = useMutation({
    mutationFn: combosService.create,
    onSuccess: () => {
      refreshCombos()
      resetForm()
      alert('Combo created successfully!')
    },
    onError: (err) => {
      alert(err?.message || 'Failed to create combo')
    },
  })

  // Update combo
  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ComboPayload }) =>
      combosService.update(id, payload),
    onSuccess: () => {
      refreshCombos()
      resetForm()
      alert('Combo updated successfully!')
    },
    onError: (err) => {
      alert(err?.message || 'Failed to update combo')
    },
  })

  // Delete combo
  const deleteMutation = useMutation({
    mutationFn: combosService.remove,
    onSuccess: () => {
      refreshCombos()
      alert('Combo deleted successfully!')
    },
    onError: (err) => {
      alert(err?.message || 'Failed to delete combo')
    },
  })

  // Add combo
  const handleAdd = () => {
    setEditingCombo(null)
    setName('')
    setProductOne('')
    setProductTwo('')
    setShowModal(true)
  }

  // Edit combo
  const handleEdit = (combo: ProductCombo) => {
    setEditingCombo(combo)
    setName(combo.name || '')
    setProductOne(combo.products?.[0]?._id || '')
    setProductTwo(combo.products?.[1]?._id || '')
    setShowModal(true)
  }

  // Save combo
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!name.trim()) {
      alert('Please enter combo name')
      return
    }

    if (!productOne || !productTwo) {
      alert('Please select both products')
      return
    }

    if (productOne === productTwo) {
      alert('Please select two different products')
      return
    }

    // Only product IDs are sent.
    // Product images will come automatically from populated products.
    const payload = {
      name: name.trim(),
      products: [productOne, productTwo],
      isActive: true,
    }

    if (editingCombo) {
      updateMutation.mutate({
        id: editingCombo._id,
        payload,
      })
    } else {
      createMutation.mutate(payload)
    }
  }

  // Selected products
  const selectedProductOne = products.find(
    (product) => product._id === productOne
  )

  const selectedProductTwo = products.find(
    (product) => product._id === productTwo
  )

  const isSaving =
    createMutation.isPending || updateMutation.isPending

  // Delete combo
  const handleDelete = (combo: ProductCombo) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${combo.name}"?`
    )

    if (confirmed) {
      deleteMutation.mutate(combo._id)
    }
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Product Combos
          </h1>

          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Create and manage product combinations.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Add Combo
        </button>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="py-16 text-center text-sm text-slate-500">
          Loading combos...
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-600">
          {error?.message || 'Failed to load combos.'}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && !isError && combos.length === 0 && (
        <Card className="py-14 text-center">
          <Package className="mx-auto h-12 w-12 text-slate-400" />

          <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">
            No Combos Found
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Create your first product combo.
          </p>

          <button
            type="button"
            onClick={handleAdd}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus size={17} />
            Add Combo
          </button>
        </Card>
      )}

      {/* Combo listing */}
      {!isLoading && !isError && combos.length > 0 && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {combos.map((combo) => (
            <Card key={combo._id} className="overflow-hidden">

              {/* Both product images automatically */}
              <div className="grid aspect-[4/3] grid-cols-2 gap-1 overflow-hidden bg-slate-100 dark:bg-slate-800">
                {(combo.products || []).map((product, index) => (
                  <div
                    key={product?._id || index}
                    className="overflow-hidden"
                  >
                    {getProductImage(product) ? (
                      <img
                        src={getProductImage(product)}
                        alt={product.name || 'Product'}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Package className="h-8 w-8 text-slate-400" />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="space-y-3 p-4">
                <div>
                  <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                    {combo.name}
                  </h2>

                  <p className="mt-1 font-mono text-xs text-slate-500">
                    {combo.slug}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(combo.products || []).map((product, index) => (
                    <span
                      key={product?._id || index}
                      className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {product?.name || 'Product'}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  <span
                    className={`text-xs font-medium ${combo.isActive
                        ? 'text-green-600'
                        : 'text-slate-400'
                      }`}
                  >
                    {combo.isActive ? 'Active' : 'Inactive'}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      title="Edit Combo"
                      onClick={() => handleEdit(combo)}
                      className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      type="button"
                      title="Delete Combo"
                      onClick={() => handleDelete(combo)}
                      disabled={deleteMutation.isPending}
                      className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">

            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {editingCombo ? 'Edit Combo' : 'Add New Combo'}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Select two existing products.
                </p>
              </div>

              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Combo name */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Combo Name *
                </label>

                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. T-shirt + Jeans"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  required
                />
              </div>

              {/* First product */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Select First Product *
                </label>

                <select
                  value={productOne}
                  onChange={(e) => setProductOne(e.target.value)}
                  disabled={productsLoading}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  required
                >
                  <option value="">
                    {productsLoading ? 'Loading products...' : 'Select Product 1'}
                  </option>

                  {products.map((product) => (
                    <option
                      key={product._id}
                      value={product._id}
                      disabled={product._id === productTwo}
                    >
                      {product.name}
                    </option>
                  ))}
                </select>

                {selectedProductOne && (
                  <div className="mt-3 flex items-center gap-3 rounded-lg bg-slate-50 p-2 dark:bg-slate-800">
                    {getProductImage(selectedProductOne) ? (
                      <img
                        src={getProductImage(selectedProductOne)}
                        alt={selectedProductOne.name}
                        className="h-12 w-12 rounded-lg object-cover"
                      />
                    ) : (
                      <Package className="h-8 w-8 text-slate-400" />
                    )}

                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      {selectedProductOne.name}
                    </span>
                  </div>
                )}
              </div>

              {/* Second product */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Select Second Product *
                </label>

                <select
                  value={productTwo}
                  onChange={(e) => setProductTwo(e.target.value)}
                  disabled={productsLoading}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  required
                >
                  <option value="">Select Product 2</option>

                  {products.map((product) => (
                    <option
                      key={product._id}
                      value={product._id}
                      disabled={product._id === productOne}
                    >
                      {product.name}
                    </option>
                  ))}
                </select>

                {selectedProductTwo && (
                  <div className="mt-3 flex items-center gap-3 rounded-lg bg-slate-50 p-2 dark:bg-slate-800">
                    {getProductImage(selectedProductTwo) ? (
                      <img
                        src={getProductImage(selectedProductTwo)}
                        alt={selectedProductTwo.name}
                        className="h-12 w-12 rounded-lg object-cover"
                      />
                    ) : (
                      <Package className="h-8 w-8 text-slate-400" />
                    )}

                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      {selectedProductTwo.name}
                    </span>
                  </div>
                )}
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={isSaving}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    isSaving ||
                    productsLoading ||
                    products.length < 2
                  }
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSaving
                    ? 'Saving...'
                    : editingCombo
                      ? 'Update Combo'
                      : 'Create Combo'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  )
}

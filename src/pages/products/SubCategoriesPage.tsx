import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Edit3, ImagePlus, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Card,
  DataTable,
  FilterDropdown,
  InputField,
  Modal,
  SelectField,
  StatusBadge,
  SwitchField,
  type ColumnDef,
} from '@/components/common'
import { productService } from '@/services/productService'
import { useToastStore } from '@/store/useToastStore'
import type {
  ProductSubCategory,
  SubCategorySizeType,
  SubCategoryWearType,
} from '@/types'

export function SubCategoriesPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)

  const [categoryFilter, setCategoryFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingSub, setEditingSub] = useState<ProductSubCategory | null>(null)
  const [name, setName] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [sizeType, setSizeType] = useState<SubCategorySizeType>('alpha')
  const [wearType, setWearType] = useState<SubCategoryWearType>('topwear')
  const [status, setStatus] = useState<'active' | 'hidden'>('active')
  const [showOnHome, setShowOnHome] = useState(true)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState('')

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => productService.listCategories(),
  })

  const { data: subcategories = [], isLoading } = useQuery({
    queryKey: ['subcategories-all', categoryFilter],
    queryFn: () => productService.listAllSubCategories(categoryFilter),
  })

  const openCreateModal = () => {
    setEditingSub(null)
    setName('')
    setCategoryId(categoryFilter !== 'all' ? categoryFilter : categories[0]?.id || '')
    setSizeType('alpha')
    setWearType('topwear')
    setStatus('active')
    setShowOnHome(true)
    setImageFile(null)
    setImagePreview('')
    setModalOpen(true)
  }

  const openEditModal = (sc: ProductSubCategory) => {
    setEditingSub(sc)
    setName(sc.name)
    setCategoryId(sc.categoryId || categories[0]?.id || '')
    setSizeType(sc.sizeType || 'alpha')
    setWearType(sc.wearType || 'topwear')
    setStatus(sc.status)
    setShowOnHome(sc.showOnHome ?? true)
    setImageFile(null)
    setImagePreview(sc.imageUrl || '')
    setModalOpen(true)
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const trimmedName = name.trim()
      if (!trimmedName) throw new Error('Subcategory name is required')
      if (!categoryId) throw new Error('Select a parent category')

      if (editingSub) {
        await productService.updateSubCategory(editingSub.id, {
          name: trimmedName,
          categoryId,
          sizeType,
          wearType,
          status,
          showOnHome,
          imageFile,
        })
        return
      }

      await productService.createSubCategory({
        name: trimmedName,
        categoryId,
        sizeType,
        wearType,
        showOnHome,
        imageFile,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subcategories-all'] })
      queryClient.invalidateQueries({ queryKey: ['subcategories'] })
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      setModalOpen(false)
      addToast({
        variant: 'success',
        title: editingSub ? 'Subcategory updated' : 'Subcategory created',
      })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to save subcategory',
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productService.deleteSubCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subcategories-all'] })
      queryClient.invalidateQueries({ queryKey: ['subcategories'] })
      addToast({ variant: 'info', title: 'Subcategory deleted' })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to delete subcategory',
      })
    },
  })

  const seedMutation = useMutation({
    mutationFn: () => productService.seedSubCategories(),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['subcategories-all'] })
      queryClient.invalidateQueries({ queryKey: ['subcategories'] })
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      addToast({ variant: 'success', title: res.message || 'Catalog subcategories synced' })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to sync subcategories',
      })
    },
  })

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.currentTarget.value = ''
    if (!file) return
    setImageFile(file)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') setImagePreview(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const columns: ColumnDef<ProductSubCategory>[] = [
    {
      key: 'name',
      header: 'Subcategory',
      render: (sc) => (
        <div className="flex items-center gap-3">
          {sc.imageUrl ? (
            <img
              src={sc.imageUrl}
              alt={sc.name}
              className="h-10 w-10 rounded-full border border-slate-200 object-cover dark:border-slate-700"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-slate-300 bg-slate-100 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
              {sc.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">{sc.name}</p>
            <p className="font-mono text-xs text-slate-500">/{sc.slug}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Parent Category',
      render: (sc) => (
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {sc.categoryName || '—'}
        </span>
      ),
    },
    {
      key: 'meta',
      header: 'Size / Type',
      render: (sc) => (
        <span className="text-xs capitalize text-slate-600 dark:text-slate-300">
          {sc.sizeType} · {sc.wearType}
        </span>
      ),
    },
    {
      key: 'products',
      header: 'Products',
      render: (sc) => <span className="font-medium tabular-nums">{sc.productCount}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (sc) => <StatusBadge status={sc.status} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (sc) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => openEditModal(sc)}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10 cursor-pointer"
            title="Edit subcategory"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => deleteMutation.mutate(sc.id)}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 cursor-pointer"
            title="Delete subcategory"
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
              Product Subcategories
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Manage all 33 catalog styles across Shirts, T-Shirts, Jeans, Trousers, Lower &amp; Shorts, and Winter Wear.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            isLoading={seedMutation.isPending}
            onClick={() => seedMutation.mutate()}
          >
            Sync Catalog Styles
          </Button>
          <Button
            variant="primary"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={openCreateModal}
          >
            New Subcategory
          </Button>
        </div>
      </div>

      <Card>
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-4 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Showing {subcategories.length} subcategories
          </p>
          <FilterDropdown
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { label: 'All Categories', value: 'all' },
              ...categories.map((c) => ({ label: c.name, value: c.id })),
            ]}
          />
        </div>

        <DataTable
          data={subcategories}
          columns={columns}
          keyExtractor={(r) => r.id}
          isLoading={isLoading}
          emptyTitle="No subcategories found"
          emptyDescription="Click Sync Catalog Styles or New Subcategory to add styles."
        />
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSub ? `Edit ${editingSub.name}` : 'Create Subcategory'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={saveMutation.isPending}
              disabled={!name.trim() || !categoryId}
              onClick={() => saveMutation.mutate()}
            >
              {editingSub ? 'Save Changes' : 'Create'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <label className="relative flex h-16 w-16 shrink-0 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400 transition hover:border-brand-500 dark:border-slate-700 dark:bg-slate-900">
              {imagePreview ? (
                <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
              ) : (
                <ImagePlus className="h-5 w-5" />
              )}
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={handleImageSelect}
                className="hidden"
              />
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Optional thumbnail image for storefront subcategory filters &amp; cards.
            </p>
          </div>

          <SelectField
            label="Parent Category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            options={categories.map((c) => ({ label: c.name, value: c.id }))}
          />
          <InputField
            label="Subcategory Name"
            required
            placeholder="e.g. Formal Shirts, Slim Fit Jeans"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Size Type"
              value={sizeType}
              onChange={(e) => setSizeType(e.target.value as SubCategorySizeType)}
              options={[
                { label: 'Alpha (S-XXL)', value: 'alpha' },
                { label: 'Numeric (28-40)', value: 'numeric' },
                { label: 'Free Size', value: 'free' },
              ]}
            />
            <SelectField
              label="Wear Type"
              value={wearType}
              onChange={(e) => setWearType(e.target.value as SubCategoryWearType)}
              options={[
                { label: 'Topwear', value: 'topwear' },
                { label: 'Bottomwear', value: 'bottomwear' },
                { label: 'Fullwear', value: 'fullwear' },
                { label: 'Innerwear', value: 'innerwear' },
              ]}
            />
          </div>
          <SelectField
            label="Visibility"
            value={status}
            onChange={(e) => setStatus(e.target.value as 'active' | 'hidden')}
            options={[
              { label: 'Active', value: 'active' },
              { label: 'Hidden', value: 'hidden' },
            ]}
          />
          <SwitchField
            label="Show on Storefront"
            description="Display this subcategory in website category navigation."
            checked={showOnHome}
            onChange={setShowOnHome}
          />
        </div>
      </Modal>
    </div>
  )
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Edit3, ImagePlus, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Card,
  DataTable,
  InputField,
  Modal,
  SelectField,
  StatusBadge,
  SwitchField,
  TextareaField,
  type ColumnDef,
} from '@/components/common'
import { productService } from '@/services/productService'
import { useToastStore } from '@/store/useToastStore'
import type { ProductCategory } from '@/types'

export function CategoriesPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<ProductCategory | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<'active' | 'hidden'>('active')
  const [showOnHome, setShowOnHome] = useState(true)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string>('')

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => productService.listCategories(),
  })

  const openCreateModal = () => {
    setEditingCategory(null)
    setName('')
    setDescription('')
    setStatus('active')
    setShowOnHome(true)
    setImageFile(null)
    setImagePreview('')
    setModalOpen(true)
  }

  const openEditModal = (cat: ProductCategory) => {
    setEditingCategory(cat)
    setName(cat.name)
    setDescription(cat.description)
    setStatus(cat.status)
    setShowOnHome(cat.showOnHome ?? true)
    setImageFile(null)
    setImagePreview(cat.imageUrl ?? '')
    setModalOpen(true)
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      if (editingCategory) {
        return productService.updateCategory(editingCategory.id, {
          name: name.trim(),
          description: description.trim() || name.trim(),
          status,
          showOnHome,
          imageFile,
        })
      }
      return productService.createCategory({
        name: name.trim(),
        slug: name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description: description.trim() || name.trim(),
        status,
        showOnHome,
        imageFile,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      addToast({
        variant: 'success',
        title: editingCategory ? 'Category updated' : 'Category created',
      })
      setModalOpen(false)
      setEditingCategory(null)
      setName('')
      setDescription('')
      setImageFile(null)
      setImagePreview('')
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to save category',
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productService.deleteCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      addToast({ variant: 'success', title: 'Category deleted' })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to delete category',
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

  const columns: ColumnDef<ProductCategory>[] = [
    {
      key: 'name',
      header: 'Category',
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.imageUrl ? (
            <img
              src={row.imageUrl}
              alt={row.name}
              className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-xs font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800">
              {row.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <p className="font-medium text-slate-900 dark:text-slate-100">{row.name}</p>
            <p className="font-mono text-[11px] text-slate-400">/{row.slug}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      render: (row) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">{row.description}</span>
      ),
    },
    {
      key: 'home',
      header: 'Home Strip',
      render: (row) => (
        <StatusBadge
          status={row.showOnHome ? 'active' : 'draft'}
          label={row.showOnHome ? 'Visible' : 'Hidden'}
        />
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
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => openEditModal(row)}
            aria-label="Edit category"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10 cursor-pointer"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => deleteMutation.mutate(row.id)}
            aria-label="Delete category"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ]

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
            Products
          </Button>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Product Categories
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Organize storefront collections, circular home story images, and catalog navigation.
            </p>
          </div>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={openCreateModal}
        >
          New Category
        </Button>
      </div>

      <Card>
        <DataTable
          data={categories}
          columns={columns}
          keyExtractor={(r) => r.id}
          isLoading={isLoading}
        />
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCategory ? `Edit ${editingCategory.name}` : 'Create Category'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={saveMutation.isPending}
              onClick={() => name.trim() && saveMutation.mutate()}
            >
              {editingCategory ? 'Save Changes' : 'Create'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <label className="relative flex h-20 w-20 shrink-0 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400 transition hover:border-brand-500 hover:text-brand-600 dark:border-slate-700 dark:bg-slate-900">
              {imagePreview ? (
                <img src={imagePreview} alt="Category preview" className="h-full w-full object-cover" />
              ) : (
                <>
                  <ImagePlus className="h-5 w-5" />
                  <span className="mt-0.5 text-[10px]">Image</span>
                </>
              )}
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={handleImageSelect}
                className="hidden"
              />
            </label>
            <div className="space-y-1 text-xs">
              <p className="font-medium text-slate-800 dark:text-slate-200">
                Category Thumbnail Image
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Shown in the circular category strip on the Wearaah website Home Page.
              </p>
            </div>
          </div>

          <InputField
            label="Category Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Jeans"
          />
          <TextareaField
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short summary for storefront merchandising..."
          />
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
            label="Show on Website Home Strip"
            description="Display this category in the circular stories bar on the website homepage."
            checked={showOnHome}
            onChange={setShowOnHome}
          />
        </div>
      </Modal>
    </div>
  )
}

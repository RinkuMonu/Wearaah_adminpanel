import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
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
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<'active' | 'hidden'>('active')

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => productService.listCategories(),
  })

  const createMutation = useMutation({
    mutationFn: () =>
      productService.createCategory({
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description,
        status,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      addToast({ variant: 'success', title: 'Category created' })
      setModalOpen(false)
      setName('')
      setDescription('')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productService.deleteCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      addToast({ variant: 'success', title: 'Category deleted' })
    },
  })

  const columns: ColumnDef<ProductCategory>[] = [
    {
      key: 'name',
      header: 'Category',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-slate-100">{row.name}</p>
          <p className="font-mono text-[11px] text-slate-400">/{row.slug}</p>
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
      key: 'count',
      header: 'Products',
      align: 'right',
      render: (row) => <span className="tabular-nums">{row.productCount}</span>,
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
        <button
          type="button"
          onClick={() => deleteMutation.mutate(row.id)}
          aria-label="Delete category"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 cursor-pointer"
        >
          <Trash2 className="h-4 w-4" />
        </button>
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
              Organize storefront collections and catalog navigation.
            </p>
          </div>
        </div>

        <Button
          variant="primary"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setModalOpen(true)}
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
        title="Create Category"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={createMutation.isPending}
              onClick={() => name.trim() && createMutation.mutate()}
            >
              Create
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <InputField
            label="Category Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Denim & Trousers"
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
        </div>
      </Modal>
    </div>
  )
}

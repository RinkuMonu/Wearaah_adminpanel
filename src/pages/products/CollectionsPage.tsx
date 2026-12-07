import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Edit3, ImagePlus, Plus, Snowflake, Sun, Trash2 } from 'lucide-react'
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
import type { CollectionSeason, ProductCollection } from '@/types'

const SEASON_LABELS: Record<CollectionSeason, string> = {
  summer: 'Summer',
  winter: 'Winter',
  all: 'All Seasons',
}

export function CollectionsPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingCollection, setEditingCollection] = useState<ProductCollection | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [season, setSeason] = useState<CollectionSeason>('summer')
  const [status, setStatus] = useState<'active' | 'hidden'>('active')
  const [showOnHome, setShowOnHome] = useState(true)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string>('')

  const { data: collections = [], isLoading } = useQuery({
    queryKey: ['collections'],
    queryFn: () => productService.listCollections(),
  })

  const openCreateModal = () => {
    setEditingCollection(null)
    setName('')
    setDescription('')
    setSeason('summer')
    setStatus('active')
    setShowOnHome(true)
    setImageFile(null)
    setImagePreview('')
    setModalOpen(true)
  }

  const openEditModal = (col: ProductCollection) => {
    setEditingCollection(col)
    setName(col.name)
    setDescription(col.description)
    setSeason(col.season || 'all')
    setStatus(col.status)
    setShowOnHome(col.showOnHome ?? true)
    setImageFile(null)
    setImagePreview(col.imageUrl || '')
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingCollection(null)
    setImageFile(null)
    setImagePreview('')
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const trimmedName = name.trim()
      if (!trimmedName) {
        throw new Error('Collection name is required')
      }
      const slug = trimmedName.toLowerCase().replace(/\s+/g, '-')

      if (editingCollection) {
        return productService.updateCollection(editingCollection.id, {
          name: trimmedName,
          slug,
          description: description.trim() || `${trimmedName} collection`,
          season,
          status,
          showOnHome,
          imageFile,
        })
      }

      return productService.createCollection({
        name: trimmedName,
        slug,
        description: description.trim() || `${trimmedName} collection`,
        season,
        status,
        showOnHome,
        imageFile,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      closeModal()
      addToast({
        variant: 'success',
        title: editingCollection ? 'Collection updated' : 'Collection created',
      })
    },
    onError: (err: unknown) => {
      const message = err instanceof Error ? err.message : 'Unable to save collection'
      addToast({ variant: 'error', title: message })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productService.deleteCollection(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      addToast({ variant: 'info', title: 'Collection deleted' })
    },
    onError: (err: unknown) => {
      const message = err instanceof Error ? err.message : 'Unable to delete collection'
      addToast({ variant: 'error', title: message })
    },
  })

  const handleImageChange = (file?: File) => {
    if (!file) return
    setImageFile(file)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImagePreview(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const columns: ColumnDef<ProductCollection>[] = [
    {
      key: 'name',
      header: 'Collection',
      render: (col) => (
        <div className="flex items-center gap-3">
          {col.imageUrl ? (
            <img
              src={col.imageUrl}
              alt={col.name}
              className="h-10 w-10 rounded-full border border-slate-200 object-cover dark:border-slate-700"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-slate-300 bg-slate-100 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
              {col.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">{col.name}</p>
            <p className="font-mono text-xs text-slate-500">/{col.slug}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'season',
      header: 'Season',
      render: (col) => {
        const s = col.season || 'all'
        const badgeStyle =
          s === 'summer'
            ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
            : s === 'winter'
              ? 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300'
              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
        return (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeStyle}`}
          >
            {s === 'summer' && <Sun className="h-3 w-3" />}
            {s === 'winter' && <Snowflake className="h-3 w-3" />}
            {SEASON_LABELS[s]}
          </span>
        )
      },
    },
    {
      key: 'description',
      header: 'Description',
      render: (col) => <span className="text-slate-600 dark:text-slate-300">{col.description}</span>,
    },
    {
      key: 'products',
      header: 'Products',
      render: (col) => <span className="font-medium tabular-nums">{col.productCount}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (col) => <StatusBadge status={col.status} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (col) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => openEditModal(col)}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
            title="Edit collection"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => deleteMutation.mutate(col.id)}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-rose-400"
            title="Delete collection"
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
              Product Collections
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Manage Summer, Winter, and seasonal collections with dynamic storefront images.
            </p>
          </div>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
          New Collection
        </Button>
      </div>

      <Card>
        <DataTable
          columns={columns}
          data={collections}
          keyExtractor={(c) => c.id}
          isLoading={isLoading}
          emptyTitle="No collections yet"
          emptyDescription="Create Summer Collection, Winter Collection, or custom collections."
        />
      </Card>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingCollection ? 'Edit Collection' : 'Create Collection'}
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={saveMutation.isPending}
              disabled={!name.trim()}
              onClick={() => saveMutation.mutate()}
            >
              {editingCollection ? 'Save Changes' : 'Create'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <label className="group relative flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-slate-300 bg-slate-100 transition hover:border-indigo-500 dark:border-slate-700 dark:bg-slate-900/60">
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Collection preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImagePlus className="h-6 w-6 text-slate-500 group-hover:text-indigo-500 dark:text-slate-400" />
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleImageChange(e.target.files?.[0])}
              />
            </label>
            <div className="text-xs text-slate-600 dark:text-slate-400">
              <p className="font-medium text-slate-800 dark:text-slate-200">Collection Image</p>
              <p className="mt-0.5">
                Shown on storefront collection cards and filters. Click the circle to upload.
              </p>
            </div>
          </div>

          <InputField
            label="Collection Name"
            required
            placeholder="e.g. Summer Collection, Winter Collection"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <SelectField
            label="Season"
            value={season}
            onChange={(e) => setSeason(e.target.value as CollectionSeason)}
            options={[
              { label: 'Summer', value: 'summer' },
              { label: 'Winter', value: 'winter' },
              { label: 'All Seasons', value: 'all' },
            ]}
          />
          <TextareaField
            label="Description"
            placeholder="Short summary for storefront merchandising..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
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
            label="Show on Storefront Home"
            description="Display this collection on the website home page."
            checked={showOnHome}
            onChange={setShowOnHome}
          />
        </div>
      </Modal>
    </div>
  )
}

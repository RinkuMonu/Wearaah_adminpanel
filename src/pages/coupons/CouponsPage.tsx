import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Edit3, Plus, TicketPercent, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import {
  Button,
  Card,
  ConfirmModal,
  DataTable,
  InputField,
  Modal,
  SelectField,
  StatusBadge,
  type ColumnDef,
} from '@/components/common'
import { couponService } from '@/services/operationsService'
import { useToastStore } from '@/store/useToastStore'
import type { Coupon, CouponStatus, DiscountType } from '@/types'
import { CURRENCY_SYMBOL, formatCurrency, formatDate } from '@/utils/format'

const couponSchema = z.object({
  code: z.string().min(3, 'Code must be at least 3 characters').toUpperCase(),
  description: z.string().min(5, 'Description is required'),
  discountType: z.enum(['percentage', 'fixed']),
  discountValue: z.coerce.number().positive('Must be greater than 0'),
  minOrderAmount: z.coerce.number().nonnegative(),
  usageLimit: z.coerce.number().int().positive('Usage limit must be at least 1'),
  expiresAt: z.string().min(1, 'Expiry date is required'),
  status: z.enum(['active', 'scheduled', 'disabled']),
})

type CouponFormValues = z.infer<typeof couponSchema>

export function CouponsPage() {
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Coupon | null>(null)

  const { data: coupons = [], isLoading } = useQuery({
    queryKey: ['coupons'],
    queryFn: () => couponService.list(),
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CouponFormValues>({
    resolver: zodResolver(couponSchema) as never,
  })

  const openCreate = () => {
    setEditingCoupon(null)
    reset({
      code: '',
      description: '',
      discountType: 'percentage',
      discountValue: 15,
      minOrderAmount: 100,
      usageLimit: 250,
      expiresAt: '2026-12-31',
      status: 'active',
    })
    setModalOpen(true)
  }

  const openEdit = (coupon: Coupon) => {
    setEditingCoupon(coupon)
    reset({
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minOrderAmount: coupon.minOrderAmount,
      usageLimit: coupon.usageLimit,
      expiresAt: coupon.expiresAt.slice(0, 10),
      status: coupon.status === 'expired' ? 'disabled' : coupon.status,
    })
    setModalOpen(true)
  }

  const saveMutation = useMutation({
    mutationFn: (values: CouponFormValues) => {
      const payload = {
        code: values.code,
        description: values.description,
        discountType: values.discountType as DiscountType,
        discountValue: values.discountValue,
        minOrderAmount: values.minOrderAmount,
        usageLimit: values.usageLimit,
        startsAt: new Date().toISOString(),
        expiresAt: new Date(values.expiresAt).toISOString(),
        status: values.status as CouponStatus,
      }
      if (editingCoupon) {
        return couponService.update(editingCoupon.id, payload)
      }
      return couponService.create(payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coupons'] })
      addToast({
        variant: 'success',
        title: editingCoupon ? 'Coupon updated' : 'Coupon created',
      })
      setModalOpen(false)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => couponService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coupons'] })
      addToast({ variant: 'success', title: 'Coupon deleted' })
      setDeleteTarget(null)
    },
  })

  const columns: ColumnDef<Coupon>[] = [
    {
      key: 'code',
      header: 'Code',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
            <TicketPercent className="h-4 w-4" />
          </div>
          <div>
            <p className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
              {row.code}
            </p>
            <p className="text-[11px] text-slate-400">{row.description}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'discount',
      header: 'Discount',
      render: (row) => (
        <span className="font-medium tabular-nums">
          {row.discountType === 'percentage'
            ? `${row.discountValue}% off`
            : `${formatCurrency(row.discountValue)} off`}
        </span>
      ),
    },
    {
      key: 'usage',
      header: 'Usage',
      render: (row) => (
        <span className="text-xs tabular-nums text-slate-600 dark:text-slate-300">
          {row.usageCount} / {row.usageLimit}
        </span>
      ),
    },
    {
      key: 'expires',
      header: 'Expires',
      render: (row) => <span className="text-xs text-slate-500">{formatDate(row.expiresAt)}</span>,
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
        <div className="flex justify-end gap-1">
          <button
            type="button"
            onClick={() => openEdit(row)}
            aria-label="Edit coupon"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label="Delete coupon"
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
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Coupons &amp; Discounts
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create promotional codes, percentage or fixed discounts, and usage limits.
          </p>
        </div>
        <Button variant="primary" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
          Create Coupon
        </Button>
      </div>

      <Card>
        <DataTable
          data={coupons}
          columns={columns}
          keyExtractor={(r) => r.id}
          isLoading={isLoading}
        />
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCoupon ? `Edit ${editingCoupon.code}` : 'Create Coupon'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={saveMutation.isPending}
              onClick={handleSubmit((vals) => saveMutation.mutate(vals))}
            >
              {editingCoupon ? 'Save Changes' : 'Create Coupon'}
            </Button>
          </>
        }
      >
        <form className="space-y-4">
          <InputField
            label="Coupon Code"
            required
            placeholder="WINTER25"
            error={errors.code?.message}
            {...register('code')}
          />
          <InputField
            label="Description"
            required
            placeholder="25% off winter outerwear"
            error={errors.description?.message}
            {...register('description')}
          />
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Discount Type"
              options={[
                { label: 'Percentage (%)', value: 'percentage' },
                { label: `Fixed Amount (${CURRENCY_SYMBOL})`, value: 'fixed' },
              ]}
              {...register('discountType')}
            />
            <InputField
              label="Discount Value"
              type="number"
              required
              error={errors.discountValue?.message}
              {...register('discountValue')}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <InputField
              label={`Min Order (${CURRENCY_SYMBOL})`}
              type="number"
              error={errors.minOrderAmount?.message}
              {...register('minOrderAmount')}
            />
            <InputField
              label="Usage Limit"
              type="number"
              required
              error={errors.usageLimit?.message}
              {...register('usageLimit')}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <InputField
              label="Expiry Date"
              type="date"
              required
              error={errors.expiresAt?.message}
              {...register('expiresAt')}
            />
            <SelectField
              label="Status"
              options={[
                { label: 'Active', value: 'active' },
                { label: 'Scheduled', value: 'scheduled' },
                { label: 'Disabled', value: 'disabled' },
              ]}
              {...register('status')}
            />
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        isLoading={deleteMutation.isPending}
        title="Delete coupon"
        message={`Delete coupon "${deleteTarget?.code}"? Customers will no longer be able to redeem it.`}
      />
    </div>
  )
}

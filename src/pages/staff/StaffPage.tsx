import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ShieldCheck, UserPlus } from 'lucide-react'
import { useState } from 'react'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DataTable,
  InputField,
  Modal,
  SelectField,
  StatusBadge,
  type ColumnDef,
} from '@/components/common'
import { staffService } from '@/services/operationsService'
import { useToastStore } from '@/store/useToastStore'
import type { PermissionKey, StaffMember, StaffRole } from '@/types'
import { formatDate } from '@/utils/format'

const ALL_PERMISSIONS: Array<{ key: PermissionKey; label: string }> = [
  { key: 'dashboard.view', label: 'View Dashboard' },
  { key: 'products.read', label: 'View Products' },
  { key: 'products.write', label: 'Create/Edit Products' },
  { key: 'orders.read', label: 'View Orders' },
  { key: 'orders.manage', label: 'Manage Fulfillment & Refunds' },
  { key: 'customers.read', label: 'View Customers' },
  { key: 'inventory.manage', label: 'Adjust Inventory' },
  { key: 'coupons.manage', label: 'Manage Coupons' },
  { key: 'payments.view', label: 'View Payments' },
  { key: 'reports.export', label: 'Export Reports' },
  { key: 'staff.manage', label: 'Manage Staff & Roles' },
  { key: 'settings.edit', label: 'Edit Store Settings' },
  { key: 'audit.view', label: 'View Audit Logs' },
]

export function StaffPage() {
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [department, setDepartment] = useState('Operations')
  const [role, setRole] = useState<StaffRole>('Store Manager')

  const { data: staff = [], isLoading } = useQuery({
    queryKey: ['staff'],
    queryFn: () => staffService.listStaff(),
  })

  const { data: roles = [] } = useQuery({
    queryKey: ['roles'],
    queryFn: () => staffService.listRoles(),
  })

  const inviteMutation = useMutation({
    mutationFn: () => staffService.inviteStaff({ name, email, role, department }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff'] })
      addToast({ variant: 'success', title: `Invitation sent to ${email}` })
      setInviteOpen(false)
      setName('')
      setEmail('')
    },
  })

  const roleMutation = useMutation({
    mutationFn: ({ id, nextRole }: { id: string; nextRole: StaffRole }) =>
      staffService.updateStaffRole(id, nextRole),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff'] })
      addToast({ variant: 'success', title: 'Staff role updated' })
    },
  })

  const togglePermMutation = useMutation({
    mutationFn: ({ roleId, perm }: { roleId: string; perm: PermissionKey }) =>
      staffService.toggleRolePermission(roleId, perm),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] })
      addToast({ variant: 'info', title: 'Role permissions updated' })
    },
  })

  const columns: ColumnDef<StaffMember>[] = [
    {
      key: 'member',
      header: 'Admin User',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-slate-100">{row.name}</p>
          <p className="text-[11px] text-slate-400">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      render: (row) => <span className="text-xs text-slate-600 dark:text-slate-300">{row.department}</span>,
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => (
        <select
          value={row.role}
          onChange={(e) =>
            roleMutation.mutate({ id: row.id, nextRole: e.target.value as StaffRole })
          }
          className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium dark:border-slate-800 dark:bg-slate-950 cursor-pointer"
        >
          {roles.map((r) => (
            <option key={r.id} value={r.name}>
              {r.name}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'joined',
      header: 'Joined',
      render: (row) => <span className="text-xs text-slate-400">{formatDate(row.joinedAt)}</span>,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Staff &amp; Roles
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage admin team members, role assignments, and granular access permissions.
          </p>
        </div>
        <Button
          variant="primary"
          leftIcon={<UserPlus className="h-4 w-4" />}
          onClick={() => setInviteOpen(true)}
        >
          Invite Staff Member
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Team Directory</CardTitle>
        </CardHeader>
        <DataTable
          data={staff}
          columns={columns}
          keyExtractor={(r) => r.id}
          isLoading={isLoading}
        />
      </Card>

      {/* Role & Permission Matrix */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-brand-600" />
              Role &amp; Permission Matrix
            </CardTitle>
            <CardDescription>Toggle capabilities per role</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-900/60">
              <tr>
                <th className="px-5 py-3">Permission</th>
                {roles.map((r) => (
                  <th key={r.id} className="px-4 py-3 text-center whitespace-nowrap">
                    {r.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {ALL_PERMISSIONS.map((perm) => (
                <tr key={perm.key} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                  <td className="px-5 py-3 font-medium text-slate-800 dark:text-slate-200">
                    {perm.label}
                  </td>
                  {roles.map((r) => {
                    const checked = r.permissions.includes(perm.key)
                    return (
                      <td key={r.id} className="px-4 py-3 text-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            togglePermMutation.mutate({ roleId: r.id, perm: perm.key })
                          }
                          aria-label={`${r.name} ${perm.label}`}
                          className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
                        />
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Staff Member"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={inviteMutation.isPending}
              onClick={() => name.trim() && email.trim() && inviteMutation.mutate()}
            >
              Send Invite
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <InputField
            label="Full Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Rivera"
          />
          <InputField
            label="Work Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex.r@wearaah.com"
          />
          <InputField
            label="Department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          />
          <SelectField
            label="Assigned Role"
            value={role}
            onChange={(e) => setRole(e.target.value as StaffRole)}
            options={roles.map((r) => ({ label: r.name, value: r.name }))}
          />
        </div>
      </Modal>
    </div>
  )
}


import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import {
    Button,
    Card,
    DataTable,
    FilterDropdown,
    Pagination,
    SearchInput,
    StatusBadge,
    type ColumnDef,
} from '@/components/common'
import { useDebounce } from '@/hooks/useDebounce'
import {
    contactUsLeadService,
    type ContactUsLead,
    type ContactLeadStatus,
} from '@/services/contactUsLeadService'
import { useToastStore } from '@/store/useToastStore'
import { formatDate } from '@/utils/format'

export function ContactUsLeadsPage() {
    const queryClient = useQueryClient()
    const addToast = useToastStore((s) => s.addToast)

    const [search, setSearch] = useState('')
    const debouncedSearch = useDebounce(search, 250)
    const [status, setStatus] = useState<ContactLeadStatus | 'all'>('all')
    const [page, setPage] = useState(1)

    const { data, isLoading } = useQuery({
        queryKey: ['contact-us-leads', debouncedSearch, status, page],
        queryFn: () =>
            contactUsLeadService.list({
                search: debouncedSearch,
                status,
                page,
                pageSize: 8,
            }),
    })

    const updateStatusMutation = useMutation({
        mutationFn: ({
            id,
            status: newStatus,
        }: {
            id: string
            status: ContactLeadStatus
        }) => contactUsLeadService.updateStatus(id, newStatus),

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['contact-us-leads'] })
            addToast({
                variant: 'success',
                title: 'Status updated',
                description: 'Contact enquiry status has been updated successfully.',
            })
        },

        onError: (error) => {
            addToast({
                variant: 'error',
                title: 'Update failed',
                description:
                    error instanceof Error ? error.message : 'Unable to update enquiry status.',
            })
        },
    })

    const deleteMutation = useMutation({
        mutationFn: (id: string) => contactUsLeadService.delete(id),

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['contact-us-leads'] })
            addToast({
                variant: 'success',
                title: 'Enquiry deleted',
                description: 'Contact enquiry has been deleted successfully.',
            })
        },

        onError: (error) => {
            addToast({
                variant: 'error',
                title: 'Delete failed',
                description:
                    error instanceof Error ? error.message : 'Unable to delete enquiry.',
            })
        },
    })

    const handleDelete = (lead: ContactUsLead) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete the enquiry from ${lead.name}?`,
        )

        if (confirmed) {
            deleteMutation.mutate(lead._id)
        }
    }

    const columns: ColumnDef<ContactUsLead>[] = [
        {
            key: 'name',
            header: 'Contact',
            render: (row) => (
                <div className="min-w-[150px]">
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                        {row.name}
                    </p>
                    <p className="text-[11px] text-slate-400">{row.email}</p>
                </div>
            ),
        },
        {
            key: 'mobile',
            header: 'Mobile',
            render: (row) => (
                <span className="text-xs text-slate-600 dark:text-slate-300">
                    {row.mobile}
                </span>
            ),
        },
        {
            key: 'subject',
            header: 'Subject',
            render: (row) => (
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {row.subject}
                </span>
            ),
        },
        {
            key: 'message',
            header: 'Message',
            render: (row) => (
                <p
                    className="max-w-[220px] truncate text-xs text-slate-500"
                    title={row.message}
                >
                    {row.message}
                </p>
            ),
        },
        {
            key: 'createdAt',
            header: 'Date',
            render: (row) => (
                <span className="whitespace-nowrap text-xs text-slate-500">
                    {row.createdAt ? formatDate(row.createdAt) : '-'}
                </span>
            ),
        },
        {
            key: 'status',
            header: 'Status',
            render: (row) => (
                <div className="min-w-[125px] space-y-2">
                    <StatusBadge status={row.status} />
                    <select
                        value={row.status}
                        disabled={updateStatusMutation.isPending}
                        onChange={(event) =>
                            updateStatusMutation.mutate({
                                id: row._id,
                                status: event.target.value as ContactLeadStatus,
                            })
                        }
                        onClick={(event) => event.stopPropagation()}
                        className="w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="closed">Closed</option>
                    </select>
                </div>
            ),
        },
        {
            key: 'actions',
            header: '',
            align: 'right',
            render: (row) => (
                <Button
                    variant="ghost"
                    size="sm"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    disabled={deleteMutation.isPending}
                    onClick={(event) => {
                        event.stopPropagation()
                        handleDelete(row)
                    }}
                >
                    Delete
                </Button>
            ),
        },
    ]

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                    Leads
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                    View and manage enquiries submitted through the website contact form.
                </p>
            </div>

            <Card>
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                    <SearchInput
                        value={search}
                        onChange={(value) => {
                            setSearch(value)
                            setPage(1)
                        }}
                        placeholder="Search name, email, mobile, subject..."
                        className="sm:w-80"
                    />

                    <FilterDropdown
                        value={status}
                        onChange={(value) => {
                            setStatus(value as ContactLeadStatus | 'all')
                            setPage(1)
                        }}
                        options={[
                            { label: 'All Statuses', value: 'all' },
                            { label: 'New', value: 'new' },
                            { label: 'Contacted', value: 'contacted' },
                            { label: 'Closed', value: 'closed' },
                        ]}
                    />
                </div>

                <DataTable
                    data={data?.items ?? []}
                    columns={columns}
                    keyExtractor={(row) => row._id}
                    isLoading={isLoading}
                />

                {data && (
                    <Pagination
                        page={data.page}
                        totalPages={data.totalPages}
                        total={data.total}
                        pageSize={data.pageSize}
                        onPageChange={setPage}
                    />
                )}
            </Card>
        </div>
    )
}

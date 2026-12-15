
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
    franchiseService,
    type FranchiseEnquiry,
    type FranchiseStatus,
} from '@/services/franchiseService'
import { useToastStore } from '@/store/useToastStore'
import { formatDate } from '@/utils/format'

export function FranchiseEnquiriesPage() {
    const queryClient = useQueryClient()
    const addToast = useToastStore((s) => s.addToast)

    const [search, setSearch] = useState('')
    const debouncedSearch = useDebounce(search, 250)

    const [status, setStatus] = useState<FranchiseStatus | 'all'>('all')
    const [page, setPage] = useState(1)

    const { data, isLoading, isError, error } = useQuery({
        queryKey: ['franchise-enquiries', debouncedSearch, status, page],
        queryFn: () =>
            franchiseService.list({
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
            status: FranchiseStatus
        }) => franchiseService.update(id, newStatus),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['franchise-enquiries'],
            })

            addToast({
                variant: 'success',
                title: 'Status updated',
                description: 'Franchise enquiry status updated successfully.',
            })
        },

        onError: (error) => {
            addToast({
                variant: 'error',
                title: 'Update failed',
                description:
                    error instanceof Error
                        ? error.message
                        : 'Unable to update franchise enquiry.',
            })
        },
    })

    const deleteMutation = useMutation({
        mutationFn: (id: string) => franchiseService.delete(id),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['franchise-enquiries'],
            })

            addToast({
                variant: 'success',
                title: 'Enquiry deleted',
                description: 'Franchise enquiry deleted successfully.',
            })
        },

        onError: (error) => {
            addToast({
                variant: 'error',
                title: 'Delete failed',
                description:
                    error instanceof Error
                        ? error.message
                        : 'Unable to delete franchise enquiry.',
            })
        },
    })

    const handleDelete = (enquiry: FranchiseEnquiry) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete the enquiry from ${enquiry.fullName}?`,
        )

        if (confirmed) {
            deleteMutation.mutate(enquiry._id)
        }
    }

    const columns: ColumnDef<FranchiseEnquiry>[] = [
        {
            key: 'fullName',
            header: 'Applicant',
            render: (row) => (
                <div className="min-w-[160px]">
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                        {row.fullName}
                    </p>
                    <p className="text-[11px] text-slate-400">
                        {row.email}
                    </p>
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
            key: 'location',
            header: 'City / State',
            render: (row) => (
                <div className="min-w-[120px]">
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {row.city}
                    </p>
                    <p className="text-[11px] text-slate-400">
                        {row.state}
                    </p>
                </div>
            ),
        },
        {
            key: 'preferredLocation',
            header: 'Preferred Location',
            render: (row) => (
                <span className="text-xs text-slate-600 dark:text-slate-300">
                    {row.preferredLocation || '-'}
                </span>
            ),
        },
        {
            key: 'budget',
            header: 'Investment Budget',
            render: (row) => (
                <span className="whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
                    {row.budget || 'To be discussed'}
                </span>
            ),
        },
        {
            key: 'ownsBusiness',
            header: 'Owns Business',
            render: (row) => (
                <span className="text-xs text-slate-600 dark:text-slate-300">
                    {row.ownsBusiness || '-'}
                </span>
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
                <div className="min-w-[140px] space-y-2">
                    <StatusBadge status={row.status} />

                    <select
                        value={row.status}
                        disabled={updateStatusMutation.isPending}
                        onChange={(event) =>
                            updateStatusMutation.mutate({
                                id: row._id,
                                status: event.target.value as FranchiseStatus,
                            })
                        }
                        onClick={(event) => event.stopPropagation()}
                        className="w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                        <option value="New">New</option>
                        <option value="Contacted">Contacted</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Approved">Approved</option>
                        <option value="Rejected">Rejected</option>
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
                    Franchise Enquiries
                </h1>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                    View and manage franchise applications submitted through the website.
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
                        placeholder="Search name, email, mobile, city..."
                        className="sm:w-80"
                    />

                    <FilterDropdown
                        value={status}
                        onChange={(value) => {
                            setStatus(value as FranchiseStatus | 'all')
                            setPage(1)
                        }}
                        options={[
                            { label: 'All Statuses', value: 'all' },
                            { label: 'New', value: 'New' },
                            { label: 'Contacted', value: 'Contacted' },
                            { label: 'In Progress', value: 'In Progress' },
                            { label: 'Approved', value: 'Approved' },
                            { label: 'Rejected', value: 'Rejected' },
                        ]}
                    />
                </div>

                {isError ? (
                    <div className="p-6 text-sm text-red-500">
                        {error instanceof Error
                            ? error.message
                            : 'Unable to load franchise enquiries.'}
                    </div>
                ) : (
                    <DataTable
                        data={data?.items ?? []}
                        columns={columns}
                        keyExtractor={(row) => row._id}
                        isLoading={isLoading}
                    />
                )}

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

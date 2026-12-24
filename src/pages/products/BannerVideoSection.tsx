import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  Edit3,
  Eye,
  FileVideo,
  RefreshCw,
  Trash2,
  Upload,
  Video,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmModal,
  EmptyState,
  InputField,
  Modal,
  Skeleton,
  StatusBadge,
  SwitchField,
} from '@/components/common'
import { bannerVideoService, type BannerVideo } from '@/services/bannerVideoService'
import { useToastStore } from '@/store/useToastStore'
import { cn } from '@/utils/format'

const ACCEPTED_VIDEO_MIME = new Set(['video/mp4', 'video/quicktime'])
const ACCEPTED_VIDEO_EXT = /\.(mp4|mov)$/i

function isSupportedBannerVideo(file: File): boolean {
  if (file.size <= 0) return false
  if (ACCEPTED_VIDEO_MIME.has(file.type.toLowerCase())) return true
  return ACCEPTED_VIDEO_EXT.test(file.name)
}

export function BannerVideoSection() {
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const replaceInputRef = useRef<HTMLInputElement>(null)

  // Upload form state
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [localPreviewUrl, setLocalPreviewUrl] = useState('')
  const [fileError, setFileError] = useState('')
  const [dragActive, setDragActive] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)

  const [title, setTitle] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [ctaText, setCtaText] = useState('')
  const [ctaLink, setCtaLink] = useState('')
  const [displayOrder, setDisplayOrder] = useState<number>(1)
  const [isActive, setIsActive] = useState(true)

  // Management modals & replace target state
  const [previewTarget, setPreviewTarget] = useState<BannerVideo | null>(null)
  const [editTarget, setEditTarget] = useState<BannerVideo | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editSubtitle, setEditSubtitle] = useState('')
  const [editCtaText, setEditCtaText] = useState('')
  const [editCtaLink, setEditCtaLink] = useState('')
  const [editDisplayOrder, setEditDisplayOrder] = useState<number>(1)
  const [editIsActive, setEditIsActive] = useState(true)

  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null)
  const [replaceProgress, setReplaceProgress] = useState<number | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<BannerVideo | null>(null)

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl)
      }
    }
  }, [localPreviewUrl])

  const {
    data: bannerVideos = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin-banner-videos'],
    queryFn: () => bannerVideoService.listAdmin(),
  })

  const clearSelectedFile = () => {
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl)
    }
    setSelectedFile(null)
    setLocalPreviewUrl('')
    setFileError('')
  }

  const handleSelectFile = (files: File[]) => {
    if (!files.length) return
    const file = files[0]
    if (!isSupportedBannerVideo(file)) {
      setFileError('Please select a valid MP4 or MOV video file.')
      return
    }
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl)
    }
    setFileError('')
    setSelectedFile(file)
    setLocalPreviewUrl(URL.createObjectURL(file))
  }

  const uploadMutation = useMutation({
    mutationFn: () => {
      if (!selectedFile) {
        throw new Error('Please select a banner video file to upload.')
      }
      setUploadProgress(0)
      return bannerVideoService.upload(
        {
          video: selectedFile,
          title,
          subtitle,
          ctaText,
          ctaLink,
          displayOrder: Number.isFinite(displayOrder) && displayOrder > 0 ? displayOrder : 1,
          isActive,
        },
        (pct) => setUploadProgress(pct),
      )
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-banner-videos'] })
      addToast({
        variant: 'success',
        title: 'Banner video uploaded',
        description: 'The homepage banner video has been saved on the server.',
      })
      clearSelectedFile()
      setTitle('')
      setSubtitle('')
      setCtaText('')
      setCtaLink('')
      setDisplayOrder(bannerVideos.length + 2)
      setIsActive(true)
      setUploadProgress(null)
    },
    onError: (err) => {
      setUploadProgress(null)
      addToast({
        variant: 'error',
        title: 'Banner video upload failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const updateDetailsMutation = useMutation({
    mutationFn: () => {
      if (!editTarget) throw new Error('No video selected')
      return bannerVideoService.updateDetails(editTarget.id, {
        title: editTitle,
        subtitle: editSubtitle,
        ctaText: editCtaText,
        ctaLink: editCtaLink,
        displayOrder:
          Number.isFinite(editDisplayOrder) && editDisplayOrder > 0 ? editDisplayOrder : 1,
        isActive: editIsActive,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-banner-videos'] })
      setEditTarget(null)
      addToast({ variant: 'success', title: 'Banner video details updated' })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: 'Failed to update details',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const replaceMutation = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) => {
      setReplaceProgress(0)
      return bannerVideoService.replaceVideo(id, file, (pct) => setReplaceProgress(pct))
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-banner-videos'] })
      setReplaceTargetId(null)
      setReplaceProgress(null)
      addToast({ variant: 'success', title: 'Banner video replaced successfully' })
    },
    onError: (err) => {
      setReplaceTargetId(null)
      setReplaceProgress(null)
      addToast({
        variant: 'error',
        title: 'Failed to replace video',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, nextActive }: { id: string; nextActive: boolean }) =>
      bannerVideoService.toggleStatus(id, nextActive),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin-banner-videos'] })
      addToast({
        variant: 'info',
        title: updated.isActive ? 'Banner video activated' : 'Banner video deactivated',
      })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: 'Failed to update status',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => bannerVideoService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-banner-videos'] })
      setDeleteTarget(null)
      addToast({ variant: 'success', title: 'Banner video deleted' })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: 'Failed to delete banner video',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const openEditModal = (video: BannerVideo) => {
    setEditTarget(video)
    setEditTitle(video.title)
    setEditSubtitle(video.subtitle)
    setEditCtaText(video.ctaText)
    setEditCtaLink(video.ctaLink)
    setEditDisplayOrder(video.displayOrder)
    setEditIsActive(video.isActive)
  }

  const handleReplaceFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0]
    e.currentTarget.value = ''
    if (!file || !replaceTargetId) return

    if (!isSupportedBannerVideo(file)) {
      addToast({
        variant: 'error',
        title: 'Unsupported video format',
        description: 'Please select an MP4 or MOV video file.',
      })
      setReplaceTargetId(null)
      return
    }
    replaceMutation.mutate({ id: replaceTargetId, file })
  }

  return (
    <div className="space-y-6">
      {/* Upload Form Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
              <Video className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>Add Banner Section Video on Home Page</CardTitle>
              <CardDescription>
                Upload an MP4 or MOV video for the homepage banner section and configure overlay details.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <input
            ref={fileInputRef}
            type="file"
            accept="video/mp4,video/quicktime,.mp4,.mov"
            onChange={(e) => {
              handleSelectFile(Array.from(e.target.files ?? []))
              e.target.value = ''
            }}
            className="hidden"
          />

          <input
            ref={replaceInputRef}
            type="file"
            accept="video/mp4,video/quicktime,.mp4,.mov"
            onChange={handleReplaceFileChange}
            className="hidden"
          />

          {/* Video File Picker / Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragActive(true)
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragActive(false)
              handleSelectFile(Array.from(e.dataTransfer.files ?? []))
            }}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-7 text-center transition',
              dragActive
                ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-500/10'
                : 'border-slate-300 bg-slate-50/70 hover:border-brand-400 dark:border-slate-700 dark:bg-slate-950/40',
            )}
          >
            <Upload className="mb-2.5 h-8 w-8 text-brand-600 dark:text-brand-400" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Click or drag &amp; drop a banner video here
            </p>
            <p className="mt-1 text-xs text-slate-500">Supports MP4, MOV</p>
          </div>

          {fileError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{fileError}</p>
          )}

          {/* Local Pre-Upload Video Preview */}
          {selectedFile && localPreviewUrl && (
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
                <div className="flex min-w-0 items-center gap-2 text-xs">
                  <FileVideo className="h-4 w-4 shrink-0 text-brand-600" />
                  <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                    {selectedFile.name}
                  </span>
                  <span className="shrink-0 text-slate-400">
                    ({(selectedFile.size / (1024 * 1024)).toFixed(1)} MB)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={clearSelectedFile}
                  disabled={uploadMutation.isPending}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 dark:hover:bg-rose-500/10 cursor-pointer"
                  title="Remove selected video"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <video
                src={localPreviewUrl}
                controls
                playsInline
                preload="metadata"
                className="aspect-video max-h-[280px] w-full bg-black object-contain"
              >
                Your browser does not support video playback.
              </video>
            </div>
          )}

          {/* Metadata Fields */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              label="Title"
              placeholder="e.g. Winter Tailoring Campaign"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <InputField
              label="Subtitle"
              placeholder="e.g. Crafted for modern silhouettes"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
            <InputField
              label="CTA Text"
              placeholder="e.g. Shop Collection"
              value={ctaText}
              onChange={(e) => setCtaText(e.target.value)}
            />
            <InputField
              label="CTA Link"
              placeholder="e.g. /mens"
              value={ctaLink}
              onChange={(e) => setCtaLink(e.target.value)}
            />
            <InputField
              label="Display Order"
              type="number"
              min={1}
              step={1}
              value={displayOrder}
              onChange={(e) => setDisplayOrder(Number(e.target.value))}
            />
            <div className="flex items-end pb-1">
              <div className="w-full">
                <SwitchField
                  label="Active Status"
                  description={isActive ? 'Visible on homepage' : 'Hidden (inactive)'}
                  checked={isActive}
                  onChange={setIsActive}
                />
              </div>
            </div>
          </div>

          {/* Upload Progress */}
          {uploadProgress !== null && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-500">
                <span>Uploading banner video...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full bg-brand-600 transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <Button
              type="button"
              variant="primary"
              isLoading={uploadMutation.isPending}
              disabled={!selectedFile || uploadMutation.isPending}
              leftIcon={<Upload className="h-4 w-4" />}
              onClick={() => uploadMutation.mutate()}
            >
              Upload Banner Video
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Uploaded Banner Videos List */}
      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Homepage Banner Videos</CardTitle>
            <CardDescription>
              Manage uploaded homepage banner videos, edit overlay details, replace videos, or toggle visibility.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => refetch()}
          >
            Refresh
          </Button>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {Array.from({ length: 2 }).map((_, idx) => (
                <Skeleton key={idx} className="h-64 rounded-xl" />
              ))}
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-6 text-center dark:border-rose-900/50 dark:bg-rose-950/30">
              <AlertCircle className="h-6 w-6 text-rose-600 dark:text-rose-400" />
              <div>
                <p className="text-sm font-medium text-rose-800 dark:text-rose-200">
                  Failed to load banner videos
                </p>
                <p className="mt-0.5 text-xs text-rose-600 dark:text-rose-400">
                  {error instanceof Error ? error.message : 'Unable to reach backend API.'}
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
                Retry
              </Button>
            </div>
          ) : bannerVideos.length === 0 ? (
            <EmptyState
              icon={<Video className="h-6 w-6" />}
              title="No homepage banner videos uploaded"
              description="Upload an MP4 or MOV video using the form above to display it on the Wearaah homepage."
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {bannerVideos.map((video) => (
                <div
                  key={video.id}
                  className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div>
                    <div className="relative bg-black">
                      <video
                        src={video.videoUrl}
                        controls
                        playsInline
                        preload="metadata"
                        className="aspect-video w-full object-contain"
                      >
                        Your browser does not support video playback.
                      </video>
                    </div>

                    {replaceTargetId === video.id && replaceProgress !== null && (
                      <div className="border-b border-slate-100 bg-slate-50 px-4 py-2 dark:border-slate-800 dark:bg-slate-950/40">
                        <div className="flex justify-between text-[11px] text-slate-500">
                          <span>Replacing video...</span>
                          <span>{replaceProgress}%</span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className="h-full bg-brand-600 transition-all"
                            style={{ width: `${replaceProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="space-y-2 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {video.title || 'Untitled Banner Video'}
                          </h3>
                          {video.subtitle && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                              {video.subtitle}
                            </p>
                          )}
                        </div>
                        <StatusBadge status={video.isActive ? 'active' : 'inactive'} />
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Order: #{video.displayOrder}</span>
                        {video.ctaText && <span>CTA: {video.ctaText}</span>}
                        {video.ctaLink && <span className="truncate">Link: {video.ctaLink}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/40">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={video.isActive}
                        aria-label={`Toggle ${video.title || 'banner video'} status`}
                        disabled={statusMutation.isPending}
                        onClick={() =>
                          statusMutation.mutate({ id: video.id, nextActive: !video.isActive })
                        }
                        className={cn(
                          'relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-50',
                          video.isActive ? 'bg-brand-700' : 'bg-slate-300 dark:bg-slate-700',
                        )}
                      >
                        <span
                          className={cn(
                            'inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform',
                            video.isActive ? 'translate-x-4.5' : 'translate-x-1',
                          )}
                        />
                      </button>
                      <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                        {video.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        leftIcon={<Eye className="h-3.5 w-3.5" />}
                        onClick={() => setPreviewTarget(video)}
                      >
                        Preview
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                        onClick={() => openEditModal(video)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                        disabled={replaceMutation.isPending}
                        onClick={() => {
                          setReplaceTargetId(video.id)
                          replaceInputRef.current?.click()
                        }}
                      >
                        Replace
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        leftIcon={<Trash2 className="h-3.5 w-3.5 text-rose-500" />}
                        onClick={() => setDeleteTarget(video)}
                        className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewTarget)}
        onClose={() => setPreviewTarget(null)}
        title={previewTarget?.title || 'Banner Video Preview'}
        description={previewTarget?.subtitle || undefined}
        size="xl"
        footer={
          <Button variant="outline" size="sm" onClick={() => setPreviewTarget(null)}>
            Close
          </Button>
        }
      >
        {previewTarget && (
          <div className="space-y-3">
            <div className="overflow-hidden rounded-xl bg-black">
              <video
                src={previewTarget.videoUrl}
                controls
                autoPlay
                playsInline
                className="aspect-video w-full object-contain"
              >
                Your browser does not support video playback.
              </video>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Display Order: #{previewTarget.displayOrder}</span>
              {previewTarget.ctaText && (
                <span>
                  CTA: {previewTarget.ctaText} ({previewTarget.ctaLink || 'No link'})
                </span>
              )}
              <StatusBadge status={previewTarget.isActive ? 'active' : 'inactive'} />
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Details Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Banner Video Details"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={updateDetailsMutation.isPending}
              onClick={() => updateDetailsMutation.mutate()}
            >
              Save Changes
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <InputField
            label="Title"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            placeholder="e.g. Winter Tailoring Campaign"
          />
          <InputField
            label="Subtitle"
            value={editSubtitle}
            onChange={(e) => setEditSubtitle(e.target.value)}
            placeholder="e.g. Crafted for modern silhouettes"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              label="CTA Text"
              value={editCtaText}
              onChange={(e) => setEditCtaText(e.target.value)}
              placeholder="e.g. Shop Collection"
            />
            <InputField
              label="CTA Link"
              value={editCtaLink}
              onChange={(e) => setEditCtaLink(e.target.value)}
              placeholder="e.g. /mens"
            />
          </div>
          <InputField
            label="Display Order"
            type="number"
            min={1}
            step={1}
            value={editDisplayOrder}
            onChange={(e) => setEditDisplayOrder(Number(e.target.value))}
          />
          <SwitchField
            label="Active Status"
            description="Toggle visibility on the Wearaah homepage."
            checked={editIsActive}
            onChange={setEditIsActive}
          />
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        isLoading={deleteMutation.isPending}
        title="Delete Banner Video"
        message={`Are you sure you want to delete "${deleteTarget?.title || 'this banner video'}"? This action cannot be undone.`}
        confirmLabel="Delete Video"
        variant="danger"
      />
    </div>
  )
}

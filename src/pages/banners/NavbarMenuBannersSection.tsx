import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  Film,
  Image as ImageIcon,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmModal,
  Skeleton,
  StatusBadge,
} from '@/components/common'
import {
  navbarMenuBannerService,
  validateNavbarMediaFile,
  type AdminNavbarMenuBanner,
  type NavbarMediaType,
} from '@/services/navbarMenuBannerService'
import { useToastStore } from '@/store/useToastStore'
import type { NavbarMenuBannerKey } from '@/types'
import { cn } from '@/utils/format'

interface NavbarSlotConfig {
  key: NavbarMenuBannerKey
  cardTitle: string
  bannerTitle: string
  description: string
}

const NAVBAR_SLOTS: NavbarSlotConfig[] = [
  {
    key: 'mens',
    cardTitle: "MEN'S MENU BANNER",
    bannerTitle: "Men's Menu Banner",
    description: "Shown when hovering over MEN'S in the storefront navbar.",
  },
  {
    key: 'new_arrivals',
    cardTitle: 'NEW ARRIVALS MENU BANNER',
    bannerTitle: 'New Arrivals Menu Banner',
    description: 'Shown when hovering over NEW ARRIVALS in the storefront navbar.',
  },
  {
    key: 'sale',
    cardTitle: 'SALE MENU BANNER',
    bannerTitle: 'Sale Menu Banner',
    description: 'Shown when hovering over SALE in the storefront navbar.',
  },
  {
    key: 'combos',
    cardTitle: 'COMBOS MENU BANNER',
    bannerTitle: 'Combos Menu Banner',
    description: 'Shown when hovering over COMBOS in the storefront navbar.',
  },
]

interface NavbarMenuBannerCardProps {
  slot: NavbarSlotConfig
  banner: AdminNavbarMenuBanner | null
}

function NavbarMenuBannerCard({ slot, banner }: NavbarMenuBannerCardProps) {
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [mediaType, setMediaType] = useState<NavbarMediaType>(banner?.mediaType ?? 'image')
  const [previewUrl, setPreviewUrl] = useState<string>(banner?.mediaUrl ?? '')
  const [previewMediaType, setPreviewMediaType] = useState<NavbarMediaType>(
    banner?.mediaType ?? 'image',
  )
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [isActive, setIsActive] = useState<boolean>(banner?.isActive ?? true)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)

  useEffect(() => {
    return () => {
      if (previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!banner) {
        if (!pendingFile) {
          throw new Error('Please select an image or video file to upload.')
        }
        setUploadProgress(0)
        return navbarMenuBannerService.create(
          {
            menuType: slot.key,
            mediaType,
            media: pendingFile,
            isActive,
          },
          (pct) => setUploadProgress(pct),
        )
      }

      if (pendingFile) {
        setUploadProgress(0)
        const replaced = await navbarMenuBannerService.replaceMedia(
          banner.id,
          pendingFile,
          mediaType,
          (pct) => setUploadProgress(pct),
        )
        if (isActive !== replaced.isActive) {
          return navbarMenuBannerService.toggleStatus(banner.id, isActive)
        }
        return replaced
      }

      return navbarMenuBannerService.updateDetails(banner.id, {
        menuType: slot.key,
        mediaType,
        isActive,
      })
    },
    onSuccess: (saved) => {
      if (previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl)
      }
      setPendingFile(null)
      setUploadProgress(null)
      setPreviewUrl(saved.mediaUrl)
      setPreviewMediaType(saved.mediaType)
      setMediaType(saved.mediaType)
      setIsActive(saved.isActive)
      queryClient.invalidateQueries({ queryKey: ['navbar-menu-banners'] })
      addToast({
        variant: 'success',
        title: `${slot.bannerTitle} saved`,
        description: banner ? 'Updated on server.' : 'Uploaded and saved on server.',
      })
    },
    onError: (err) => {
      setUploadProgress(null)
      addToast({
        variant: 'error',
        title: `Failed to save ${slot.bannerTitle}`,
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const statusMutation = useMutation({
    mutationFn: (nextActive: boolean) => {
      if (!banner) throw new Error('Banner not created yet')
      return navbarMenuBannerService.toggleStatus(banner.id, nextActive)
    },
    onSuccess: (updated) => {
      setIsActive(updated.isActive)
      queryClient.invalidateQueries({ queryKey: ['navbar-menu-banners'] })
      addToast({
        variant: 'info',
        title: `${slot.bannerTitle} ${updated.isActive ? 'activated' : 'deactivated'}`,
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
    mutationFn: () => {
      if (!banner) throw new Error('No banner to delete')
      return navbarMenuBannerService.remove(banner.id)
    },
    onSuccess: () => {
      if (previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl)
      }
      setDeleteOpen(false)
      setPendingFile(null)
      setPreviewUrl('')
      setIsActive(true)
      queryClient.invalidateQueries({ queryKey: ['navbar-menu-banners'] })
      addToast({
        variant: 'success',
        title: `${slot.bannerTitle} deleted`,
      })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: `Failed to delete ${slot.bannerTitle}`,
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.currentTarget.value = ''
    if (!file) return

    const validationError = validateNavbarMediaFile(file, mediaType)
    if (validationError) {
      addToast({
        variant: 'error',
        title: 'Invalid media file',
        description: validationError,
      })
      return
    }

    if (previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl)
    }

    setPendingFile(file)
    setPreviewUrl(URL.createObjectURL(file))
    setPreviewMediaType(mediaType)
  }

  const handleClearPending = () => {
    if (previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl)
    }
    setPendingFile(null)
    setPreviewUrl(banner?.mediaUrl ?? '')
    setPreviewMediaType(banner?.mediaType ?? 'image')
    setMediaType(banner?.mediaType ?? 'image')
  }

  const hasPreview = Boolean(previewUrl)
  const canSave = Boolean(pendingFile) && !saveMutation.isPending
  const acceptAttr =
    mediaType === 'image'
      ? '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp'
      : '.mp4,.mov,.webm,.m4v,video/mp4,video/quicktime,video/webm,video/x-m4v'

  return (
    <Card className="flex flex-col justify-between">
      <CardHeader className="flex-row items-start justify-between gap-2 pb-3">
        <div>
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-800 dark:text-slate-100">
            {slot.cardTitle}
          </CardTitle>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {slot.description}
          </p>
        </div>
        {banner && <StatusBadge status={isActive ? 'active' : 'inactive'} />}
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between space-y-4">
        {/* Media Type Selector */}
        <div className="space-y-1.5">
          <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-300">
            Media Type
          </span>
          <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={() => {
                setMediaType('image')
                if (pendingFile) handleClearPending()
              }}
              className={cn(
                'inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition cursor-pointer',
                mediaType === 'image'
                  ? 'bg-brand-700 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100',
              )}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Image
            </button>
            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={() => {
                setMediaType('video')
                if (pendingFile) handleClearPending()
              }}
              className={cn(
                'inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition cursor-pointer',
                mediaType === 'video'
                  ? 'bg-brand-700 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100',
              )}
            >
              <Film className="h-3.5 w-3.5" />
              Video
            </button>
          </div>
        </div>

        {/* Media Preview / Upload Area */}
        <div className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept={acceptAttr}
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="mx-auto w-full max-w-[190px]">
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60">
              {hasPreview ? (
                previewMediaType === 'video' ? (
                  <video
                    src={previewUrl}
                    controls
                    playsInline
                    preload="metadata"
                    className="h-full w-full bg-black object-cover"
                  >
                    Your browser does not support video playback.
                  </video>
                ) : (
                  <img
                    src={previewUrl}
                    alt={slot.bannerTitle}
                    className="h-full w-full object-cover object-top"
                  />
                )
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 p-4 text-center transition hover:bg-slate-100/80 dark:hover:bg-slate-800/50"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                    {mediaType === 'video' ? (
                      <Film className="h-5 w-5" />
                    ) : (
                      <ImageIcon className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                      Upload {mediaType === 'video' ? 'Video' : 'Image'}
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      {mediaType === 'video'
                        ? 'MP4, MOV, WEBM, M4V (max 100 MB)'
                        : 'JPG, JPEG, PNG, WEBP (max 10 MB)'}
                    </p>
                  </div>
                </button>
              )}
            </div>
          </div>

          {uploadProgress !== null && (
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Uploading {mediaType}...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full bg-brand-700 transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Media Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {hasPreview ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={saveMutation.isPending}
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Replace {mediaType === 'video' ? 'Video' : 'Image'}
                </Button>
                {pendingFile && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={saveMutation.isPending}
                    onClick={handleClearPending}
                  >
                    Discard
                  </Button>
                )}
              </>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={saveMutation.isPending}
                leftIcon={<Upload className="h-3.5 w-3.5" />}
                onClick={() => fileInputRef.current?.click()}
              >
                Upload {mediaType === 'video' ? 'Video' : 'Image'}
              </Button>
            )}
          </div>
        </div>

        {/* Status Toggle, Save & Delete */}
        <div className="space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                Active Status
              </p>
              <p className="text-[11px] text-slate-400">
                {isActive ? 'Visible in navbar menu' : 'Inactive (hidden)'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              aria-label={`Toggle ${slot.bannerTitle} active status`}
              disabled={statusMutation.isPending || saveMutation.isPending}
              onClick={() => {
                const next = !isActive
                setIsActive(next)
                if (banner && !pendingFile) {
                  statusMutation.mutate(next)
                }
              }}
              className={cn(
                'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500/30 disabled:opacity-50',
                isActive ? 'bg-brand-700' : 'bg-slate-200 dark:bg-slate-700',
              )}
            >
              <span
                className={cn(
                  'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
                  isActive ? 'translate-x-6' : 'translate-x-1',
                )}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            {banner ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={deleteMutation.isPending || saveMutation.isPending}
                leftIcon={<Trash2 className="h-3.5 w-3.5 text-rose-500" />}
                onClick={() => setDeleteOpen(true)}
                className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
              >
                Delete
              </Button>
            ) : (
              <span className="text-[11px] text-slate-400">
                {pendingFile ? 'Ready to upload' : 'Not configured'}
              </span>
            )}

            <Button
              type="button"
              variant="primary"
              size="sm"
              leftIcon={<Save className="h-3.5 w-3.5" />}
              disabled={!canSave}
              isLoading={saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              {banner ? 'Update Media' : 'Upload & Save'}
            </Button>
          </div>
        </div>
      </CardContent>

      <ConfirmModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
        isLoading={deleteMutation.isPending}
        title="Delete Navbar Menu Banner"
        message={`Are you sure you want to delete "${slot.bannerTitle}"?`}
        confirmLabel="Delete Banner"
        variant="danger"
      />
    </Card>
  )
}

export function NavbarMenuBannersSection() {
  const {
    data: navbarBanners,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['navbar-menu-banners'],
    queryFn: () => navbarMenuBannerService.listAdmin(),
  })

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Navbar Menu Banners
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Upload and manage mega menu images or videos for MEN&apos;S, NEW ARRIVALS, SALE, and COMBOS.
          </p>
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
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-[420px] rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-6 text-center dark:border-rose-900/50 dark:bg-rose-950/30">
          <AlertCircle className="h-6 w-6 text-rose-600 dark:text-rose-400" />
          <div>
            <p className="text-sm font-medium text-rose-800 dark:text-rose-200">
              Failed to load navbar menu banners
            </p>
            <p className="mt-0.5 text-xs text-rose-600 dark:text-rose-400">
              {error instanceof Error ? error.message : 'Unable to reach backend API.'}
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {NAVBAR_SLOTS.map((slot) => {
            const currentBanner = navbarBanners?.[slot.key] ?? null
            return (
              <NavbarMenuBannerCard
                key={`${slot.key}-${currentBanner?.id ?? 'new'}-${currentBanner?.updatedAt ?? ''}`}
                slot={slot}
                banner={currentBanner}
              />
            )
          })}
        </div>
      )}
    </section>
  )
}

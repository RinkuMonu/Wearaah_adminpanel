import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Image as ImageIcon, RefreshCw, Save, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button, Card, CardContent, CardHeader, CardTitle, Skeleton } from '@/components/common'
import { bannerService } from '@/services/bannerService'
import { useToastStore } from '@/store/useToastStore'
import type { NavbarMenuBanner, NavbarMenuBannerKey } from '@/types'
import { cn } from '@/utils/format'

const ACCEPTED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])
const ACCEPTED_EXT_REGEX = /\.(jpe?g|png|webp)$/i

interface NavbarSlotConfig {
  key: NavbarMenuBannerKey
  cardTitle: string
  bannerTitle: string
  menuLabel: string
  description: string
}

const NAVBAR_SLOTS: NavbarSlotConfig[] = [
  {
    key: 'mens',
    cardTitle: "MEN'S MENU BANNER",
    bannerTitle: "Men's Menu Banner",
    menuLabel: "MEN'S mega menu",
    description: "Shown on the right side when hovering over MEN'S in the storefront navbar.",
  },
  {
    key: 'new-arrivals',
    cardTitle: 'NEW ARRIVALS MENU BANNER',
    bannerTitle: 'New Arrivals Menu Banner',
    menuLabel: 'NEW ARRIVALS mega menu',
    description: 'Shown on the right side when hovering over NEW ARRIVALS in the storefront navbar.',
  },
  {
    key: 'sale',
    cardTitle: 'SALE MENU BANNER',
    bannerTitle: 'Sale Menu Banner',
    menuLabel: 'SALE mega menu',
    description: 'Shown on the right side when hovering over SALE in the storefront navbar.',
  },
]

interface NavbarMenuBannerCardProps {
  slot: NavbarSlotConfig
  banner: NavbarMenuBanner | null
}

function NavbarMenuBannerCard({ slot, banner }: NavbarMenuBannerCardProps) {
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [previewUrl, setPreviewUrl] = useState<string>(banner?.image ?? '')
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [removed, setRemoved] = useState(false)
  const [enabled, setEnabled] = useState<boolean>(banner?.enabled ?? true)

  const saveMutation = useMutation({
    mutationFn: () =>
      bannerService.saveNavbarBanner({
        key: slot.key,
        title: slot.bannerTitle,
        imageFile: pendingFile,
        imageUrl: removed ? '' : banner?.image || '',
        enabled,
        existingId: banner?.id,
      }),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['navbar-menu-banners'] })
      setPendingFile(null)
      setRemoved(false)
      if (saved) {
        setPreviewUrl(saved.image)
        setEnabled(saved.enabled)
        addToast({
          variant: 'success',
          title: `${slot.bannerTitle} saved`,
          description: `Updated for ${slot.menuLabel}.`,
        })
      } else {
        setPreviewUrl('')
        addToast({
          variant: 'info',
          title: `${slot.bannerTitle} removed`,
          description: 'Storefront mega menu will use the default image.',
        })
      }
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: `Failed to save ${slot.bannerTitle}`,
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.currentTarget.value = ''
    if (!file) return

    const validMime = ACCEPTED_MIME_TYPES.has(file.type.toLowerCase())
    const validExt = ACCEPTED_EXT_REGEX.test(file.name)
    if (!validMime && !validExt) {
      addToast({
        variant: 'error',
        title: 'Unsupported image format',
        description: 'Please upload a JPG, JPEG, PNG, or WEBP image.',
      })
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result)
        setPendingFile(file)
        setRemoved(false)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleRemoveImage = () => {
    setPreviewUrl('')
    setPendingFile(null)
    if (banner?.id) {
      setRemoved(true)
    } else {
      setRemoved(false)
    }
  }

  const hasImage = Boolean(previewUrl)
  const isDirty =
    Boolean(pendingFile) ||
    removed ||
    (Boolean(banner) && enabled !== (banner?.enabled ?? true))

  const canSave = isDirty && (hasImage || Boolean(banner?.id))

  return (
    <Card className="flex flex-col justify-between">
      <CardHeader className="flex-row items-center justify-between gap-2 pb-3">
        <div>
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-800 dark:text-slate-100">
            {slot.cardTitle}
          </CardTitle>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {slot.description}
          </p>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between space-y-4">
        {/* Image Preview / Upload Area (3:4 aspect matching mega menu container) */}
        <div className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="mx-auto w-full max-w-[190px]">
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60">
              {hasImage ? (
                <img
                  src={previewUrl}
                  alt={slot.bannerTitle}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 p-4 text-center transition hover:bg-slate-100/80 dark:hover:bg-slate-800/50"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                    <ImageIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                      Upload Image
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      JPG, JPEG, PNG, WEBP
                    </p>
                  </div>
                </button>
              )}
            </div>
          </div>

          {/* Image Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {hasImage ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Replace Image
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<Trash2 className="h-3.5 w-3.5 text-rose-500" />}
                  onClick={handleRemoveImage}
                  className="text-rose-600 hover:border-rose-200 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                >
                  Remove Image
                </Button>
              </>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<Upload className="h-3.5 w-3.5" />}
                onClick={() => fileInputRef.current?.click()}
              >
                Upload Image
              </Button>
            )}
          </div>
        </div>

        {/* Status Toggle & Independent Save */}
        <div className="space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                Banner Status
              </p>
              <p className="text-[11px] text-slate-400">
                {enabled ? 'Active in mega menu' : 'Inactive (uses fallback)'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label={`Toggle ${slot.bannerTitle} active status`}
              onClick={() => setEnabled((prev) => !prev)}
              className={cn(
                'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500/30',
                enabled ? 'bg-brand-700' : 'bg-slate-200 dark:bg-slate-700',
              )}
            >
              <span
                className={cn(
                  'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
                  enabled ? 'translate-x-6' : 'translate-x-1',
                )}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span
              className={cn(
                'text-[11px] font-medium',
                isDirty
                  ? 'text-amber-600 dark:text-amber-400'
                  : banner
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-400',
              )}
            >
              {isDirty ? 'Unsaved changes' : banner ? 'Saved' : 'Not configured'}
            </span>
            <Button
              type="button"
              variant="primary"
              size="sm"
              leftIcon={<Save className="h-3.5 w-3.5" />}
              disabled={!canSave}
              isLoading={saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              Save
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function NavbarMenuBannersSection() {
  const { data: navbarBanners, isLoading } = useQuery({
    queryKey: ['navbar-menu-banners'],
    queryFn: () => bannerService.listNavbarBanners(),
  })

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Navbar Menu Banners
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Upload and manage mega menu banner images for MEN&apos;S, NEW ARRIVALS, and SALE navigation items.
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-96 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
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

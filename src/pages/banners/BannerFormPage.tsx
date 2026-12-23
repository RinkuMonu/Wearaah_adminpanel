
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Eye, FileVideo, ImagePlus, RefreshCw, Save, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  InputField,
  SelectField,
  Skeleton,
  SwitchField,
  TextareaField,
} from '@/components/common'
import { BannerPreviewModal } from '@/pages/banners/BannerPreviewModal'
import {
  BANNER_TYPE_OPTIONS,
  CLOTHING_ITEM_OPTIONS,
  DEFAULT_BANNER_CATEGORY,
  isSupportedBannerImage,
  NAVBAR_MENU_SLOT_OPTIONS,
  PLACEMENT_OPTIONS,
  readBannerFileAsDataUrl,
} from '@/pages/banners/bannerUtils'
import { bannerService, computeBannerStatus } from '@/services/bannerService'
import { categoryBannerVideoService } from '@/services/categoryBannerVideoService'
import { navbarMenuBannerService } from '@/services/navbarMenuBannerService'
import { useToastStore } from '@/store/useToastStore'
import type {
  BannerPlacement,
  BannerType,
  NavbarMenuBannerKey,
  StorefrontBanner,
} from '@/types'

interface BannerFormState {
  title: string
  description: string
  category: string
  clothingItem: string
  bannerType: BannerType
  desktopImage: string
  mobileImage: string
  heading: string
  subheading: string
  ctaText: string
  ctaLink: string
  hideOverlayContent: boolean
  placement: BannerPlacement
  navbarMenuSlot: NavbarMenuBannerKey
  displayOrder: number
  startDate: string
  endDate: string
  enabled: boolean
}

function ImageUploadBox({
  label,
  hint,
  value,
  error,
  aspectClass,
  required = true,
  onChange,
  onError,
}: {
  label: string
  hint: string
  value: string
  error?: string
  aspectClass: string
  required?: boolean
  onChange: (nextUrl: string) => void
  onError: (msg: string) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget
    const file = input.files?.[0]

    input.value = ''

    if (!file) return

    if (!isSupportedBannerImage(file)) {
      onError(
        `Unsupported file "${file.name}". Please upload JPG, JPEG, PNG, or WEBP.`,
      )
      return
    }

    try {
      const dataUrl = await readBannerFileAsDataUrl(file)
      onChange(dataUrl)
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Unable to read image file.',
      )
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
          {label}{' '}
          {required ? (
            <span className="text-rose-500">*</span>
          ) : (
            <span className="text-slate-400 font-normal">(optional)</span>
          )}
        </label>

        <span className="text-[11px] text-slate-400">{hint}</span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      {value ? (
        <div className="space-y-2">
          <div
            className={`relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950 ${aspectClass}`}
          >
            <img
              src={value}
              alt={label}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => inputRef.current?.click()}
            >
              Replace Image
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={<Trash2 className="h-3.5 w-3.5 text-rose-500" />}
              onClick={() => onChange('')}
            >
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={`flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 p-4 text-center text-slate-500 transition hover:border-brand-500 hover:bg-brand-50/40 hover:text-brand-700 dark:border-slate-800 dark:bg-slate-950/40 ${aspectClass}`}
        >
          <ImagePlus className="h-6 w-6" />
          <span className="text-xs font-medium">Upload {label}</span>
          <span className="text-[11px] text-slate-400">
            JPG, JPEG, PNG, or WEBP
          </span>
        </button>
      )}

      {error && (
        <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
      )}
    </div>
  )
}

const ACCEPTED_VIDEO_EXT = /\.(mp4|mov|webm|m4v|ogv|ogg)$/i

function VideoUploadBox({
  label,
  hint,
  value,
  error,
  aspectClass,
  required = true,
  onChange,
  onError,
}: {
  label: string
  hint: string
  value: string
  error?: string
  aspectClass: string
  required?: boolean
  onChange: (nextUrl: string, file: File | null) => void
  onError: (msg: string) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return

    if (!file.type.startsWith('video/') && !ACCEPTED_VIDEO_EXT.test(file.name)) {
      onError(
        `Unsupported file "${file.name}". Please upload MP4, MOV, WEBM, M4V, or OGG.`,
      )
      return
    }

    if (value.startsWith('blob:')) {
      URL.revokeObjectURL(value)
    }

    onChange(URL.createObjectURL(file), file)
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
          {label}{' '}
          {required ? (
            <span className="text-rose-500">*</span>
          ) : (
            <span className="text-slate-400 font-normal">(optional)</span>
          )}
        </label>

        <span className="text-[11px] text-slate-400">{hint}</span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="video/mp4,video/quicktime,video/webm,video/x-m4v,video/ogg,.mp4,.mov,.webm,.m4v,.ogv,.ogg"
        onChange={handleFileChange}
        className="hidden"
      />

      {value ? (
        <div className="space-y-2">
          <div
            className={`relative overflow-hidden rounded-xl border border-slate-200 bg-black dark:border-slate-800 ${aspectClass}`}
          >
            <video
              src={value}
              controls
              playsInline
              preload="metadata"
              className="h-full w-full object-cover"
            >
              Your browser does not support video playback.
            </video>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => inputRef.current?.click()}
            >
              Replace Video
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={<Trash2 className="h-3.5 w-3.5 text-rose-500" />}
              onClick={() => {
                if (value.startsWith('blob:')) {
                  URL.revokeObjectURL(value)
                }
                onChange('', null)
              }}
            >
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={`flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 p-4 text-center text-slate-500 transition hover:border-brand-500 hover:bg-brand-50/40 hover:text-brand-700 dark:border-slate-800 dark:bg-slate-950/40 ${aspectClass}`}
        >
          <FileVideo className="h-6 w-6" />
          <span className="text-xs font-medium">Upload {label}</span>
          <span className="text-[11px] text-slate-400">
            MP4, MOV, WEBM, M4V, or OGG
          </span>
        </button>
      )}

      {error && (
        <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
      )}
    </div>
  )
}

function isVideoMediaUrl(url: string): boolean {
  return (
    /\.(mp4|mov|webm|m4v|ogv|ogg)(\?|#|$)/i.test(url) ||
    url.startsWith('data:video/')
  )
}

function NavbarMediaUploadBox({
  label,
  hint,
  value,
  isVideoFile,
  error,
  onChange,
  onError,
}: {
  label: string
  hint: string
  value: string
  isVideoFile: boolean
  error?: string
  onChange: (nextUrl: string, file: File | null, isVideo: boolean) => void
  onError: (msg: string) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return

    const isVideo = file.type.startsWith('video/') || ACCEPTED_VIDEO_EXT.test(file.name)
    const isImage = isSupportedBannerImage(file)

    if (!isVideo && !isImage) {
      onError(
        `Unsupported file "${file.name}". Please upload an image (JPG, PNG, WEBP) or video (MP4, MOV, WEBM).`,
      )
      return
    }

    if (value.startsWith('blob:')) {
      URL.revokeObjectURL(value)
    }

    if (isVideo) {
      onChange(URL.createObjectURL(file), file, true)
      return
    }

    try {
      const dataUrl = await readBannerFileAsDataUrl(file)
      onChange(dataUrl, file, false)
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to read image file.')
    }
  }

  const showVideoPreview = Boolean(value) && (isVideoFile || isVideoMediaUrl(value))

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
          {label} <span className="text-rose-500">*</span>
        </label>
        <span className="text-[11px] text-slate-400">{hint}</span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm,video/x-m4v,video/ogg,.mp4,.mov,.webm,.m4v,.ogv,.ogg"
        onChange={handleFileChange}
        className="hidden"
      />

      {value ? (
        <div className="space-y-2">
          <div className="relative mx-auto aspect-[3/4] w-full max-w-[260px] overflow-hidden rounded-xl border border-slate-200 bg-black dark:border-slate-800">
            {showVideoPreview ? (
              <video
                src={value}
                controls
                playsInline
                preload="metadata"
                className="h-full w-full object-cover"
              >
                Your browser does not support video playback.
              </video>
            ) : (
              <img
                src={value}
                alt={label}
                className="h-full w-full object-cover object-top"
              />
            )}
          </div>

          <div className="flex items-center justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => inputRef.current?.click()}
            >
              Replace Media
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={<Trash2 className="h-3.5 w-3.5 text-rose-500" />}
              onClick={() => {
                if (value.startsWith('blob:')) {
                  URL.revokeObjectURL(value)
                }
                onChange('', null, false)
              }}
            >
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mx-auto flex aspect-[3/4] w-full max-w-[260px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 p-4 text-center text-slate-500 transition hover:border-brand-500 hover:bg-brand-50/40 hover:text-brand-700 dark:border-slate-800 dark:bg-slate-950/40"
        >
          <ImagePlus className="h-6 w-6" />
          <span className="text-xs font-medium">Upload Image or Video</span>
          <span className="text-[11px] text-slate-400">
            JPG, PNG, WEBP or MP4, MOV, WEBM
          </span>
        </button>
      )}

      {error && (
        <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
      )}
    </div>
  )
}

function BannerFormInner({
  isEdit,
  bannerId,
  initialBanner,
}: {
  isEdit: boolean
  bannerId?: string
  initialBanner?: StorefrontBanner
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)

  const [form, setForm] = useState<BannerFormState>({
    title: initialBanner?.title ?? '',
    description: initialBanner?.description ?? '',
    category: initialBanner?.category || DEFAULT_BANNER_CATEGORY,
    clothingItem: initialBanner?.clothingItem ?? '',
    bannerType: initialBanner?.bannerType ?? 'hero',
    desktopImage: initialBanner?.desktopImage ?? '',
    mobileImage: initialBanner?.mobileImage ?? '',
    heading: initialBanner?.heading ?? '',
    subheading: initialBanner?.subheading ?? '',
    ctaText: initialBanner?.ctaText ?? '',
    ctaLink: initialBanner?.ctaLink ?? '',
    hideOverlayContent: initialBanner?.hideOverlayContent ?? false,
    placement: initialBanner?.placement ?? 'homepage_hero',
    navbarMenuSlot: initialBanner?.navbarMenuSlot ?? 'mens',
    displayOrder: initialBanner?.displayOrder ?? 1,
    startDate: initialBanner?.startDate ?? '',
    endDate: initialBanner?.endDate ?? '',
    enabled: initialBanner?.enabled ?? true,
  })

  const [errors, setErrors] = useState<
    Partial<Record<keyof BannerFormState, string>>
  >({})

  const [previewOpen, setPreviewOpen] = useState(false)
  const [categoryVideoFile, setCategoryVideoFile] = useState<File | null>(null)
  const [navbarMediaFile, setNavbarMediaFile] = useState<File | null>(null)
  const [navbarMediaIsVideo, setNavbarMediaIsVideo] = useState(false)

  const isLoginBanner = form.placement === 'login_banner'
  const isCategoryPageBanner = form.placement === 'category_page'
  const isNavbarMenuBanner = form.placement === 'navbar_menu_banner'

  const saveMutation = useMutation({
    mutationFn: async () => {
      const resolvedCategory = form.category.trim() || DEFAULT_BANNER_CATEGORY
      const resolvedClothingItem = form.clothingItem.trim()

      if (isCategoryPageBanner) {
        if (isEdit && bannerId) {
          const updated = await categoryBannerVideoService.updateDetails(bannerId, {
            category: resolvedCategory,
            clothingItem: resolvedClothingItem,
            displayOrder: form.displayOrder || 1,
            startDate: form.startDate || undefined,
            endDate: form.endDate || undefined,
            isActive: form.enabled,
          })
          if (categoryVideoFile) {
            return categoryBannerVideoService.replaceVideo(bannerId, categoryVideoFile)
          }
          return updated
        }

        if (!categoryVideoFile) {
          throw new Error('Category video is required.')
        }

        return categoryBannerVideoService.create({
          video: categoryVideoFile,
          category: resolvedCategory,
          clothingItem: resolvedClothingItem,
          displayOrder: form.displayOrder || 1,
          startDate: form.startDate || undefined,
          endDate: form.endDate || undefined,
          isActive: form.enabled,
        })
      }

      if (isNavbarMenuBanner) {
        const mediaType = navbarMediaIsVideo ? 'video' : 'image'
        if (isEdit && bannerId) {
          if (navbarMediaFile) {
            return navbarMenuBannerService.replaceMedia(bannerId, navbarMediaFile, mediaType)
          }
          return navbarMenuBannerService.updateDetails(bannerId, {
            menuType: form.navbarMenuSlot,
            mediaType,
            isActive: form.enabled,
          })
        }
        if (!navbarMediaFile) {
          throw new Error('Please upload an image or video for the navbar menu banner.')
        }
        return navbarMenuBannerService.create({
          menuType: form.navbarMenuSlot,
          mediaType,
          media: navbarMediaFile,
          isActive: form.enabled,
        })
      }

      const payload = {
        ...form,
        category: resolvedCategory,
        clothingItem: resolvedClothingItem,
        heading: resolvedClothingItem,
        subheading: resolvedCategory,
        hideOverlayContent: false,
        title: form.title.trim() || [resolvedCategory, resolvedClothingItem].filter(Boolean).join(' - '),
      }

      if (isEdit && bannerId) {
        return bannerService.update(bannerId, payload)
      }

      return bannerService.create(payload)
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['storefront-banners'],
      })
      queryClient.invalidateQueries({
        queryKey: ['navbar-menu-banners'],
      })
      if (bannerId) {
        queryClient.invalidateQueries({
          queryKey: ['storefront-banner', bannerId],
        })
      }

      addToast({
        variant: 'success',
        title: isEdit ? 'Banner updated' : 'Banner created',
      })

      navigate('/banners')
    },

    onError: (err) => {
      addToast({
        variant: 'error',
        title: 'Failed to save banner',
        description:
          err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const clearError = (key: keyof BannerFormState) => {
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const nextErrors: Partial<Record<keyof BannerFormState, string>> = {}

    if (!isLoginBanner && !isCategoryPageBanner && !isNavbarMenuBanner && !form.title.trim()) {
      nextErrors.title = 'Banner title is required.'
    }

    if (isCategoryPageBanner && !form.clothingItem.trim()) {
      nextErrors.clothingItem = 'Clothing item is required.'
    }

    if (!form.desktopImage) {
      nextErrors.desktopImage = isCategoryPageBanner
        ? 'Category video is required.'
        : isNavbarMenuBanner
          ? 'Please upload an image or video for the navbar menu banner.'
          : 'Desktop banner image is required.'
    }

    if (!isLoginBanner && !isCategoryPageBanner && !isNavbarMenuBanner && !form.mobileImage) {
      nextErrors.mobileImage = 'Mobile banner image is required.'
    }

    if (
      !isLoginBanner &&
      (form.displayOrder < 1 || Number.isNaN(form.displayOrder))
    ) {
      nextErrors.displayOrder = 'Display order must be 1 or greater.'
    }

    if (
      !isLoginBanner &&
      form.startDate &&
      form.endDate &&
      form.endDate < form.startDate
    ) {
      nextErrors.endDate = 'End date must be on or after the start date.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)

      addToast({
        variant: 'error',
        title: 'Please check required fields',
      })

      return
    }

    setErrors({})

    // All banner placements, including Login Banner, save through backend API.
    saveMutation.mutate()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate('/banners')}
          >
            Back
          </Button>

          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {isEdit ? 'Edit Banner' : 'Add New Banner'}
            </h1>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure storefront artwork, overlay copy, placement, and schedule.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="md"
          leftIcon={<Eye className="h-4 w-4" />}
          onClick={() => setPreviewOpen(true)}
        >
          Preview Banner
        </Button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-6 lg:grid-cols-3"
      >
        {/* Left 2 Columns */}
        <div className="space-y-6 lg:col-span-2">
          {/* Basic Information */}
          {!isLoginBanner && (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Basic Information</CardTitle>
                  <CardDescription>
                    Internal title and campaign classification
                  </CardDescription>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {!isCategoryPageBanner && !isNavbarMenuBanner && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InputField
                      label="Banner Title"
                      required
                      placeholder="e.g. Winter Merino Tailoring Hero"
                      value={form.title}
                      error={errors.title}
                      onChange={(e) => {
                        clearError('title')
                        setForm({ ...form, title: e.target.value })
                      }}
                    />

                    <SelectField
                      label="Banner Type"
                      value={form.bannerType}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          bannerType: e.target.value as BannerType,
                        })
                      }
                      options={BANNER_TYPE_OPTIONS}
                    />
                  </div>
                )}

                {isNavbarMenuBanner ? (
                  <div className="space-y-4">
                    <SelectField
                      label="Navbar Menu Item"
                      required
                      value={form.navbarMenuSlot}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          navbarMenuSlot: e.target.value as NavbarMenuBannerKey,
                        })
                      }
                      options={NAVBAR_MENU_SLOT_OPTIONS}
                    />

                    <NavbarMediaUploadBox
                      label="Navbar Mega Menu Media (Image or Video)"
                      hint="3:4 aspect • Image or Video"
                      value={form.desktopImage}
                      isVideoFile={navbarMediaIsVideo}
                      error={errors.desktopImage}
                      onChange={(val, file, isVideo) => {
                        clearError('desktopImage')
                        setNavbarMediaFile(file)
                        setNavbarMediaIsVideo(isVideo)
                        setForm({
                          ...form,
                          desktopImage: val,
                          mobileImage: val,
                        })
                      }}
                      onError={(msg) => {
                        setErrors((prev) => ({ ...prev, desktopImage: msg }))
                        addToast({
                          variant: 'error',
                          title: 'Invalid media file',
                          description: msg,
                        })
                      }}
                    />
                  </div>
                ) : isCategoryPageBanner ? (
                  <VideoUploadBox
                    label="Category Video"
                    hint="Upload one video for this category banner"
                    aspectClass="aspect-[16/7]"
                    value={form.desktopImage}
                    error={errors.desktopImage}
                    onChange={(val, file) => {
                      clearError('desktopImage')
                      setCategoryVideoFile(file)
                      setForm({
                        ...form,
                        desktopImage: val,
                        mobileImage: val,
                      })
                    }}
                    onError={(msg) => {
                      setErrors((prev) => ({
                        ...prev,
                        desktopImage: msg,
                      }))

                      addToast({
                        variant: 'error',
                        title: 'Invalid category video',
                        description: msg,
                      })
                    }}
                  />
                ) : (
                  <TextareaField
                    label="Internal Description"
                    placeholder="Notes about this campaign or target collection..."
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                  />
                )}
              </CardContent>
            </Card>
          )}

          {/* Banner Content */}
          {!isNavbarMenuBanner && (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Banner Content</CardTitle>
                  <CardDescription>
                    Select the category and clothing item displayed over the banner image
                  </CardDescription>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <InputField
                    label="Category"
                    value={form.category || DEFAULT_BANNER_CATEGORY}
                    readOnly
                    className="bg-slate-50 text-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  />

                  <SelectField
                    label="Clothing Item"
                    required={isCategoryPageBanner}
                    value={form.clothingItem}
                    error={errors.clothingItem}
                    onChange={(e) => {
                      clearError('clothingItem')
                      setForm({ ...form, clothingItem: e.target.value })
                    }}
                    options={[
                      { label: 'Select clothing item', value: '' },
                      ...CLOTHING_ITEM_OPTIONS,
                    ]}
                  />
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column: Placement & Display Settings */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Placement &amp; Schedule</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              <SelectField
                label="Banner Placement"
                value={form.placement}
                onChange={(e) => {
                  const nextPlacement = e.target.value as BannerPlacement

                  if (nextPlacement === 'login_banner') {
                    clearError('title')
                    clearError('mobileImage')
                    clearError('displayOrder')
                  }

                  setForm({ ...form, placement: nextPlacement })
                }}
                options={PLACEMENT_OPTIONS}
              />

              {!isLoginBanner && (
                <>
                  <InputField
                    label="Display Order / Position"
                    type="number"
                    min={1}
                    step={1}
                    value={form.displayOrder}
                    error={errors.displayOrder}
                    onChange={(e) => {
                      clearError('displayOrder')
                      setForm({
                        ...form,
                        displayOrder: Number(e.target.value),
                      })
                    }}
                  />

                  <InputField
                    label="Start Date"
                    type="date"
                    value={form.startDate}
                    onChange={(e) =>
                      setForm({ ...form, startDate: e.target.value })
                    }
                  />
                </>
              )}

              <InputField
                label={isLoginBanner ? 'End Date (optional)' : 'End Date'}
                type="date"
                value={form.endDate}
                error={errors.endDate}
                onChange={(e) => {
                  clearError('endDate')
                  setForm({ ...form, endDate: e.target.value })
                }}
              />

              <SwitchField
                label="Enable Banner"
                description="Turn off to keep this banner saved as a Draft."
                checked={form.enabled}
                onChange={(val) => setForm({ ...form, enabled: val })}
              />
            </CardContent>
          </Card>

          <div className="flex gap-2.5">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => navigate('/banners')}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="primary"
              className="flex-1"
              leftIcon={<Save className="h-4 w-4" />}
              isLoading={saveMutation.isPending}
            >
              {isEdit ? 'Save Changes' : 'Create Banner'}
            </Button>
          </div>
        </div>

        {/* Full-width banner artwork */}
        {!isCategoryPageBanner && !isNavbarMenuBanner && (
          <div className="space-y-6 lg:col-span-3">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Banner Images</CardTitle>
                  <CardDescription>
                    Upload separate artwork for desktop and mobile viewports
                  </CardDescription>
                </div>
              </CardHeader>

              <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/30">
                  <ImageUploadBox
                    label="Mobile Banner Image"
                    hint={
                      isLoginBanner
                        ? 'Optional • Recommended: 750×1000'
                        : 'Recommended: 750×1000'
                    }
                    aspectClass="aspect-[3/4]"
                    required={!isLoginBanner}
                    value={form.mobileImage}
                    error={errors.mobileImage}
                    onChange={(val) => {
                      clearError('mobileImage')
                      setForm({ ...form, mobileImage: val })
                    }}
                    onError={(msg) => {
                      setErrors((prev) => ({
                        ...prev,
                        mobileImage: msg,
                      }))

                      addToast({
                        variant: 'error',
                        title: 'Invalid mobile image',
                        description: msg,
                      })
                    }}
                  />
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/30">
                  <ImageUploadBox
                    label="Desktop Banner Image"
                    hint="Recommended: 1600×600"
                    aspectClass="aspect-[16/7]"
                    value={form.desktopImage}
                    error={errors.desktopImage}
                    onChange={(val) => {
                      clearError('desktopImage')
                      setForm({ ...form, desktopImage: val })
                    }}
                    onError={(msg) => {
                      setErrors((prev) => ({
                        ...prev,
                        desktopImage: msg,
                      }))

                      addToast({
                        variant: 'error',
                        title: 'Invalid desktop image',
                        description: msg,
                      })
                    }}
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </form>

      <BannerPreviewModal
        banner={
          previewOpen
            ? {
              title:
                form.title ||
                [form.category || DEFAULT_BANNER_CATEGORY, form.clothingItem]
                  .filter(Boolean)
                  .join(' - ') ||
                'Untitled Banner',
              desktopImage: form.desktopImage,
              mobileImage: form.mobileImage || form.desktopImage,
              category: form.category || DEFAULT_BANNER_CATEGORY,
              clothingItem: form.clothingItem,
              heading: form.clothingItem || form.heading,
              subheading: form.category || DEFAULT_BANNER_CATEGORY,
              ctaText: form.ctaText,
              ctaLink: form.ctaLink,
              hideOverlayContent: isNavbarMenuBanner,
              placement: form.placement,
              status: computeBannerStatus(
                form.enabled,
                form.startDate,
                form.endDate,
              ),
            }
            : null
        }
        onClose={() => setPreviewOpen(false)}
      />
    </div>
  )
}

export function BannerFormPage() {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const isCategoryVideoSource = searchParams.get('source') === 'category-video'
  const isEdit = Boolean(id)
  const queryClient = useQueryClient()

  const cachedLocalBanner = id
    ? queryClient
      .getQueryData<StorefrontBanner[]>(['storefront-banners'])
      ?.find((b) => b.id === id)
    : undefined

  const { data: existingBanner, isLoading } = useQuery({
    queryKey: ['storefront-banner', id, isCategoryVideoSource],
    queryFn: async () => {
      if (isCategoryVideoSource) {
        return categoryBannerVideoService.getById(id!)
      }
      return (await bannerService.getById(id!)) ?? (await categoryBannerVideoService.getById(id!))
    },
    enabled: isEdit && !id?.startsWith('local-'),
  })

  const resolvedBanner = existingBanner ?? cachedLocalBanner

  if (isEdit && isLoading && !resolvedBanner) {
    return <Skeleton className="h-96 w-full rounded-xl" />
  }

  return (
    <BannerFormInner
      key={resolvedBanner?.id ?? 'new'}
      isEdit={isEdit}
      bannerId={id}
      initialBanner={resolvedBanner}
    />
  )
}

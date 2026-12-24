import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Clock, Flame, ImagePlus, Palette, RotateCcw, Save, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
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
import {
  festivalOfferService,
  type FestivalOfferPlacement,
} from '@/services/festivalOfferService'
import { useToastStore } from '@/store/useToastStore'

interface FestivalPreset {
  label: string
  badgeText: string
  title: string
  description: string
  ctaText: string
  ctaLink: string
  accentColor: string
  backgroundColor: string
}

const FESTIVAL_PRESETS: FestivalPreset[] = [
  {
    label: 'Black Friday',
    badgeText: 'FLASH DEAL ENDS SOON',
    title: 'BLACK FRIDAY',
    description: "Don't miss an additional 10% off your order when you spend ₹500 or more",
    ctaText: 'Shop Black Friday Deals',
    ctaLink: '/productlist?category=sale',
    accentColor: '#ED1C24',
    backgroundColor: '#000000',
  },
  {
    label: 'Diwali Mega Sale',
    badgeText: 'FESTIVE SPECIAL OFFER',
    title: 'DIWALI MEGA SALE',
    description: 'Celebrate with flat 40% off on ethnic & contemporary menswear + extra festive rewards',
    ctaText: 'Shop Diwali Collection',
    ctaLink: '/productlist?category=sale',
    accentColor: '#F59E0B',
    backgroundColor: '#111827',
  },
  {
    label: 'Holi Color Fest',
    badgeText: 'LIMITED TIME OFFER',
    title: 'HOLI COLOR FEST',
    description: 'Brighten your wardrobe with up to 50% off on shirts, tees & casuals',
    ctaText: 'Explore Holi Deals',
    ctaLink: '/productlist?category=sale',
    accentColor: '#EC4899',
    backgroundColor: '#0F172A',
  },
  {
    label: 'Winter Clearance',
    badgeText: 'SEASON END DROP',
    title: 'WINTER COLLECTION',
    description: 'Upgrade your layering — flat 30% off jackets, hoodies & blazers',
    ctaText: 'Shop Winter Deals',
    ctaLink: '/productlist?category=sale',
    accentColor: '#0EA5E9',
    backgroundColor: '#090D16',
  },
]

const PLACEMENT_OPTIONS: Array<{ label: string; value: FestivalOfferPlacement }> = [
  { label: 'Below Hero Banner', value: 'after-hero' },
  { label: 'Below Category Strip', value: 'after-categories-strip' },
  { label: 'Below New Arrival / Top Products', value: 'after-top-products' },
  { label: 'Below Top Categories', value: 'after-top-categories' },
  { label: 'Below Trending Products', value: 'after-trending' },
  { label: 'Below Popular Products', value: 'after-popular' },
  { label: 'Below Joggers Section', value: 'after-joggers' },
  { label: 'Below Hoodies Section', value: 'after-hoodies' },
  { label: 'Below Casual Trousers', value: 'after-trousers' },
  { label: 'Below Blazers & Coats', value: 'after-blazers' },
  { label: 'Below Designer Shirts', value: 'after-shirts' },
  { label: 'Above FAQ (Bottom)', value: 'before-faq' },
]

function parseHexColor(hex: string): [number, number, number] | null {
  const clean = hex.replace('#', '').trim()
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16)
    const g = parseInt(clean[1] + clean[1], 16)
    const b = parseInt(clean[2] + clean[2], 16)
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b]
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b]
  }
  return null
}

function isLightColor(hex: string): boolean {
  const rgb = parseHexColor(hex)
  if (!rgb) return false
  const [r, g, b] = rgb
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.62
}

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function getCountdownParts(endDateIso: string) {
  const diff = Math.max(0, new Date(endDateIso).getTime() - Date.now())
  const totalSeconds = Math.floor(diff / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return { days, hours, minutes, seconds }
}

export function FestivalOfferPage() {
  const queryClient = useQueryClient()
  const addToast = useToastStore((s) => s.addToast)

  const { data: offer, isLoading } = useQuery({
    queryKey: ['festival-offer-admin'],
    queryFn: () => festivalOfferService.getAdmin(),
  })

  const [badgeText, setBadgeText] = useState('FLASH DEAL ENDS SOON')
  const [title, setTitle] = useState('BLACK FRIDAY')
  const [description, setDescription] = useState(
    "Don't miss an additional 10% off your order when you spend ₹500 or more",
  )
  const [ctaText, setCtaText] = useState('Shop Black Friday Deals')
  const [ctaLink, setCtaLink] = useState('/productlist?category=sale')
  const [accentColor, setAccentColor] = useState('#ED1C24')
  const [backgroundColor, setBackgroundColor] = useState('#000000')
  const [backgroundImage, setBackgroundImage] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [placement, setPlacement] = useState<FestivalOfferPlacement>('after-joggers')
  const [endDateInput, setEndDateInput] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [countdown, setCountdown] = useState(() =>
    getCountdownParts(new Date(Date.now() + 3 * 86400000).toISOString()),
  )

  useEffect(() => {
    if (!offer) return
    setBadgeText(offer.badgeText)
    setTitle(offer.title)
    setDescription(offer.description)
    setCtaText(offer.ctaText)
    setCtaLink(offer.ctaLink)
    setAccentColor(offer.accentColor)
    setBackgroundColor(offer.backgroundColor)
    setBackgroundImage(offer.backgroundImage)
    setPlacement(offer.placement || 'after-joggers')
    setEndDateInput(toDatetimeLocalValue(offer.endDate))
    setIsActive(offer.isActive)
    setImageFile(null)
  }, [offer])

  useEffect(() => {
    if (!endDateInput) return
    const update = () => setCountdown(getCountdownParts(new Date(endDateInput).toISOString()))
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [endDateInput])

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!title.trim()) {
        throw new Error('Festival title is required')
      }
      const isoEndDate = endDateInput
        ? new Date(endDateInput).toISOString()
        : new Date(Date.now() + 3 * 86400000).toISOString()

      return festivalOfferService.save({
        badgeText: badgeText.trim(),
        title: title.trim(),
        description: description.trim(),
        ctaText: ctaText.trim() || 'Shop Now',
        ctaLink: ctaLink.trim() || '/productlist?category=sale',
        accentColor,
        backgroundColor,
        backgroundImage,
        placement,
        endDate: isoEndDate,
        isActive,
        imageFile,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['festival-offer-admin'] })
      addToast({ variant: 'success', title: 'Festival offer saved & live on website' })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: err instanceof Error ? err.message : 'Failed to save festival offer',
      })
    },
  })

  const applyPreset = (preset: FestivalPreset) => {
    setBadgeText(preset.badgeText)
    setTitle(preset.title)
    setDescription(preset.description)
    setCtaText(preset.ctaText)
    setCtaLink(preset.ctaLink)
    setAccentColor(preset.accentColor)
    setBackgroundColor(preset.backgroundColor)
    addToast({ variant: 'info', title: `Applied "${preset.label}" template` })
  }

  const handleImagePick = (file?: File) => {
    if (!file) return
    setImageFile(file)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBackgroundImage(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    )
  }

  const isNoBgColor = backgroundColor === 'none' || backgroundColor === 'transparent'
  const resolvedBg = isNoBgColor ? 'transparent' : backgroundColor || '#000000'
  const resolvedAccent = accentColor || '#ED1C24'
  const isLightBg = !backgroundImage && !isNoBgColor && isLightColor(resolvedBg)
  const isLightAccent = isLightColor(resolvedAccent)
  const accentTextColor = isLightAccent ? '#0f172a' : '#ffffff'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white px-5 py-4 shadow-2xs dark:border-slate-800/90 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Festival Offer Banner
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Edit the live countdown flash-deal &amp; festival banner displayed on the Wearaah website homepage.
            </p>
          </div>
        </div>

        <Button
          variant="primary"
          leftIcon={<Save className="h-4 w-4" />}
          isLoading={saveMutation.isPending}
          onClick={() => saveMutation.mutate()}
        >
          Save &amp; Publish
        </Button>
      </div>

      {/* Live Website Preview */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle>Live Website Preview</CardTitle>
              <CardDescription>
                Real-time preview of how the festival banner renders on Wearaah storefront
              </CardDescription>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                isActive
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {isActive ? 'Visible on Website' : 'Hidden on Website'}
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <div
            className="relative overflow-hidden rounded-xl border-y-2 px-5 py-8 transition-all sm:px-8 sm:py-10"
            style={{
              backgroundColor: resolvedBg,
              borderColor: resolvedAccent,
              color: isLightBg ? '#0f172a' : '#ffffff',
            }}
          >
            {backgroundImage && (
              <>
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{ backgroundImage: `url("${backgroundImage}")` }}
                />
                {!isNoBgColor && <div className="absolute inset-0 bg-black/45" />}
              </>
            )}
            <div className="relative z-10 flex flex-col items-center justify-between gap-6 lg:flex-row">
              <div className="flex max-w-lg flex-col items-center text-center lg:items-start lg:text-left">
                {badgeText && (
                  <div
                    className="mb-3 inline-flex items-center gap-1.5 px-3 py-0.5 text-[11px] font-medium uppercase tracking-[0.2em]"
                    style={{ backgroundColor: resolvedAccent, color: accentTextColor }}
                  >
                    <Clock className="h-3 w-3" />
                    <span>{badgeText}</span>
                  </div>
                )}
                <h2
                  className={`mb-2 text-2xl font-normal uppercase tracking-[0.14em] sm:text-3xl ${
                    isLightBg ? 'text-slate-900' : 'text-white'
                  }`}
                >
                  {title || 'FESTIVAL OFFER'}
                </h2>
                <p
                  className={`text-xs font-light uppercase tracking-wider sm:text-sm ${
                    isLightBg ? 'text-slate-600' : 'text-neutral-200'
                  }`}
                >
                  {description}
                </p>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                {[
                  { label: 'Days', value: countdown.days },
                  { label: 'Hours', value: countdown.hours },
                  { label: 'Mins', value: countdown.minutes },
                  { label: 'Secs', value: countdown.seconds },
                ].map((unit, i) => (
                  <div key={unit.label} className="flex items-center gap-2 sm:gap-3">
                    {i > 0 && (
                      <span
                        className={`text-xl ${
                          isLightBg ? 'text-slate-400' : 'text-neutral-300'
                        }`}
                      >
                        :
                      </span>
                    )}
                    <div
                      className={`flex min-w-[54px] flex-col items-center border px-3 py-2.5 sm:min-w-[66px] ${
                        isLightBg
                          ? 'border-slate-200 bg-white/95 shadow-2xs'
                          : 'border-white/15 bg-black/55 backdrop-blur-xs'
                      }`}
                    >
                      <span
                        className="text-2xl font-normal tabular-nums sm:text-3xl"
                        style={{
                          color:
                            isLightBg && isLightAccent
                              ? '#0f172a'
                              : resolvedAccent,
                        }}
                      >
                        {String(unit.value).padStart(2, '0')}
                      </span>
                      <span
                        className={`mt-1 text-[9px] uppercase tracking-widest ${
                          isLightBg ? 'text-slate-500' : 'text-neutral-300'
                        }`}
                      >
                        {unit.label}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div
                className="inline-flex min-h-[42px] items-center justify-center px-6 py-2.5 text-center text-xs font-medium uppercase tracking-[0.15em] shadow-2xs"
                style={{ backgroundColor: resolvedAccent, color: accentTextColor }}
              >
                {ctaText || 'Shop Now'} &rarr;
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Presets */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <Sparkles className="h-4 w-4 text-amber-500" />
            <span>Quick Festival Templates:</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {FESTIVAL_PRESETS.map((preset) => (
              <Button
                key={preset.label}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyPreset(preset)}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Editor Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Offer Content &amp; Call to Action</CardTitle>
              <CardDescription>
                Customize the heading, promotional message, badge, and action button
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InputField
                  label="Badge Text"
                  placeholder="e.g. FLASH DEAL ENDS SOON"
                  value={badgeText}
                  onChange={(e) => setBadgeText(e.target.value)}
                />
                <InputField
                  label="Festival / Offer Title"
                  required
                  placeholder="e.g. DIWALI MEGA SALE"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <TextareaField
                label="Offer Description"
                placeholder="e.g. Don't miss an additional 10% off your order when you spend ₹500 or more"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <InputField
                  label="Button Text (CTA)"
                  placeholder="e.g. Shop Black Friday Deals"
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                />
                <InputField
                  label="Button Redirect Link"
                  placeholder="e.g. /productlist?category=sale"
                  value={ctaLink}
                  onChange={(e) => setCtaLink(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Countdown &amp; Visibility</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <SwitchField
                label="Show Festival Offer on Website"
                description="Toggle off to temporarily hide this section from the homepage."
                checked={isActive}
                onChange={setIsActive}
              />

              <SelectField
                label="Homepage Position (Below Section)"
                value={placement}
                onChange={(e) => setPlacement(e.target.value as FestivalOfferPlacement)}
                options={PLACEMENT_OPTIONS}
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Offer End Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  value={endDateInput}
                  onChange={(e) => setEndDateInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                />
                <p className="text-[11px] text-slate-400">
                  Website countdown ticks live down to this exact date and time.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-brand-500" />
                <CardTitle>Theme &amp; Background</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Accent Color
                  </label>
                  <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 dark:border-slate-800">
                    <input
                      type="color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                      {accentColor}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Background
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setBackgroundColor(isNoBgColor ? '#000000' : 'none')
                      }
                      className={`cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                        isNoBgColor
                          ? 'bg-brand-700 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      None
                    </button>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 dark:border-slate-800">
                    <input
                      type="color"
                      value={isNoBgColor ? '#000000' : backgroundColor}
                      onChange={(e) => setBackgroundColor(e.target.value)}
                      className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                      {isNoBgColor ? 'None' : backgroundColor}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Optional Background Image
                </label>
                {backgroundImage && (
                  <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
                    <img
                      src={backgroundImage}
                      alt="Festival background preview"
                      className="h-24 w-full object-cover"
                    />
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800">
                    <ImagePlus className="h-4 w-4" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImagePick(e.target.files?.[0])}
                    />
                  </label>
                  {backgroundImage && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setBackgroundImage('')
                        setImageFile(null)
                      }}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

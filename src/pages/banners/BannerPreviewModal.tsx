import { Monitor, Smartphone } from 'lucide-react'
import { useState } from 'react'
import { Button, Modal, StatusBadge } from '@/components/common'
import { PLACEMENT_LABELS } from '@/pages/banners/bannerUtils'
import type { StorefrontBanner } from '@/types'
import { cn } from '@/utils/format'

export interface BannerPreviewData {
  title: string
  desktopImage: string
  mobileImage: string
  heading?: string
  subheading?: string
  ctaText?: string
  ctaLink?: string
  hideOverlayContent: boolean
  placement: StorefrontBanner['placement']
  status?: StorefrontBanner['status']
}

export interface BannerPreviewModalProps {
  banner: BannerPreviewData | null
  onClose: () => void
}

export function BannerPreviewModal({ banner, onClose }: BannerPreviewModalProps) {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop')

  const activeImage =
    device === 'desktop'
      ? banner?.desktopImage || banner?.mobileImage
      : banner?.mobileImage || banner?.desktopImage

  return (
    <Modal
      open={Boolean(banner)}
      onClose={onClose}
      title="Storefront Banner Preview"
      description={banner ? `${banner.title} • ${PLACEMENT_LABELS[banner.placement]}` : undefined}
      size="xl"
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          {banner?.status ? <StatusBadge status={banner.status} /> : <span />}
          <Button variant="outline" size="sm" onClick={onClose}>
            Close Preview
          </Button>
        </div>
      }
    >
      {banner && (
        <div className="space-y-4">
          {/* Desktop / Mobile Switcher */}
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Preview how this banner renders on the Wearaah storefront.
            </p>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
              <button
                type="button"
                onClick={() => setDevice('desktop')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer',
                  device === 'desktop'
                    ? 'bg-brand-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100',
                )}
              >
                <Monitor className="h-3.5 w-3.5" />
                Desktop
              </button>
              <button
                type="button"
                onClick={() => setDevice('mobile')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer',
                  device === 'mobile'
                    ? 'bg-brand-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100',
                )}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Mobile
              </button>
            </div>
          </div>

          {/* Storefront Preview Frame */}
          <div className="flex justify-center rounded-2xl border border-slate-200/80 bg-slate-100/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <div
              className={cn(
                'relative overflow-hidden rounded-2xl bg-slate-900 shadow-lg transition-all duration-200',
                device === 'desktop' ? 'aspect-[16/7] w-full' : 'aspect-[3/4] w-full max-w-[340px]',
              )}
            >
              {activeImage ? (
                <img
                  src={activeImage}
                  alt={banner.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                  No {device} image uploaded
                </div>
              )}

              {!banner.hideOverlayContent &&
                (banner.heading || banner.subheading || banner.ctaText) && (
                  <div
                    className={cn(
                      'absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent',
                      device === 'desktop' ? 'p-8' : 'p-5',
                    )}
                  >
                    <div className={cn(device === 'desktop' ? 'max-w-xl' : 'max-w-full')}>
                      {banner.heading && (
                        <h3
                          className={cn(
                            'font-semibold tracking-tight text-white',
                            device === 'desktop' ? 'text-2xl sm:text-3xl' : 'text-xl',
                          )}
                        >
                          {banner.heading}
                        </h3>
                      )}
                      {banner.subheading && (
                        <p
                          className={cn(
                            'mt-2 text-slate-200',
                            device === 'desktop' ? 'text-sm' : 'text-xs',
                          )}
                        >
                          {banner.subheading}
                        </p>
                      )}
                      {banner.ctaText && (
                        <div className="mt-4">
                          <span className="inline-flex items-center rounded-xl bg-white px-4 py-2 text-xs font-semibold text-brand-900 shadow-sm">
                            {banner.ctaText}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
            </div>
          </div>

          {banner.ctaLink && !banner.hideOverlayContent && (
            <p className="text-center text-[11px] text-slate-400">
              CTA Destination: <span className="font-mono text-slate-600 dark:text-slate-300">{banner.ctaLink}</span>
            </p>
          )}
        </div>
      )}
    </Modal>
  )
}

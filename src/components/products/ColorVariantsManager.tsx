import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Palette,
  Plus,
  RefreshCw,
  Star,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/common'
import { useToastStore } from '@/store/useToastStore'
import type { ColorVariantImage, ProductColorVariant } from '@/types'
import { cn } from '@/utils/format'

const MAX_IMAGES_PER_COLOR = 5
const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024
const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])
export const HEX_REGEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/

const PRESET_COLORS = [
  { name: 'Black', hex: '#000000' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Navy', hex: '#1E293B' },
  { name: 'Red', hex: '#DC2626' },
  { name: 'Olive', hex: '#4D7C0F' },
  { name: 'Sand', hex: '#D6C7B2' },
]

function normalizeImagePositions(images: ColorVariantImage[]): ColorVariantImage[] {
  return images.map((img, idx) => ({
    ...img,
    isPrimary: idx === 0,
    position: idx + 1,
  }))
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () =>
      typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Invalid file'))
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

export interface ColorVariantsManagerProps {
  value: ProductColorVariant[]
  onChange: (next: ProductColorVariant[]) => void
  uploadProgress?: number | null
}

export function ColorVariantsManager({
  value,
  onChange,
  uploadProgress,
}: ColorVariantsManagerProps) {
  const addToast = useToastStore((s) => s.addToast)
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})
  const [dragActiveId, setDragActiveId] = useState<string | null>(null)

  const isExpanded = (id: string) => expandedIds[id] ?? true

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }))
  }

  const handleAddColor = () => {
    const usedNames = new Set(value.map((c) => c.colorName.trim().toLowerCase()))
    const nextPreset =
      PRESET_COLORS.find((p) => !usedNames.has(p.name.toLowerCase())) ?? {
        name: `Color ${value.length + 1}`,
        hex: '#4F46E5',
      }

    const newColor: ProductColorVariant = {
      id: `cv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      colorName: nextPreset.name,
      colorCode: nextPreset.hex,
      isDefault: value.length === 0,
      images: [],
    }
    onChange([...value, newColor])
    setExpandedIds((prev) => ({ ...prev, [newColor.id]: true }))
  }

  const handleRemoveColor = (id: string) => {
    const filtered = value.filter((c) => c.id !== id)
    if (filtered.length > 0 && !filtered.some((c) => c.isDefault)) {
      filtered[0] = { ...filtered[0], isDefault: true }
    }
    onChange(filtered)
  }

  const handleSetDefault = (id: string) => {
    onChange(value.map((c) => ({ ...c, isDefault: c.id === id })))
  }

  const updateColor = (id: string, patch: Partial<ProductColorVariant>) => {
    onChange(value.map((c) => (c.id === id ? { ...c, ...patch } : c)))
  }

  const handleFilesForColor = async (
    colorId: string,
    fileList: FileList | File[],
    replaceIndex?: number,
  ) => {
    const target = value.find((c) => c.id === colorId)
    if (!target) return

    const files = Array.from(fileList)
    if (files.length === 0) return

    const validFiles: File[] = []
    for (const file of files) {
      if (!ACCEPTED_TYPES.has(file.type)) {
        addToast({
          variant: 'error',
          title: 'Unsupported format',
          description: `${file.name} is not JPG, JPEG, PNG, or WEBP.`,
        })
        continue
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        addToast({
          variant: 'error',
          title: 'File too large',
          description: `${file.name} exceeds the 8MB limit.`,
        })
        continue
      }
      const isDuplicate = target.images.some(
        (img) => img.file && img.file.name === file.name && img.file.size === file.size,
      )
      if (isDuplicate) {
        addToast({
          variant: 'warning',
          title: 'Duplicate image skipped',
          description: `${file.name} is already added to ${target.colorName}.`,
        })
        continue
      }
      validFiles.push(file)
    }

    if (validFiles.length === 0) return

    if (replaceIndex !== undefined) {
      const file = validFiles[0]
      const url = await readFileAsDataUrl(file)
      const nextImages = target.images.map((img, idx) =>
        idx === replaceIndex
          ? { url, file, isPrimary: idx === 0, position: idx + 1 }
          : img,
      )
      updateColor(colorId, { images: normalizeImagePositions(nextImages) })
      return
    }

    const remaining = MAX_IMAGES_PER_COLOR - target.images.length
    if (remaining <= 0) {
      addToast({
        variant: 'warning',
        title: `Maximum ${MAX_IMAGES_PER_COLOR} images allowed per color`,
      })
      return
    }

    const accepted = validFiles.slice(0, remaining)
    if (validFiles.length > remaining) {
      addToast({
        variant: 'warning',
        title: `Only ${remaining} more image(s) allowed for ${target.colorName}`,
      })
    }

    const loaded = await Promise.all(
      accepted.map(async (file) => ({
        url: await readFileAsDataUrl(file),
        file,
        isPrimary: false,
        position: 1,
      })),
    )

    updateColor(colorId, {
      images: normalizeImagePositions([...target.images, ...loaded]),
    })
  }

  const moveImage = (colorId: string, fromIdx: number, toIdx: number) => {
    const target = value.find((c) => c.id === colorId)
    if (!target || toIdx < 0 || toIdx >= target.images.length) return
    const next = [...target.images]
    const [moved] = next.splice(fromIdx, 1)
    next.splice(toIdx, 0, moved)
    updateColor(colorId, { images: normalizeImagePositions(next) })
  }

  const removeImage = (colorId: string, idx: number) => {
    const target = value.find((c) => c.id === colorId)
    if (!target) return
    const next = target.images.filter((_, i) => i !== idx)
    updateColor(colorId, { images: normalizeImagePositions(next) })
  }

  const totalImages = value.reduce((sum, c) => sum + c.images.length, 0)

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-brand-600" />
            Product Colors &amp; Color Galleries
          </CardTitle>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {value.length} color variant{value.length === 1 ? '' : 's'} • {totalImages} total image
            {totalImages === 1 ? '' : 's'} (max {MAX_IMAGES_PER_COLOR} images per color)
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          leftIcon={<Plus className="h-3.5 w-3.5" />}
          onClick={handleAddColor}
        >
          Add Color
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {uploadProgress !== null && uploadProgress !== undefined && (
          <div className="rounded-xl border border-brand-200 bg-brand-50/70 p-3 dark:border-brand-900/50 dark:bg-brand-500/10">
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-brand-700 dark:text-brand-300">
              <span>Uploading color galleries...</span>
              <span className="tabular-nums">{uploadProgress}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-brand-100 dark:bg-brand-950">
              <div
                className="h-full rounded-full bg-brand-600 transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {value.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-slate-200 p-8 text-center dark:border-slate-800">
            <Palette className="mx-auto h-7 w-7 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
              No color variants added yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Add at least one color variant and upload its dedicated product images.
            </p>
            <Button
              type="button"
              variant="primary"
              size="sm"
              className="mt-4"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={handleAddColor}
            >
              Add First Color
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {value.map((color, colorIdx) => {
              const expanded = isExpanded(color.id)
              const hexValid = HEX_REGEX.test(color.colorCode.trim())

              return (
                <div
                  key={color.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/40"
                >
                  {/* Collapsible Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 px-4 py-3 dark:bg-slate-900/60">
                    <button
                      type="button"
                      onClick={() => toggleExpand(color.id)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                    >
                      <span
                        className="h-5 w-5 shrink-0 rounded-full border border-slate-300 shadow-2xs dark:border-slate-700"
                        style={{ backgroundColor: hexValid ? color.colorCode : '#cbd5e1' }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {color.colorName || `Color #${colorIdx + 1}`}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400">
                            {color.colorCode.toUpperCase()}
                          </span>
                          {color.isDefault && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                              <CheckCircle2 className="h-3 w-3" /> Default
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {color.images.length} / {MAX_IMAGES_PER_COLOR} images
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5">
                      {!color.isDefault && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSetDefault(color.id)}
                        >
                          Set Default
                        </Button>
                      )}
                      {value.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveColor(color.id)}
                          aria-label={`Remove ${color.colorName}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleExpand(color.id)}
                        aria-label="Toggle color section"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {expanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Body */}
                  {expanded && (
                    <div className="space-y-4 border-t border-slate-100 p-4 dark:border-slate-800">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                        <div className="sm:col-span-6">
                          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                            Color Name <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={color.colorName}
                            onChange={(e) =>
                              updateColor(color.id, { colorName: e.target.value })
                            }
                            placeholder="e.g. Midnight Black"
                            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                          />
                        </div>

                        <div className="sm:col-span-6">
                          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                            HEX Code <span className="text-rose-500">*</span>
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={hexValid ? color.colorCode : '#000000'}
                              onChange={(e) =>
                                updateColor(color.id, {
                                  colorCode: e.target.value.toUpperCase(),
                                })
                              }
                              aria-label="Color picker"
                              className="h-9 w-11 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-950"
                            />
                            <input
                              type="text"
                              value={color.colorCode}
                              onChange={(e) =>
                                updateColor(color.id, {
                                  colorCode: e.target.value.toUpperCase(),
                                })
                              }
                              placeholder="#000000"
                              className={cn(
                                'h-9 w-full rounded-lg border bg-white px-3 font-mono text-xs text-slate-900 focus:outline-none dark:bg-slate-950 dark:text-slate-100',
                                hexValid
                                  ? 'border-slate-200 focus:border-brand-500 dark:border-slate-800'
                                  : 'border-rose-400 focus:border-rose-500',
                              )}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Drag & Drop + Image Gallery */}
                      <div
                        onDragOver={(e) => {
                          e.preventDefault()
                          setDragActiveId(color.id)
                        }}
                        onDragLeave={() => setDragActiveId(null)}
                        onDrop={(e) => {
                          e.preventDefault()
                          setDragActiveId(null)
                          void handleFilesForColor(color.id, e.dataTransfer.files)
                        }}
                        className={cn(
                          'rounded-xl border-2 border-dashed p-3 transition',
                          dragActiveId === color.id
                            ? 'border-brand-500 bg-brand-50/40 dark:bg-brand-500/10'
                            : 'border-slate-200 dark:border-slate-800',
                        )}
                      >
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                          {color.images.map((img, idx) => (
                            <div
                              key={`${color.id}-img-${idx}`}
                              className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
                            >
                              <img
                                src={img.url}
                                alt={`${color.colorName} view ${idx + 1}`}
                                className="h-full w-full object-cover"
                              />

                              {idx === 0 && (
                                <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-md bg-slate-900/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                  <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                                  Primary
                                </span>
                              )}

                              {/* Hover Controls */}
                              <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-between gap-1 rounded-lg bg-slate-900/80 p-1 opacity-0 transition group-hover:opacity-100">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => moveImage(color.id, idx, idx - 1)}
                                  title="Move left"
                                  className="rounded p-1 text-white hover:bg-white/20 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowLeft className="h-3 w-3" />
                                </button>
                                <label
                                  title="Replace image"
                                  className="rounded p-1 text-white hover:bg-white/20 cursor-pointer"
                                >
                                  <RefreshCw className="h-3 w-3" />
                                  <input
                                    type="file"
                                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                                    onChange={(e) => {
                                      if (e.target.files) {
                                        void handleFilesForColor(color.id, e.target.files, idx)
                                      }
                                      e.currentTarget.value = ''
                                    }}
                                    className="hidden"
                                  />
                                </label>
                                <button
                                  type="button"
                                  disabled={idx === color.images.length - 1}
                                  onClick={() => moveImage(color.id, idx, idx + 1)}
                                  title="Move right"
                                  className="rounded p-1 text-white hover:bg-white/20 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowRight className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeImage(color.id, idx)}
                                  title="Remove image"
                                  className="rounded p-1 text-rose-300 hover:bg-rose-500/30 cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          ))}

                          {color.images.length < MAX_IMAGES_PER_COLOR && (
                            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-2 text-center text-slate-500 transition hover:border-brand-500 hover:text-brand-600 dark:border-slate-700 dark:bg-slate-900/50">
                              <ImagePlus className="h-5 w-5" />
                              <span className="text-[11px] font-medium">
                                Drop or Browse
                              </span>
                              <span className="text-[10px] text-slate-400">
                                {MAX_IMAGES_PER_COLOR - color.images.length} left
                              </span>
                              <input
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                                multiple
                                onChange={(e) => {
                                  if (e.target.files) {
                                    void handleFilesForColor(color.id, e.target.files)
                                  }
                                  e.currentTarget.value = ''
                                }}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

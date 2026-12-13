import { ChevronLeft, ChevronRight, ExternalLink, Play, X, ZoomIn, ZoomOut } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useLang } from '@/hooks/useLang'
import { imageSources, SIZES } from '@/lib/images'
import { mediaUrl } from '@/lib/supabase'
import { cn } from '@/lib/utils'

import { imageAlt, type MediaItem, mediaKey, PLATFORM_LABEL } from './media'

interface FullscreenViewerProps {
  media: MediaItem[]
  open: boolean
  index: number
  onIndexChange: (index: number) => void
  onOpenChange: (open: boolean) => void
  title: string
  /** Analytics hook: a video started (upload) or was opened on its platform */
  onVideoPlay?: (platform: string) => void
}

/**
 * Full-screen photo/video viewer: native swipe (scroll-snap, works in RTL), arrow keys
 * (mirrored in RTL), Escape to close, double-tap / button to zoom 2× and pan.
 */
export function FullscreenViewer({ media, open, index, onIndexChange, onOpenChange, title, onVideoPlay }: FullscreenViewerProps) {
  const { t } = useTranslation(['vehicle', 'common'])
  const lang = useLang()
  const rtl = lang === 'ar'
  const track = useRef<HTMLDivElement>(null)
  const [zoomed, setZoomed] = useState(false)

  const goTo = useCallback(
    (i: number, smooth = true) => {
      const next = Math.max(0, Math.min(media.length - 1, i))
      setZoomed(false)
      track.current?.children[next]?.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant', inline: 'start', block: 'nearest' })
      onIndexChange(next)
    },
    [media.length, onIndexChange],
  )

  // Jump to the requested slide when opening.
  useEffect(() => {
    if (!open) return
    const id = window.setTimeout(() => goTo(index, false), 0)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Track the slide in view while swiping.
  useEffect(() => {
    const root = track.current
    if (!open || !root) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) onIndexChange(Number((e.target as HTMLElement).dataset.index))
      },
      { root, threshold: 0.6 },
    )
    Array.from(root.children).forEach((c) => io.observe(c))
    return () => io.disconnect()
  }, [open, media, onIndexChange])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') goTo(index + (rtl ? -1 : 1))
    else if (e.key === 'ArrowLeft') goTo(index + (rtl ? 1 : -1))
  }

  const Prev = rtl ? ChevronRight : ChevronLeft
  const Next = rtl ? ChevronLeft : ChevronRight
  const current = media[index]

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          onKeyDown={onKeyDown}
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex flex-col bg-navy-950 text-white outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0"
        >
          <DialogPrimitive.Title className="sr-only">{t('viewerTitle', { vehicle: title })}</DialogPrimitive.Title>
          <div className="flex h-14 shrink-0 items-center justify-between gap-sm px-sm pt-safe">
            <p className="ps-sm font-label text-label-md text-silver-300" aria-live="polite">
              <span className="num">
                {index + 1} / {media.length}
              </span>
            </p>
            <div className="flex items-center gap-xs">
              {current?.kind === 'image' && (
                <button
                  type="button"
                  onClick={() => setZoomed((z) => !z)}
                  aria-label={zoomed ? t('zoomOut') : t('zoomIn')}
                  className="inline-flex size-11 items-center justify-center rounded-sm hover:bg-navy-800"
                >
                  {zoomed ? <ZoomOut className="size-6" aria-hidden="true" /> : <ZoomIn className="size-6" aria-hidden="true" />}
                </button>
              )}
              <DialogPrimitive.Close
                aria-label={t('common:actions.close')}
                className="inline-flex size-11 items-center justify-center rounded-sm hover:bg-navy-800"
              >
                <X className="size-6" aria-hidden="true" />
              </DialogPrimitive.Close>
            </div>
          </div>

          <div className="relative min-h-0 flex-1">
            <div
              ref={track}
              className={cn(
                'flex size-full snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
                zoomed ? 'overflow-hidden' : 'overflow-x-auto overscroll-x-contain',
              )}
            >
              {media.map((m, i) => (
                <div
                  key={mediaKey(m)}
                  data-index={i}
                  className="relative flex size-full shrink-0 snap-start snap-always items-center justify-center"
                >
                  {Math.abs(i - index) <= 1 || i === 0 ? (
                    <Slide
                      item={m}
                      title={title}
                      zoomed={zoomed && i === index}
                      onToggleZoom={() => setZoomed((z) => !z)}
                      onVideoPlay={onVideoPlay}
                    />
                  ) : null}
                </div>
              ))}
            </div>

            {media.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => goTo(index - 1)}
                  disabled={index === 0}
                  aria-label={t('prevPhoto')}
                  className="absolute start-base top-1/2 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-navy-900/80 hover:bg-navy-800 disabled:opacity-30 md:inline-flex"
                >
                  <Prev className="size-6" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => goTo(index + 1)}
                  disabled={index === media.length - 1}
                  aria-label={t('nextPhoto')}
                  className="absolute end-base top-1/2 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-navy-900/80 hover:bg-navy-800 disabled:opacity-30 md:inline-flex"
                >
                  <Next className="size-6" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
          <div className="h-base shrink-0 pb-safe" />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

function Slide({
  item,
  title: vehicle,
  zoomed: isZoomed,
  onToggleZoom,
  onVideoPlay,
}: {
  item: MediaItem
  title: string
  zoomed: boolean
  onToggleZoom: () => void
  onVideoPlay?: (platform: string) => void
}) {
  const { t } = useTranslation('vehicle')
  const lang = useLang()
  if (item.kind === 'video') {
    const v = item.video
    if (v.kind === 'upload' && v.storage_path)
      return (
        <video
          controls
          preload="metadata"
          poster={mediaUrl(v.thumbnail_path) ?? undefined}
          onPlay={() => onVideoPlay?.('upload')}
          src={mediaUrl(v.storage_path) ?? undefined}
          className="max-h-full max-w-full"
        />
      )
    return (
      <div className="flex flex-col items-center gap-lg px-lg">
        {v.thumbnail_path && (
          <img src={mediaUrl(v.thumbnail_path) ?? ''} alt="" className="max-h-[50dvh] max-w-full rounded object-contain" />
        )}
        <a
          href={v.url ?? '#'}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onVideoPlay?.(v.kind)}
          className="inline-flex h-12 items-center gap-sm rounded-sm bg-white px-lg font-label text-label-md text-navy-900"
        >
          <Play className="size-5" aria-hidden="true" />
          {t('watchOn', { platform: PLATFORM_LABEL[v.kind] })}
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      </div>
    )
  }
  const src = imageSources(item.image.storage_path, { sizes: SIZES.full })
  const alt = imageAlt(item.image, lang, vehicle)
  if (!src) return null
  return isZoomed ? (
    <div className="size-full overflow-auto overscroll-contain" onDoubleClick={onToggleZoom}>
      <img {...src} alt={alt} className="h-auto w-[200%] max-w-none cursor-zoom-out" draggable={false} />
    </div>
  ) : (
    <img
      {...src}
      alt={alt}
      onDoubleClick={onToggleZoom}
      draggable={false}
      className="max-h-full max-w-full cursor-zoom-in object-contain select-none"
    />
  )
}

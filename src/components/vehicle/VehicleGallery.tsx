import { Images, Play } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { track } from '@/lib/analytics'
import { useLang } from '@/hooks/useLang'
import { imageSources, SIZES } from '@/lib/images'
import { cn } from '@/lib/utils'

import { FullscreenViewer } from './FullscreenViewer'
import { imageAlt, type MediaItem, mediaKey } from './media'

interface VehicleGalleryProps {
  media: MediaItem[]
  title: string
  /** Status / demo badges shown on the main photo (top, inline-start) */
  badges?: React.ReactNode
  /** Analytics: gallery_open / video_play are attached to this vehicle */
  vehicleId?: string
}

/**
 * Mobile: full-width swipe (scroll-snap) with an "n / total" counter.
 * Desktop: one large photo + 2×2 grid, last tile "Voir les N photos". Any tap opens the viewer.
 */
export function VehicleGallery({ media, title, badges, vehicleId }: VehicleGalleryProps) {
  const { t } = useTranslation('vehicle')
  const [viewer, setViewer] = useState<{ open: boolean; index: number }>({ open: false, index: 0 })
  const openAt = (index: number) => {
    track('gallery_open', { vehicleId, props: { index } })
    setViewer({ open: true, index })
  }
  const setIndex = useCallback((index: number) => setViewer((v) => ({ ...v, index })), [])

  if (media.length === 0)
    return <div className="aspect-[4/3] w-full bg-graphite-100 lg:rounded" aria-hidden="true" />

  return (
    <section aria-label={t('galleryLabel')}>
      <MobileSwipe media={media} title={title} badges={badges} onOpen={openAt} />

      <div className="hidden grid-cols-12 gap-md lg:grid">
        <Tile item={media[0]} index={0} title={title} onOpen={openAt} priority className="col-span-7 rounded">
          {badges && <div className="absolute start-base top-base flex gap-xs">{badges}</div>}
        </Tile>
        {media.length > 1 && (
          <div className="col-span-5 grid grid-cols-2 grid-rows-2 gap-md">
            {media.slice(1, 5).map((m, i) => {
              const index = i + 1
              const isLast = index === 4 && media.length > 5
              return (
                <Tile key={mediaKey(m)} item={m} index={index} title={title} onOpen={openAt} className="rounded">
                  {isLast && (
                    <span className="absolute inset-0 flex items-center justify-center gap-xs bg-navy-950/75 font-label text-label-md text-white">
                      <Images className="size-5" aria-hidden="true" />
                      {t('seeAllPhotos', { count: media.length })}
                    </span>
                  )}
                </Tile>
              )
            })}
          </div>
        )}
      </div>

      <FullscreenViewer
        media={media}
        open={viewer.open}
        index={viewer.index}
        onIndexChange={setIndex}
        onOpenChange={(open) => setViewer((v) => ({ ...v, open }))}
        title={title}
        onVideoPlay={(platform) => track('video_play', { vehicleId, props: { platform } })}
      />
    </section>
  )
}

function MediaImage({ item, title, priority, sizes }: { item: MediaItem; title: string; priority?: boolean; sizes: string }) {
  const lang = useLang()
  const path = item.kind === 'image' ? item.image.storage_path : item.video.thumbnail_path
  const src = imageSources(path, { sizes })
  if (!src && item.kind === 'video') return <span className="absolute inset-0 bg-navy-900" />
  if (!src) return null
  return (
    <img
      {...src}
      alt={item.kind === 'image' ? imageAlt(item.image, lang, title) : ''}
      width={800}
      height={600}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      draggable={false}
      className="absolute inset-0 size-full object-cover"
    />
  )
}

function PlayOverlay() {
  const { t } = useTranslation('vehicle')
  return (
    <span className="absolute inset-0 flex items-center justify-center bg-navy-950/35 text-white">
      <span className="inline-flex size-14 items-center justify-center rounded-full bg-navy-950/70">
        <Play className="size-7 fill-white" aria-hidden="true" />
      </span>
      <span className="sr-only">{t('playVideo')}</span>
    </span>
  )
}

function Tile({
  item,
  index,
  title,
  onOpen,
  priority,
  className,
  children,
}: {
  item: MediaItem
  index: number
  title: string
  onOpen: (index: number) => void
  priority?: boolean
  className?: string
  children?: React.ReactNode
}) {
  const { t } = useTranslation('vehicle')
  return (
    <button
      type="button"
      onClick={() => onOpen(index)}
      aria-label={item.kind === 'video' ? t('playVideo') : t('openPhoto', { n: index + 1 })}
      className={cn(
        'group relative aspect-[4/3] overflow-hidden bg-white outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
        className,
      )}
    >
      <MediaImage item={item} title={title} priority={priority} sizes={priority ? SIZES.galleryMain : SIZES.galleryThumb} />
      <span className="absolute inset-0 bg-navy-950/0 transition-colors duration-tap group-hover:bg-navy-950/10" />
      {item.kind === 'video' && <PlayOverlay />}
      {children}
    </button>
  )
}

function MobileSwipe({
  media,
  title,
  badges,
  onOpen,
}: {
  media: MediaItem[]
  title: string
  badges?: React.ReactNode
  onOpen: (index: number) => void
}) {
  const { t } = useTranslation('vehicle')
  const track = useRef<HTMLDivElement>(null)
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    const root = track.current
    if (!root) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent(Number((e.target as HTMLElement).dataset.index))
      },
      { root, threshold: 0.6 },
    )
    Array.from(root.children).forEach((c) => io.observe(c))
    return () => io.disconnect()
  }, [media])

  return (
    <div className="relative aspect-[4/3] w-full bg-navy-950 lg:hidden">
      <div
        ref={track}
        className="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {media.map((m, i) => (
          <button
            key={mediaKey(m)}
            type="button"
            data-index={i}
            onClick={() => onOpen(i)}
            aria-label={m.kind === 'video' ? t('playVideo') : t('openPhoto', { n: i + 1 })}
            className="relative size-full shrink-0 snap-start snap-always"
          >
            <MediaImage item={m} title={title} priority={i === 0} sizes={SIZES.full} />
            {m.kind === 'video' && <PlayOverlay />}
          </button>
        ))}
      </div>
      {badges && <div className="pointer-events-none absolute start-md top-md flex gap-xs">{badges}</div>}
      <span className="pointer-events-none absolute end-md bottom-md rounded-sm bg-navy-950/85 px-sm py-xs font-label text-label-sm text-white">
        <span className="num">
          {current + 1} / {media.length}
        </span>
      </span>
    </div>
  )
}

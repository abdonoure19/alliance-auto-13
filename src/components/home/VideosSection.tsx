import { ExternalLink, Play } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { Reveal } from '@/components/shared/Reveal'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useSocialContent } from '@/hooks/useContent'
import { useLocalePath } from '@/hooks/useLang'
import { track } from '@/lib/analytics'
import type { SocialItem } from '@/lib/data/content'
import type { CatalogueVehicle } from '@/lib/data/types'
import { embedUrl, SOCIAL_PLATFORM_LABEL } from '@/lib/embeds'
import { mediaUrl } from '@/lib/supabase'

import { SectionHeader } from './SectionHeader'

/**
 * Social videos (social_content): 9:16 thumbnails only. The official embed (TikTok player…)
 * is mounted inside the dialog on tap — nothing from TikTok loads with the page.
 */
export function VideosSection({ vehicles }: { vehicles: CatalogueVehicle[] }) {
  const { t } = useTranslation('pages')
  const { data: items = [] } = useSocialContent()
  const [open, setOpen] = useState<SocialItem | null>(null)
  if (!items.length) return null
  const vehicleOf = (item: SocialItem) => vehicles.find((v) => v.id === item.vehicle_id && v.status !== 'sold')

  return (
    <Reveal aria-labelledby="videos-title" className="py-3xl lg:py-4xl">
      <SectionHeader id="videos-title" eyebrow={t('home.videos.eyebrow')} title={t('home.videos.title')} className="container-page" />
      <ul className="flex snap-x snap-mandatory scroll-px-5 gap-base overflow-x-auto px-5 pb-xs [scrollbar-width:none] md:scroll-px-8 md:px-8 lg:container-page lg:grid lg:grid-cols-3 lg:gap-lg lg:overflow-visible [&::-webkit-scrollbar]:hidden">
        {items.map((item) => (
          <VideoCard key={item.id} item={item} vehicle={vehicleOf(item)} onOpen={() => {
              track('video_play', { vehicleId: item.vehicle_id ?? undefined, props: { platform: item.platform, placement: 'home' } })
              setOpen(item)
            }} />
        ))}
      </ul>
      <VideoDialog item={open} vehicle={open ? vehicleOf(open) : undefined} onClose={() => setOpen(null)} />
    </Reveal>
  )
}

function VideoCard({ item, vehicle, onOpen }: { item: SocialItem; vehicle?: CatalogueVehicle; onOpen: () => void }) {
  const { t } = useTranslation('pages')
  const lp = useLocalePath()
  const title = item.title?.trim() || t('home.videos.untitled')
  const thumb = mediaUrl(item.thumbnail_path, 'site-media')
  return (
    <li className="relative aspect-[9/16] w-[62%] shrink-0 snap-start overflow-hidden rounded bg-navy-950 sm:w-[40%] lg:max-h-[560px] lg:w-full">
      {thumb && (
        <img src={thumb} alt="" loading="lazy" decoding="async" width={540} height={960} className="absolute inset-0 size-full object-cover" />
      )}
      <div className="absolute inset-0 bg-linear-to-t from-navy-950 via-navy-950/40 to-transparent" />
      <button
        type="button"
        onClick={onOpen}
        aria-label={t('home.videos.play', { title })}
        aria-haspopup="dialog"
        className="group absolute inset-0 flex items-center justify-center outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        <span className="inline-flex size-14 items-center justify-center rounded-full bg-white text-navy-950 shadow-lifted transition-transform duration-tap ease-tap group-hover:scale-105 group-active:scale-95">
          <Play className="size-6 translate-x-px fill-current rtl:-scale-x-100" aria-hidden="true" />
        </span>
      </button>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-sm p-base lg:p-lg">
        <p className="font-label text-label-sm text-blue-300 uppercase">{SOCIAL_PLATFORM_LABEL[item.platform]}</p>
        <p className="line-clamp-2 font-headline text-headline-sm-mobile text-white">{title}</p>
        {vehicle && (
          <Button asChild size="sm" className="pointer-events-auto w-fit">
            <Link to={lp(`/vehicules/${vehicle.slug}`)}>{t('home.videos.seeVehicle')}</Link>
          </Button>
        )}
      </div>
    </li>
  )
}

function VideoDialog({ item, vehicle, onClose }: { item: SocialItem | null; vehicle?: CatalogueVehicle; onClose: () => void }) {
  const { t } = useTranslation(['pages', 'common'])
  const lp = useLocalePath()
  const src = item ? embedUrl(item.platform, item.url) : null
  const platform = item ? SOCIAL_PLATFORM_LABEL[item.platform] : ''
  const title = item?.title?.trim() || t('home.videos.untitled')
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent closeLabel={t('common:actions.close')} className="gap-base sm:max-w-[26rem]">
        <DialogTitle className="pe-10">{title}</DialogTitle>
        <DialogDescription className="sr-only">{platform}</DialogDescription>
        {item && src ? (
          <div className="aspect-[9/16] max-h-[70dvh] w-full overflow-hidden rounded-sm bg-navy-950">
            <iframe
              src={src}
              title={title}
              className="size-full"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        ) : (
          item && (
            <p className="rounded-sm bg-graphite-100 p-md text-body-md text-graphite-700">
              {item.is_demo ? t('home.videos.demo') : t('home.videos.notEmbeddable', { platform })}
            </p>
          )
        )}
        <div className="flex flex-col gap-sm sm:flex-row-reverse">
          {vehicle && (
            <Button asChild className="flex-1">
              <Link to={lp(`/vehicules/${vehicle.slug}`)} onClick={onClose}>
                {t('home.videos.seeVehicle')}
              </Link>
            </Button>
          )}
          {item && (
            <Button asChild variant="outline" className="flex-1">
              <a href={item.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden="true" />
                {t('home.videos.openOn', { platform })}
              </a>
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

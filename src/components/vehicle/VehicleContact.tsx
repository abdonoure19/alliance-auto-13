import { Bell, CarFront, FileText, Info, MoreHorizontal, Phone, Share2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { PriceDisplay } from '@/components/shared/PriceDisplay'
import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon'
import { Button } from '@/components/ui/button'
import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetContent,
  BottomSheetHeader,
  BottomSheetTitle,
  BottomSheetTrigger,
} from '@/components/ui/drawer'
import type { CatalogueVehicle } from '@/lib/data/types'
import { cn } from '@/lib/utils'

import type { useVehicleContact } from './useVehicleContact'

type Contact = ReturnType<typeof useVehicleContact>

/** Desktop: sticky contact panel in the right column (Stitch). */
export function ContactPanel({ vehicle: v, contact: c }: { vehicle: CatalogueVehicle; contact: Contact }) {
  const { t } = useTranslation(['vehicle', 'common'])
  return (
    <aside className="sticky top-[96px] flex flex-col gap-base rounded border border-silver-300/40 bg-white p-lg shadow-lifted">
      <div className="border-b border-graphite-100 pb-base">
        <p className="font-label text-label-sm text-graphite-500 uppercase">{t('contact.eyebrow')}</p>
        <PriceDisplay priceDzd={v.price_dzd} priceType={v.price_type} size="lg" className="mt-xs" />
        <p className="mt-xs font-label text-label-md text-graphite-500">
          {t('reference', { ref: '' })}
          <span className="num">{v.reference}</span>
        </p>
      </div>
      {c.sold ? (
        <Button disabled variant="outline" className="w-full">
          {t('contact.soldDisabled')}
        </Button>
      ) : (
        <>
          {c.wa && (
            <Button asChild variant="whatsapp" className="h-12 w-full md:h-12">
              <a href={c.wa} target="_blank" rel="noopener noreferrer" onClick={c.onWhatsapp}>
                <WhatsAppIcon aria-hidden="true" />
                {t('contact.whatsapp')}
              </a>
            </Button>
          )}
          {c.tel && (
            <Button asChild variant="secondary" className="w-full">
              <a href={c.tel} onClick={c.onCall}>
                <Phone aria-hidden="true" />
                {t('contact.call')}
              </a>
            </Button>
          )}
          {c.reserved ? (
            <Button className="w-full" onClick={() => c.openLead('notify')}>
              <Bell aria-hidden="true" />
              {t('contact.notify')}
            </Button>
          ) : (
            <Button className="w-full" onClick={() => c.openLead('test_drive')}>
              <CarFront aria-hidden="true" />
              {t('contact.testDrive')}
            </Button>
          )}
          <div className="grid grid-cols-2 gap-sm">
            <Button variant="outline" onClick={() => c.openLead('purchase')}>
              <FileText aria-hidden="true" />
              {t('contact.purchase')}
            </Button>
            <Button variant="outline" onClick={() => c.openLead('info')}>
              <Info aria-hidden="true" />
              {t('contact.info')}
            </Button>
          </div>
        </>
      )}
      <Button variant="outline" className="w-full" onClick={() => void c.share()}>
        <Share2 aria-hidden="true" />
        {t('contact.share')}
      </Button>
    </aside>
  )
}

/**
 * Mobile: replaces the global bottom bar on vehicle pages. WhatsApp 60% (navy-950 text),
 * Appeler, "…" (test drive, purchase, information, notify, share).
 */
export function StickyContactBar({ contact: c, onSeeSimilar }: { contact: Contact; onSeeSimilar: () => void }) {
  const { t } = useTranslation(['vehicle', 'common'])
  const [more, setMore] = useState(false)
  const run = (fn: () => void) => () => {
    setMore(false)
    fn()
  }
  const menu: { key: string; icon: typeof Phone; label: string; onClick: () => void; hidden?: boolean }[] = [
    { key: 'notify', icon: Bell, label: t('contact.notify'), onClick: run(() => c.openLead('notify')), hidden: !c.reserved },
    { key: 'test_drive', icon: CarFront, label: t('contact.testDrive'), onClick: run(() => c.openLead('test_drive')), hidden: c.reserved },
    { key: 'purchase', icon: FileText, label: t('contact.purchase'), onClick: run(() => c.openLead('purchase')) },
    { key: 'info', icon: Info, label: t('contact.info'), onClick: run(() => c.openLead('info')) },
    { key: 'share', icon: Share2, label: t('contact.share'), onClick: run(() => void c.share()) },
  ]

  const moreMenu = (
    <BottomSheet open={more} onOpenChange={setMore}>
      <BottomSheetTrigger asChild>
        <Button variant="outline" size="icon-lg" aria-label={t('contact.more')}>
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </BottomSheetTrigger>
      <BottomSheetContent handleLabel={t('common:sheet.handle')}>
        <BottomSheetHeader>
          <BottomSheetTitle>{t('contact.more')}</BottomSheetTitle>
        </BottomSheetHeader>
        <BottomSheetBody className="pb-base">
          {menu
            .filter((m) => !m.hidden)
            .map(({ key, icon: Icon, label, onClick }) => (
              <button
                key={key}
                type="button"
                onClick={onClick}
                className="flex min-h-14 w-full items-center gap-md border-b border-graphite-100 text-start text-body-md text-navy-900 last:border-b-0"
              >
                <Icon className="size-5 text-graphite-500" aria-hidden="true" />
                {label}
              </button>
            ))}
        </BottomSheetBody>
      </BottomSheetContent>
    </BottomSheet>
  )

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-silver-300 bg-white pb-safe shadow-bar lg:hidden">
      <div className="flex h-16 items-center gap-sm px-5">
        {c.sold ? (
          <>
            <Button disabled variant="outline" className="min-w-0 shrink basis-[60%]">
              {t('contact.soldDisabled')}
            </Button>
            <Button variant="secondary" className="flex-1 px-sm" onClick={onSeeSimilar}>
              {t('sections.similar')}
            </Button>
          </>
        ) : (
          <>
            {c.wa && (
              // 60 % of the bar (Stitch); only WhatsApp gives way on narrow phones so "Appeler" stays readable
              <Button asChild variant="whatsapp" className={cn('h-12 min-w-0', c.tel ? 'shrink basis-[60%]' : 'flex-1')}>
                <a href={c.wa} target="_blank" rel="noopener noreferrer" onClick={c.onWhatsapp}>
                  <WhatsAppIcon aria-hidden="true" />
                  {t('common:actions.whatsapp')}
                </a>
              </Button>
            )}
            {c.tel && (
              <Button asChild variant="secondary" className="h-12 flex-1 px-md">
                <a href={c.tel} onClick={c.onCall}>
                  <Phone aria-hidden="true" />
                  {t('common:actions.call')}
                </a>
              </Button>
            )}
            {!c.wa && !c.tel && (
              <Button className="h-12 flex-1" onClick={() => c.openLead(c.reserved ? 'notify' : 'info')}>
                {c.reserved ? <Bell aria-hidden="true" /> : <Info aria-hidden="true" />}
                {c.reserved ? t('contact.notify') : t('contact.info')}
              </Button>
            )}
            {moreMenu}
          </>
        )}
      </div>
    </div>
  )
}


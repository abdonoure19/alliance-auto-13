import { Heart } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { PriceDisplay } from '@/components/shared/PriceDisplay'
import { SpecLine } from '@/components/shared/SpecLine'
import { EmptyState, ErrorState } from '@/components/shared/States'
import { WhatsAppIcon } from '@/components/shared/WhatsAppIcon'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetContent,
  BottomSheetFooter,
  BottomSheetHeader,
  BottomSheetTitle,
  BottomSheetTrigger,
} from '@/components/ui/drawer'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

/**
 * DEV ONLY (/dev/ui and /ar/dev/ui): visual check of shared components in FR and AR.
 * Sample figures below are UI fixtures, not business data.
 */
export default function UiGalleryPage() {
  const { t } = useTranslation()
  return (
    <div className="container-page flex flex-col gap-2xl py-2xl">
      <h1 className="font-headline text-headline-lg-mobile">UI · {t('brand')}</h1>

      <Section title="Buttons">
        <div className="flex flex-wrap gap-sm">
          <Button>{t('actions.seeVehicles')}</Button>
          <Button variant="secondary">{t('actions.call')}</Button>
          <Button variant="outline">{t('actions.share')}</Button>
          <Button variant="ghost">{t('actions.back')}</Button>
          <Button variant="whatsapp">
            <WhatsAppIcon aria-hidden="true" />
            {t('actions.whatsapp')}
          </Button>
          <Button variant="outline" size="icon" aria-label={t('nav.favorites')}>
            <Heart />
          </Button>
        </div>
      </Section>

      <Section title="Badges">
        <div className="flex flex-wrap gap-sm">
          {(['new', 'used', 'available', 'reserved', 'sold', 'negotiable', 'demo'] as const).map((v) => (
            <Badge key={v} variant={v}>
              {t(`badge.${v}`)}
            </Badge>
          ))}
        </div>
      </Section>

      <Section title="PriceDisplay · SpecLine">
        <div className="grid gap-base sm:grid-cols-3">
          <Card>
            <PriceDisplay priceDzd={7850000} priceType="negotiable" showType />
            <SpecLine year={2021} mileageKm={48000} condition="used" fuel="diesel" transmission="automatique" />
          </Card>
          <Card>
            <PriceDisplay priceDzd={3455000} priceType="fixed" size="lg" showType />
            <SpecLine year={2025} condition="new" fuel="essence" transmission="manuelle" />
          </Card>
          <Card>
            <PriceDisplay priceDzd={null} priceType="on_request" />
            <SpecLine year={2024} condition="new" fuel="hybride" transmission="automatique" />
          </Card>
        </div>
      </Section>

      <Section title="Breadcrumb">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="#">{t('nav.vehicles')}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="#">Toyota</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Corolla</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </Section>

      <Section title="Tabs · Accordion">
        <Tabs defaultValue="new" className="max-w-[28rem]">
          <TabsList>
            <TabsTrigger value="new">{t('nav.new')}</TabsTrigger>
            <TabsTrigger value="used">{t('nav.used')}</TabsTrigger>
          </TabsList>
          <TabsContent value="new">{t('nav.new')}</TabsContent>
          <TabsContent value="used">{t('nav.used')}</TabsContent>
        </Tabs>
        <Accordion type="single" collapsible className="max-w-[40rem]">
          <AccordionItem value="a">
            <AccordionTrigger>{t('nav.faq')} 1</AccordionTrigger>
            <AccordionContent>{t('tagline')}</AccordionContent>
          </AccordionItem>
          <AccordionItem value="b">
            <AccordionTrigger>{t('nav.faq')} 2</AccordionTrigger>
            <AccordionContent>{t('footer.priceNote')}</AccordionContent>
          </AccordionItem>
        </Accordion>
      </Section>

      <Section title="Dialog · BottomSheet · Toast">
        <div className="flex flex-wrap gap-sm">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Dialog</Button>
            </DialogTrigger>
            <DialogContent closeLabel={t('actions.close')}>
              <DialogHeader>
                <DialogTitle>{t('brand')}</DialogTitle>
                <DialogDescription>{t('tagline')}</DialogDescription>
              </DialogHeader>
            </DialogContent>
          </Dialog>
          <BottomSheet>
            <BottomSheetTrigger asChild>
              <Button variant="outline">BottomSheet</Button>
            </BottomSheetTrigger>
            <BottomSheetContent handleLabel={t('sheet.handle')}>
              <BottomSheetHeader>
                <BottomSheetTitle>{t('nav.search')}</BottomSheetTitle>
              </BottomSheetHeader>
              <BottomSheetBody>
                <p className="pb-base text-body-md text-graphite-500">{t('tagline')}</p>
              </BottomSheetBody>
              <BottomSheetFooter>
                <Button>{t('actions.seeVehicles')}</Button>
              </BottomSheetFooter>
            </BottomSheetContent>
          </BottomSheet>
          <Button variant="outline" onClick={() => toast.success(t('brand'), { description: t('tagline') })}>
            Toast
          </Button>
        </div>
      </Section>

      <Section title="Skeleton · Empty · Error">
        <div className="grid gap-base sm:grid-cols-3">
          <div className="flex flex-col gap-sm rounded border border-graphite-100 p-base">
            <Skeleton className="aspect-[4/3] w-full" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-6 w-2/3" />
          </div>
          <EmptyState description={t('tagline')} />
          <ErrorState onRetry={() => undefined} />
        </div>
      </Section>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-base">
      <h2 className="font-label text-label-sm text-graphite-500 uppercase">{title}</h2>
      {children}
    </section>
  )
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-sm rounded border border-graphite-100 bg-white p-base shadow-soft">{children}</div>
}

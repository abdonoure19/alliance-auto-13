import { PlusSquare, Share, Smartphone } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface InstallPwaGuideProps {
  open: boolean
  onDismiss: () => void
}

/**
 * 3-step illustrated iOS Safari installation sheet/dialog (Safari does not fire beforeinstallprompt).
 */
export function InstallPwaGuide({ open, onDismiss }: InstallPwaGuideProps) {
  const { t } = useTranslation('admin')

  const steps = [
    { icon: Share, title: t('pwa.install.step1Title'), desc: t('pwa.install.step1Desc') },
    { icon: PlusSquare, title: t('pwa.install.step2Title'), desc: t('pwa.install.step2Desc') },
    { icon: Smartphone, title: t('pwa.install.step3Title'), desc: t('pwa.install.step3Desc') },
  ]

  return (
    <Dialog open={open} onOpenChange={(next) => (!next ? onDismiss() : undefined)}>
      <DialogContent closeLabel={t('actions.close')}>
        <DialogHeader>
          <DialogTitle>{t('pwa.install.title')}</DialogTitle>
          <DialogDescription>{t('pwa.install.subtitle')}</DialogDescription>
        </DialogHeader>

        <ol className="flex flex-col gap-sm">
          {steps.map(({ icon: Icon, title, desc }, idx) => (
            <li
              key={title}
              className="flex items-start gap-md rounded-sm border border-silver-300/60 bg-graphite-100/70 p-md dark:border-navy-800 dark:bg-navy-950/60"
            >
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-label text-label-md font-semibold text-navy-900 dark:text-white">
                  <span className="num me-1 text-blue-600 dark:text-blue-300">
                    <bdi>{idx + 1}.</bdi>
                  </span>
                  {title}
                </p>
                <p className="mt-xs font-body text-body-md text-graphite-700 dark:text-silver-300">{desc}</p>
              </div>
            </li>
          ))}
        </ol>

        <DialogFooter>
          <Button type="button" variant="default" className="h-12 w-full sm:w-auto" onClick={onDismiss}>
            {t('pwa.install.later')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

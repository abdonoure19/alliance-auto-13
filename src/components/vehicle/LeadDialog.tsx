import { useTranslation } from 'react-i18next'

import { LeadForm } from '@/components/forms/LeadForm'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { LeadFormType } from '@/lib/leads'

interface LeadDialogProps {
  type: LeadFormType | null
  onOpenChange: (open: boolean) => void
  vehicleId: string
  vehicleTitle: string
  reference: string
}

/**
 * Test drive / purchase / information / "notify me" forms. Validation is complete (DZ phone,
 * open days, consent, honeypot) and sends to the submit-lead Edge Function.
 */
export function LeadDialog({ type, onOpenChange, vehicleId, vehicleTitle, reference }: LeadDialogProps) {
  const { t } = useTranslation(['forms', 'vehicle', 'common'])
  return (
    <Dialog open={type !== null} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t('common:actions.close')}>
        {type && (
          <>
            <DialogHeader>
              <DialogTitle>{t(`dialogs.${type}.title`)}</DialogTitle>
              <DialogDescription>{t(`dialogs.${type}.description`)}</DialogDescription>
            </DialogHeader>
            <p className="rounded-sm bg-graphite-100 px-md py-sm font-label text-label-md text-navy-900">
              <bdi>{vehicleTitle}</bdi> · <span className="num">{reference}</span>
            </p>
            <LeadForm
              key={type}
              type={type}
              vehicleId={vehicleId}
              vehicleTitle={vehicleTitle}
              vehicleReference={reference}
              onCancel={() => onOpenChange(false)}
              onDone={() => onOpenChange(false)}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

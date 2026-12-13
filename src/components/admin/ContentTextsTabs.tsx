import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { updateContentSiteSettings } from '@/lib/adminContent'
import type { FaqItem, HomepageSettings, PageSection, PagesSettings, WhyPoint } from '@/types/database'

const inputClass =
  'h-12 w-full rounded-sm border border-silver-300 bg-white px-md font-body text-body-md text-navy-900 focus-visible:border-blue-600 focus-visible:outline-none dark:border-navy-800 dark:bg-navy-950 dark:text-white'
const textareaClass =
  'w-full rounded-sm border border-silver-300 bg-white p-md font-body text-body-md text-navy-900 focus-visible:border-blue-600 focus-visible:outline-none dark:border-navy-800 dark:bg-navy-950 dark:text-white'
const cardClass = 'flex flex-col gap-base rounded border border-silver-300/40 bg-white p-base dark:border-navy-800 dark:bg-navy-900 lg:p-lg'

export function HomepageTextsTab({
  homepage,
  onSaved,
}: {
  homepage: HomepageSettings
  onSaved: () => void
}) {
  const { t } = useTranslation('admin')
  const [headlineFr, setHeadlineFr] = useState(homepage.hero_headline_fr ?? '')
  const [headlineAr, setHeadlineAr] = useState(homepage.hero_headline_ar ?? '')
  const [subtitleFr, setSubtitleFr] = useState(homepage.hero_subtitle_fr ?? '')
  const [subtitleAr, setSubtitleAr] = useState(homepage.hero_subtitle_ar ?? '')
  const [whyPoints, setWhyPoints] = useState<WhyPoint[]>(() =>
    homepage.why_points?.length
      ? homepage.why_points
      : [
          { title_fr: '', title_ar: '', body_fr: '', body_ar: '' },
          { title_fr: '', title_ar: '', body_fr: '', body_ar: '' },
          { title_fr: '', title_ar: '', body_fr: '', body_ar: '' },
          { title_fr: '', title_ar: '', body_fr: '', body_ar: '' },
        ],
  )
  const [faq, setFaq] = useState<FaqItem[]>(() => homepage.faq ?? [])
  const [busy, setBusy] = useState(false)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await updateContentSiteSettings({
        homepage: {
          ...homepage,
          hero_headline_fr: headlineFr.trim() || undefined,
          hero_headline_ar: headlineAr.trim() || undefined,
          hero_subtitle_fr: subtitleFr.trim() || undefined,
          hero_subtitle_ar: subtitleAr.trim() || undefined,
          why_points: whyPoints.filter((w) => w.title_fr.trim() || w.title_ar.trim()),
          faq: faq.filter((f) => f.q_fr.trim() && f.a_fr.trim()),
        },
      })
      onSaved()
      toast.success(t('content.toasts.saved'))
    } catch {
      toast.error(t('content.toasts.saveFailed'))
    } finally {
      setBusy(false)
    }
  }

  const moveFaq = (idx: number, delta: -1 | 1) => {
    const target = idx + delta
    if (target < 0 || target >= faq.length) return
    const copy = [...faq]
    const [moved] = copy.splice(idx, 1)
    copy.splice(target, 0, moved)
    setFaq(copy)
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-lg">
      {/* Hero texts */}
      <section className={cardClass}>
        <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('content.homepage.heroTitle')}</h2>
        <div className="grid grid-cols-1 gap-base sm:grid-cols-2">
          <div className="flex flex-col gap-xs">
            <label htmlFor="hp-h-fr" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.homepage.headlineFr')}
            </label>
            <input id="hp-h-fr" dir="ltr" className={inputClass} value={headlineFr} onChange={(e) => setHeadlineFr(e.target.value)} />
          </div>
          <div className="flex flex-col gap-xs">
            <label htmlFor="hp-h-ar" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.homepage.headlineAr')}
            </label>
            <input id="hp-h-ar" dir="rtl" className={inputClass} value={headlineAr} onChange={(e) => setHeadlineAr(e.target.value)} />
          </div>
          <div className="flex flex-col gap-xs">
            <label htmlFor="hp-s-fr" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.homepage.subtitleFr')}
            </label>
            <input id="hp-s-fr" dir="ltr" className={inputClass} value={subtitleFr} onChange={(e) => setSubtitleFr(e.target.value)} />
          </div>
          <div className="flex flex-col gap-xs">
            <label htmlFor="hp-s-ar" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.homepage.subtitleAr')}
            </label>
            <input id="hp-s-ar" dir="rtl" className={inputClass} value={subtitleAr} onChange={(e) => setSubtitleAr(e.target.value)} />
          </div>
        </div>
      </section>

      {/* Why points */}
      <section className={cardClass}>
        <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('content.homepage.whyTitle')}</h2>
        <div className="grid grid-cols-1 gap-base lg:grid-cols-2">
          {whyPoints.map((pt, idx) => (
            <div key={idx} className="flex flex-col gap-xs rounded-sm border border-silver-300/50 p-sm dark:border-navy-800">
              <span className="font-display text-headline-sm-mobile italic text-blue-600">0{idx + 1}</span>
              <input
                dir="ltr"
                className={inputClass}
                placeholder={t('content.homepage.titleFr')}
                value={pt.title_fr}
                onChange={(e) => setWhyPoints((prev) => prev.map((x, i) => (i === idx ? { ...x, title_fr: e.target.value } : x)))}
              />
              <input
                dir="rtl"
                className={inputClass}
                placeholder={t('content.homepage.titleAr')}
                value={pt.title_ar}
                onChange={(e) => setWhyPoints((prev) => prev.map((x, i) => (i === idx ? { ...x, title_ar: e.target.value } : x)))}
              />
              <textarea
                rows={2}
                dir="ltr"
                className={textareaClass}
                placeholder={t('content.homepage.bodyFr')}
                value={pt.body_fr}
                onChange={(e) => setWhyPoints((prev) => prev.map((x, i) => (i === idx ? { ...x, body_fr: e.target.value } : x)))}
              />
              <textarea
                rows={2}
                dir="rtl"
                className={textareaClass}
                placeholder={t('content.homepage.bodyAr')}
                value={pt.body_ar}
                onChange={(e) => setWhyPoints((prev) => prev.map((x, i) => (i === idx ? { ...x, body_ar: e.target.value } : x)))}
              />
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className={cardClass}>
        <div className="flex items-center justify-between gap-sm">
          <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('content.homepage.faqTitle')}</h2>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-11"
            onClick={() => setFaq((prev) => [...prev, { q_fr: '', q_ar: '', a_fr: '', a_ar: '' }])}
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>{t('content.homepage.addFaq')}</span>
          </Button>
        </div>

        <div className="flex flex-col gap-base">
          {faq.map((item, idx) => (
            <div key={idx} className="flex flex-col gap-xs rounded-sm border border-silver-300/50 p-sm dark:border-navy-800">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-graphite-500 dark:text-silver-300">#{idx + 1}</span>
                <div className="flex items-center gap-xs">
                  <Button type="button" size="icon" variant="outline" disabled={idx === 0} onClick={() => moveFaq(idx, -1)}>
                    <ArrowUp className="size-4" aria-hidden="true" />
                  </Button>
                  <Button type="button" size="icon" variant="outline" disabled={idx === faq.length - 1} onClick={() => moveFaq(idx, 1)}>
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </Button>
                  <Button type="button" size="icon" variant="ghost" onClick={() => setFaq((prev) => prev.filter((_, i) => i !== idx))}>
                    <Trash2 className="size-4 text-danger" aria-hidden="true" />
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-xs sm:grid-cols-2">
                <input
                  dir="ltr"
                  className={inputClass}
                  placeholder={t('content.homepage.qFr')}
                  value={item.q_fr}
                  onChange={(e) => setFaq((prev) => prev.map((f, i) => (i === idx ? { ...f, q_fr: e.target.value } : f)))}
                />
                <input
                  dir="rtl"
                  className={inputClass}
                  placeholder={t('content.homepage.qAr')}
                  value={item.q_ar ?? ''}
                  onChange={(e) => setFaq((prev) => prev.map((f, i) => (i === idx ? { ...f, q_ar: e.target.value } : f)))}
                />
                <textarea
                  rows={2}
                  dir="ltr"
                  className={textareaClass}
                  placeholder={t('content.homepage.aFr')}
                  value={item.a_fr}
                  onChange={(e) => setFaq((prev) => prev.map((f, i) => (i === idx ? { ...f, a_fr: e.target.value } : f)))}
                />
                <textarea
                  rows={2}
                  dir="rtl"
                  className={textareaClass}
                  placeholder={t('content.homepage.aAr')}
                  value={item.a_ar ?? ''}
                  onChange={(e) => setFaq((prev) => prev.map((f, i) => (i === idx ? { ...f, a_ar: e.target.value } : f)))}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-end">
        <Button type="submit" disabled={busy} className="h-12 px-xl">
          <Save className="size-4" aria-hidden="true" />
          <span>{t('actions.save')}</span>
        </Button>
      </div>
    </form>
  )
}

function SectionsEditor({
  title,
  sections,
  onChange,
}: {
  title: string
  sections: PageSection[]
  onChange: (next: PageSection[]) => void
}) {
  const { t } = useTranslation('admin')
  return (
    <section className={cardClass}>
      <div className="flex items-center justify-between gap-sm">
        <h3 className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white">{title}</h3>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-11"
          onClick={() => onChange([...sections, { title_fr: '', title_ar: '', body_fr: '', body_ar: '' }])}
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>{t('content.pages.addSection')}</span>
        </Button>
      </div>

      <div className="flex flex-col gap-sm">
        {sections.map((sec, idx) => (
          <div key={idx} className="flex flex-col gap-xs rounded-sm border border-silver-300/50 p-sm dark:border-navy-800">
            <div className="flex justify-end">
              <Button type="button" size="icon" variant="ghost" onClick={() => onChange(sections.filter((_, i) => i !== idx))}>
                <Trash2 className="size-4 text-danger" aria-hidden="true" />
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-xs sm:grid-cols-2">
              <input
                dir="ltr"
                className={inputClass}
                placeholder={t('content.homepage.titleFr')}
                value={sec.title_fr}
                onChange={(e) => onChange(sections.map((x, i) => (i === idx ? { ...x, title_fr: e.target.value } : x)))}
              />
              <input
                dir="rtl"
                className={inputClass}
                placeholder={t('content.homepage.titleAr')}
                value={sec.title_ar ?? ''}
                onChange={(e) => onChange(sections.map((x, i) => (i === idx ? { ...x, title_ar: e.target.value } : x)))}
              />
              <textarea
                rows={3}
                dir="ltr"
                className={textareaClass}
                placeholder={t('content.homepage.bodyFr')}
                value={sec.body_fr}
                onChange={(e) => onChange(sections.map((x, i) => (i === idx ? { ...x, body_fr: e.target.value } : x)))}
              />
              <textarea
                rows={3}
                dir="rtl"
                className={textareaClass}
                placeholder={t('content.homepage.bodyAr')}
                value={sec.body_ar ?? ''}
                onChange={(e) => onChange(sections.map((x, i) => (i === idx ? { ...x, body_ar: e.target.value } : x)))}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export function PagesEditorTab({ pages, onSaved }: { pages: PagesSettings; onSaved: () => void }) {
  const { t } = useTranslation('admin')
  const [storyFr, setStoryFr] = useState(pages.about?.story_fr ?? '')
  const [storyAr, setStoryAr] = useState(pages.about?.story_ar ?? '')
  const [values, setValues] = useState<PageSection[]>(() => pages.about?.values ?? [])
  const [legalSections, setLegalSections] = useState<PageSection[]>(() => pages.legal?.sections ?? [])
  const [privacySections, setPrivacySections] = useState<PageSection[]>(() => pages.privacy?.sections ?? [])
  const [busy, setBusy] = useState(false)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await updateContentSiteSettings({
        pages: {
          ...pages,
          about: {
            ...pages.about,
            story_fr: storyFr.trim() || undefined,
            story_ar: storyAr.trim() || undefined,
            values: values.filter((s) => s.title_fr.trim() || s.body_fr.trim()),
          },
          legal: { sections: legalSections.filter((s) => s.title_fr.trim() || s.body_fr.trim()) },
          privacy: { sections: privacySections.filter((s) => s.title_fr.trim() || s.body_fr.trim()) },
        },
      })
      onSaved()
      toast.success(t('content.toasts.saved'))
    } catch {
      toast.error(t('content.toasts.saveFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-lg">
      <section className={cardClass}>
        <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('content.pages.aboutStory')}</h2>
        <div className="grid grid-cols-1 gap-base sm:grid-cols-2">
          <textarea
            rows={4}
            dir="ltr"
            className={textareaClass}
            placeholder={t('content.homepage.bodyFr')}
            value={storyFr}
            onChange={(e) => setStoryFr(e.target.value)}
          />
          <textarea
            rows={4}
            dir="rtl"
            className={textareaClass}
            placeholder={t('content.homepage.bodyAr')}
            value={storyAr}
            onChange={(e) => setStoryAr(e.target.value)}
          />
        </div>
      </section>

      <SectionsEditor title={t('content.pages.aboutValues')} sections={values} onChange={setValues} />
      <SectionsEditor title={t('content.pages.legal')} sections={legalSections} onChange={setLegalSections} />
      <SectionsEditor title={t('content.pages.privacy')} sections={privacySections} onChange={setPrivacySections} />

      <div className="flex justify-end">
        <Button type="submit" disabled={busy} className="h-12 px-xl">
          <Save className="size-4" aria-hidden="true" />
          <span>{t('actions.save')}</span>
        </Button>
      </div>
    </form>
  )
}

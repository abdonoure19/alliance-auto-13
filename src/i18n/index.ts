import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import { loadArabicFont } from '@/lib/fonts'
import type { Lang } from '@/types/database'

import { DEFAULT_LANG, dirOf } from './locale'
import frAdmin from './locales/fr/admin.json'
import frBot from './locales/fr/bot.json'
import frCatalogue from './locales/fr/catalogue.json'
import frCommon from './locales/fr/common.json'
import frForms from './locales/fr/forms.json'
import frPages from './locales/fr/pages.json'
import frVehicle from './locales/fr/vehicle.json'

export const NAMESPACES = ['common', 'catalogue', 'vehicle', 'forms', 'pages', 'admin', 'bot'] as const

// French is bundled (default language). Arabic is code-split and loaded on demand.
void i18n.use(initReactI18next).init({
  lng: DEFAULT_LANG,
  fallbackLng: 'fr',
  supportedLngs: ['fr', 'ar', 'en'],
  ns: NAMESPACES as unknown as string[],
  defaultNS: 'common',
  resources: {
    fr: {
      common: frCommon,
      catalogue: frCatalogue,
      vehicle: frVehicle,
      forms: frForms,
      pages: frPages,
      admin: frAdmin,
      bot: frBot,
    },
  },
  interpolation: { escapeValue: false },
  returnNull: false,
  react: { useSuspense: false },
})

const loaded = new Set<string>(['fr'])

// Only non-default locales are lazy chunks (French is already in the main bundle).
const lazyLocales = import.meta.glob<{ default: Record<string, unknown> }>('./locales/{ar,en}/*.json')

async function loadLocale(lang: Lang) {
  if (loaded.has(lang)) return
  await Promise.all(
    NAMESPACES.map(async (ns) => {
      const load = lazyLocales[`./locales/${lang}/${ns}.json`]
      if (load) i18n.addResourceBundle(lang, ns, (await load()).default, true, true)
    }),
  )
  loaded.add(lang)
}

/** Switch UI language: loads resources (+ Arabic font), then updates <html lang dir>. */
export async function applyLanguage(lang: Lang) {
  if (lang === 'ar') await Promise.all([loadLocale('ar'), loadArabicFont()])
  if (i18n.language !== lang) await i18n.changeLanguage(lang)
  const html = document.documentElement
  html.lang = lang
  html.dir = dirOf(lang)
}

export default i18n

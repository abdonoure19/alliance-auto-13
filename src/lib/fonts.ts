/**
 * Arabic font is loaded only when the UI is in Arabic (/ar or admin in AR).
 * Latin fonts (Inter, Archivo) are imported statically in index.css.
 */
let arabicLoaded: Promise<unknown> | null = null

export function loadArabicFont() {
  arabicLoaded ??= Promise.all([
    import('@fontsource/ibm-plex-sans-arabic/arabic-400.css'),
    import('@fontsource/ibm-plex-sans-arabic/arabic-500.css'),
    import('@fontsource/ibm-plex-sans-arabic/arabic-600.css'),
    import('@fontsource/ibm-plex-sans-arabic/arabic-700.css'),
  ])
  return arabicLoaded
}

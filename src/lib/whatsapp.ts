/** wa.me link. `number` comes from site_settings.whatsapp (+213…); never hard-coded. */
export function whatsappUrl(number: string | null | undefined, text?: string): string | null {
  if (!number) return null
  const digits = number.replace(/\D/g, '')
  if (!digits) return null
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}

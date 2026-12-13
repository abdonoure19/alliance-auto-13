/**
 * Algerian phone numbers.
 * Accepted input: 05/06/07 + 8 digits, 0 + 8 digits (landline), +213 / 00213 / 213 prefixes,
 * spaces, dots and dashes. Normalised output: +213XXXXXXXXX (mobile, 9 digits) or +213XXXXXXXX (landline).
 */
export function normalizeDzPhone(input: string): string | null {
  const digits = input.replace(/[\s.\-()]/g, '')
  let national: string | null = null
  if (/^\+213\d{8,9}$/.test(digits)) national = digits.slice(4)
  else if (/^00213\d{8,9}$/.test(digits)) national = digits.slice(5)
  else if (/^213\d{8,9}$/.test(digits)) national = digits.slice(3)
  else if (/^0\d{8,9}$/.test(digits)) national = digits.slice(1)
  if (!national) return null
  if (national.length === 9 && !/^[567]/.test(national)) return null
  return `+213${national}`
}

export function isDzMobile(input: string): boolean {
  const n = normalizeDzPhone(input)
  return n !== null && /^\+213[567]\d{8}$/.test(n)
}

/** +213555123456 → "0555 12 34 56" for display */
export function formatDzPhone(normalized: string): string {
  const national = '0' + normalized.replace(/^\+213/, '')
  if (national.length === 10) return national.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3 $4')
  return national.replace(/^(\d{3})(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3 $4')
}

export function telHref(normalized: string): string {
  return `tel:${normalized}`
}

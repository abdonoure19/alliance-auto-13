const FORMULA_PREFIX = /^[=+\-@\t\r]/

/**
 * Escapes a single CSV cell:
 * - Neutralises spreadsheet formula injection (`=`, `+`, `-`, `@`, tab, CR) by prefixing `'`
 * - Wraps in double quotes and doubles internal quotes per RFC 4180
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return ''
  let str = String(value)
  if (FORMULA_PREFIX.test(str)) {
    str = `'${str}`
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

/**
 * Builds a UTF-8 CSV string with BOM (`\uFEFF`) so Excel opens Arabic and accented
 * French characters cleanly without mojibake.
 */
export function buildCsv(headers: readonly string[], rows: ReadonlyArray<ReadonlyArray<string | number | boolean | null | undefined>>): string {
  const lines = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))]
  return `\uFEFF${lines.join('\r\n')}`
}

export function downloadCsv(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

import { describe, expect, it } from 'vitest'

import {
  algiersDate,
  availableSlots,
  bookableDates,
  checkTestDrive,
  normalizeDzMobile,
  type OpeningHours,
  resolveSource,
  sourceFromReferrer,
} from '../functions/_shared/rules.ts'
import { parseLead } from '../functions/_shared/schemas.ts'

describe('Algerian phone normalisation', () => {
  it.each([
    ['0555 12 34 56', '+213555123456'],
    ['0661-12-34-56', '+213661123456'],
    ['07.71.12.34.56', '+213771123456'],
    ['+213 555 12 34 56', '+213555123456'],
    ['00213555123456', '+213555123456'],
    ['213 (0)555123456'.replace('(0)', ''), '+213555123456'],
  ])('%s → %s', (input, expected) => {
    expect(normalizeDzMobile(input)).toBe(expected)
  })

  it.each(['0455123456', '055512345', '05551234567', '+33612345678', '021 23 45 67', 'abc', ''])('rejects %s', (input) => {
    expect(normalizeDzMobile(input)).toBeNull()
  })
})

describe('traffic source mapping', () => {
  it.each([
    ['https://www.tiktok.com/@aa13', 'tiktok'],
    ['https://vm.tiktok.com/xyz', 'tiktok'],
    ['https://l.instagram.com/?u=x', 'instagram'],
    ['https://l.facebook.com/l.php', 'facebook'],
    ['https://m.facebook.com/', 'facebook'],
    ['https://wa.me/213555', 'whatsapp'],
    ['https://web.whatsapp.com/', 'whatsapp'],
    ['https://www.google.dz/', 'google'],
    ['https://www.google.com/search?q=x', 'google'],
    ['https://bing.com/', 'other'],
    ['', 'direct'],
    ['not a url', 'direct'],
  ])('%s → %s', (ref, expected) => {
    expect(sourceFromReferrer(ref)).toBe(expected)
  })

  it('same-site referrer is direct; ?src beats utm_source beats referrer', () => {
    expect(sourceFromReferrer('https://alliance-auto13.dz/vehicules', 'alliance-auto13.dz')).toBe('direct')
    expect(resolveSource({ src: 'tiktok', utm_source: 'facebook', referrer: 'https://google.com' })).toBe('tiktok')
    expect(resolveSource({ utm_source: 'ig', referrer: 'https://google.com' })).toBe('instagram')
    expect(resolveSource({ src: 'flyer' })).toBe('other')
    expect(resolveSource({})).toBe('direct')
  })
})

describe('test-drive dates and slots', () => {
  // Saturday→Wednesday 09:00–18:00, Thursday morning only, Friday closed
  const hours: OpeningHours = {
    '6': [{ open: '09:00', close: '18:00' }],
    '0': [{ open: '09:00', close: '18:00' }],
    '1': [{ open: '09:00', close: '18:00' }],
    '2': [{ open: '09:00', close: '18:00' }],
    '3': [{ open: '09:00', close: '18:00' }],
    '4': [{ open: '09:00', close: '12:30' }],
  }
  const now = new Date('2026-12-14T10:00:00Z') // Monday

  it('filters slots by opening hours', () => {
    expect(availableSlots(hours, '2026-12-17')).toEqual(['morning']) // Thursday
    expect(availableSlots(hours, '2026-12-18')).toEqual([]) // Friday
    expect(availableSlots(hours, '2026-12-19')).toEqual(['morning', 'afternoon']) // Saturday
    expect(availableSlots({}, '2026-12-18')).toEqual(['morning', 'afternoon']) // hours not configured
  })

  it('offers tomorrow → +14 days, closed days excluded', () => {
    const dates = bookableDates(hours, now)
    expect(dates[0]).toBe('2026-12-15')
    expect(dates.at(-1)).toBe('2026-12-28')
    expect(dates).not.toContain('2026-12-18')
    expect(dates).toHaveLength(12)
  })

  it('checks a request against hours and the 14-day window', () => {
    expect(algiersDate(new Date('2026-12-14T23:30:00Z'))).toBe('2026-12-15') // UTC+1
    expect(checkTestDrive(hours, '2026-12-15', 'afternoon', now)).toBe('ok')
    expect(checkTestDrive(hours, '2026-12-14', 'morning', now)).toBe('date_out_of_range')
    expect(checkTestDrive(hours, '2026-12-29', 'morning', now)).toBe('date_out_of_range')
    expect(checkTestDrive(hours, '2026-12-18', 'morning', now)).toBe('closed_day')
    expect(checkTestDrive(hours, '2026-12-17', 'afternoon', now)).toBe('slot_unavailable')
  })
})

describe('lead validation (zod)', () => {
  const valid = { type: 'info', full_name: 'Karim B.', phone: '0555123456', consent: true }

  it('normalises the phone and defaults the language', () => {
    const r = parseLead(valid)
    expect(r.success && r.data).toMatchObject({ phone: '+213555123456', language: 'fr' })
  })

  it('reports invalid field names only, never values', () => {
    const r = parseLead({ ...valid, full_name: 'K', phone: '0455', consent: false, wilaya_code: '59', message: 'x'.repeat(1001) })
    expect(r.success).toBe(false)
    if (!r.success) {
      expect(r.fields.sort()).toEqual(['consent', 'full_name', 'message', 'phone', 'wilaya_code'])
      expect(JSON.stringify(r)).not.toContain('0455')
    }
  })

  it('requires date + slot for a test drive and accepts the time-range slot format', () => {
    expect(parseLead({ ...valid, type: 'test_drive' }).success).toBe(false)
    const r = parseLead({ ...valid, type: 'test_drive', preferred_date: '2026-12-15', preferred_slot: '13:00-17:00' })
    expect(r.success && 'preferred_slot' in r.data && r.data.preferred_slot).toBe('afternoon')
  })

  it('maps the reserved-vehicle alert to notify and accepts light click leads', () => {
    const n = parseLead({ ...valid, type: 'reserved_alert' })
    expect(n.success && n.data.type).toBe('notify')
    const c = parseLead({ type: 'whatsapp_click', vehicle_id: '7f1c2b4e-1111-4222-8333-944455556666' })
    expect(c.success).toBe(true)
    expect(parseLead({ type: 'spam' }).success).toBe(false)
  })
})

import { describe, expect, test } from 'bun:test'
import { getMalaysiaSeasonalContext } from '@/lib/malaysia-seasonal'

describe('Malaysia Seasonal & Friday Context Engine', () => {
  test('detects Hari Jumaat (non-Ramadhan) with Al-Kahfi, Khutbah JAKIM & Hadis Jumaat actions', () => {
    // 2026-01-02 is a Friday
    const friday = new Date(2026, 0, 2, 10, 0, 0)
    expect(friday.getDay()).toBe(5)

    const ctx = getMalaysiaSeasonalContext(friday, {
      day: 13,
      month: 7,
      monthNameMs: 'Rejab',
      year: 1447,
    })

    expect(ctx.kind).toBe('friday')
    expect(ctx.isFriday).toBe(true)
    expect(ctx.badge).toBe('SUNNAH HARI JUMAAT')
    expect(ctx.title).toBe('Hidupkan Sunnah Hari Jumaat')
    expect(ctx.actions).toHaveLength(3)

    expect(ctx.actions[0]).toMatchObject({
      label: 'Baca Surah Al-Kahfi',
      target: { type: 'quran', surahId: 18, ayah: 1 },
    })
    expect(ctx.actions[1]).toMatchObject({
      label: 'Khutbah Jumaat JAKIM',
      target: { type: 'ibadah', view: 'khutbah' },
      href: '/?tab=ibadah&view=khutbah',
    })
    expect(ctx.actions[2]).toMatchObject({
      label: 'Selawat & Hadis Jumaat',
      target: { type: 'ibadah', view: 'hadith' },
      href: '/?tab=ibadah&view=hadith',
    })
  })

  test('detects Bulan Ramadhan (non-Friday) with Imsak/Berbuka, Tadarus & Tahlil actions', () => {
    // 2026-02-23 is a Monday
    const monday = new Date(2026, 1, 23, 8, 30, 0)
    expect(monday.getDay()).toBe(1)

    const ctx = getMalaysiaSeasonalContext(monday, {
      day: 5,
      month: 9,
      monthNameMs: 'Ramadan',
      year: 1447,
    })

    expect(ctx.kind).toBe('ramadhan')
    expect(ctx.isFriday).toBe(false)
    expect(ctx.fridayNote).toBeUndefined()
    expect(ctx.badge).toBe('MOD RAMADHAN MALAYSIA')
    expect(ctx.title).toBe('Ramadhan Kareem — Tadarus & Berbuka')
    expect(ctx.actions.map((a) => a.label)).toEqual([
      'Waktu Imsak/Berbuka',
      'Tadarus 30 Juz',
      'Tahlil & Doa Arwah',
    ])
    expect(ctx.actions[0].target).toEqual({ type: 'ibadah', view: 'prayer' })
    expect(ctx.actions[1].target).toEqual({ type: 'quran' })
    expect(ctx.actions[2].target).toEqual({ type: 'ibadah', view: 'tahlil' })
  })

  test('prioritizes Ramadhan on Friday during Ramadhan with a Friday note and Surah Al-Kahfi action', () => {
    // 2026-02-27 is a Friday
    const ramadhanFriday = new Date(2026, 1, 27, 11, 0, 0)
    expect(ramadhanFriday.getDay()).toBe(5)

    const ctx = getMalaysiaSeasonalContext(ramadhanFriday, {
      day: 9,
      month: 9,
      monthNameMs: 'Ramadan',
      year: 1447,
    })

    expect(ctx.kind).toBe('ramadhan')
    expect(ctx.isFriday).toBe(true)
    expect(ctx.badge).toBe('MOD RAMADHAN MALAYSIA')
    expect(ctx.fridayNote).toBeDefined()
    expect(ctx.fridayNote).toContain('Al-Kahfi')
    expect(ctx.actions).toHaveLength(4)
    expect(ctx.actions.some((a) => a.target.type === 'quran' && a.target.surahId === 18)).toBe(true)
  })

  test('detects Bulan Syawal (non-Friday) with Jejak Puasa & Semak Hadis Syawal actions', () => {
    // 2026-03-23 is a Monday
    const monday = new Date(2026, 2, 23, 9, 0, 0)
    expect(monday.getDay()).toBe(1)

    const ctx = getMalaysiaSeasonalContext(monday, {
      day: 4,
      month: 10,
      monthNameMs: 'Syawal',
      year: 1447,
    })

    expect(ctx.kind).toBe('syawal')
    expect(ctx.isFriday).toBe(false)
    expect(ctx.badge).toBe('SYAWAL · PUASA 6')
    expect(ctx.title).toBe('Kejar Pahala Puasa Sunat 6 Syawal')
    expect(ctx.actions).toHaveLength(2)
    expect(ctx.actions[0]).toMatchObject({
      label: 'Jejak Puasa',
      target: { type: 'ibadah', view: 'tracker' },
      href: '/?tab=ibadah&view=tracker',
    })
    expect(ctx.actions[1]).toMatchObject({
      label: 'Semak Hadis Syawal',
      target: { type: 'ibadah', view: 'hadith' },
      href: '/?tab=ibadah&view=hadith',
    })
  })

  test('detects Awal Zulhijjah for days 1 through 13 and falls back to daily on day 14', () => {
    // 2026-05-19 is a Tuesday
    const tuesday = new Date(2026, 4, 19, 9, 0, 0)
    expect(tuesday.getDay()).toBe(2)

    for (const day of [1, 9, 10, 13]) {
      const ctx = getMalaysiaSeasonalContext(tuesday, {
        day,
        month: 12,
        monthNameMs: 'Zulhijjah',
        year: 1447,
      })

      expect(ctx.kind).toBe('zulhijjah')
      expect(ctx.badge).toBe('ZULHIJJAH · TAKBIR')
      expect(ctx.title).toBe('10 Hari Terbaik Zulhijjah & Arafah')
      expect(ctx.actions).toHaveLength(2)
      expect(ctx.actions[0]).toMatchObject({
        label: 'Tasbih & Takbir',
        target: { type: 'ibadah', view: 'tasbih' },
        href: '/?tab=ibadah&view=tasbih',
      })
      expect(ctx.actions[1]).toMatchObject({
        label: 'Waktu Solat',
        target: { type: 'ibadah', view: 'prayer' },
        href: '/?tab=ibadah&view=prayer',
      })
    }

    const day14 = getMalaysiaSeasonalContext(tuesday, {
      day: 14,
      month: 12,
      monthNameMs: 'Zulhijjah',
      year: 1447,
    })
    expect(day14.kind).toBe('daily')
  })

  test('returns default daily Tabayyun card on ordinary non-Friday days', () => {
    // 2026-01-06 is a Tuesday
    const ordinaryDay = new Date(2026, 0, 6, 14, 0, 0)
    expect(ordinaryDay.getDay()).toBe(2)

    const ctx = getMalaysiaSeasonalContext(ordinaryDay, {
      day: 17,
      month: 7,
      monthNameMs: 'Rejab',
      year: 1447,
    })

    expect(ctx.kind).toBe('daily')
    expect(ctx.isFriday).toBe(false)
    expect(ctx.badge).toBe('1 HARI 1 SUNNAH · TABAYYUN')
    expect(ctx.title).toBe('Semak Hadis Sahih Sebelum Sebar')
    expect(ctx.actions).toHaveLength(2)
    expect(ctx.actions[0]).toMatchObject({
      label: 'Semak Hadis Viral',
      target: { type: 'ibadah', view: 'hadith' },
      href: '/?tab=ibadah&view=hadith',
    })
    expect(ctx.actions[1]).toMatchObject({
      label: 'Tahlil & Doa Arwah',
      target: { type: 'ibadah', view: 'tahlil' },
      href: '/?tab=ibadah&view=tahlil',
    })
  })
})

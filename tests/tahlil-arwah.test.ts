import { describe, expect, test } from 'bun:test'
import fs from 'node:fs'
import path from 'node:path'
import {
  TAHLIL_STEPS,
  buildDoaArwahArabic,
  buildDoaArwahRumi,
  buildDoaArwahTranslation,
  buildArwahPosterPayload,
  buildAlFatihahPosterPayload,
  buildWhatsAppDoaArwahMessage,
  buildWhatsAppDoaArwahUrl,
  computeArwahMilestones,
  formatMilestoneCountdownMs,
  type ArwahEntry,
} from '@/lib/tahlil-data'
import { OFFICIAL_WATERMARK_BRAND } from '@/lib/verse-poster-canvas'

describe('USP Rumah Arwah Keluarga — Milestones (MYT), Pronouns, WhatsApp & 1080p Posters', () => {
  test('computes Day-7, Day-40, Day-100 & yearly Haul accurately in Asia/Kuala_Lumpur (MYT)', () => {
    // 2026-12-28T17:00:00Z = 2026-12-29 01:00 MYT (cross-midnight UTC -> MYT)
    const mytDec29 = new Date('2026-12-28T17:00:00Z')
    const summary = computeArwahMilestones('2026-12-22', mytDec29)

    expect(summary).not.toBeNull()
    expect(summary!.daysSincePassing).toBe(7)
    expect(summary!.milestones).toHaveLength(4)

    const day7 = summary!.milestones.find((m) => m.kind === 'day-7')!
    const day40 = summary!.milestones.find((m) => m.kind === 'day-40')!
    const day100 = summary!.milestones.find((m) => m.kind === 'day-100')!
    const haul = summary!.milestones.find((m) => m.kind === 'haul')!

    expect(day7.dateStr).toBe('2026-12-29')
    expect(day7.status).toBe('today')
    expect(day7.daysDelta).toBe(0)
    expect(formatMilestoneCountdownMs(day7)).toBe('Hari Ini')

    expect(day40.dateStr).toBe('2027-01-31')
    expect(day40.status).toBe('upcoming')
    expect(day40.daysDelta).toBe(33)

    expect(day100.dateStr).toBe('2027-04-01')
    expect(day100.status).toBe('upcoming')
    expect(day100.daysDelta).toBe(93)

    expect(haul.dateStr).toBe('2027-12-22')
    expect(haul.haulYear).toBe(1)
    expect(haul.status).toBe('upcoming')
    expect(summary!.nextUpcoming?.kind).toBe('day-7')
  })

  test('computes multi-year Haul rollover and leap-day (Feb 29) clamping safely', () => {
    // Passed away 2024-02-29; on 2026-03-01 MYT, next Haul should roll to 2027-02-28 (Tahun ke-3)
    const ref = new Date('2026-03-01T02:00:00+08:00')
    const summary = computeArwahMilestones('2024-02-29', ref)
    expect(summary).not.toBeNull()

    const haul = summary!.milestones.find((m) => m.kind === 'haul')!
    expect(haul.haulYear).toBe(3)
    expect(haul.dateStr).toBe('2027-02-28')
    expect(haul.status).toBe('upcoming')

    // All early milestones (Day 7, 40, 100) are marked passed
    expect(summary!.milestones.find((m) => m.kind === 'day-7')?.status).toBe('passed')
    expect(summary!.milestones.find((m) => m.kind === 'day-40')?.status).toBe('passed')
    expect(summary!.milestones.find((m) => m.kind === 'day-100')?.status).toBe('passed')
    expect(summary!.nextUpcoming?.kind).toBe('haul')

    // Invalid dates return null safely
    expect(computeArwahMilestones('invalid-date', ref)).toBeNull()
    expect(computeArwahMilestones('2026-02-30', ref)).toBeNull()
    expect(computeArwahMilestones(undefined, ref)).toBeNull()
  })

  test('preserves 13 Tahlil steps and substitutes Arabic pronouns (لَهُ / لَهَا / لَهُمْ) cleanly', () => {
    expect(TAHLIL_STEPS).toHaveLength(13)

    expect(buildDoaArwahArabic('male')).toContain('لَهُ')
    expect(buildDoaArwahArabic('female')).toContain('لَهَا')
    expect(buildDoaArwahArabic('plural')).toContain('لَهُمْ')

    expect(buildDoaArwahRumi('male')).toContain('lahu')
    expect(buildDoaArwahRumi('female')).toContain('laha')
    expect(buildDoaArwahRumi('plural')).toContain('lahum')

    const tr = buildDoaArwahTranslation('female', ['Allahyarhamah Aminah binti Ali'])
    expect(tr).toContain('Allahyarhamah Aminah binti Ali')
  })

  test('generates 1-click WhatsApp Doa Arwah message & URL plus 1080p Posters with QURAN PULSE watermark', () => {
    const entries: ArwahEntry[] = [
      { id: 'a1', name: 'Allahyarham Ahmad bin Abdullah', relation: 'Bapa', passedAwayDate: '2026-12-22' },
    ]
    const mytDec29 = new Date('2026-12-28T17:00:00Z')

    const msg = buildWhatsAppDoaArwahMessage(entries, 'male', mytDec29)
    expect(msg).toContain('Allahyarham Ahmad bin Abdullah')
    expect(msg).toContain('Hari ke-7')
    expect(msg).toContain('Hari Ini')
    expect(msg).toContain('لَهُ')
    expect(msg).toContain(OFFICIAL_WATERMARK_BRAND)

    const waUrl = buildWhatsAppDoaArwahUrl(entries, 'male', mytDec29)
    expect(waUrl.startsWith('https://wa.me/?text=')).toBe(true)
    expect(decodeURIComponent(waUrl.slice('https://wa.me/?text='.length))).toContain('Hari ke-7')

    const doaPoster = buildArwahPosterPayload(entries, 'male')
    expect(doaPoster.watermarkBrand).toBe('QURAN PULSE')
    expect(doaPoster.dedication).toContain('Allahyarham Ahmad bin Abdullah')

    const fatihahPoster = buildAlFatihahPosterPayload(entries)
    expect(fatihahPoster.watermarkBrand).toBe('QURAN PULSE')
    expect(fatihahPoster.arabic).toContain('ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ')
    expect(fatihahPoster.dedication).toContain('Allahyarham Ahmad bin Abdullah')
  })

  test('enforces Master Naratif Nadi 60 hygiene (zero hardcoded personal family names in UI/data)', () => {
    const tahlilViewSrc = fs.readFileSync(
      path.join(process.cwd(), 'src', 'components', 'quranpulse', 'tabs', 'ibadah', 'TahlilView.tsx'),
      'utf8'
    )
    const tahlilDataSrc = fs.readFileSync(
      path.join(process.cwd(), 'src', 'lib', 'tahlil-data.ts'),
      'utf8'
    )
    const combined = `${tahlilViewSrc}\n${tahlilDataSrc}`
    expect(combined).not.toContain('Ab Shukor')
    expect(combined).not.toContain('islamic-umalqura')
  })
})

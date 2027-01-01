import { describe, expect, test } from 'bun:test'
import {
  detectRumiViolations,
  isRumiCompliant,
  RUMI_FILTER_NOTE,
  RUMI_QURAN_MARKERS,
} from '@/lib/ai-edge/rumi-policy'

describe('rumi-policy (JAKIM 2024 Perkara 6(d) — tiada Rumi ayat al-Quran)', () => {
  test('detects full basmalah in common Rumi spellings', () => {
    const a = detectRumiViolations('Bismillahirrahmanirrahim')
    expect(a.some((v) => v.markerId === 'basmalah-penuh')).toBe(true)

    const b = detectRumiViolations('Bismillahirrahmaanirrahim')
    expect(b.some((v) => v.markerId === 'basmalah-penuh')).toBe(true)
  })

  test('detects Fatiha 1:2 tahmid (Rabbil Alamin) but not plain zikr', () => {
    const a = detectRumiViolations('Alhamdulillahi Rabbil Alamin')
    expect(a.some((v) => v.markerId === 'fatiha-tahmid')).toBe(true)

    const b = detectRumiViolations('Alhamdullahirabbil alamin')
    expect(b.some((v) => v.markerId === 'fatiha-tahmid')).toBe(true)

    // "Alhamdulillah" tunggal ialah zikr harian, bukan ayat penuh Fatiha 1:2
    expect(isRumiCompliant('Alhamdulillah')).toBe(true)
  })

  test('detects Ayat al-Kursi opening but not the shahadah phrase', () => {
    const a = detectRumiViolations('Allahu la ilaha illa huwa')
    expect(a.some((v) => v.markerId === 'ayat-kursi-pemula')).toBe(true)

    const b = detectRumiViolations('Allahu la ilaha illahu')
    expect(b.some((v) => v.markerId === 'ayat-kursi-pemula')).toBe(true)

    // Kalimah shahadah "La ilaha illallah" bukan pemula ayat al-Kursi
    expect(isRumiCompliant('La ilaha illallah')).toBe(true)
  })

  test('detects Al-Ikhlas 112:1 including single-l misspellings', () => {
    const a = detectRumiViolations('Qul huwallahu ahad')
    expect(a.some((v) => v.markerId === 'ikhlas-pertama')).toBe(true)

    const b = detectRumiViolations('Qul huwalahu ahad')
    expect(b.some((v) => v.markerId === 'ikhlas-pertama')).toBe(true)
  })

  test('allows Arabic script and Malay translation (both permitted)', () => {
    expect(isRumiCompliant('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ')).toBe(true)
    expect(
      isRumiCompliant('Dengan nama Allah Yang Maha Pengasih lagi Maha Penyayang.')
    ).toBe(true)
    expect(isRumiCompliant('Islam menyeru kepada kedamaian dan keadilan.')).toBe(true)
  })

  test('reports matched text and human label for each violation', () => {
    const violations = detectRumiViolations(
      'Mulanya saya baca Bismillahirrahmanirrahim setiap hari.'
    )
    expect(violations.length).toBeGreaterThan(0)
    const v = violations[0]
    expect(v.markerId).toBe('basmalah-penuh')
    expect(v.label.length).toBeGreaterThan(0)
    expect(v.matchedText.length).toBeGreaterThan(0)
  })

  test('never throws on empty input and returns empty violations', () => {
    expect(detectRumiViolations('')).toEqual([])
    expect(isRumiCompliant('')).toBe(true)
  })

  test('markers are curated: exactly four Quran-verse markers', () => {
    expect(RUMI_QURAN_MARKERS.length).toBe(4)
    for (const m of RUMI_QURAN_MARKERS) {
      expect(m.pattern).toBeInstanceOf(RegExp)
      expect(m.id.length).toBeGreaterThan(0)
      expect(m.label.length).toBeGreaterThan(0)
    }
  })

  test('RUMI_FILTER_NOTE cites JAKIM 2024 and explains the filter', () => {
    expect(RUMI_FILTER_NOTE).toContain('JAKIM')
    expect(RUMI_FILTER_NOTE).toContain('Rumi')
    expect(RUMI_FILTER_NOTE.length).toBeGreaterThan(0)
  })
})
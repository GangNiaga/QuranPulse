import { describe, expect, it } from 'bun:test'
import {
  buildArabicVocabCards,
  lookupMushafPage,
  parseMushafScanInput,
} from '@/lib/ai-edge/mushaf-scanner'

describe('mushaf-scanner: lookupMushafPage', () => {
  const sampleIndex: [number, number][] = Array.from({ length: 604 }, (_, i) => {
    if (i === 0) return [1, 1]
    if (i === 292) return [18, 1]
    if (i === 603) return [114, 1]
    return [2, 1]
  })

  it('maps valid Madinah Mushaf pages 1..604 when index is loaded', () => {
    const p1 = lookupMushafPage(1, sampleIndex)
    expect(p1.ok).toBe(true)
    if (p1.ok) {
      expect(p1.page).toBe(1)
      expect(p1.surahId).toBe(1)
      expect(p1.ayahNumber).toBe(1)
      expect(p1.surahNameMs).toBe('Al-Fatihah')
    }

    const p293 = lookupMushafPage(293, sampleIndex)
    expect(p293.ok).toBe(true)
    if (p293.ok) {
      expect(p293.surahId).toBe(18)
      expect(p293.ayahNumber).toBe(1)
    }

    const p604 = lookupMushafPage(604, sampleIndex)
    expect(p604.ok).toBe(true)
    if (p604.ok) {
      expect(p604.surahId).toBe(114)
    }
  })

  it('rejects out-of-range page numbers', () => {
    const zero = lookupMushafPage(0, sampleIndex)
    expect(zero.ok).toBe(false)
    if (!zero.ok) expect(zero.indexMissing).toBe(false)

    const over = lookupMushafPage(605, sampleIndex)
    expect(over.ok).toBe(false)
    if (!over.ok) expect(over.indexMissing).toBe(false)
  })

  it('returns honest fallback error when pagesIndex is missing', () => {
    const res = lookupMushafPage(293)
    expect(res.ok).toBe(false)
    if (!res.ok) {
      expect(res.indexMissing).toBe(true)
      expect(res.errorMs.length).toBeGreaterThan(10)
    }
  })
})

describe('mushaf-scanner: parseMushafScanInput', () => {
  it('parses page references in Malay and numeric formats', () => {
    expect(parseMushafScanInput('muka 293')).toEqual({ kind: 'page', page: 293 })
    expect(parseMushafScanInput('ms 604')).toEqual({ kind: 'page', page: 604 })
    expect(parseMushafScanInput('293')).toEqual({ kind: 'page', page: 293 })
  })

  it('parses surah:ayah and Malay surah name inputs', () => {
    expect(parseMushafScanInput('18:10')).toEqual({
      kind: 'verse',
      surahId: 18,
      ayahNumber: 10,
    })
    expect(parseMushafScanInput('Al-Kahfi 10')).toEqual({
      kind: 'verse',
      surahId: 18,
      ayahNumber: 10,
    })
  })

  it('detects Arabic text snippets', () => {
    const parsed = parseMushafScanInput('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ')
    expect(parsed.kind).toBe('arabic')
  })

  it('rejects out-of-range page numbers cleanly', () => {
    expect(parseMushafScanInput('muka 999').kind).toBe('unknown')
  })
})

describe('mushaf-scanner: buildArabicVocabCards', () => {
  it('produces unique Arabic tokens with Malay glosses and zero Rumi fields', () => {
    const cards = buildArabicVocabCards(
      'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ اللَّهِ',
      'Dengan nama Allah Yang Maha Pemurah lagi Maha Penyayang',
      10
    )

    expect(cards.length).toBeGreaterThanOrEqual(4)

    const serialized = JSON.stringify(cards).toLowerCase()
    expect(serialized).not.toContain('transliterat')
    expect(serialized).not.toContain('rumi')
    expect(serialized).not.toContain('bismillah')
    expect(serialized).not.toContain('alhamdulillah')

    const allahMatches = cards.filter((c) => c.arabicWord.includes('الل'))
    expect(allahMatches.length).toBe(1)

    const rahmanCard = cards.find((c) => c.arabicWord.includes('الرَّحْم'))
    expect(rahmanCard?.meaningMs).toBe('Yang Maha Pemurah')
  })
})

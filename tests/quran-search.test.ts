import { describe, expect, test } from 'bun:test'
import {
  matchSurahsTolerant,
  searchQuranSideBySide,
} from '@/lib/quran/quran-search'

describe('Tolerant Latin Surah & Side-by-Side Arabic + BM Quran Search', () => {
  test('matches Latin spelling variants of popular surah names immediately', () => {
    expect(matchSurahsTolerant('Maryam')[0]?.id).toBe(19)
    expect(matchSurahsTolerant('Mariam')[0]?.id).toBe(19)
    expect(matchSurahsTolerant('Yasin')[0]?.id).toBe(36)
    expect(matchSurahsTolerant('Yaseen')[0]?.id).toBe(36)
    expect(matchSurahsTolerant('Ya-Sin')[0]?.id).toBe(36)
    expect(matchSurahsTolerant('Al-Kahfi')[0]?.id).toBe(18)
    expect(matchSurahsTolerant('kahf')[0]?.id).toBe(18)
    expect(matchSurahsTolerant('Al-Ikhlas')[0]?.id).toBe(112)
    expect(matchSurahsTolerant('Alam Nasyrah')[0]?.id).toBe(94)
    expect(matchSurahsTolerant('36')[0]?.id).toBe(36)
  })

  test('returns Arabic + BM translation side-by-side when searching offline corpus in BM', async () => {
    const results = await searchQuranSideBySide('jalan yang lurus', 15)
    const verseHit = results.find((r) => r.type === 'verse')
    expect(verseHit).toBeDefined()
    expect(verseHit?.arabic?.length).toBeGreaterThan(0)
    expect(verseHit?.translationMs?.toLowerCase()).toContain('jalan yang lurus')
    expect(verseHit?.matchedIn).toBe('translation')
  })

  test('returns Arabic + BM translation side-by-side when searching offline corpus in Arabic', async () => {
    const results = await searchQuranSideBySide('الحمد لله', 15)
    const verseHit = results.find((r) => r.type === 'verse')
    expect(verseHit).toBeDefined()
    expect(verseHit?.arabic?.length).toBeGreaterThan(0)
    expect(verseHit?.translationMs?.length).toBeGreaterThan(0)
    expect(verseHit?.matchedIn).toBe('arabic')
  })

  test('supports direct surah:ayah reference lookup with Arabic + BM text', async () => {
    const results = await searchQuranSideBySide('1:1', 5)
    expect(results.length).toBe(1)
    expect(results[0].surahId).toBe(1)
    expect(results[0].verseNumber).toBe(1)
    expect(results[0].arabic).toContain('ٱللَّهِ')
    expect(results[0].translationMs?.length).toBeGreaterThan(5)
  })
})

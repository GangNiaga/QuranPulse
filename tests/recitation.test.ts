import { describe, expect, test } from 'bun:test'
import {
  normalizeArabicText,
  computeArabicWordSimilarity,
  compareArabicRecitation,
} from '../src/components/quranpulse/tabs/quran/recitation-utils'

describe('Arabic Recitation Comparison', () => {
  test('normalizeArabicText removes tashkeel, tatweel, and unifies alef/ya/ta marbuta', () => {
    expect(normalizeArabicText('بِسْمِ اللَّهِ الرَّحْمٰنِ الرَّحِيمِ')).toBe('بسم الله الرحمن الرحيم')
    expect(normalizeArabicText('أَإِآٱ')).toBe('اااا')
    expect(normalizeArabicText('الصَّلَاةُ عَلَىٰ')).toBe('الصلاه علي')
    expect(normalizeArabicText('الـرَّحْـمٰنِ')).toBe('الرحمن')
  })

  test('identical recitation with/without tashkeel scores 100% and marks all correct', () => {
    const target = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'
    const spoken = 'بسم الله الرحمن الرحيم'
    const result = compareArabicRecitation(target, spoken)

    expect(result.accuracy).toBe(100)
    expect(result.correctCount).toBe(4)
    expect(result.partialCount).toBe(0)
    expect(result.wrongCount).toBe(0)
    expect(result.skippedCount).toBe(0)
    expect(result.matchedWords).toEqual([true, true, true, true])
  })

  test('empty transcript NEVER produces a fake 100% pass (scores 0%, all skipped)', () => {
    const target = 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ'
    const result = compareArabicRecitation(target, '')

    expect(result.accuracy).toBe(0)
    expect(result.correctCount).toBe(0)
    expect(result.skippedCount).toBe(4)
    expect(result.words.every(w => w.status === 'skipped')).toBe(true)
    expect(result.matchedWords).toEqual([false, false, false, false])
  })

  test('completely wrong transcript scores 0% and marks words wrong (never fake pass)', () => {
    const target = 'قُلْ هُوَ اللَّهُ أَحَدٌ'
    const spoken = 'شمس قمر نجم بحر'
    const result = compareArabicRecitation(target, spoken)

    expect(result.accuracy).toBeLessThan(20)
    expect(result.correctCount).toBe(0)
    expect(result.matchedWords.some(Boolean)).toBe(false)
  })

  test('skipped middle word keeps trailing word aligned correctly', () => {
    const target = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'
    const spoken = 'بسم الله الرحيم'
    const result = compareArabicRecitation(target, spoken)

    expect(result.correctCount).toBe(3)
    expect(result.skippedCount).toBe(1)
    expect(result.words[2].status).toBe('skipped')
    expect(result.words[3].status).toBe('correct')
    expect(result.accuracy).toBe(75)
  })

  test('partial word similarity is classified as partial with weighted accuracy', () => {
    expect(computeArabicWordSimilarity('الرحيم', 'الرحين')).toBeGreaterThanOrEqual(60)
    expect(computeArabicWordSimilarity('الرحيم', 'الرحين')).toBeLessThan(100)

    const result = compareArabicRecitation('بِسْمِ اللَّهِ الرَّحِيمِ', 'بسم الله الرحين')
    expect(result.correctCount).toBe(2)
    expect(result.partialCount).toBe(1)
    expect(result.matchedWords).toEqual([true, true, false])
    expect(result.accuracy).toBe(Math.round(((2 + 0.5) / 3) * 100)) // 83
  })

  test('empty target returns 0% safely without NaN', () => {
    const result = compareArabicRecitation('', 'بسم')
    expect(result.accuracy).toBe(0)
    expect(Number.isNaN(result.accuracy)).toBe(false)
    expect(result.words).toEqual([])
  })
})

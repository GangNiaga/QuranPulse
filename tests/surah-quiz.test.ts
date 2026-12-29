import { describe, expect, test } from 'bun:test'
import {
  getSurahMiniQuiz,
  getDailyRevisionSurahId,
  CURATED_QUIZ_SURAH_IDS,
} from '@/lib/quran/surah-quiz'

describe('Kuiz Mini Surah comprehension generator', () => {
  test('returns 3–5 authentic Malay questions for curated surahs', () => {
    for (const id of CURATED_QUIZ_SURAH_IDS) {
      const qs = getSurahMiniQuiz(id)
      expect(qs.length).toBeGreaterThanOrEqual(3)
      expect(qs.length).toBeLessThanOrEqual(5)
      for (const q of qs) {
        expect(q.options.length).toBe(4)
        expect(q.correctIndex).toBeGreaterThanOrEqual(0)
        expect(q.correctIndex).toBeLessThan(q.options.length)
        expect(q.explanationMs.length).toBeGreaterThan(10)
      }
    }
  })

  test('generates accurate metadata-grounded quiz for non-curated surahs without hallucination', () => {
    const maryamQuiz = getSurahMiniQuiz(19)
    expect(maryamQuiz.length).toBe(3)
    expect(maryamQuiz[0].questionMs).toContain('Maryam')
    expect(maryamQuiz[1].options[maryamQuiz[1].correctIndex]).toBe('98 ayat')
  })

  test('picks deterministic daily revision surah ID per MYT date key', () => {
    const a = getDailyRevisionSurahId('2026-12-28')
    const b = getDailyRevisionSurahId('2026-12-28')
    expect(a).toBe(b)
    expect(CURATED_QUIZ_SURAH_IDS).toContain(a)
  })
})

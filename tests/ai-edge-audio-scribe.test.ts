import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  buildMatcherCorpusFromCompact,
  matchArabicSnippetToVerses,
  normalizeArabicForMatching,
  type MatcherVerseRecord,
} from '@/lib/ai-edge/quran-text-matcher'
import type { OfflineQuranCorpusFile } from '@/lib/quran/offline-store'

function loadRealCorpus(): MatcherVerseRecord[] {
  const fullPath = join(process.cwd(), 'public', 'quran', 'quran-uthmani-ms.json')
  const raw = readFileSync(fullPath, 'utf8')
  const parsed = JSON.parse(raw) as OfflineQuranCorpusFile
  return buildMatcherCorpusFromCompact(parsed)
}

describe('ai-edge quran-text-matcher (Audio Scribe Luar Talian)', () => {
  test('normalizeArabicForMatching strips harakat, tatweel, punctuation, and normalizes alef/ya/ta marbuta', () => {
    expect(normalizeArabicForMatching('إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ')).toBe(
      'اياك نعبد واياك نستعين'
    )
    expect(normalizeArabicForMatching('أَ إِ آ ٱلرَّحْمـٰنِ،')).toBe('ا ا ا الرحمن')
    expect(normalizeArabicForMatching('صِرَٰطَ   ٱلَّذِينَ   هُدًى   رَحْمَةٌ!')).toBe(
      'صرط الذين هدي رحمه'
    )
  })

  test('matches exact and partial Arabic snippets against the real offline corpus', () => {
    const corpus = loadRealCorpus()
    expect(corpus.length).toBe(6236)

    // Al-Fatihah 1:5 (partial)
    const fatihah = matchArabicSnippetToVerses('إياك نعبد', corpus, 5)
    expect(fatihah.length).toBeGreaterThan(0)
    expect(fatihah[0].surahId).toBe(1)
    expect(fatihah[0].ayahNumber).toBe(5)
    expect(fatihah[0].matchedBy).toBe('arabic')

    // Al-Ikhlas 112:1 (exact)
    const ikhlas = matchArabicSnippetToVerses('قل هو الله أحد', corpus, 5)
    expect(ikhlas.length).toBeGreaterThan(0)
    expect(ikhlas[0].surahId).toBe(112)
    expect(ikhlas[0].ayahNumber).toBe(1)
    expect(ikhlas[0].matchKind).toBe('exact')

    // Ayat Kursi 2:255 (partial — disambiguated from shorter Surah 3:2)
    const kursi = matchArabicSnippetToVerses(
      'الله لا إله إلا هو الحي القيوم لا تأخذه سنة ولا نوم',
      corpus,
      5
    )
    expect(kursi.length).toBeGreaterThan(0)
    expect(kursi[0].surahId).toBe(2)
    expect(kursi[0].ayahNumber).toBe(255)
  })

  test('supports optional Malay meaning snippet fallback', () => {
    const corpus = loadRealCorpus()
    const results = matchArabicSnippetToVerses('Katakanlah Dia ialah Allah Yang Maha Esa', corpus, 5)
    expect(results.length).toBeGreaterThan(0)
    expect(results[0].surahId).toBe(112)
    expect(results[0].ayahNumber).toBe(1)
    expect(results[0].matchedBy).toBe('translation')
  })

  test('returns empty array for empty, whitespace, punctuation, or noise inputs', () => {
    const corpus = loadRealCorpus()
    expect(matchArabicSnippetToVerses('', corpus)).toEqual([])
    expect(matchArabicSnippetToVerses('   ', corpus)).toEqual([])
    expect(matchArabicSnippetToVerses('!!! ... ،؛؟', corpus)).toEqual([])
    expect(matchArabicSnippetToVerses('zzzzqqqxxx123456', corpus)).toEqual([])
    expect(matchArabicSnippetToVerses('إياك نعبد', [])).toEqual([])
  })
})

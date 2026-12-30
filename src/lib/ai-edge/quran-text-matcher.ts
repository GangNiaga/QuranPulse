// ─── Offline Audio Scribe Text Matcher (Shazam Al-Quran) ─────
// Pure local Arabic & Malay-meaning snippet matching against the compact
// offline corpus (`/quran/quran-uthmani-ms.json`).
// Compliance: ZERO Rumi transliteration. Text-matching only — never claims
// acoustic tajwid or makhraj grading.

import {
  stripLeadingBismillah,
  type OfflineQuranCorpusFile,
} from '@/lib/quran/offline-store'

export interface MatcherVerseRecord {
  surahId: number
  ayahNumber: number
  arabic: string
  ms: string
  normalizedAr?: string
  normalizedMs?: string
}

export interface VerseMatchResult {
  surahId: number
  ayahNumber: number
  arabic: string
  ms: string
  score: number
  matchedBy: 'arabic' | 'translation'
  matchKind: 'exact' | 'partial'
}

const ARABIC_CHAR_RE = /[\u0600-\u06FF]/
const ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g
const TATWEEL_RE = /\u0640/g
const NON_WORD_AR_RE = /[^\u0621-\u063A\u0641-\u064A\s]/g
const NON_WORD_LATIN_RE = /[^a-z0-9\s]/g
const MULTI_SPACE_RE = /\s+/g

/**
 * Normalizes Arabic text for robust snippet matching:
 * strips tashkeel/diacritics, tatweel, normalizes alef variants (أإآٱ -> ا),
 * maps ى -> ي and ة -> ه, removes punctuation, and collapses extra spaces.
 */
export function normalizeArabicForMatching(text: string): string {
  if (!text) return ''
  return text
    .replace(ARABIC_DIACRITICS_RE, '')
    .replace(TATWEEL_RE, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(NON_WORD_AR_RE, ' ')
    .replace(MULTI_SPACE_RE, ' ')
    .trim()
}

/**
 * Normalizes Malay translation text for optional Latin-script fallback matching.
 * This searches meaning only — never Rumi transliteration of the Quran.
 */
function normalizeMalayForMatching(text: string): string {
  if (!text) return ''
  return text
    .toLowerCase()
    .replace(NON_WORD_LATIN_RE, ' ')
    .replace(MULTI_SPACE_RE, ' ')
    .trim()
}

/**
 * Converts `/quran/quran-uthmani-ms.json` compact format (`surahs: [arabic, ms][][]`)
 * into flat verse records ready for instant local matching.
 */
export function buildMatcherCorpusFromCompact(
  corpusFile: OfflineQuranCorpusFile | null | undefined
): MatcherVerseRecord[] {
  if (!corpusFile || !Array.isArray(corpusFile.surahs)) return []

  const records: MatcherVerseRecord[] = []
  for (let sIdx = 0; sIdx < corpusFile.surahs.length; sIdx++) {
    const surahId = sIdx + 1
    const tuples = corpusFile.surahs[sIdx]
    if (!Array.isArray(tuples)) continue

    for (let aIdx = 0; aIdx < tuples.length; aIdx++) {
      const tuple = tuples[aIdx]
      if (!Array.isArray(tuple) || tuple.length < 2) continue
      const ayahNumber = aIdx + 1
      const arabic = stripLeadingBismillah(tuple[0] ?? '', surahId, ayahNumber)
      const ms = tuple[1] ?? ''
      records.push({
        surahId,
        ayahNumber,
        arabic,
        ms,
        normalizedAr: normalizeArabicForMatching(arabic),
        normalizedMs: normalizeMalayForMatching(ms),
      })
    }
  }
  return records
}

function getBigrams(text: string): Map<string, number> {
  const counts = new Map<string, number>()
  const compact = text.replace(MULTI_SPACE_RE, ' ')
  if (compact.length < 2) return counts
  for (let i = 0; i < compact.length - 1; i++) {
    const bg = compact.slice(i, i + 2)
    counts.set(bg, (counts.get(bg) ?? 0) + 1)
  }
  return counts
}

function diceCoefficient(a: string, b: string): number {
  if (!a || !b) return 0
  if (a === b) return 1
  if (a.length < 2 || b.length < 2) return a === b ? 1 : 0

  const bgA = getBigrams(a)
  const bgB = getBigrams(b)
  let intersection = 0
  for (const [bg, countA] of bgA) {
    const countB = bgB.get(bg) ?? 0
    intersection += Math.min(countA, countB)
  }
  const total = a.length - 1 + (b.length - 1)
  return total > 0 ? (2 * intersection) / total : 0
}

function tokenOverlapScore(queryTokens: string[], targetTokens: string[]): {
  queryRecall: number
  jaccard: number
} {
  if (queryTokens.length === 0 || targetTokens.length === 0) {
    return { queryRecall: 0, jaccard: 0 }
  }
  const targetSet = new Set(targetTokens)
  const querySet = new Set(queryTokens)
  let hits = 0
  for (const token of querySet) {
    if (targetSet.has(token)) hits++
  }
  const unionSize = querySet.size + targetSet.size - hits
  return {
    queryRecall: hits / querySet.size,
    jaccard: unionSize > 0 ? hits / unionSize : 0,
  }
}

function getWordBigrams(tokens: string[]): Set<string> {
  const set = new Set<string>()
  for (let i = 0; i < tokens.length - 1; i++) {
    set.add(`${tokens[i]} ${tokens[i + 1]}`)
  }
  return set
}

function wordBigramRecall(queryTokens: string[], targetTokens: string[]): number {
  const qBigrams = getWordBigrams(queryTokens)
  if (qBigrams.size === 0) return 0
  const tBigrams = getWordBigrams(targetTokens)
  let hits = 0
  for (const bg of qBigrams) {
    if (tBigrams.has(bg)) hits++
  }
  return hits / qBigrams.size
}

/**
 * Matches a partial or full Arabic recitation snippet (or optional Malay meaning
 * snippet when Latin letters are entered) against the local Quran corpus.
 */
export function matchArabicSnippetToVerses(
  snippet: string,
  corpus: MatcherVerseRecord[] = [],
  limit: number = 5
): VerseMatchResult[] {
  const raw = (snippet ?? '').trim()
  if (!raw || !Array.isArray(corpus) || corpus.length === 0 || limit <= 0) {
    return []
  }

  const isArabic = ARABIC_CHAR_RE.test(raw)
  const normalizedQuery = isArabic
    ? normalizeArabicForMatching(raw)
    : normalizeMalayForMatching(raw)

  if (!normalizedQuery || normalizedQuery.length < 2) {
    return []
  }

  const queryTokens = normalizedQuery.split(' ').filter((t) => t.length >= (isArabic ? 1 : 2))
  if (queryTokens.length === 0) {
    return []
  }

  const matchedBy: VerseMatchResult['matchedBy'] = isArabic ? 'arabic' : 'translation'
  const minScore = isArabic ? 0.34 : 0.42
  const results: VerseMatchResult[] = []

  for (let i = 0; i < corpus.length; i++) {
    const rec = corpus[i]
    const targetNorm = isArabic
      ? (rec.normalizedAr ?? normalizeArabicForMatching(rec.arabic))
      : (rec.normalizedMs ?? normalizeMalayForMatching(rec.ms))

    if (!targetNorm) continue

    const isExactVerse = targetNorm === normalizedQuery
    const isSubstring = targetNorm.includes(normalizedQuery)
    const targetTokens = targetNorm.split(' ').filter(Boolean)

    const { queryRecall, jaccard } = tokenOverlapScore(queryTokens, targetTokens)
    const bgRecall = wordBigramRecall(queryTokens, targetTokens)

    let score = 0
    if (isExactVerse) {
      score = 1
    } else if (isSubstring) {
      const lengthRatio = Math.min(1, normalizedQuery.length / Math.max(1, targetNorm.length))
      score = 0.84 + 0.14 * lengthRatio
    } else {
      const dice = diceCoefficient(normalizedQuery, targetNorm)
      if (queryTokens.length >= 2) {
        score = queryRecall * 0.55 + bgRecall * 0.25 + jaccard * 0.12 + dice * 0.08
      } else {
        score = queryRecall * 0.55 + dice * 0.45
      }
    }

    if (score >= minScore) {
      results.push({
        surahId: rec.surahId,
        ayahNumber: rec.ayahNumber,
        arabic: rec.arabic,
        ms: rec.ms,
        score: Number(Math.min(1, score).toFixed(4)),
        matchedBy,
        matchKind: isExactVerse ? 'exact' : 'partial',
      })
    }
  }

  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    if (a.surahId !== b.surahId) return a.surahId - b.surahId
    return a.ayahNumber - b.ayahNumber
  })

  return results.slice(0, limit)
}

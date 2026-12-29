import { SURAH_LIST, type SurahInfo } from './data'
import {
  loadOfflineQuranCorpus,
  loadOfflineQuranIndex,
  type OfflineQuranCorpusFile,
  type OfflineQuranIndexFile,
} from './offline-store'

export interface SideBySideSearchResult {
  type: 'surah' | 'verse'
  surahId: number
  surahName: string
  surahNameMs: string
  verseNumber?: number
  arabic?: string
  translationMs?: string
  text?: string
  matchedIn: 'surah' | 'arabic' | 'translation' | 'both'
}

// Common Malay / Indonesian / English Latin aliases for popular surahs
const SURAH_LATIN_ALIASES: Record<number, string[]> = {
  1: ['fatihah', 'fatiha', 'alfatihah', 'ummul kitab', 'pembukaan'],
  2: ['baqarah', 'baqara', 'albaqarah', 'kursi'],
  3: ['ali imran', 'al imran', 'imran'],
  4: ['nisa', 'annisa', 'an-nisa'],
  5: ['maidah', 'maida', 'almaidah'],
  12: ['yusuf', 'yusof', 'yousuf'],
  14: ['ibrahim', 'ebrahim'],
  17: ['isra', 'alisra', 'bani israil'],
  18: ['kahf', 'kahfi', 'alkahfi', 'alkahf'],
  19: ['maryam', 'mariam', 'mary'],
  20: ['taha', 'toha', 'thaaha'],
  24: ['nur', 'noor', 'annur'],
  31: ['luqman', 'lukman'],
  32: ['sajdah', 'sajda', 'assajdah'],
  36: ['yasin', 'yaseen', 'yaasin', 'ya-sin', 'ya sin'],
  44: ['dukhan', 'addukhan', 'dukhon'],
  47: ['muhammad', 'mohammad'],
  48: ['fath', 'alfath', 'fathi'],
  55: ['rahman', 'arrahman', 'ar-rahman'],
  56: ['waqiah', 'waqia', 'wakiah', 'alwaqiah'],
  62: ['jumuah', 'jumaat', 'jumaah', 'aljumuah'],
  67: ['mulk', 'almulk', 'tabarak'],
  71: ['nuh', 'nooh'],
  72: ['jinn', 'jin', 'aljinn'],
  73: ['muzzammil', 'muzammil'],
  78: ['naba', 'annaba', 'amma'],
  87: ['ala', 'alala', 'sabbihisma'],
  93: ['duha', 'dhuha', 'adduha', 'ad-dhuha'],
  94: ['sharh', 'syarh', 'insyirah', 'inshirah', 'alam nasyrah'],
  95: ['tin', 'attin', 'at-tin'],
  96: ['alaq', 'alak', 'alalaq', 'iqra'],
  97: ['qadr', 'qadar', 'alqadr', 'lailatul qadr'],
  99: ['zalzalah', 'zilzal', 'azzalzalah'],
  101: ['qariah', 'qoriah', 'alqariah'],
  103: ['asr', 'asar', 'alasr'],
  105: ['fil', 'fiil', 'alfil'],
  106: ['quraysh', 'quraish', 'quraisy'],
  107: ['maun', 'maaun', 'almaun'],
  108: ['kawthar', 'kauthar', 'kausar', 'alkautsar'],
  109: ['kafirun', 'kafiroon', 'alkafirun'],
  110: ['nasr', 'annasr', 'nasar'],
  111: ['masad', 'lahab', 'allahab', 'almasad'],
  112: ['ikhlas', 'ichlas', 'alikhlas', 'qulhu'],
  113: ['falaq', 'falak', 'alfalaq'],
  114: ['nas', 'naas', 'annas', 'an-nas'],
}

export function normalizeLatinQuery(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/['’`\-_.\s]+/g, '')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/aa/g, 'a')
    .replace(/dh/g, 'd')
    .replace(/th/g, 't')
    .replace(/kh/g, 'k')
    .replace(/sy/g, 'sh')
    .replace(/q/g, 'k')
    .replace(/ah$/g, 'a')
    .trim()
}

export function stripArabicSearchText(input: string): string {
  return input
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim()
}

export function hasArabicChars(input: string): boolean {
  return /[\u0600-\u06FF]/.test(input)
}

/**
 * Matches surah names tolerantly across Arabic, Malay, English, numbers,
 * and common Latin spelling variants ("Maryam", "Yasin", "Yaseen", "Al-Kahfi", etc.).
 */
export function matchSurahsTolerant(query: string): SurahInfo[] {
  const trimmed = query.trim()
  if (!trimmed) return []

  const lower = trimmed.toLowerCase()
  const normQuery = normalizeLatinQuery(trimmed)
  const strippedAr = hasArabicChars(trimmed) ? stripArabicSearchText(trimmed) : ''

  // Direct numeric reference like "36" or "36:58"
  const refMatch = /^(\d{1,3})(?::(\d{1,3}))?$/.exec(trimmed)
  if (refMatch) {
    const sId = Number(refMatch[1])
    const found = SURAH_LIST.find((s) => s.id === sId)
    return found ? [found] : []
  }

  const scored: Array<{ surah: SurahInfo; score: number }> = []

  for (const surah of SURAH_LIST) {
    let bestScore = 0
    const aliases = SURAH_LATIN_ALIASES[surah.id] ?? []

    if (strippedAr && stripArabicSearchText(surah.name).includes(strippedAr)) {
      bestScore = Math.max(bestScore, 100)
    }

    const candidates = [surah.nameMs, surah.nameEn, ...aliases]
    for (const candidate of candidates) {
      const candLower = candidate.toLowerCase()
      const candNorm = normalizeLatinQuery(candidate)
      const candNoAl = candNorm.replace(/^al/, '')
      const queryNoAl = normQuery.replace(/^al/, '')

      if (candLower === lower || candNorm === normQuery || (queryNoAl && candNoAl === queryNoAl)) {
        bestScore = Math.max(bestScore, 95)
      } else if (
        candLower.includes(lower) ||
        (normQuery.length >= 2 && candNorm.includes(normQuery)) ||
        (queryNoAl.length >= 2 && candNoAl.includes(queryNoAl))
      ) {
        bestScore = Math.max(bestScore, 70)
      }
    }

    if (bestScore > 0) {
      scored.push({ surah, score: bestScore })
    }
  }

  return scored.sort((a, b) => b.score - a.score || a.surah.id - b.surah.id).map((x) => x.surah)
}

/**
 * Pure synchronous side-by-side search across surah names + Arabic Rasm Uthmani +
 * Bahasa Melayu translation. Always returns both Arabic & BM text for every matched verse.
 */
export function searchCorpusSideBySide(
  query: string,
  indexData: OfflineQuranIndexFile | null,
  corpusData: OfflineQuranCorpusFile | null,
  limit: number = 40
): SideBySideSearchResult[] {
  const trimmed = query.trim()
  if (trimmed.length < 1) return []

  const results: SideBySideSearchResult[] = []

  // Direct surah:ayah lookup (e.g. "2:255" or "36:58")
  const directRef = /^(\d{1,3}):(\d{1,3})$/.exec(trimmed)
  if (directRef) {
    const sId = Number(directRef[1])
    const aNum = Number(directRef[2])
    const sMeta = SURAH_LIST.find((s) => s.id === sId)
    if (sMeta && aNum >= 1 && aNum <= sMeta.versesCount) {
      const tuple = corpusData?.surahs[sId - 1]?.[aNum - 1]
      results.push({
        type: 'verse',
        surahId: sId,
        surahName: sMeta.name,
        surahNameMs: sMeta.nameMs,
        verseNumber: aNum,
        arabic: tuple?.[0] ?? '',
        translationMs: tuple?.[1] ?? '',
        text: tuple?.[1] ?? `${sMeta.nameMs} : ${aNum}`,
        matchedIn: 'surah',
      })
      return results
    }
  }

  // 1. Tolerant surah matches first
  const surahMatches = matchSurahsTolerant(trimmed)
  for (const s of surahMatches.slice(0, 8)) {
    results.push({
      type: 'surah',
      surahId: s.id,
      surahName: s.name,
      surahNameMs: s.nameMs,
      text: `${s.nameEn} · ${s.versesCount} ayat`,
      matchedIn: 'surah',
    })
  }

  // 2. Side-by-side Arabic & Malay corpus verse matches
  if (trimmed.length >= 2 && indexData && corpusData) {
    const queryLower = trimmed.toLowerCase()
    const queryAr = hasArabicChars(trimmed) ? stripArabicSearchText(trimmed) : ''

    for (let sIdx = 0; sIdx < corpusData.surahs.length; sIdx++) {
      if (results.length >= limit) break
      const entry = indexData.surahs[sIdx]
      const tuples = corpusData.surahs[sIdx]
      if (!entry || !tuples) continue
      const sMeta = SURAH_LIST[sIdx]

      for (let i = 0; i < tuples.length; i++) {
        if (results.length >= limit) break
        const [arabicText, translationMs] = tuples[i]
        const hitAr = Boolean(queryAr && stripArabicSearchText(arabicText).includes(queryAr))
        const hitMs = !queryAr && translationMs.toLowerCase().includes(queryLower)

        if (hitAr || hitMs) {
          results.push({
            type: 'verse',
            surahId: entry.n,
            surahName: sMeta?.name || entry.ar,
            surahNameMs: sMeta?.nameMs || entry.en,
            verseNumber: i + 1,
            arabic: arabicText,
            translationMs,
            text: translationMs,
            matchedIn: hitAr && hitMs ? 'both' : hitAr ? 'arabic' : 'translation',
          })
        }
      }
    }
  }

  return results
}

export async function searchQuranSideBySide(
  query: string,
  limit: number = 40
): Promise<SideBySideSearchResult[]> {
  const [indexData, corpusData] = await Promise.all([
    loadOfflineQuranIndex(),
    loadOfflineQuranCorpus(),
  ])
  return searchCorpusSideBySide(query, indexData, corpusData, limit)
}

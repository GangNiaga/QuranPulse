// ─── Fasa 3: Imbas Muka Mushaf & Kad Kosa Kata Arab (XR Language Teacher) ────
// Strictly offline-safe & KDN Akta 326 / Muzakarah MKI compliant:
// - ZERO Rumi transliteration emitted anywhere.
// - Never uploads images externally; all parsing runs locally in-browser.

import { SURAH_LIST } from '@/lib/quran/data'
import {
  lookupMalayWordGloss,
  normalizeArabicWordForGloss,
} from '@/lib/quran/word-by-word'

export const MIN_MUSHAF_PAGE = 1
export const MAX_MUSHAF_PAGE = 604

export interface MushafPageLookupResult {
  ok: true
  page: number
  surahId: number
  ayahNumber: number
  surahNameMs: string
  juz: number
}

export interface MushafPageLookupError {
  ok: false
  page: number
  indexMissing: boolean
  errorMs: string
}

export type MushafPageLookup = MushafPageLookupResult | MushafPageLookupError

export type ParsedMushafScanInput =
  | { kind: 'page'; page: number }
  | { kind: 'verse'; surahId: number; ayahNumber: number }
  | { kind: 'arabic'; arabicText: string }
  | { kind: 'unknown'; raw: string }

export interface ArabicVocabCard {
  arabicWord: string
  meaningMs: string
  note: string
  surahRef?: string
}

function getSurahById(surahId: number) {
  return SURAH_LIST.find((s) => s.id === surahId)
}

function normalizeSurahName(name: string): string {
  return name
    .toLowerCase()
    .replace(/['’`-]/g, '')
    .replace(/\s+/g, '')
    .replace(/kahfi/g, 'kahf')
    .replace(/baqoroh|baqarah/g, 'baqarah')
    .replace(/fatihah|fatehah/g, 'fatihah')
    .replace(/taubah|tawbah/g, 'tawbah')
    .replace(/yasin|yaasin/g, 'yasin')
}

export function lookupMushafPage(
  pageNumber: number,
  pagesIndex?: [number, number][]
): MushafPageLookup {
  if (
    !Number.isInteger(pageNumber) ||
    pageNumber < MIN_MUSHAF_PAGE ||
    pageNumber > MAX_MUSHAF_PAGE
  ) {
    return {
      ok: false,
      page: pageNumber,
      indexMissing: false,
      errorMs: `Nombor muka surat mesti antara ${MIN_MUSHAF_PAGE} hingga ${MAX_MUSHAF_PAGE} (Mushaf Madinah).`,
    }
  }

  if (!pagesIndex || pagesIndex.length < pageNumber) {
    return {
      ok: false,
      page: pageNumber,
      indexMissing: true,
      errorMs:
        'Indeks muka surat Mushaf luar talian belum dimuatkan. Sila muat turun indeks atau lompat terus mengikut nombor surah dan ayat.',
    }
  }

  const entry = pagesIndex[pageNumber - 1]
  if (!entry || entry.length < 2) {
    return {
      ok: false,
      page: pageNumber,
      indexMissing: true,
      errorMs: `Data indeks bagi muka surat ${pageNumber} tidak lengkap.`,
    }
  }

  const [surahId, ayahNumber] = entry
  const surah = getSurahById(surahId)
  if (!surah) {
    return {
      ok: false,
      page: pageNumber,
      indexMissing: false,
      errorMs: `Surah ${surahId} bagi muka surat ${pageNumber} tidak dijumpai.`,
    }
  }

  const juz = surah.juz[0] ?? 1
  return {
    ok: true,
    page: pageNumber,
    surahId,
    ayahNumber,
    surahNameMs: surah.nameMs,
    juz,
  }
}

export function parseMushafScanInput(raw: string): ParsedMushafScanInput {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { kind: 'unknown', raw: '' }
  }

  // 1. Explicit page pattern: "muka 293", "muka surat 293", "ms 604", "page 12", "halaman 5"
  const pageMatch = trimmed.match(
    /^(?:muka(?:\s+surat)?|ms\.?|page|halaman|p\.?)\s*(\d{1,3})$/i
  )
  if (pageMatch) {
    const page = Number(pageMatch[1])
    if (page >= MIN_MUSHAF_PAGE && page <= MAX_MUSHAF_PAGE) {
      return { kind: 'page', page }
    }
    return { kind: 'unknown', raw: trimmed }
  }

  // 2. Numeric-only page number: "293"
  if (/^\d{1,3}$/.test(trimmed)) {
    const page = Number(trimmed)
    if (page >= MIN_MUSHAF_PAGE && page <= MAX_MUSHAF_PAGE) {
      return { kind: 'page', page }
    }
    return { kind: 'unknown', raw: trimmed }
  }

  // 3. Surah:Ayah numeric format: "18:1", "2:255"
  const colonMatch = trimmed.match(/^(\d{1,3})\s*:\s*(\d{1,3})$/)
  if (colonMatch) {
    const surahId = Number(colonMatch[1])
    const ayahNumber = Number(colonMatch[2])
    const surah = getSurahById(surahId)
    if (surah && ayahNumber >= 1 && ayahNumber <= surah.versesCount) {
      return { kind: 'verse', surahId, ayahNumber }
    }
    return { kind: 'unknown', raw: trimmed }
  }

  // 4. Surah name + ayah number: "Al-Kahfi 10", "Al-Fatihah 1"
  const nameMatch = trimmed.match(/^([A-Za-z\s'-]+?)\s+(\d{1,3})$/)
  if (nameMatch) {
    const candidate = normalizeSurahName(nameMatch[1])
    const ayahNumber = Number(nameMatch[2])
    const surah = SURAH_LIST.find(
      (s) =>
        normalizeSurahName(s.nameMs) === candidate ||
        normalizeSurahName(s.nameEn) === candidate
    )
    if (surah && ayahNumber >= 1 && ayahNumber <= surah.versesCount) {
      return { kind: 'verse', surahId: surah.id, ayahNumber }
    }
  }

  // 5. Arabic snippet (OCR or manual paste)
  if (/[\u0600-\u06FF]/.test(trimmed)) {
    return { kind: 'arabic', arabicText: trimmed }
  }

  return { kind: 'unknown', raw: trimmed }
}

export function buildArabicVocabCards(
  arabicText: string,
  translationMs?: string,
  maxCards = 12,
  surahRef?: string
): ArabicVocabCard[] {
  const limit = Math.max(1, Math.min(maxCards, 30))
  const seen = new Set<string>()
  const cards: ArabicVocabCard[] = []

  const rawTokens = arabicText
    .split(/\s+/)
    .map((t) => t.replace(/^[^\u0621-\u064A\u0670-\u0671]+|[^\u064B-\u065F\u0670\u0621-\u064A\u0671]+$/g, '').trim())
    .filter(Boolean)

  for (const token of rawTokens) {
    if (cards.length >= limit) break
    const normalized = normalizeArabicWordForGloss(token)
    if (normalized.length < 3 || seen.has(normalized)) continue
    seen.add(normalized)

    const gloss = lookupMalayWordGloss(token)
    const meaningMs = gloss.hasGloss && gloss.glossMs
      ? gloss.glossMs
      : 'Rujuk terjemahan ayat penuh'
    const note = gloss.hasGloss
      ? gloss.categoryMs
      : translationMs?.trim()
        ? `Konteks ayat: ${translationMs.trim().slice(0, 96)}`
        : 'Kosa kata Arab (tanpa transliterasi Rumi — patuh KDN Akta 326)'

    cards.push({
      arabicWord: token,
      meaningMs,
      note,
      ...(surahRef ? { surahRef } : {}),
    })
  }

  return cards
}

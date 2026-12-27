// Pure Arabic recitation normalization & honest word-by-word comparison utilities

export type RecitationWordStatus = 'correct' | 'partial' | 'wrong' | 'skipped'

export interface RecitationWordComparison {
  index: number
  expected: string
  transcribed: string
  status: RecitationWordStatus
  similarity: number // 0..100
}

export interface RecitationComparisonResult {
  accuracy: number // 0..100 weighted (correct=1, partial=0.5, wrong/skipped=0)
  words: RecitationWordComparison[]
  expectedWords: string[]
  transcribedWords: string[]
  matchedWords: boolean[] // strictly true ONLY for status === 'correct'
  correctCount: number
  partialCount: number
  wrongCount: number
  skippedCount: number
}

// Tashkeel, harakat, Quranic annotation marks, superscript alef, zero-width chars
const ARABIC_DIACRITICS_REGEX = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u06DF-\u06E8\u06EA-\u06ED\u200B-\u200F\uFEFF]/g
const TATWEEL_REGEX = /\u0640/g
const PUNCTUATION_REGEX = /[،؛؟۝۞.,!?;:'"()[\]{}«»ـ]/g

/**
 * Safely normalizes Arabic text for recitation comparison:
 * - Removes tashkeel/harakat, Quranic stop marks, zero-width characters, and tatweel
 * - Unifies alef forms (أ إ آ ٱ ٲ ٳ ٵ -> ا)
 * - Unifies alef maqsura (ى -> ي) and ta marbuta (ة -> ه)
 * - Normalizes hamza carriers (ؤ -> و, ئ -> ي) for ASR tolerance
 * - Removes punctuation and collapses whitespace
 */
export function normalizeArabicText(text: string): string {
  if (!text) return ''
  return text
    .replace(ARABIC_DIACRITICS_REGEX, '')
    .replace(TATWEEL_REGEX, '')
    .replace(PUNCTUATION_REGEX, ' ')
    .replace(/[\u0622\u0623\u0625\u0671\u0672\u0673\u0675]/g, '\u0627') // آ أ إ ٱ -> ا
    .replace(/\u0649/g, '\u064A') // ى -> ي
    .replace(/\u0629/g, '\u0647') // ة -> ه
    .replace(/\u0624/g, '\u0648') // ؤ -> و
    .replace(/\u0626/g, '\u064A') // ئ -> ي
    .replace(/\s+/g, ' ')
    .trim()
}

function splitArabicWords(text: string): string[] {
  return text
    .trim()
    .split(/\s+/)
    .map(w => w.replace(PUNCTUATION_REGEX, '').trim())
    .filter(w => w.length > 0)
}

/**
 * Computes normalized character similarity percentage (0..100) via Levenshtein distance.
 */
export function computeArabicWordSimilarity(a: string, b: string): number {
  const s1 = normalizeArabicText(a)
  const s2 = normalizeArabicText(b)
  if (!s1 || !s2) return 0
  if (s1 === s2) return 100

  const m = s1.length
  const n = s2.length
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j)

  for (let i = 1; i <= m; i++) {
    let prev = dp[0]
    dp[0] = i
    for (let j = 1; j <= n; j++) {
      const temp = dp[j]
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost)
      prev = temp
    }
  }

  const maxLen = Math.max(m, n)
  return Math.max(0, Math.round(((maxLen - dp[n]) / maxLen) * 100))
}

function classifySimilarity(sim: number): RecitationWordStatus {
  if (sim === 100) return 'correct'
  if (sim >= 60) return 'partial'
  return 'wrong'
}

/**
 * Compares target Arabic ayah text against transcribed speech honestly.
 * Uses Needleman-Wunsch sequence alignment over normalized words so that
 * skipped or extra words do not falsely fail the rest of the verse.
 */
export function compareArabicRecitation(
  targetText: string,
  transcribedText: string
): RecitationComparisonResult {
  const expectedWords = splitArabicWords(targetText || '')
  const transcribedWords = splitArabicWords(transcribedText || '')

  if (expectedWords.length === 0) {
    return {
      accuracy: 0,
      words: [],
      expectedWords: [],
      transcribedWords,
      matchedWords: [],
      correctCount: 0,
      partialCount: 0,
      wrongCount: 0,
      skippedCount: 0,
    }
  }

  if (transcribedWords.length === 0) {
    const words: RecitationWordComparison[] = expectedWords.map((expected, index) => ({
      index,
      expected,
      transcribed: '',
      status: 'skipped',
      similarity: 0,
    }))
    return {
      accuracy: 0,
      words,
      expectedWords,
      transcribedWords: [],
      matchedWords: words.map(() => false),
      correctCount: 0,
      partialCount: 0,
      wrongCount: 0,
      skippedCount: expectedWords.length,
    }
  }

  const m = expectedWords.length
  const n = transcribedWords.length

  // Precompute pairwise similarity matrix (0..100)
  const simMatrix: number[][] = Array.from({ length: m }, (_, i) =>
    Array.from({ length: n }, (_, j) => computeArabicWordSimilarity(expectedWords[i], transcribedWords[j]))
  )

  // Needleman-Wunsch DP table
  // Rewards: exact match (+10), partial (+4), mismatch (-3)
  // Penalties: skip expected (-5), extra spoken (-4)
  const SKIP_EXPECTED = -5
  const EXTRA_SPOKEN = -4
  const scorePair = (sim: number) => {
    if (sim === 100) return 10
    if (sim >= 60) return 4
    return -3
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0))
  const bt: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0))
  // bt codes: 1 = diag (align i-1 with j-1), 2 = up (skip expected i-1), 3 = left (extra spoken j-1)

  for (let i = 1; i <= m; i++) {
    dp[i][0] = i * SKIP_EXPECTED
    bt[i][0] = 2
  }
  for (let j = 1; j <= n; j++) {
    dp[0][j] = j * EXTRA_SPOKEN
    bt[0][j] = 3
  }

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const diag = dp[i - 1][j - 1] + scorePair(simMatrix[i - 1][j - 1])
      const up = dp[i - 1][j] + SKIP_EXPECTED
      const left = dp[i][j - 1] + EXTRA_SPOKEN

      if (diag >= up && diag >= left) {
        dp[i][j] = diag
        bt[i][j] = 1
      } else if (up >= left) {
        dp[i][j] = up
        bt[i][j] = 2
      } else {
        dp[i][j] = left
        bt[i][j] = 3
      }
    }
  }

  // Backtrack to assign status to each expected word
  const aligned: (RecitationWordComparison | null)[] = Array(m).fill(null)
  let i = m
  let j = n
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && bt[i][j] === 1) {
      const sim = simMatrix[i - 1][j - 1]
      aligned[i - 1] = {
        index: i - 1,
        expected: expectedWords[i - 1],
        transcribed: transcribedWords[j - 1],
        status: classifySimilarity(sim),
        similarity: sim,
      }
      i--
      j--
    } else if (i > 0 && (j === 0 || bt[i][j] === 2)) {
      aligned[i - 1] = {
        index: i - 1,
        expected: expectedWords[i - 1],
        transcribed: '',
        status: 'skipped',
        similarity: 0,
      }
      i--
    } else {
      j--
    }
  }

  const words = aligned.map((entry, index) =>
    entry ?? {
      index,
      expected: expectedWords[index],
      transcribed: '',
      status: 'skipped' as RecitationWordStatus,
      similarity: 0,
    }
  )

  let correctCount = 0
  let partialCount = 0
  let wrongCount = 0
  let skippedCount = 0

  for (const w of words) {
    if (w.status === 'correct') correctCount++
    else if (w.status === 'partial') partialCount++
    else if (w.status === 'wrong') wrongCount++
    else skippedCount++
  }

  const weightedScore = correctCount + partialCount * 0.5
  const accuracy = Math.round((weightedScore / expectedWords.length) * 100)

  return {
    accuracy,
    words,
    expectedWords,
    transcribedWords,
    matchedWords: words.map(w => w.status === 'correct'),
    correctCount,
    partialCount,
    wrongCount,
    skippedCount,
  }
}

// ─── Recitation Attempt History Persistence ───────────────────
export interface ReciteHistoryEntry {
  id: string
  timestamp: number
  surahId: number
  verseNumber: number
  accuracy: number
  correctCount: number
  partialCount: number
  wrongCount: number
  skippedCount: number
  totalWords: number
  source: 'recite' | 'detector'
}

export const RECITE_HISTORY_KEY = 'qp-recite-history'

export function loadReciteHistory(): ReciteHistoryEntry[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(RECITE_HISTORY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function appendReciteHistory(entry: Omit<ReciteHistoryEntry, 'id' | 'timestamp'>): ReciteHistoryEntry[] {
  if (typeof window === 'undefined') return []
  const existing = loadReciteHistory()
  const newEntry: ReciteHistoryEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
  }
  const updated = [newEntry, ...existing].slice(0, 500)
  try {
    window.localStorage.setItem(RECITE_HISTORY_KEY, JSON.stringify(updated))
  } catch {
    // storage full / disabled
  }
  return updated
}

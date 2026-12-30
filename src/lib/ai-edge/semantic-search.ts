/**
 * Fasa 1: Offline Semantic Search ("Cari Mengikut Maksud")
 *
 * Implements deterministic BM25/TF-IDF-inspired scoring across:
 * 1. Quran verses (translationMs + normalized Arabic text — NO Rumi transliteration per KDN Akta 326)
 * 2. Curated Malaysian Fatwa entries (`@/lib/fatwa-db.json`)
 * 3. Curated MyHadith entries (`@/lib/myhadith-data`)
 *
 * Designed with an optional `VectorEmbeddingProvider` plug-in interface so
 * `EmbeddingGemma 2` (740M) cached vectors can drop in seamlessly when available.
 */

import fatwaDbRaw from '@/lib/fatwa-db.json'
import { MYHADITH_COLLECTION } from '@/lib/myhadith-data'

export type SemanticSourceType = 'quran' | 'fatwa' | 'hadith'

export interface SemanticDocument {
  id: string
  sourceType: SemanticSourceType
  title: string
  /** Malay text used for display and semantic matching (never Rumi transliteration). */
  textMs: string
  /** Original Arabic text (normalized separately for Arabic queries). */
  arabicText?: string
  /** Optional curated reference / citation label (e.g., "[Al-Ra'd 13:28]", "[Irsyad Hukum #887]"). */
  reference: string
  /** Optional official URL for authoritative verification. */
  sourceUrl?: string
  /** Extra keywords/tags indexed alongside textMs. */
  keywords?: string[]
  /** Optional precomputed dense embedding vector (e.g., from EmbeddingGemma 2). */
  embedding?: number[]
}

export interface SemanticSearchResult {
  document: SemanticDocument
  score: number
  lexicalScore: number
  vectorScore?: number
  matchedTerms: string[]
  expandedConcepts: string[]
  rankingMethod: 'bm25-lexical' | 'hybrid-vector'
}

export interface VectorEmbeddingProvider {
  readonly modelId: string
  embedQuery(text: string): Promise<number[] | null>
  cosineSimilarity?(a: readonly number[], b: readonly number[]): number
}

export interface QuranIndexSurah {
  n: number
  ar: string
  en: string
  c: number
  t: string
  s: number
  j: number[]
}

export interface QuranIndexData {
  surahs: QuranIndexSurah[]
}

export interface QuranVerseTuple extends Array<string> {
  0: string
  1: string
}

export interface SemanticSearchOptions {
  /** Preloaded documents to search against (bypasses lazy JSON fetch). */
  documents?: SemanticDocument[]
  /** Filter by one or more source types. */
  sourceTypes?: SemanticSourceType[]
  /** Maximum results to return (default: 10). */
  limit?: number
  /** Minimum normalized score threshold (default: 0.05). */
  minScore?: number
  /** Optional dense embedding provider (e.g., EmbeddingGemma 2). */
  embeddingProvider?: VectorEmbeddingProvider
  /** Blend weight for vector score when embeddingProvider returns a vector (0..1, default: 0.55). */
  vectorWeight?: number
}

interface RawFatwaEntry {
  id: string
  title: string
  category?: string
  authority?: string
  year?: number
  summary: string
  citation_badge?: string
  status?: string
  sourceUrl?: string
  keywords?: string[]
}

const MALAY_STOPWORDS = new Set([
  'yang',
  'dan',
  'di',
  'ke',
  'dari',
  'untuk',
  'dengan',
  'pada',
  'ini',
  'itu',
  'adalah',
  'ialah',
  'ada',
  'tidak',
  'tak',
  'juga',
  'akan',
  'atau',
  'dalam',
  'oleh',
  'sebagai',
  'kami',
  'kita',
  'mereka',
  'saya',
  'aku',
  'kamu',
  'dia',
  'bila',
  'apa',
  'apakah',
  'macam',
  'mana',
  'jika',
  'kalau',
  'sudah',
  'telah',
  'lebih',
  'bagi',
  'satu',
  'para',
  'tentang',
  'kerana',
  'sebab',
  'tetapi',
  'namun',
  'bukan',
  'sangat',
  'setiap',
  'semua',
])

/**
 * Curated Islamic concept & Malay synonym map for offline semantic query expansion.
 * Keys and values are normalized (lowercase, stemmed-friendly).
 */
export const ISLAMIC_CONCEPT_MAP: Record<string, string[]> = {
  resah: ['hati', 'tenteram', 'tenang', 'sabar', 'zikir', 'duka', 'susah', 'gelisah', 'doa'],
  gelisah: ['hati', 'tenteram', 'tenang', 'sabar', 'zikir', 'duka', 'susah', 'resah', 'doa'],
  sedih: ['duka', 'hati', 'tenteram', 'sabar', 'susah', 'rahmat', 'harap', 'tangis', 'doa'],
  stress: ['hati', 'tenteram', 'tenang', 'sabar', 'duka', 'susah', 'beban', 'ujian', 'zikir'],
  tenang: ['tenteram', 'hati', 'zikir', 'sakinah', 'sabar', 'damai', 'selamat'],
  hati: ['qalb', 'tenteram', 'tenang', 'zikir', 'ikhlas', 'sabar', 'iman', 'doa'],
  solat: ['sembahyang', 'ibadah', 'qasar', 'jamak', 'musafir', 'sujud', 'ruku', 'jemaah', 'imam'],
  musafir: ['qasar', 'jamak', 'safar', 'perjalanan', 'kapal', 'terbang', 'rukhsah', 'solat'],
  kapal: ['musafir', 'qasar', 'jamak', 'perjalanan', 'safar', 'solat', 'terbang'],
  terbang: ['musafir', 'qasar', 'jamak', 'perjalanan', 'safar', 'solat', 'kapal'],
  qasar: ['musafir', 'jamak', 'solat', 'rukhsah', 'safar', 'perjalanan'],
  jamak: ['musafir', 'qasar', 'solat', 'rukhsah', 'safar', 'perjalanan'],
  ibu: ['bapa', 'orang tua', 'walidain', 'derhaka', 'bakti', 'ihsan', 'sayang', 'doa'],
  bapa: ['ibu', 'orang tua', 'walidain', 'derhaka', 'bakti', 'ihsan', 'sayang', 'doa'],
  derhaka: ['ibu', 'bapa', 'orang tua', 'bakti', 'dosa', 'taat', 'anak'],
  rezeki: ['nafkah', 'kaya', 'harta', 'hutang', 'syukur', 'sedekah', 'zakat', 'berkat', 'tawakal'],
  hutang: ['rezeki', 'bayar', 'pinjam', 'harta', 'riba', 'amanah', 'susah'],
  kaya: ['rezeki', 'harta', 'syukur', 'infak', 'sedekah', 'zakat', 'nikmat'],
  taubat: ['ampun', 'dosa', 'istighfar', 'rahmat', 'kembali', 'maaf', 'selamat'],
  ampun: ['taubat', 'dosa', 'istighfar', 'rahmat', 'maaf', 'ghafur'],
  dosa: ['taubat', 'ampun', 'istighfar', 'maksiat', 'haram', 'rahmat'],
  sihat: ['sakit', 'sembuh', 'ubat', 'perubatan', 'syifa', 'afiat', 'ujian', 'sabar'],
  sakit: ['sihat', 'sembuh', 'ubat', 'perubatan', 'syifa', 'ujian', 'sabar', 'darurat'],
  sembuh: ['sakit', 'sihat', 'syifa', 'ubat', 'doa', 'rahmat'],
  puasa: ['ramadan', 'ramadhan', 'qadha', 'fidyah', 'sahur', 'batal', 'inhaler', 'siam'],
  qadha: ['puasa', 'fidyah', 'ramadan', 'ganti', 'uzur', 'sakit'],
  fidyah: ['puasa', 'qadha', 'ramadan', 'makan', 'miskin', 'uzur'],
  haid: ['uzur', 'nifas', 'darah', 'suci', 'mandi', 'solat', 'puasa', 'qadha'],
  uzur: ['haid', 'nifas', 'sakit', 'rukhsah', 'puasa', 'solat'],
  nifas: ['haid', 'uzur', 'darah', 'suci', 'mandi', 'puasa'],
  kahwin: ['nikah', 'suami', 'isteri', 'cerai', 'talak', 'keluarga', 'walimah', 'mahar'],
  nikah: ['kahwin', 'suami', 'isteri', 'cerai', 'talak', 'keluarga', 'mahar'],
  cerai: ['talak', 'fasakh', 'kahwin', 'nikah', 'suami', 'isteri', 'iddah'],
  talak: ['cerai', 'fasakh', 'iddah', 'rujuk', 'suami', 'isteri'],
  mati: ['jenazah', 'arwah', 'tahlil', 'kubur', 'kematian', 'akhirat', 'doa', 'sedekah'],
  jenazah: ['mati', 'arwah', 'kematian', 'kubur', 'solat', 'tayamum', 'mandi'],
  arwah: ['mati', 'jenazah', 'tahlil', 'doa', 'wakaf', 'sedekah', 'jariah'],
  tahlil: ['arwah', 'mati', 'doa', 'zikir', 'sedekah', 'jariah'],
  doa: ['mohon', 'harap', 'zikir', 'tawakal', 'rahmat', 'tenang', 'ampun'],
}

/**
 * Strips Arabic diacritics (tashkeel), tatweel, and normalizes hamza/alif/ta-marbuta variants.
 */
export function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '') // tashkeel & quranic annotation marks
    .replace(/\u0640/g, '') // tatweel
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Light Malay stemmer for common prefixes and suffixes without over-stemming short roots.
 */
export function stemMalayToken(token: string): string {
  let word = token.toLowerCase().trim()
  if (word.length <= 4) return word

  // Strip common suffixes first
  const suffixes = ['kannya', 'ilah', 'lah', 'kah', 'tah', 'nya', 'kan', 'an']
  for (const suffix of suffixes) {
    if (word.endsWith(suffix) && word.length - suffix.length >= 4) {
      word = word.slice(0, -suffix.length)
      break
    }
  }

  // Strip common Malay prefixes
  const prefixes = ['meng', 'meny', 'mend', 'men', 'mem', 'ber', 'ter', 'per', 'pen', 'pem', 'ke', 'di', 'se']
  for (const prefix of prefixes) {
    if (word.startsWith(prefix) && word.length - prefix.length >= 4) {
      word = word.slice(prefix.length)
      break
    }
  }

  return word
}

/**
 * Tokenizes Malay/English/Arabic text into normalized, stopword-filtered terms.
 */
export function tokenizeText(text: string): string[] {
  const normalizedArabic = normalizeArabic(text)
  const lowered = normalizedArabic.toLowerCase()
  const rawTokens = lowered
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^['-]+|['-]+$/g, ''))
    .filter((t) => t.length >= 2)

  const out: string[] = []
  for (const tok of rawTokens) {
    if (/[\u0600-\u06FF]/.test(tok)) {
      out.push(tok)
      continue
    }
    if (MALAY_STOPWORDS.has(tok)) continue
    out.push(tok)
    const stemmed = stemMalayToken(tok)
    if (stemmed !== tok && stemmed.length >= 3) {
      out.push(stemmed)
    }
  }
  return out
}

/**
 * Expands query tokens using the curated Islamic concept/synonym map.
 */
export function expandQueryConcepts(query: string): {
  baseTokens: string[]
  expandedTokens: string[]
  expandedConcepts: string[]
} {
  const baseTokens = Array.from(new Set(tokenizeText(query)))
  const expandedSet = new Set<string>(baseTokens)
  const conceptHits = new Set<string>()

  for (const token of baseTokens) {
    const synonyms = ISLAMIC_CONCEPT_MAP[token]
    if (!synonyms) continue
    conceptHits.add(token)
    for (const syn of synonyms) {
      for (const synTok of tokenizeText(syn)) {
        expandedSet.add(synTok)
      }
    }
  }

  return {
    baseTokens,
    expandedTokens: Array.from(expandedSet),
    expandedConcepts: Array.from(conceptHits),
  }
}

/**
 * Default cosine similarity for optional dense vector embeddings.
 */
export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) return 0
  let dot = 0
  let magA = 0
  let magB = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    magA += a[i] * a[i]
    magB += b[i] * b[i]
  }
  if (magA === 0 || magB === 0) return 0
  return dot / (Math.sqrt(magA) * Math.sqrt(magB))
}

/**
 * Deterministic BM25/TF-IDF-inspired similarity score between query tokens and document text.
 * Returns a normalized score >= 0 along with the matched terms.
 */
export function scoreSemanticSimilarity(
  queryTokens: readonly string[],
  docText: string
): { score: number; matchedTerms: string[] } {
  if (queryTokens.length === 0 || !docText.trim()) {
    return { score: 0, matchedTerms: [] }
  }

  const docTokens = tokenizeText(docText)
  if (docTokens.length === 0) {
    return { score: 0, matchedTerms: [] }
  }

  const tf = new Map<string, number>()
  for (const tok of docTokens) {
    tf.set(tok, (tf.get(tok) ?? 0) + 1)
  }

  const uniqueQuery = Array.from(new Set(queryTokens))
  const matchedTerms: string[] = []
  const k1 = 1.2
  const b = 0.75
  const avgDocLen = 40
  const lenNorm = 1 - b + b * (docTokens.length / avgDocLen)

  let rawScore = 0
  for (const q of uniqueQuery) {
    const freq = tf.get(q) ?? 0
    if (freq > 0) {
      matchedTerms.push(q)
      const bm25Term = (freq * (k1 + 1)) / (freq + k1 * lenNorm)
      rawScore += bm25Term
      continue
    }

    // Light substring boost for longer stems (e.g., "tenteram" vs "menenteramkan")
    if (q.length >= 5) {
      for (const dTok of tf.keys()) {
        if (dTok.includes(q) || (dTok.length >= 5 && q.includes(dTok))) {
          matchedTerms.push(q)
          rawScore += 0.65
          break
        }
      }
    }
  }

  if (matchedTerms.length === 0) {
    return { score: 0, matchedTerms: [] }
  }

  // Normalize roughly into [0, 1] with coverage bonus
  const coverage = matchedTerms.length / uniqueQuery.length
  const normalized = Math.min(1, (rawScore / Math.max(uniqueQuery.length, 3)) * 0.65 + coverage * 0.35)
  return {
    score: Number(normalized.toFixed(4)),
    matchedTerms: Array.from(new Set(matchedTerms)),
  }
}

let cachedCorpus: SemanticDocument[] | null = null

/**
 * Builds local corpus documents from bundled Fatwa & MyHadith data,
 * and optionally lazy-loads the full offline Quran JSON (`/quran/quran-uthmani-ms.json` & `/quran/index.json`)
 * when running in a browser environment (or when explicitly passed).
 */
export async function buildLocalCorpusDocuments(options?: {
  includeQuran?: boolean
  quranIndex?: QuranIndexData
  quranVerses?: [string, string][]
}): Promise<SemanticDocument[]> {
  const includeQuran = options?.includeQuran ?? true

  if (!options?.quranIndex && !options?.quranVerses && cachedCorpus) {
    return includeQuran ? cachedCorpus : cachedCorpus.filter((d) => d.sourceType !== 'quran')
  }

  const docs: SemanticDocument[] = []

  // 1. Fatwa corpus
  const fatwas = fatwaDbRaw as RawFatwaEntry[]
  for (const fatwa of fatwas) {
    docs.push({
      id: `fatwa:${fatwa.id}`,
      sourceType: 'fatwa',
      title: fatwa.title,
      textMs: fatwa.summary,
      reference: fatwa.citation_badge ?? `[${fatwa.authority ?? 'Fatwa'}]`,
      sourceUrl: fatwa.sourceUrl,
      keywords: fatwa.keywords ?? [],
    })
  }

  // 2. MyHadith corpus
  for (const hadith of MYHADITH_COLLECTION) {
    docs.push({
      id: `hadith:${hadith.id}`,
      sourceType: 'hadith',
      title: hadith.title,
      textMs: `${hadith.translationMs} ${hadith.penghayatan.join(' ')}`,
      arabicText: hadith.arabic,
      reference: `${hadith.collection} (${hadith.takhrij})`,
      sourceUrl: hadith.myhadithRefUrl,
      keywords: hadith.topicTags,
    })
  }

  // 3. Quran corpus (translationMs + Arabic only — ZERO Rumi transliteration per KDN Akta 326)
  if (includeQuran) {
    let quranIndex = options?.quranIndex
    let quranVerses = options?.quranVerses

    if (!quranIndex || !quranVerses) {
      if (typeof fetch === 'function' && typeof window !== 'undefined') {
        try {
          const [idxRes, verseRes] = await Promise.all([
            fetch('/quran/index.json'),
            fetch('/quran/quran-uthmani-ms.json'),
          ])
          if (idxRes.ok && verseRes.ok) {
            quranIndex = (await idxRes.json()) as QuranIndexData
            quranVerses = (await verseRes.json()) as [string, string][]
          }
        } catch {
          // Graceful offline fallback: keep Fatwa & MyHadith corpora searchable
        }
      }
    }

    if (quranIndex?.surahs && Array.isArray(quranVerses)) {
      for (const surah of quranIndex.surahs) {
        const startIdx = Math.max(0, surah.s - 1)
        for (let ayahOffset = 0; ayahOffset < surah.c; ayahOffset++) {
          const tuple = quranVerses[startIdx + ayahOffset]
          if (!tuple) continue
          const [arabicText, translationMs] = tuple
          const ayahNo = ayahOffset + 1
          docs.push({
            id: `quran:${surah.n}:${ayahNo}`,
            sourceType: 'quran',
            title: `Surah ${surah.en} (${surah.n}:${ayahNo})`,
            textMs: translationMs,
            arabicText,
            reference: `[${surah.en} ${surah.n}:${ayahNo}]`,
            keywords: [surah.en, surah.ar],
          })
        }
      }
    }
  }

  if (!options?.quranIndex && !options?.quranVerses) {
    cachedCorpus = docs
  }

  return docs
}

/**
 * Performs offline semantic search across Quran verses, Fatwa entries, and MyHadith entries.
 * Supports optional dense embedding hybrid ranking via `VectorEmbeddingProvider`.
 */
export async function searchQuranSemantic(
  query: string,
  options?: SemanticSearchOptions
): Promise<SemanticSearchResult[]> {
  const trimmed = query.trim()
  if (!trimmed) return []

  const limit = options?.limit ?? 10
  const minScore = options?.minScore ?? 0.05
  const vectorWeight = options?.vectorWeight ?? 0.55

  const corpus = options?.documents ?? (await buildLocalCorpusDocuments({ includeQuran: true }))
  const filteredCorpus = options?.sourceTypes?.length
    ? corpus.filter((d) => options.sourceTypes!.includes(d.sourceType))
    : corpus

  const { baseTokens, expandedTokens, expandedConcepts } = expandQueryConcepts(trimmed)
  const queryVector = options?.embeddingProvider
    ? await options.embeddingProvider.embedQuery(trimmed)
    : null
  const simFn = options?.embeddingProvider?.cosineSimilarity ?? cosineSimilarity

  const results: SemanticSearchResult[] = []

  for (const doc of filteredCorpus) {
    const searchableText = [
      doc.title,
      doc.textMs,
      doc.keywords?.join(' ') ?? '',
      doc.arabicText ? normalizeArabic(doc.arabicText) : '',
    ]
      .filter(Boolean)
      .join(' ')

    const expandedMatch = scoreSemanticSimilarity(expandedTokens, searchableText)
    const baseMatch = scoreSemanticSimilarity(baseTokens, searchableText)

    // Prioritize exact user query token hits above pure synonym expansions
    const lexicalScore = Number(
      Math.min(1, expandedMatch.score * 0.6 + baseMatch.score * 0.4).toFixed(4)
    )

    let vectorScore: number | undefined
    let finalScore = lexicalScore
    let rankingMethod: 'bm25-lexical' | 'hybrid-vector' = 'bm25-lexical'

    if (queryVector && doc.embedding && doc.embedding.length === queryVector.length) {
      vectorScore = Number(Math.max(0, simFn(queryVector, doc.embedding)).toFixed(4))
      finalScore = Number((lexicalScore * (1 - vectorWeight) + vectorScore * vectorWeight).toFixed(4))
      rankingMethod = 'hybrid-vector'
    }

    if (finalScore < minScore) continue

    results.push({
      document: doc,
      score: finalScore,
      lexicalScore,
      vectorScore,
      matchedTerms: Array.from(new Set([...baseMatch.matchedTerms, ...expandedMatch.matchedTerms])),
      expandedConcepts,
      rankingMethod,
    })
  }

  results.sort((a, b) => b.score - a.score)
  return results.slice(0, limit)
}

import fatwaData from './fatwa-db.json'

export interface FatwaItem {
  id: string
  title: string
  category: string
  authority: string
  year: number
  summary: string
  citation_badge: string
  status: string
  sourceUrl: string
  keywords: string[]
}

const FATWA_DATABASE: FatwaItem[] = fatwaData as FatwaItem[]

// Generic Malay/English stopwords that must never trigger unrelated fatwa citations
const STOPWORDS = new Set([
  'apa', 'apakah', 'hukum', 'boleh', 'yang', 'dan', 'dalam', 'bila', 'bilakah',
  'macam', 'mana', 'manakah', 'ada', 'adakah', 'jika', 'kalau', 'dengan',
  'untuk', 'dari', 'daripada', 'pada', 'kepada', 'atau', 'ini', 'itu', 'saya',
  'aku', 'kami', 'kita', 'anda', 'kamu', 'adalah', 'ialah', 'akan', 'juga',
  'tidak', 'tak', 'bukan', 'ke', 'di', 'soal', 'soalan', 'nak', 'mahu', 'cara',
  'bagaimana', 'kenapa', 'mengapa', 'siapa', 'sahaja', 'hanya', 'tentang',
  'mengenai', 'pasal', 'islam', 'muslim', 'umat', 'allah', 'nabi', 'rasul',
  'fatwa', 'jakim', 'mufti', 'negeri', 'malaysia', 'rasmi', 'keputusan',
  'pandangan', 'secara', 'ketika', 'selepas', 'sebelum', 'tanpa', 'bagi',
  'orang', 'individu', 'masyarakat', 'hanya', 'lebih', 'kurang', 'sangat',
  'what', 'is', 'the', 'of', 'in', 'for', 'to', 'and', 'or', 'can', 'how',
  'does', 'why', 'when', 'with', 'from', 'about', 'ruling', 'allowed', 'haram', 'halal',
])

/**
 * Searches fatwa database using strict domain-token scoring.
 * Requires at least one meaningful non-stopword keyword/title match so generic
 * queries like "Apa hukum solat jamak?" never return unrelated fatwas (e.g. zakat).
 */
export function searchFatwaDB(query: string, limit = 3): FatwaItem[] {
  if (!query || typeof query !== 'string') return []

  const cleanQuery = query.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, ' ').trim()
  const queryTokens = Array.from(
    new Set(
      cleanQuery
        .split(/\s+/)
        .filter((t) => t.length >= 3 && !STOPWORDS.has(t))
    )
  )

  if (queryTokens.length === 0) return []

  const scored = FATWA_DATABASE.map((fatwa) => {
    let score = 0
    let keywordOrTitleHits = 0
    let exactPhraseHit = false

    const titleLower = fatwa.title.toLowerCase()
    const summaryLower = fatwa.summary.toLowerCase()
    const categoryLower = fatwa.category.toLowerCase()
    const keywordsLower = fatwa.keywords.map((kw) => kw.toLowerCase())

    // Multi-word keyword phrase match (strongest signal, e.g. "derma organ", "zakat pendapatan")
    for (const kw of keywordsLower) {
      if (kw.includes(' ') && cleanQuery.includes(kw)) {
        score += 10
        keywordOrTitleHits += 2
        exactPhraseHit = true
      }
    }

    for (const token of queryTokens) {
      let matchedKeyword = false
      for (const kw of keywordsLower) {
        if (kw === token || (!kw.includes(' ') && kw === token)) {
          score += 5
          matchedKeyword = true
          break
        }
        const kwParts = kw.split(/\s+/)
        if (kwParts.includes(token)) {
          score += 3
          matchedKeyword = true
          break
        }
      }
      if (matchedKeyword) {
        keywordOrTitleHits += 1
        continue
      }

      // Word-boundary check on title prevents partial false hits (e.g. 'jam' inside 'berjemaah')
      const wordRegex = new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')
      if (wordRegex.test(titleLower)) {
        score += 4
        keywordOrTitleHits += 1
      } else if (wordRegex.test(summaryLower)) {
        score += 1
      } else if (wordRegex.test(categoryLower)) {
        score += 1
      }
    }

    return { fatwa, score, keywordOrTitleHits, exactPhraseHit }
  })

  // For multi-token queries (e.g. "solat jamak"), require >= 2 keyword/title hits or a multi-word phrase match
  // so a single broad word like "solat" cannot falsely cite "Solat Berjemaah Online".
  const minHits = queryTokens.length >= 2 ? 2 : 1

  return scored
    .filter((item) => (item.exactPhraseHit || item.keywordOrTitleHits >= minHits) && item.score >= 5)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.fatwa)
}

/**
 * Returns all fatwas in database
 */
export function getAllFatwas(): FatwaItem[] {
  return FATWA_DATABASE
}

/**
 * Formats fatwa search results for injection into LLM context prompt
 */
export function formatFatwaContext(fatwas: FatwaItem[]): string {
  if (!fatwas || fatwas.length === 0) return ''

  return (
    '\n\n[Rujukan Rasmi Mufti & Institusi Agama Malaysia]:\n' +
    fatwas
      .map(
        (f, i) =>
          `${i + 1}. Tajuk: "${f.title}" (${f.authority}, ${f.year})\n` +
          `   Citation Badge: ${f.citation_badge}\n` +
          `   Ringkasan: ${f.summary}\n` +
          `   Status: ${f.status}\n` +
          `   Sumber Rasmi: ${f.sourceUrl}`
      )
      .join('\n\n') +
    `\n\n[Arahan Wajib Citation]: Apabila anda memberi penjelasan yang berkaitan dengan rujukan di atas, anda WAJIB memasukkan citation badge tepat seperti ${fatwas[0]?.citation_badge || '[Rujukan Rasmi Mufti]'} dan pautan rasmi HTTPS berkaitan di dalam teks jawapan anda.`
  )
}

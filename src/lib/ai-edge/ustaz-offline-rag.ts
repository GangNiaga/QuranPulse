import { searchFatwaDB, type FatwaItem } from '@/lib/fatwa-db'
import {
  searchMyHadith,
  checkViralTabayyun,
  MUFTIWP_OFFICIAL_URL,
  ESMAF_OFFICIAL_URL,
  MYHADITH_OFFICIAL_URL,
  type MyHadithEntry,
} from '@/lib/myhadith-data'

export interface OfflineQuranSnippet {
  surahName: string
  surahNumber: number
  ayahNumber: number
  arabic: string
  translationMs: string
  url?: string
}

export interface OfflineRagCitation {
  title: string
  source: string
  url?: string
  excerpt: string
}

export type OfflineRagMode = 'offline-rag' | 'referral-only'
export type OfflineRagSensitivity = 'low' | 'medium' | 'high'

export interface OfflineUstazRagResult {
  answer: string
  citations: OfflineRagCitation[]
  mode: OfflineRagMode
  sensitivity: OfflineRagSensitivity
  complianceNote: string
}

export interface GenerateOfflineUstazOptions {
  quranSnippets?: OfflineQuranSnippet[]
  maxFatwas?: number
  maxHadiths?: number
}

const HIGH_SENSITIVITY_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'talak/penceraian', regex: /\b(talak|talaq|cerai|lafaz\s+cerai|rujuk|khuluk|fasakh|iddah|nusyuz)\b/i },
  { label: 'faraid/pusaka', regex: /\b(faraid|faraidh|harta\s+pusaka|pusaka|waris|wasiat|hibah)\b/i },
  { label: 'akidah', regex: /\b(akidah|aqidah|syirik|murtad|kafir|kufur|bidaah|bidah|iman\s+terbatal)\b/i },
  { label: 'ajaran sesat', regex: /\b(ajaran\s+sesat|sesat|khurafat|kultus|syiah|wahabi|qadiani|tarekat\s+sesat)\b/i },
  { label: 'riba/kewangan kompleks', regex: /\b(riba|forex|kripto|crypto|bitcoin|pinjaman\s+konvensional|derivatif|swap|margin|gharar|maysir|saham\s+haram)\b/i },
]

const MEDIUM_SENSITIVITY_PATTERNS: RegExp[] = [
  /\b(zakat|puasa|fidyah|qada|kifarah|solat|wuduk|tayammum|nikah|wali|nafakah|nafkah|korban|aqiqah|haji|umrah)\b/i,
]

const ASWJ_REFERRAL_NOTICE =
  'Nota Rujukan ASWJ (Mazhab Syafi\'i): Topik ini berisiko tinggi dan memerlukan semakan terus daripada pihak berautoriti agama. Sila rujuk Pejabat Mufti Wilayah Persekutuan (https://muftiwp.gov.my) atau Sistem e-SMAF JAKIM (https://e-smaf.islam.gov.my) untuk keputusan rasmi yang muktamad.'

const BASE_COMPLIANCE_NOTE =
  'Mod Luar Talian · Rujukan Tempatan (fatwa-db / MyHadith). Jawapan disusun hanya daripada rekod tempatan tanpa menjana fatwa baharu.'

export function classifySensitivity(query: string): {
  level: OfflineRagSensitivity
  matchedTopics: string[]
} {
  if (!query || typeof query !== 'string') {
    return { level: 'low', matchedTopics: [] }
  }

  const matchedTopics: string[] = []
  for (const item of HIGH_SENSITIVITY_PATTERNS) {
    if (item.regex.test(query)) {
      matchedTopics.push(item.label)
    }
  }
  if (matchedTopics.length > 0) {
    return { level: 'high', matchedTopics }
  }

  if (MEDIUM_SENSITIVITY_PATTERNS.some((rx) => rx.test(query))) {
    return { level: 'medium', matchedTopics: [] }
  }

  return { level: 'low', matchedTopics: [] }
}

function formatFatwaCitation(fatwa: FatwaItem): OfflineRagCitation {
  return {
    title: fatwa.title,
    source: `${fatwa.authority} (${fatwa.year}) · ${fatwa.citation_badge}`,
    url: fatwa.sourceUrl || MUFTIWP_OFFICIAL_URL,
    excerpt: fatwa.summary,
  }
}

function formatHadithCitation(entry: MyHadithEntry): OfflineRagCitation {
  return {
    title: entry.title,
    source: `${entry.collection} · ${entry.takhrij}`,
    url: entry.myhadithRefUrl || MYHADITH_OFFICIAL_URL,
    excerpt: entry.translationMs,
  }
}

/**
 * Generates a strictly grounded offline answer from local authoritative datasets
 * (fatwa-db.json, myhadith-data.ts, and optional cached Quran snippets).
 * Never invents fatwas or rulings when no local record matches.
 */
export function generateOfflineUstazAnswer(
  query: string,
  options: GenerateOfflineUstazOptions = {}
): OfflineUstazRagResult {
  const cleaned = typeof query === 'string' ? query.trim() : ''
  const maxFatwas = options.maxFatwas ?? 3
  const maxHadiths = options.maxHadiths ?? 2
  const { level: sensitivity, matchedTopics } = classifySensitivity(cleaned)

  const fatwas = cleaned ? searchFatwaDB(cleaned, maxFatwas) : []
  const hadiths = cleaned ? searchMyHadith(cleaned).slice(0, maxHadiths) : []
  const tabayyun = cleaned ? checkViralTabayyun(cleaned) : null
  const tabayyunIssues = tabayyun?.status === 'matched' ? tabayyun.matchedIssues.slice(0, 2) : []

  const matchedQuran: OfflineQuranSnippet[] = []
  if (cleaned && Array.isArray(options.quranSnippets) && options.quranSnippets.length > 0) {
    const tokens = cleaned
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 4)
    for (const snippet of options.quranSnippets) {
      const hay = `${snippet.surahName} ${snippet.translationMs}`.toLowerCase()
      if (tokens.some((t) => hay.includes(t))) {
        matchedQuran.push(snippet)
      }
      if (matchedQuran.length >= 2) break
    }
  }

  const citations: OfflineRagCitation[] = [
    ...fatwas.map(formatFatwaCitation),
    ...hadiths.map(formatHadithCitation),
    ...tabayyunIssues.map((m) => ({
      title: m.issue.title,
      source: `Tabayyun MyHadith · ${m.issue.authority} (${m.issue.verdict.toUpperCase()})`,
      url: m.issue.officialRefUrl || MYHADITH_OFFICIAL_URL,
      excerpt: m.issue.summaryMs,
    })),
    ...matchedQuran.map((q) => ({
      title: `Surah ${q.surahName} (${q.surahNumber}:${q.ayahNumber})`,
      source: 'Al-Quran Tempatan (Terjemahan Bahasa Melayu)',
      url: q.url,
      excerpt: q.translationMs,
    })),
  ]

  const sections: string[] = []

  if (sensitivity === 'high') {
    const topicSuffix = matchedTopics.length > 0 ? ` (${matchedTopics.join(', ')})` : ''
    sections.push(`${ASWJ_REFERRAL_NOTICE}\nTopik sensitif dikesan${topicSuffix}.`)
  }

  if (citations.length === 0) {
    sections.push(
      'Tiada padanan langsung ditemui dalam rekod tempatan (fatwa-db / MyHadith) untuk pertanyaan ini. QuranPulse tidak menjana hukum atau fatwa baharu secara luar talian.\n\n' +
        `Sila semak terus di portal rasmi:\n- Pejabat Mufti Wilayah Persekutuan: ${MUFTIWP_OFFICIAL_URL}\n- e-SMAF JAKIM: ${ESMAF_OFFICIAL_URL}\n- MyHadith JAKIM: ${MYHADITH_OFFICIAL_URL}`
    )

    return {
      answer: sections.join('\n\n'),
      citations: [],
      mode: 'referral-only',
      sensitivity,
      complianceNote:
        sensitivity === 'high'
          ? `${BASE_COMPLIANCE_NOTE} Rujukan wajib ASWJ Syafi'i: ${MUFTIWP_OFFICIAL_URL} & ${ESMAF_OFFICIAL_URL}.`
          : BASE_COMPLIANCE_NOTE,
    }
  }

  if (fatwas.length > 0) {
    sections.push(
      'Rujukan Fatwa & Panduan Tempatan:\n' +
        fatwas
          .map((f) => `- ${f.title} (${f.authority}, ${f.year}) ${f.citation_badge}\n  ${f.summary}`)
          .join('\n')
    )
  }

  if (hadiths.length > 0) {
    sections.push(
      'Rujukan Hadis Tempatan (MyHadith):\n' +
        hadiths
          .map((h) => `- ${h.title} (${h.status.toUpperCase()} · ${h.takhrij})\n  "${h.translationMs}"`)
          .join('\n')
    )
  }

  if (tabayyunIssues.length > 0) {
    sections.push(
      'Semakan Tabayyun Isu Tular:\n' +
        tabayyunIssues
          .map((m) => `- ${m.issue.title} [${m.issue.verdict.toUpperCase()}]\n  ${m.issue.summaryMs}`)
          .join('\n')
    )
  }

  if (matchedQuran.length > 0) {
    sections.push(
      'Petikan Al-Quran Tempatan:\n' +
        matchedQuran
          .map((q) => `- Surah ${q.surahName} (${q.surahNumber}:${q.ayahNumber})\n  ${q.arabic}\n  "${q.translationMs}"`)
          .join('\n')
    )
  }

  sections.push(
    `Untuk kepastian hukum semasa, sila rujuk portal rasmi Mufti WP (${MUFTIWP_OFFICIAL_URL}) dan e-SMAF JAKIM (${ESMAF_OFFICIAL_URL}).`
  )

  return {
    answer: sections.join('\n\n'),
    citations,
    mode: 'offline-rag',
    sensitivity,
    complianceNote:
      sensitivity === 'high'
        ? `${BASE_COMPLIANCE_NOTE} Rujukan wajib ASWJ Syafi'i: ${MUFTIWP_OFFICIAL_URL} & ${ESMAF_OFFICIAL_URL}.`
        : BASE_COMPLIANCE_NOTE,
  }
}

/**
 * Builds a strict grounding system prompt for on-device Gemma 4 E2B (LiteRT-LM)
 * so the model only synthesizes Malay prose from verified local RAG citations.
 */
export function buildEdgeSystemPrompt(ragResult: OfflineUstazRagResult): string {
  const citationBlock =
    ragResult.citations.length > 0
      ? ragResult.citations
          .map(
            (c, i) =>
              `${i + 1}. Tajuk: ${c.title}\n   Sumber: ${c.source}\n   URL: ${c.url || 'tiada'}\n   Petikan: ${c.excerpt}`
          )
          .join('\n\n')
      : 'Tiada petikan tempatan ditemui.'

  return [
    'Anda ialah pembantu rujukan Islam luar talian (Edge Gemma 4 E2B) untuk QuranPulse Malaysia.',
    'Peraturan ketat (STRICT RAG):',
    '1. Gunakan HANYA fakta daripada bahagian [PETIKAN TEMPATAN] di bawah. Jangan sekali-kali mencipta fatwa, hukum, sanad hadis, atau peratusan keyakinan baharu.',
    '2. Tulis jawapan ringkas dalam Bahasa Melayu yang santun dan jelas. Jangan guna transliterasi Rumi untuk ayat al-Quran.',
    '3. Jika [PETIKAN TEMPATAN] kosong atau tidak menjawab soalan, nyatakan tiada rekod tempatan dan rujuk https://muftiwp.gov.my serta https://e-smaf.islam.gov.my.',
    ragResult.sensitivity === 'high'
      ? "4. Topik sensitif dikesan: WAJIB mulakan jawapan dengan peringatan merujuk pihak berautoriti ASWJ Mazhab Syafi'i (https://muftiwp.gov.my & https://e-smaf.islam.gov.my)."
      : '4. Kekalkan nada berhemat dan ingatkan pengguna menyemak sumber rasmi bagi persoalan fiqh khusus.',
    '',
    `Mod: ${ragResult.mode} | Tahap Sensitiviti: ${ragResult.sensitivity}`,
    '',
    '[PETIKAN TEMPATAN]',
    citationBlock,
  ].join('\n')
}

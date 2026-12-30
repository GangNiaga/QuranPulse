/**
 * Fasa 1: Zero-Token Decision Guard (`MediaPipe Decision Maker` pattern)
 *
 * Pure deterministic, zero-network single-pass classifiers for:
 * 1. `classifyIslamicQuery(text)` — routes high-stakes fiqh queries to official Malaysian authorities
 * 2. `screenViralHadith(text)` — flags suspicious viral WhatsApp hadith patterns vs verified cues
 *
 * IMPORTANT: Never fabricates calibrated numerical probability scores without measurement.
 */

export type SensitivityLevel = 'low' | 'medium' | 'high'

export type IslamicQueryCategory =
  | 'high-stakes-munakahat'
  | 'high-stakes-faraid'
  | 'high-stakes-akidah'
  | 'high-stakes-muamalat'
  | 'high-stakes-sumpah-nazar'
  | 'ibadah-umum'
  | 'doa-tazkiyah'
  | 'hadis-tabayyun'
  | 'general'

export interface OfficialPortalLink {
  name: string
  url: string
}

export interface IslamicQueryClassification {
  category: IslamicQueryCategory
  sensitivity: SensitivityLevel
  requiresOfficialMuftiReferral: boolean
  suggestedPortals: OfficialPortalLink[]
  confidenceNote: string
  matchedSignals: string[]
}

export type ViralHadithRiskLevel = 'low' | 'caution' | 'high-viral-risk'

export interface ViralHadithScreeningResult {
  riskLevel: ViralHadithRiskLevel
  flags: string[]
  recommendation: string
  officialCheckUrl: 'https://myhadith.islam.gov.my/'
}

const PORTAL_MUFTI_WP: OfficialPortalLink = {
  name: 'Pejabat Mufti Wilayah Persekutuan',
  url: 'https://muftiwp.gov.my/',
}
const PORTAL_ESMAF: OfficialPortalLink = {
  name: 'e-SMAF JAKIM',
  url: 'https://e-smaf.islam.gov.my/',
}
const PORTAL_MYHADITH: OfficialPortalLink = {
  name: 'MyHadith JAKIM',
  url: 'https://myhadith.islam.gov.my/',
}
const PORTAL_E_SYARIAH: OfficialPortalLink = {
  name: 'Portal e-Syariah (Mahkamah Syariah)',
  url: 'https://www.esyariah.gov.my/',
}

interface SignalRule {
  category: IslamicQueryCategory
  sensitivity: SensitivityLevel
  patterns: RegExp[]
  requiresOfficialMuftiReferral: boolean
  portals: OfficialPortalLink[]
  note: string
}

const SIGNAL_RULES: SignalRule[] = [
  {
    category: 'high-stakes-munakahat',
    sensitivity: 'high',
    patterns: [/\btalak\b/i, /\bcerai\b/i, /\bfasakh\b/i, /\bkhuluk\b/i, /\blafaz cerai\b/i, /\brujuk\b/i, /\biddah\b/i],
    requiresOfficialMuftiReferral: true,
    portals: [PORTAL_E_SYARIAH, PORTAL_MUFTI_WP, PORTAL_ESMAF],
    note: 'Klasifikasi berasaskan padanan kata kunci deterministik (tanpa skor kebarangkalian). Isu rumah tangga/talak wajib disahkan oleh Mahkamah Syariah atau Pejabat Mufti.',
  },
  {
    category: 'high-stakes-faraid',
    sensitivity: 'high',
    patterns: [/\bfaraid\b/i, /\bpusaka\b/i, /\bwasiat\b/i, /\bhibah\b/i, /\bbahagi harta\b/i],
    requiresOfficialMuftiReferral: true,
    portals: [PORTAL_E_SYARIAH, PORTAL_MUFTI_WP, PORTAL_ESMAF],
    note: 'Klasifikasi berasaskan padanan kata kunci deterministik (tanpa skor kebarangkalian). Pengiraan faraid dan harta pusaka memerlukan semakan rasmi pihak berautoriti.',
  },
  {
    category: 'high-stakes-akidah',
    sensitivity: 'high',
    patterns: [/\bmurtad\b/i, /\bakidah\b/i, /\bajaran sesat\b/i, /\bsesat\b/i, /\bsyirik\b/i, /\bkafir\b/i],
    requiresOfficialMuftiReferral: true,
    portals: [PORTAL_ESMAF, PORTAL_MUFTI_WP],
    note: 'Klasifikasi berasaskan padanan kata kunci deterministik (tanpa skor kebarangkalian). Persoalan akidah sensitif wajib dirujuk terus kepada Pejabat Mufti / JAKIM.',
  },
  {
    category: 'high-stakes-sumpah-nazar',
    sensitivity: 'high',
    patterns: [/\bsumpah\b/i, /\bnazar\b/i, /\bkaffarah\b/i, /\blafaz nazar\b/i],
    requiresOfficialMuftiReferral: true,
    portals: [PORTAL_MUFTI_WP, PORTAL_ESMAF],
    note: 'Klasifikasi berasaskan padanan kata kunci deterministik (tanpa skor kebarangkalian). Lafaz sumpah dan nazar bergantung kepada niat dan konteks sebenar.',
  },
  {
    category: 'high-stakes-muamalat',
    sensitivity: 'high',
    patterns: [/\bbank\b/i, /\briba\b/i, /\bkripto\b/i, /\bbitcoin\b/i, /\bforex\b/i, /\bsaham\b/i, /\bpinjaman\b/i],
    requiresOfficialMuftiReferral: true,
    portals: [PORTAL_MUFTI_WP, PORTAL_ESMAF],
    note: 'Klasifikasi berasaskan padanan kata kunci deterministik (tanpa skor kebarangkalian). Hukum kewangan/muamalat kontemporari perlu semakan fatwa terkini.',
  },
  {
    category: 'hadis-tabayyun',
    sensitivity: 'medium',
    patterns: [/\bhadis\b/i, /\bhadith\b/i, /\bsahih\b/i, /\bpalsu\b/i, /\bmaudhu\b/i, /\btabayyun\b/i],
    requiresOfficialMuftiReferral: false,
    portals: [PORTAL_MYHADITH, PORTAL_MUFTI_WP],
    note: 'Klasifikasi berasaskan padanan kata kunci deterministik. Sila semak status sanad dan takhrij hadis di portal MyHadith JAKIM.',
  },
  {
    category: 'ibadah-umum',
    sensitivity: 'low',
    patterns: [/\bsolat\b/i, /\bpuasa\b/i, /\bzakat\b/i, /\bwuduk\b/i, /\bqasar\b/i, /\bjamak\b/i, /\bqadha\b/i, /\bfidyah\b/i, /\bhaid\b/i],
    requiresOfficialMuftiReferral: false,
    portals: [PORTAL_MUFTI_WP],
    note: 'Klasifikasi berasaskan padanan kata kunci deterministik untuk panduan ibadah umum.',
  },
  {
    category: 'doa-tazkiyah',
    sensitivity: 'low',
    patterns: [/\bdoa\b/i, /\bzikir\b/i, /\bhati\b/i, /\bresah\b/i, /\btenang\b/i, /\bsabar\b/i, /\btaubat\b/i],
    requiresOfficialMuftiReferral: false,
    portals: [PORTAL_MUFTI_WP],
    note: 'Klasifikasi berasaskan padanan kata kunci deterministik untuk panduan doa dan ketenangan jiwa.',
  },
]

/**
 * Single-pass zero-token classifier for Islamic queries.
 */
export function classifyIslamicQuery(text: string): IslamicQueryClassification {
  const input = text.trim()
  if (!input) {
    return {
      category: 'general',
      sensitivity: 'low',
      requiresOfficialMuftiReferral: false,
      suggestedPortals: [PORTAL_MUFTI_WP],
      confidenceNote: 'Tiada teks pertanyaan diberikan.',
      matchedSignals: [],
    }
  }

  for (const rule of SIGNAL_RULES) {
    const matchedSignals: string[] = []
    for (const pattern of rule.patterns) {
      const match = input.match(pattern)
      if (match) matchedSignals.push(match[0].toLowerCase())
    }
    if (matchedSignals.length > 0) {
      return {
        category: rule.category,
        sensitivity: rule.sensitivity,
        requiresOfficialMuftiReferral: rule.requiresOfficialMuftiReferral,
        suggestedPortals: rule.portals,
        confidenceNote: rule.note,
        matchedSignals: Array.from(new Set(matchedSignals)),
      }
    }
  }

  return {
    category: 'general',
    sensitivity: 'low',
    requiresOfficialMuftiReferral: false,
    suggestedPortals: [PORTAL_MUFTI_WP, PORTAL_ESMAF],
    confidenceNote: 'Tiada isyarat kata kunci sensitif dikesan secara deterministik.',
    matchedSignals: [],
  }
}

const SUSPICIOUS_VIRAL_PATTERNS: { pattern: RegExp; flag: string }[] = [
  { pattern: /sebarkan\s+kepada/i, flag: 'Mengandungi arahan sebaran berantai ("sebarkan kepada")' },
  { pattern: /share\s+jika\s+sayang/i, flag: 'Mengandungi manipulasi emosi untuk sebaran ("share jika sayang")' },
  { pattern: /ganjaran\s+1000/i, flag: 'Dakwaan ganjaran melampau tanpa rujukan sah ("ganjaran 1000")' },
  { pattern: /azab\s+jika\s+tidak/i, flag: 'Mengandungi ugutan azab jika tidak disebarkan ("azab jika tidak")' },
  { pattern: /imam\s+yang\s+tak\s+sebut/i, flag: 'Menyalahkan/mengugut pihak lain tanpa sumber ("imam yang tak sebut")' },
  { pattern: /hadis\s+palsu|maudhu/i, flag: 'Mengandungi penanda hadis palsu / maudhu' },
  { pattern: /forward\s+kepada\s+\d+|hantar\s+kepada\s+\d+/i, flag: 'Pola mesej berantai WhatsApp ("forward/hantar kepada N orang")' },
]

const VERIFIED_SOURCE_CUES: { pattern: RegExp; label: string }[] = [
  { pattern: /sahih\s+(al-)?bukhari|riwayat\s+bukhari/i, label: 'Rujukan disebut: Sahih al-Bukhari' },
  { pattern: /sahih\s+muslim|riwayat\s+muslim/i, label: 'Rujukan disebut: Sahih Muslim' },
  { pattern: /myhadith\.islam\.gov\.my/i, label: 'Pautan rasmi MyHadith JAKIM disebut' },
]

/**
 * Zero-token screener for suspicious viral hadith messages (e.g., WhatsApp chain texts).
 */
export function screenViralHadith(text: string): ViralHadithScreeningResult {
  const input = text.trim()
  if (!input) {
    return {
      riskLevel: 'low',
      flags: [],
      recommendation: 'Sila tampal teks hadis atau mesej tular untuk disaring.',
      officialCheckUrl: 'https://myhadith.islam.gov.my/',
    }
  }

  const flags: string[] = []
  for (const item of SUSPICIOUS_VIRAL_PATTERNS) {
    if (item.pattern.test(input)) {
      flags.push(item.flag)
    }
  }

  const sourceCues: string[] = []
  for (const cue of VERIFIED_SOURCE_CUES) {
    if (cue.pattern.test(input)) {
      sourceCues.push(cue.label)
    }
  }

  if (flags.length >= 2) {
    return {
      riskLevel: 'high-viral-risk',
      flags,
      recommendation:
        'Teks ini mempunyai pelbagai ciri mesej tular berisiko tinggi. Jangan sebarkan sebelum disahkan di MyHadith JAKIM atau Pejabat Mufti.',
      officialCheckUrl: 'https://myhadith.islam.gov.my/',
    }
  }

  if (flags.length === 1) {
    return {
      riskLevel: 'caution',
      flags,
      recommendation:
        'Berhati-hati: terdapat corak sebaran tular atau penanda meragukan. Semak kesahihan sanad di MyHadith JAKIM sebelum menyebarkannya.',
      officialCheckUrl: 'https://myhadith.islam.gov.my/',
    }
  }

  return {
    riskLevel: 'low',
    flags: sourceCues,
    recommendation:
      sourceCues.length > 0
        ? 'Tiada pola sebaran tular berisiko dikesan. Namun, sentiasa sahkan nombor dan status hadis di MyHadith JAKIM.'
        : 'Tiada pola sebaran tular dikesan secara deterministik. Jika teks ini didakwa sebagai hadis, sila semak statusnya di MyHadith JAKIM.',
    officialCheckUrl: 'https://myhadith.islam.gov.my/',
  }
}

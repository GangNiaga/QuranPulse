import { SURAH_LIST } from '@/lib/quran/data'

export const TADABBUR_NOTES_STORAGE_KEY = 'qp_tadabbur_foresight_notes_v1'

export interface LinkedVerse {
  surahId: number
  ayahNumber?: number
  label: string
}

export interface ExpandShorthandInput {
  title?: string
  shorthand: string
  khutbahTitle?: string
  source?: string
}

export interface ExpandedTadabburResult {
  title: string
  summaryPoints: string[]
  actionChecklist: string[]
  linkedVerses: LinkedVerse[]
  markdown: string
  generatedBy: 'local-structured' | 'edge-gemma-hook'
}

export interface TadabburNote extends ExpandedTadabburResult {
  id: string
  shorthand: string
  khutbahTitle?: string
  source?: string
  createdAt: string
}

const EXTRA_SURAH_ALIASES: Record<string, number> = {
  fatihah: 1,
  'al fatihah': 1,
  baqarah: 2,
  'al baqarah': 2,
  imran: 3,
  'ali imran': 3,
  nisa: 4,
  'an nisa': 4,
  maidah: 5,
  'al maidah': 5,
  yusuf: 12,
  isra: 17,
  'al isra': 17,
  kahfi: 18,
  'al kahfi': 18,
  'al-kahfi': 18,
  kahf: 18,
  'al kahf': 18,
  maryam: 19,
  taha: 20,
  nur: 24,
  'an nur': 24,
  luqman: 31,
  sajdah: 32,
  'as sajdah': 32,
  yasin: 36,
  yaasin: 36,
  'ya sin': 36,
  'ya-sin': 36,
  rahman: 55,
  'ar rahman': 55,
  waqiah: 56,
  'al waqiah': 56,
  hashr: 59,
  'al hashr': 59,
  jumuah: 62,
  'al jumuah': 62,
  jumaat: 62,
  mulk: 67,
  'al mulk': 67,
  insan: 76,
  dhuha: 93,
  duha: 93,
  'ad duha': 93,
  insyirah: 94,
  sharh: 94,
  'ash sharh': 94,
  alaq: 96,
  'al alaq': 96,
  qadr: 97,
  'al qadr': 97,
  asr: 103,
  'al asr': 103,
  kautsar: 108,
  kawthar: 108,
  'al kawthar': 108,
  ikhlas: 112,
  'al ikhlas': 112,
  falaq: 113,
  'al falaq': 113,
  nas: 114,
  'an nas': 114,
}

function normalizeToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function buildSurahAliasMap(): Map<string, number> {
  const map = new Map<string, number>()
  for (const surah of SURAH_LIST) {
    const msNorm = normalizeToken(surah.nameMs)
    const enNorm = normalizeToken(surah.nameEn)
    map.set(msNorm, surah.id)
    map.set(enNorm, surah.id)
    const withoutAl = msNorm.replace(/^(al|ar|as|at|az|ad|an|ash|adh)\s+/, '')
    if (withoutAl.length >= 3 && !map.has(withoutAl)) {
      map.set(withoutAl, surah.id)
    }
  }
  for (const [alias, id] of Object.entries(EXTRA_SURAH_ALIASES)) {
    map.set(normalizeToken(alias), id)
  }
  return map
}

const SURAH_ALIAS_MAP = buildSurahAliasMap()
const SORTED_ALIASES = Array.from(SURAH_ALIAS_MAP.keys()).sort((a, b) => b.length - a.length)

function getSurahById(surahId: number) {
  return SURAH_LIST.find((s) => s.id === surahId)
}

function formatVerseLabel(surahId: number, ayahNumber?: number): string {
  const surah = getSurahById(surahId)
  const name = surah ? surah.nameMs : `Surah ${surahId}`
  if (typeof ayahNumber === 'number' && ayahNumber > 0) {
    return `${name} (${surahId}:${ayahNumber})`
  }
  return `Surah ${name} (${surahId})`
}

export function detectLinkedVerses(text: string): LinkedVerse[] {
  if (!text || !text.trim()) return []

  const results: LinkedVerse[] = []
  const seen = new Set<string>()

  const pushVerse = (surahId: number, ayahNumber?: number) => {
    const surah = getSurahById(surahId)
    if (!surah) return
    const validAyah =
      typeof ayahNumber === 'number' && ayahNumber >= 1 && ayahNumber <= surah.versesCount
        ? ayahNumber
        : undefined
    const key = `${surahId}:${validAyah ?? ''}`
    if (seen.has(key)) return
    seen.add(key)
    results.push({
      surahId,
      ...(validAyah !== undefined ? { ayahNumber: validAyah } : {}),
      label: formatVerseLabel(surahId, validAyah),
    })
  }

  // 1. Numeric references such as 2:255 or 18:10
  const numericRegex = /\b(\d{1,3})\s*:\s*(\d{1,3})\b/g
  let match: RegExpExecArray | null
  while ((match = numericRegex.exec(text)) !== null) {
    const surahId = Number(match[1])
    const ayahNumber = Number(match[2])
    if (surahId >= 1 && surahId <= 114 && ayahNumber >= 1) {
      pushVerse(surahId, ayahNumber)
    }
  }

  // 2. Named surah references with optional ayah number (e.g. "Al-Kahfi 10", "Surah Al-Baqarah 255", "Yasin")
  const normalizedText = normalizeToken(text)
  for (const alias of SORTED_ALIASES) {
    if (alias.length < 3) continue
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const pattern = new RegExp(`(?:^|[^a-z0-9])(?:surah\\s+)?${escaped}(?:\\s+(?:ayat\\s+)?(\\d{1,3}))?(?=$|[^a-z0-9])`, 'g')
    let aliasMatch: RegExpExecArray | null
    while ((aliasMatch = pattern.exec(normalizedText)) !== null) {
      const surahId = SURAH_ALIAS_MAP.get(alias)
      if (!surahId) continue
      const ayahNum = aliasMatch[1] ? Number(aliasMatch[1]) : undefined
      // Avoid duplicating a surah-only chip if we already captured an explicit ayah for the same surah
      if (ayahNum === undefined && results.some((r) => r.surahId === surahId)) {
        continue
      }
      pushVerse(surahId, ayahNum)
    }
  }

  return results
}

function cleanBullet(raw: string): string {
  return raw
    .replace(/^\s*(?:[-*•]+|\d+[.)])\s*/, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function capitalizeSentence(text: string): string {
  if (!text) return ''
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function splitShorthand(raw: string): string[] {
  return raw
    .split(/[\r\n,;]+/)
    .map(cleanBullet)
    .filter((item) => item.length > 0)
}

export function expandShorthandToTadabburNote(input: ExpandShorthandInput): ExpandedTadabburResult {
  const rawPoints = splitShorthand(input.shorthand)
  const effectiveTitle =
    input.title?.trim() ||
    input.khutbahTitle?.trim() ||
    (rawPoints[0] ? `Nota Tadabbur: ${capitalizeSentence(rawPoints[0]).slice(0, 48)}` : 'Nota Tadabbur')

  const summaryPoints = rawPoints.map((point) => {
    const cleaned = capitalizeSentence(point)
    return /[.!?]$/.test(cleaned) ? cleaned : `${cleaned}.`
  })

  const actionChecklist = rawPoints.slice(0, 5).map((point) => {
    const cleaned = point.replace(/[.!?]+$/, '')
    return `Refleksi & amalkan: ${cleaned}.`
  })

  const linkedVerses = detectLinkedVerses(input.shorthand)

  const lines: string[] = [
    `# ${effectiveTitle}`,
    '',
  ]

  if (input.khutbahTitle?.trim()) {
    lines.push(`**Rujukan:** ${input.khutbahTitle.trim()}`)
  }
  if (input.source?.trim()) {
    lines.push(`**Sumber:** ${input.source.trim()}`)
  }
  if (input.khutbahTitle?.trim() || input.source?.trim()) {
    lines.push('')
  }

  lines.push('## Ringkasan Isi')
  if (summaryPoints.length > 0) {
    for (const pt of summaryPoints) {
      lines.push(`- ${pt}`)
    }
  } else {
    lines.push('- (Tiada isi dicatat lagi)')
  }

  lines.push('', '## Langkah Muhasabah')
  if (actionChecklist.length > 0) {
    for (const step of actionChecklist) {
      lines.push(`- [ ] ${step}`)
    }
  } else {
    lines.push('- [ ] Catat satu pengajaran utama untuk diamalkan hari ini.')
  }

  if (linkedVerses.length > 0) {
    lines.push('', '## Ayat & Surah Berkaitan')
    for (const v of linkedVerses) {
      lines.push(`- ${v.label}`)
    }
  }

  lines.push('', '_Disusun secara tempatan (local-structured) · Tiada hukum rekaan ditambah._')

  return {
    title: effectiveTitle,
    summaryPoints,
    actionChecklist,
    linkedVerses,
    markdown: lines.join('\n'),
    generatedBy: 'local-structured',
  }
}

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    return window.localStorage
  } catch {
    return null
  }
}

export function loadTadabburNotes(): TadabburNote[] {
  const storage = getSafeLocalStorage()
  if (!storage) return []
  try {
    const raw = storage.getItem(TADABBUR_NOTES_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as TadabburNote[]) : []
  } catch {
    return []
  }
}

export function saveTadabburNote(note: TadabburNote): TadabburNote[] {
  const storage = getSafeLocalStorage()
  const existing = loadTadabburNotes().filter((n) => n.id !== note.id)
  const next = [note, ...existing]
  if (storage) {
    try {
      storage.setItem(TADABBUR_NOTES_STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Ignore quota or storage restrictions gracefully
    }
  }
  return next
}

export function deleteTadabburNote(id: string): TadabburNote[] {
  const storage = getSafeLocalStorage()
  const next = loadTadabburNotes().filter((n) => n.id !== id)
  if (storage) {
    try {
      storage.setItem(TADABBUR_NOTES_STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Ignore storage errors gracefully
    }
  }
  return next
}

export function exportTadabburNotesJson(notes?: TadabburNote[]): string {
  const list = notes ?? loadTadabburNotes()
  return JSON.stringify(
    {
      schema: 'qp-tadabbur-foresight-v1',
      exportedAt: new Date().toISOString(),
      count: list.length,
      notes: list,
    },
    null,
    2
  )
}

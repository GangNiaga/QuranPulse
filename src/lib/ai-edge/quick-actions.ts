import { SURAH_LIST, type SurahInfo } from '@/lib/quran/data'
import type { TabId, IbadahTargetView } from '@/stores/quranpulse-store'
import type { AppThemeId } from '@/components/quranpulse/ThemeSwitcherModal'

export type AccessibilityAction =
  | 'elderly-on'
  | 'elderly-off'
  | 'elderly-toggle'
  | 'font-larger'
  | 'font-smaller'
  | 'focus-on'
  | 'focus-off'
  | 'focus-toggle'

export type ParsedQuickAction =
  | {
      kind: 'open-surah'
      surahId: number
      surahName: string
      ayah: number
      label: string
      confidence: number
    }
  | {
      kind: 'set-theme'
      theme: AppThemeId
      label: string
      confidence: number
    }
  | {
      kind: 'navigate-ibadah'
      view: IbadahTargetView
      label: string
      meta?: { days?: number; note?: string }
      confidence: number
    }
  | {
      kind: 'navigate-tab'
      tab: TabId
      label: string
      confidence: number
    }
  | {
      kind: 'accessibility'
      action: AccessibilityAction
      label: string
      confidence: number
    }
  | {
      kind: 'open-ustaz'
      prompt: string
      label: string
      confidence: number
    }

export interface QuickActionHandlers {
  setActiveTab: (tab: TabId) => void
  navigateToIbadah: (view: IbadahTargetView) => void
  setLastRead: (surahId: number, verseNumber: number) => void
  applyTheme: (theme: AppThemeId) => void
  openUstazWithPrompt: (prompt?: string | null) => void
  setElderlyMode: (v: boolean) => void
  toggleElderlyMode: () => void
  setFocusMode: (v: boolean) => void
  toggleFocusMode: () => void
  setArabicFontSize: (size: 'small' | 'medium' | 'large' | 'x-large') => void
  arabicFontSize?: 'small' | 'medium' | 'large' | 'x-large'
}

/**
 * Standard JSON function-calling declarations compatible with
 * Google FunctionGemma 270M / Mobile Actions on-device runtime.
 */
export const FUNCTION_GEMMA_TOOL_SCHEMAS = [
  {
    name: 'open_surah',
    description: 'Buka surah dan ayat tertentu dalam mushaf Al-Quran.',
    parameters: {
      type: 'object',
      properties: {
        surahId: { type: 'integer', minimum: 1, maximum: 114, description: 'Nombor surah 1–114' },
        ayah: { type: 'integer', minimum: 1, description: 'Nombor ayat (lalai 1)' },
      },
      required: ['surahId'],
    },
  },
  {
    name: 'set_theme',
    description: 'Tukar tema paparan aplikasi QuranPulse.',
    parameters: {
      type: 'object',
      properties: {
        theme: {
          type: 'string',
          enum: ['auto-solat', 'raudhah', 'oled', 'parchment', 'navy', 'sapphire'],
        },
      },
      required: ['theme'],
    },
  },
  {
    name: 'navigate_ibadah',
    description: 'Buka modul Ibadah tertentu.',
    parameters: {
      type: 'object',
      properties: {
        view: {
          type: 'string',
          enum: ['prayer', 'qibla', 'tracker', 'qadha', 'tasbih', 'tahlil', 'hadith', 'khutbah', 'kalendar', 'wakaf'],
        },
        days: { type: 'integer', minimum: 1, description: 'Pilihan bilangan hari untuk qadha puasa' },
      },
      required: ['view'],
    },
  },
  {
    name: 'navigate_tab',
    description: 'Tukar ke tab utama aplikasi.',
    parameters: {
      type: 'object',
      properties: {
        tab: {
          type: 'string',
          enum: ['home', 'quran', 'ibadah', 'iqra', 'tetapan', 'ustaz-ai'],
        },
      },
      required: ['tab'],
    },
  },
  {
    name: 'set_accessibility',
    description: 'Kawal mod aksesibiliti seperti mod warga emas, saiz tulisan, atau mod fokus.',
    parameters: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'elderly-on',
            'elderly-off',
            'elderly-toggle',
            'font-larger',
            'font-smaller',
            'focus-on',
            'focus-off',
            'focus-toggle',
          ],
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'open_ustaz_ai',
    description: 'Buka pembantu Ustaz AI dengan soalan pengguna.',
    parameters: {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: 'Soalan atau konteks untuk Ustaz AI' },
      },
      required: ['prompt'],
    },
  },
] as const

const ARABIC_FONT_STEPS: Array<'small' | 'medium' | 'large' | 'x-large'> = [
  'small',
  'medium',
  'large',
  'x-large',
]

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`-]/g, ' ')
    .replace(/[^a-z0-9:\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function compactKey(raw: string): string {
  return normalizeText(raw)
    .replace(/\b(al|an|ar|as|at|az|ad|ash|adh)\s+/g, '')
    .replace(/\s+/g, '')
}

// Common Malay / Arabic-romanized aliases for quick fuzzy lookup
const SURAH_ALIASES: Record<string, number> = {
  fatihah: 1,
  alfatihah: 1,
  baqarah: 2,
  albaqarah: 2,
  imran: 3,
  aliimran: 3,
  nisa: 4,
  annisa: 4,
  maidah: 5,
  kahf: 18,
  kahfi: 18,
  alkahf: 18,
  alkahfi: 18,
  maryam: 19,
  taha: 20,
  yasin: 36,
  yaasin: 36,
  yaseen: 36,
  yasinn: 36,
  rahman: 55,
  arrahman: 55,
  waqiah: 56,
  wakiah: 56,
  alwaqiah: 56,
  jumaat: 62,
  jumuah: 62,
  mulk: 67,
  almulk: 67,
  qalam: 68,
  naba: 78,
  annaba: 78,
  duha: 93,
  dhuha: 93,
  insyirah: 94,
  sharh: 94,
  qadr: 97,
  qadar: 97,
  asr: 103,
  kauthar: 108,
  kawthar: 108,
  kafirun: 109,
  nasr: 110,
  ikhlas: 112,
  alikhlas: 112,
  falaq: 113,
  alfalaq: 113,
  nas: 114,
  annas: 114,
  kursi: 2,
}

function findSurahByQuery(rawName: string): { surah: SurahInfo; forcedAyah?: number } | null {
  const norm = normalizeText(rawName)
  if (!norm) return null
  const compact = compactKey(norm)

  // Special shortcut: Ayat Kursi -> 2:255
  if (compact.includes('ayatkursi') || compact === 'kursi') {
    const baqarah = SURAH_LIST.find((s) => s.id === 2)
    return baqarah ? { surah: baqarah, forcedAyah: 255 } : null
  }

  // Exact alias
  if (SURAH_ALIASES[compact]) {
    const s = SURAH_LIST.find((x) => x.id === SURAH_ALIASES[compact])
    if (s) return { surah: s }
  }

  // Match against SURAH_LIST
  for (const s of SURAH_LIST) {
    const enCompact = compactKey(s.nameEn)
    const msCompact = compactKey(s.nameMs)
    if (compact === enCompact || compact === msCompact) {
      return { surah: s }
    }
  }

  // Starts-with or includes match (minimum 3 chars to avoid false positives)
  if (compact.length >= 3) {
    for (const s of SURAH_LIST) {
      const enCompact = compactKey(s.nameEn)
      const msCompact = compactKey(s.nameMs)
      if (enCompact.startsWith(compact) || msCompact.startsWith(compact)) {
        return { surah: s }
      }
    }
    for (const [alias, id] of Object.entries(SURAH_ALIASES)) {
      if (alias.length >= 4 && (compact.includes(alias) || alias.includes(compact))) {
        const s = SURAH_LIST.find((x) => x.id === id)
        if (s) return { surah: s }
      }
    }
  }

  return null
}

export function parseQuickAction(input: string): ParsedQuickAction | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  const norm = normalizeText(trimmed)

  // 1. Ustaz AI handoff ("tanya ustaz ...", "ask ustaz ...")
  const ustazMatch = trimmed.match(/^(?:tanya|ask|soalan(?:\s+kepada)?|ustaz(?:\s+ai)?)\s+(?:ustaz(?:\s+ai)?\s+)?(.+)$/i)
  if (ustazMatch && /^(?:tanya|ask|soalan)\s+ustaz\b/i.test(trimmed)) {
    const prompt = ustazMatch[1].trim()
    if (prompt.length >= 2) {
      return {
        kind: 'open-ustaz',
        prompt,
        label: `Tanya Ustaz AI: "${prompt}"`,
        confidence: 0.96,
      }
    }
  }

  // 2. Surah:Ayah shorthand (e.g. "buka 2:255", "2:255", "18:10")
  const colonMatch = norm.match(/(?:^|\b(?:buka|open|go to|surah)\s+)(\d{1,3})\s*:\s*(\d{1,3})\b/)
  if (colonMatch) {
    const surahId = Number(colonMatch[1])
    const ayah = Number(colonMatch[2])
    const surah = SURAH_LIST.find((s) => s.id === surahId)
    if (surah && ayah >= 1 && ayah <= surah.versesCount) {
      return {
        kind: 'open-surah',
        surahId: surah.id,
        surahName: surah.nameMs,
        ayah,
        label: `Buka ${surah.nameMs} (${surah.id}:${ayah})`,
        confidence: 0.98,
      }
    }
  }

  // 3. Qadha puasa calculator preview ("kira qadha puasa 4 hari", "qadha 7 hari")
  const qadhaDaysMatch = norm.match(/\b(?:qadha|qada)\b(?:\s+puasa)?\s+(\d{1,3})\s*(?:hari|days?)?/)
  if (qadhaDaysMatch) {
    const days = Number(qadhaDaysMatch[1])
    if (days >= 1 && days <= 365) {
      return {
        kind: 'navigate-ibadah',
        view: 'qadha',
        meta: { days },
        label: `Buka Qadha Puasa (${days} hari)`,
        confidence: 0.95,
      }
    }
  }

  // 4. Theme switching
  if (/\b(?:mod|mode|tema|theme|pasang|tukar|switch)\b/.test(norm) || /\b(?:raudhah|oled|parchment|auto solat|sapphire|navy)\b/.test(norm)) {
    const themeMap: Array<{ pattern: RegExp; theme: AppThemeId; label: string }> = [
      { pattern: /\b(?:raudhah|terang|light|siang)\b/, theme: 'raudhah', label: 'Tukar ke Tema Raudhah V2027' },
      { pattern: /\b(?:oled|gelap|dark|malam|hitam)\b/, theme: 'oled', label: 'Tukar ke Mod Gelap OLED' },
      { pattern: /\b(?:auto solat|auto|ikut waktu solat)\b/, theme: 'auto-solat', label: 'Aktifkan Tema Auto Ikut Waktu Solat' },
      { pattern: /\b(?:parchment|sepia|kertas)\b/, theme: 'parchment', label: 'Tukar ke Tema Makkah Parchment' },
      { pattern: /\b(?:navy|biru malam)\b/, theme: 'navy', label: 'Tukar ke Tema Midnight Navy' },
      { pattern: /\b(?:sapphire|nilam)\b/, theme: 'sapphire', label: 'Tukar ke Tema Royal Sapphire' },
    ]
    if (/\b(?:mod|mode|tema|theme|pasang|tukar|switch|raudhah|oled|parchment|auto solat|sapphire|navy)\b/.test(norm)) {
      for (const entry of themeMap) {
        if (entry.pattern.test(norm)) {
          // Don't hijack "mod warga emas" / "mod fokus"
          if (!/\b(?:warga emas|fokus|focus|elderly)\b/.test(norm)) {
            return {
              kind: 'set-theme',
              theme: entry.theme,
              label: entry.label,
              confidence: 0.94,
            }
          }
        }
      }
    }
  }

  // 5. Accessibility toggles
  if (/\b(?:warga emas|elderly|senior)\b/.test(norm)) {
    const isOff = /\b(?:tutup|matikan|off|disable|nyahaktif)\b/.test(norm)
    const isOn = /\b(?:buka|pasang|aktifkan|on|enable)\b/.test(norm)
    const action: AccessibilityAction = isOff ? 'elderly-off' : isOn ? 'elderly-on' : 'elderly-toggle'
    return {
      kind: 'accessibility',
      action,
      label: isOff ? 'Matikan Mod Warga Emas' : isOn ? 'Aktifkan Mod Warga Emas' : 'Togol Mod Warga Emas',
      confidence: 0.94,
    }
  }
  if (/\b(?:besarkan tulisan|tulisan besar|font besar|increase font|bigger text|larger font)\b/.test(norm)) {
    return {
      kind: 'accessibility',
      action: 'font-larger',
      label: 'Besarkan Tulisan Arab',
      confidence: 0.93,
    }
  }
  if (/\b(?:kecilkan tulisan|tulisan kecil|font kecil|decrease font|smaller text|smaller font)\b/.test(norm)) {
    return {
      kind: 'accessibility',
      action: 'font-smaller',
      label: 'Kecilkan Tulisan Arab',
      confidence: 0.93,
    }
  }
  if (/\b(?:mod fokus|focus mode)\b/.test(norm)) {
    const isOff = /\b(?:tutup|matikan|off|disable)\b/.test(norm)
    const isOn = /\b(?:buka|pasang|aktifkan|on|enable)\b/.test(norm)
    const action: AccessibilityAction = isOff ? 'focus-off' : isOn ? 'focus-on' : 'focus-toggle'
    return {
      kind: 'accessibility',
      action,
      label: isOff ? 'Matikan Mod Fokus' : isOn ? 'Aktifkan Mod Fokus' : 'Togol Mod Fokus',
      confidence: 0.93,
    }
  }

  // 6. Ibadah modules
  const ibadahPatterns: Array<{ pattern: RegExp; view: IbadahTargetView; label: string }> = [
    { pattern: /\b(?:kiblat|qibla|qiblat|arah kiblat)\b/, view: 'qibla', label: 'Buka Kompas Kiblat' },
    { pattern: /\b(?:tasbih|zikir|dhikr)\b/, view: 'tasbih', label: 'Buka Tasbih Digital' },
    { pattern: /\b(?:qadha|qada)\b/, view: 'qadha', label: 'Buka Qadha Puasa' },
    { pattern: /\b(?:tahlil|rumah arwah|yasin tahlil)\b/, view: 'tahlil', label: 'Buka Tahlil & Rumah Arwah' },
    { pattern: /\b(?:hadis|hadith)\b/, view: 'hadith', label: 'Buka Koleksi Hadis' },
    { pattern: /\b(?:khutbah|jumaat)\b/, view: 'khutbah', label: 'Buka Khutbah' },
    { pattern: /\b(?:kalendar|takwim|hijri|hijrah)\b/, view: 'kalendar', label: 'Buka Kalendar Hijri' },
    { pattern: /\b(?:wakaf|sokong|infaq|derma|sedekah)\b/, view: 'wakaf', label: 'Buka Wakaf & Sokong' },
    { pattern: /\b(?:waktu solat|solat|azan|musafir|prayer)\b/, view: 'prayer', label: 'Buka Waktu Solat' },
    { pattern: /\b(?:tracker|rekod ibadah|penjejak)\b/, view: 'tracker', label: 'Buka Penjejak Ibadah' },
  ]
  for (const item of ibadahPatterns) {
    if (item.pattern.test(norm)) {
      return {
        kind: 'navigate-ibadah',
        view: item.view,
        label: item.label,
        confidence: 0.92,
      }
    }
  }

  // 7. Surah by name + optional ayah ("buka surah al-kahfi ayat 10", "surah yasin", "go to al-mulk 1", "al-fatihah")
  const surahCommandMatch = norm.match(
    /^(?:(?:buka|open|go to|pergi ke|baca|read)\s+)?(?:surah\s+)?([a-z\s]+?)(?:\s+(?:ayat|verse|ayah)\s+(\d{1,3})|\s+(\d{1,3}))?$/
  )
  if (surahCommandMatch) {
    const candidateName = surahCommandMatch[1].trim()
    const ayahRaw = surahCommandMatch[2] || surahCommandMatch[3]
    const found = findSurahByQuery(candidateName)
    if (found) {
      const requestedAyah = ayahRaw ? Number(ayahRaw) : found.forcedAyah ?? 1
      const safeAyah = Math.min(Math.max(1, requestedAyah), found.surah.versesCount)
      return {
        kind: 'open-surah',
        surahId: found.surah.id,
        surahName: found.surah.nameMs,
        ayah: safeAyah,
        label: ayahRaw || found.forcedAyah
          ? `Buka ${found.surah.nameMs} ayat ${safeAyah}`
          : `Buka Surah ${found.surah.nameMs}`,
        confidence: 0.9,
      }
    }
  }

  // 8. Main tabs
  const tabPatterns: Array<{ pattern: RegExp; tab: TabId; label: string }> = [
    { pattern: /\b(?:belajar|iqra|tajwid|kelas mengaji|mengaji|hafazan)\b/, tab: 'iqra', label: 'Buka Tab Belajar & Iqra' },
    { pattern: /\b(?:tetapan|settings|setting|konfigurasi)\b/, tab: 'tetapan', label: 'Buka Tetapan' },
    { pattern: /\b(?:utama|home|laman utama|dashboard)\b/, tab: 'home', label: 'Kembali ke Laman Utama' },
    { pattern: /\b(?:quran|mushaf|al quran|alquran)\b/, tab: 'quran', label: 'Buka Mushaf Al-Quran' },
    { pattern: /\b(?:ibadah)\b/, tab: 'ibadah', label: 'Buka Tab Ibadah' },
  ]
  for (const item of tabPatterns) {
    if (item.pattern.test(norm)) {
      return {
        kind: 'navigate-tab',
        tab: item.tab,
        label: item.label,
        confidence: 0.88,
      }
    }
  }

  return null
}

export function executeQuickAction(action: ParsedQuickAction, handlers: QuickActionHandlers): void {
  switch (action.kind) {
    case 'open-surah':
      handlers.setLastRead(action.surahId, action.ayah)
      handlers.setActiveTab('quran')
      return
    case 'set-theme':
      handlers.applyTheme(action.theme)
      return
    case 'navigate-ibadah':
      handlers.navigateToIbadah(action.view)
      return
    case 'navigate-tab':
      handlers.setActiveTab(action.tab)
      return
    case 'open-ustaz':
      handlers.openUstazWithPrompt(action.prompt)
      return
    case 'accessibility': {
      if (action.action === 'elderly-on') handlers.setElderlyMode(true)
      else if (action.action === 'elderly-off') handlers.setElderlyMode(false)
      else if (action.action === 'elderly-toggle') handlers.toggleElderlyMode()
      else if (action.action === 'focus-on') handlers.setFocusMode(true)
      else if (action.action === 'focus-off') handlers.setFocusMode(false)
      else if (action.action === 'focus-toggle') handlers.toggleFocusMode()
      else if (action.action === 'font-larger') {
        const idx = ARABIC_FONT_STEPS.indexOf(handlers.arabicFontSize ?? 'medium')
        const next = ARABIC_FONT_STEPS[Math.min(ARABIC_FONT_STEPS.length - 1, idx + 1)]
        handlers.setArabicFontSize(next)
      } else if (action.action === 'font-smaller') {
        const idx = ARABIC_FONT_STEPS.indexOf(handlers.arabicFontSize ?? 'medium')
        const next = ARABIC_FONT_STEPS[Math.max(0, idx - 1)]
        handlers.setArabicFontSize(next)
      }
      return
    }
  }
}

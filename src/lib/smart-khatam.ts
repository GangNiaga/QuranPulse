import { SURAH_LIST } from './quran-data'

export type SolatKhatamSlotId = 'subuh' | 'zohor' | 'asar' | 'maghrib' | 'isyak'

export interface SolatKhatamSlot {
  id: SolatKhatamSlotId
  label: string
  timeHint: string
  pages: number[]
  startPage: number | null
  endPage: number | null
  completedCount: number
  isDone: boolean
}

export interface DailySolatKhatamPlan {
  totalPages: number
  pagesReadCount: number
  remainingPages: number
  targetDays: number
  pagesPerDay: number
  percent: number
  pausedForUzur: boolean
  slots: SolatKhatamSlot[]
  todayDonePages: number
  todayTargetPages: number
}

const SOLAT_SLOT_META: ReadonlyArray<{ id: SolatKhatamSlotId; label: string; timeHint: string }> = [
  { id: 'subuh', label: 'Selepas Subuh', timeHint: 'Minda segar pagi' },
  { id: 'zohor', label: 'Selepas Zohor', timeHint: 'Rehat tengah hari' },
  { id: 'asar', label: 'Selepas Asar', timeHint: 'Tenang petang' },
  { id: 'maghrib', label: 'Selepas Maghrib', timeHint: 'Waktu keluarga' },
  { id: 'isyak', label: 'Selepas Isyak', timeHint: 'Sebelum tidur' },
]

/**
 * Perancang tulen mengagihkan muka surat Mushaf harian (1–604) secara seimbang
 * kepada 5 waktu solat fardu. Mengalih baki muka surat yang belum dibaca secara
 * automatik ke slot Subuh → Isyak dan merehatkan tekanan sasaran harian apabila
 * Mod Uzur (menstruationPause) diaktifkan.
 */
export function buildDailySolatKhatamPlan(input: {
  khatamPages: number[]
  khatamTargetDays: number
  menstruationPause?: boolean
}): DailySolatKhatamPlan {
  const totalPages = 604
  const validRead = Array.from(
    new Set(
      input.khatamPages.filter((p) => Number.isInteger(p) && p >= 1 && p <= totalPages)
    )
  ).sort((a, b) => a - b)

  const readSet = new Set(validRead)
  const pagesReadCount = validRead.length
  const remainingPages = Math.max(0, totalPages - pagesReadCount)
  const targetDays = Math.max(1, Math.min(365, Math.round(input.khatamTargetDays || 30)))
  const pausedForUzur = Boolean(input.menstruationPause)
  const pagesPerDay =
    remainingPages === 0 ? 0 : Math.max(1, Math.ceil(remainingPages / targetDays))

  // Kumpul muka surat seterusnya yang belum dibaca sehingga sasaran hari ini
  const unreadPool: number[] = []
  for (let p = 1; p <= totalPages && unreadPool.length < pagesPerDay; p++) {
    if (!readSet.has(p)) unreadPool.push(p)
  }

  const basePerSlot = Math.floor(unreadPool.length / 5)
  const extraSlots = unreadPool.length % 5

  let cursor = 0
  const slots: SolatKhatamSlot[] = SOLAT_SLOT_META.map((meta, idx) => {
    const count = basePerSlot + (idx < extraSlots ? 1 : 0)
    const slice = unreadPool.slice(cursor, cursor + count)
    cursor += count
    const completedCount = slice.filter((p) => readSet.has(p)).length
    return {
      id: meta.id,
      label: meta.label,
      timeHint: meta.timeHint,
      pages: slice,
      startPage: slice.length > 0 ? slice[0] : null,
      endPage: slice.length > 0 ? slice[slice.length - 1] : null,
      completedCount,
      isDone: slice.length === 0 || completedCount === slice.length,
    }
  })

  return {
    totalPages,
    pagesReadCount,
    remainingPages,
    targetDays,
    pagesPerDay,
    percent: Math.round((pagesReadCount / totalPages) * 100),
    pausedForUzur,
    slots,
    todayDonePages: 0,
    todayTargetPages: pausedForUzur ? 0 : unreadPool.length,
  }
}

/**
 * Pek Surah Lazim luar talian pilihan Malaysia (teks Arab + pilihan audio Qari).
 */
export interface OfflineSurahPackItem {
  surahId: number
  title: string
  arabic: string
  versesCount: number
  estimatedKb: number
  tag: string
}

export const OFFLINE_SURAH_PACKS: readonly OfflineSurahPackItem[] = [
  { surahId: 1, title: 'Al-Fatihah', arabic: 'الفاتحة', versesCount: 7, estimatedKb: 8, tag: 'Wajib Solat' },
  { surahId: 18, title: 'Al-Kahfi', arabic: 'الكهف', versesCount: 110, estimatedKb: 64, tag: 'Sunnah Jumaat' },
  { surahId: 36, title: 'Yasin', arabic: 'يس', versesCount: 83, estimatedKb: 46, tag: 'Malam Jumaat' },
  { surahId: 55, title: 'Ar-Rahman', arabic: 'الرحمن', versesCount: 78, estimatedKb: 38, tag: 'Surah Lazim' },
  { surahId: 56, title: "Al-Waqi'ah", arabic: 'الواقعة', versesCount: 96, estimatedKb: 44, tag: 'Amalan Rezeki' },
  { surahId: 67, title: 'Al-Mulk', arabic: 'الملك', versesCount: 30, estimatedKb: 22, tag: 'Sebelum Tidur' },
  { surahId: 112, title: 'Al-Ikhlas', arabic: 'الإخلاص', versesCount: 4, estimatedKb: 6, tag: '3 Qul' },
  { surahId: 113, title: 'Al-Falaq', arabic: 'الفلق', versesCount: 5, estimatedKb: 6, tag: '3 Qul' },
  { surahId: 114, title: 'An-Nas', arabic: 'الناس', versesCount: 6, estimatedKb: 6, tag: '3 Qul' },
]

/**
 * Halaqah Khatam 30 Juzuk Keluarga / Masjid & Surau (sokongan segerak Supabase kelak).
 */
export interface HalaqahJuzClaim {
  juz: number
  memberName: string
  completed: boolean
  updatedAt: string
}

export interface HalaqahCircle {
  id: string
  name: string
  inviteCode: string
  createdAt: string
  claims: Record<number, HalaqahJuzClaim>
}

export function generateHalaqahInviteCode(seedText = ''): string {
  const clean = seedText
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4)
    .padEnd(4, 'Q')
  const suffix = Math.floor(1000 + Math.random() * 9000)
  return `QP-${clean}-${suffix}`
}

export function createHalaqahCircle(name: string, customCode?: string): HalaqahCircle {
  const safeName = name.trim().slice(0, 60) || 'Halaqah Keluarga'
  const code = customCode?.trim().toUpperCase().slice(0, 20) || generateHalaqahInviteCode(safeName)
  return {
    id: `hlq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: safeName,
    inviteCode: code,
    createdAt: new Date().toISOString(),
    claims: {},
  }
}

export function claimHalaqahJuz(
  circle: HalaqahCircle,
  juz: number,
  memberName: string
): HalaqahCircle {
  if (!Number.isInteger(juz) || juz < 1 || juz > 30) return circle
  const cleanMember = memberName.trim().slice(0, 40) || 'Ahli'
  const existing = circle.claims[juz]
  if (existing && existing.memberName === cleanMember && !existing.completed) {
    // Lepaskan tempahan jika ahli yang sama menekan semula sebelum selesai
    const nextClaims = { ...circle.claims }
    delete nextClaims[juz]
    return { ...circle, claims: nextClaims }
  }
  return {
    ...circle,
    claims: {
      ...circle.claims,
      [juz]: {
        juz,
        memberName: cleanMember,
        completed: existing?.completed ?? false,
        updatedAt: new Date().toISOString(),
      },
    },
  }
}

export function toggleHalaqahJuzComplete(
  circle: HalaqahCircle,
  juz: number,
  fallbackMember = 'Saya'
): HalaqahCircle {
  if (!Number.isInteger(juz) || juz < 1 || juz > 30) return circle
  const existing = circle.claims[juz]
  return {
    ...circle,
    claims: {
      ...circle.claims,
      [juz]: {
        juz,
        memberName: existing?.memberName || fallbackMember.trim().slice(0, 40) || 'Saya',
        completed: !existing?.completed,
        updatedAt: new Date().toISOString(),
      },
    },
  }
}

export function summarizeHalaqahCircle(circle: HalaqahCircle): {
  claimedCount: number
  completedCount: number
  openCount: number
  percentComplete: number
} {
  const entries = Object.values(circle.claims)
  const claimedCount = entries.length
  const completedCount = entries.filter((c) => c.completed).length
  return {
    claimedCount,
    completedCount,
    openCount: Math.max(0, 30 - claimedCount),
    percentComplete: Math.round((completedCount / 30) * 100),
  }
}

export function formatHalaqahWhatsAppSummary(circle: HalaqahCircle): string {
  const stats = summarizeHalaqahCircle(circle)
  const lines: string[] = [
    `*${circle.name}* (Kod: ${circle.inviteCode})`,
    `Kemajuan Khatam 30 Juzuk: ${stats.completedCount}/30 selesai · ${stats.claimedCount}/30 ditempah`,
    '',
  ]

  for (let juz = 1; juz <= 30; juz++) {
    const c = circle.claims[juz]
    if (c) {
      lines.push(`Juzuk ${String(juz).padStart(2, '0')}: ${c.completed ? '[Selesai]' : '[Ditempah]'} ${c.memberName}`)
    } else {
      lines.push(`Juzuk ${String(juz).padStart(2, '0')}: Kosong`)
    }
  }
  lines.push('', 'Jom istiqamah tadarus bersama kami di QuranPulse!')
  return lines.join('\n')
}

/**
 * Penormalan teks Arab & perbandingan bacaan peringkat perkataan bagi semakan tilawah.
 */
export function normalizeArabicForCheck(text: string): string {
  return text
    // Buang harakat/tashkeel, tatweel, dan tanda waqaf al-Quran
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    // Seragamkan variasi huruf alif (أ إ آ ٱ -> ا)
    .replace(/[أإآٱ]/g, 'ا')
    // Seragamkan ta marbutah & ya / alif maqsurah
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\u0621-\u064A\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export interface RecitationWordComparison {
  word: string
  matched: boolean
}

export interface RecitationCheckSummary {
  accuracy: number
  matchedCount: number
  totalWords: number
  words: RecitationWordComparison[]
}

export function compareRecitedArabicWords(
  expectedArabic: string,
  spokenArabic: string
): RecitationCheckSummary {
  const displayWords = expectedArabic.trim().split(/\s+/).filter(Boolean)
  const spokenNormWords = normalizeArabicForCheck(spokenArabic).split(/\s+/).filter(Boolean)

  if (displayWords.length === 0) {
    return { accuracy: 0, matchedCount: 0, totalWords: 0, words: [] }
  }

  let spokenCursor = 0
  const words: RecitationWordComparison[] = displayWords.map((rawWord) => {
    const normExpected = normalizeArabicForCheck(rawWord)
    if (!normExpected) return { word: rawWord, matched: true }

    let foundIdx = -1
    const windowEnd = Math.min(spokenNormWords.length, spokenCursor + 4)
    for (let i = spokenCursor; i < windowEnd; i++) {
      const candidate = spokenNormWords[i]
      if (
        candidate === normExpected ||
        (normExpected.length >= 3 && (candidate.includes(normExpected) || normExpected.includes(candidate)))
      ) {
        foundIdx = i
        break
      }
    }

    if (foundIdx !== -1) {
      spokenCursor = foundIdx + 1
      return { word: rawWord, matched: true }
    }
    return { word: rawWord, matched: false }
  })

  const matchedCount = words.filter((w) => w.matched).length
  const accuracy = Math.round((matchedCount / words.length) * 100)
  return {
    accuracy,
    matchedCount,
    totalWords: words.length,
    words,
  }
}

/**
 * Carian Palet Arahan Sejagat (114 Surah + alatan Ibadah + Iqra 1–6 + Ustaz AI + Studio Khatam).
 */
export type CommandItemAction =
  | { type: 'surah'; surahId: number; ayahNumber?: number }
  | { type: 'ibadah'; view: string }
  | { type: 'iqra'; book: number }
  | { type: 'ustaz'; mode: string }
  | { type: 'khatam-studio'; panel: 'solat' | 'offline' | 'halaqah' }
  | { type: 'setup-wizard' }

export interface CommandPaletteItem {
  id: string
  category: 'Surah' | 'Ibadah' | 'Iqra' | 'Ustaz AI' | 'Khatam & Offline'
  title: string
  subtitle: string
  arabic?: string
  keywords: string
  action: CommandItemAction
}

const STATIC_COMMAND_ITEMS: readonly CommandPaletteItem[] = [
  {
    id: 'khatam-solat',
    category: 'Khatam & Offline',
    title: 'Jadual Khatam Mengikut 5 Waktu Solat',
    subtitle: 'Agihan muka surat Subuh hingga Isyak',
    keywords: 'khatam solat jadual muka surat ramadan uzur',
    action: { type: 'khatam-studio', panel: 'solat' },
  },
  {
    id: 'offline-packs',
    category: 'Khatam & Offline',
    title: 'Pek Surah Offline & Audio Qari',
    subtitle: 'Muat turun Al-Kahfi, Yasin, Al-Mulk tanpa internet',
    keywords: 'offline muat turun download pek surah lazim audio kapal terbang',
    action: { type: 'khatam-studio', panel: 'offline' },
  },
  {
    id: 'halaqah-30',
    category: 'Khatam & Offline',
    title: 'Halaqah Khatam 30 Juzuk Keluarga / Surau',
    subtitle: 'Kongsi kod kumpulan & tempah Juzuk 1–30',
    keywords: 'halaqah tadarus keluarga surau masjid 30 juzuk juz whatsapp kumpulan',
    action: { type: 'khatam-studio', panel: 'halaqah' },
  },
  {
    id: 'setup-wizard',
    category: 'Khatam & Offline',
    title: 'Tetapan Pantas Malaysia (20 Saat)',
    subtitle: 'Pilih Zon JAKIM, sasaran Khatam, Qari & tema',
    keywords: 'tetapan pantas setup wizard zon jakim qari tema',
    action: { type: 'setup-wizard' },
  },
  // Alatan Ibadah
  { id: 'ib-prayer', category: 'Ibadah', title: 'Waktu Solat JAKIM', subtitle: 'Jadual solat rasmi e-Solat mengikut zon', keywords: 'waktu solat subuh zohor asar maghrib isyak jakim azan', action: { type: 'ibadah', view: 'prayer' } },
  { id: 'ib-qibla', category: 'Ibadah', title: 'Kompas Kiblat', subtitle: 'Arah Kaabah tepat di Malaysia', keywords: 'kiblat qibla kompas arah kaabah istiwa azam', action: { type: 'ibadah', view: 'qibla' } },
  { id: 'ib-tasbih', category: 'Ibadah', title: 'Tasbih & Zikir Digital', subtitle: 'Subhanallah, Alhamdulillah, Allahuakbar', keywords: 'tasbih zikir dhikr kiraan 33', action: { type: 'ibadah', view: 'tasbih' } },
  { id: 'ib-tahlil', category: 'Ibadah', title: 'Tahlil Arwah & Doa Selamat', subtitle: '13 langkah lengkap + senarai nama arwah', keywords: 'tahlil arwah yasin doa selamat kenduri', action: { type: 'ibadah', view: 'tahlil' } },
  { id: 'ib-amalan', category: 'Ibadah', title: 'Amalan & Doa Malaysia', subtitle: "Doa Qunut, Al-Ma'thurat, harian & selawat", keywords: 'amalan doa mathurat qunut selawat harian malaysia', action: { type: 'ibadah', view: 'amalan' } },
  { id: 'ib-musafir', category: 'Ibadah', title: 'Panduan Solat Musafir (Jamak & Qasar)', subtitle: 'Rujukan 2 marhalah (81 km) & lafaz niat', keywords: 'musafir jamak qasar perjalanan balik kampung 81 km', action: { type: 'ibadah', view: 'musafir' } },
  { id: 'ib-qadha', category: 'Ibadah', title: 'Qadha Puasa & Fidyah', subtitle: 'Kira ganti puasa & kadar fidyah negeri', keywords: 'qadha qada puasa fidyah ramadan ganti', action: { type: 'ibadah', view: 'qadha' } },
  { id: 'ib-wakaf', category: 'Ibadah', title: 'Wakaf Al-Quran & Infaq', subtitle: 'Rujukan saluran rasmi YWM/MAIN & rekod niat wakaf', keywords: 'wakaf infaq sedekah derma', action: { type: 'ibadah', view: 'wakaf' } },
  { id: 'ib-hadith', category: 'Ibadah', title: 'Portal myHadith JAKIM', subtitle: 'Carian hadis sahih & ilmu hadis', keywords: 'hadith hadis myhadith jakim sahih bukhari muslim', action: { type: 'ibadah', view: 'hadith' } },
  { id: 'ib-khutbah', category: 'Ibadah', title: 'Khutbah Jumaat JAKIM', subtitle: 'Teks khutbah minggu ini', keywords: 'khutbah jumaat masjid surau jakim mimbar', action: { type: 'ibadah', view: 'khutbah' } },
  { id: 'ib-kalendar', category: 'Ibadah', title: 'Kalendar Hijri & Tarikh Penting', subtitle: 'Ramadan, Syawal, Hari Arafah & Puasa Sunat', keywords: 'kalendar hijri tarikh islam puasa sunat isnin khamis', action: { type: 'ibadah', view: 'kalendar' } },
  { id: 'ib-tracker', category: 'Ibadah', title: 'Rekod Solat 5 Waktu & Senarai Semak', subtitle: 'Jejak konsistensi ibadah harian', keywords: 'rekod solat tracker checklist amalan harian', action: { type: 'ibadah', view: 'tracker' } },
  // Mod Ustaz AI
  { id: 'ai-chat', category: 'Ustaz AI', title: "Tanya Ustaz AI (Mazhab Syafi'i)", subtitle: 'Rujukan umum ASWJ — bukan fatwa rasmi', keywords: 'ustaz ai soal fiqh hukum syafie tanya', action: { type: 'ustaz', mode: 'chat' } },
  { id: 'ai-voice', category: 'Ustaz AI', title: 'Sembang Suara Langsung Ustaz AI', subtitle: 'Perbualan suara dwibicara masa nyata', keywords: 'suara voice live sembang ustaz', action: { type: 'ustaz', mode: 'voice' } },
  { id: 'ai-search', category: 'Ustaz AI', title: 'Carian Pintar Semantik Islam', subtitle: 'Cari ayat, hadis & doa mengikut situasi hidup', keywords: 'carian pintar semantik situasi sedih rezeki', action: { type: 'ustaz', mode: 'smart-search' } },
  { id: 'ai-journal', category: 'Ustaz AI', title: 'Jurnal Tadabbur & Refleksi', subtitle: 'Catat hikmah bacaan harian anda', keywords: 'jurnal tadabbur refleksi nota', action: { type: 'ustaz', mode: 'journal' } },
  // Buku Iqra 1-6
  ...[1, 2, 3, 4, 5, 6].map((book) => ({
    id: `iqra-${book}`,
    category: 'Iqra' as const,
    title: `Buku Iqra ${book}`,
    subtitle: `Latihan membaca rasmi kaedah CBSA (Jilid ${book})`,
    keywords: `iqra ${book} buku belajar mengaji huruf tajwid anak`,
    action: { type: 'iqra' as const, book },
  })),
]

const MALAYSIAN_SURAH_ALIASES: Record<number, string> = {
  1: 'fatihah al-fatihah al fatihah pembukaan ummul kitab',
  2: 'baqarah al-baqarah kursi ayatul kursi',
  18: 'kahfi al-kahfi al kahfi jumaat gua',
  36: 'yasin yaasin yaseen jantung al-quran tahlil',
  55: 'rahman ar-rahman',
  56: 'waqiah al-waqiah rezeki',
  67: 'mulk al-mulk tabarak sebelum tidur',
  112: 'ikhlas al-ikhlas 3 qul',
  113: 'falaq al-falaq 3 qul',
  114: 'nas an-nas 3 qul',
}

const SURAH_COMMAND_ITEMS: readonly CommandPaletteItem[] = SURAH_LIST.map((s) => ({
  id: `surah-${s.id}`,
  category: 'Surah',
  title: `${s.id}. ${s.nameMs}`,
  subtitle: `${s.nameEn} · ${s.versesCount} ayat · Juzuk ${s.juz[0]}`,
  arabic: s.name,
  keywords: `${s.id} ${s.nameMs} ${s.nameEn} ${s.name} ${MALAYSIAN_SURAH_ALIASES[s.id] || ''} juzuk juz ${s.juz.join(' ')}`.toLowerCase(),
  action: { type: 'surah', surahId: s.id, ayahNumber: 1 },
}))

export function searchGlobalCommandPalette(
  rawQuery: string,
  limit = 12
): CommandPaletteItem[] {
  const q = rawQuery.trim().toLowerCase()
  const allItems = [...STATIC_COMMAND_ITEMS, ...SURAH_COMMAND_ITEMS]

  if (!q) {
    const quickIds = [
      'khatam-solat',
      'offline-packs',
      'halaqah-30',
      'surah-18',
      'surah-36',
      'surah-67',
      'ib-prayer',
      'ib-tahlil',
      'ai-chat',
    ]
    return quickIds
      .map((id) => allItems.find((item) => item.id === id))
      .filter((item): item is CommandPaletteItem => Boolean(item))
      .slice(0, limit)
  }

  // Sokongan lompat terus "surah:ayat" contoh "2:255" atau "18:10"
  const directJumpMatch = q.match(/^(\d{1,3})\s*[:.]\s*(\d{1,3})$/)
  if (directJumpMatch) {
    const surahId = parseInt(directJumpMatch[1], 10)
    const ayahNumber = parseInt(directJumpMatch[2], 10)
    const surah = SURAH_LIST.find((s) => s.id === surahId)
    if (surah && ayahNumber >= 1 && ayahNumber <= surah.versesCount) {
      return [
        {
          id: `jump-${surahId}-${ayahNumber}`,
          category: 'Surah',
          title: `Lompat ke ${surah.nameMs} (${surahId}:${ayahNumber})`,
          subtitle: `Terus buka ayat ${ayahNumber} daripada ${surah.versesCount} ayat`,
          arabic: surah.name,
          keywords: q,
          action: { type: 'surah', surahId, ayahNumber },
        },
      ]
    }
  }

  const tokens = q.split(/\s+/).filter(Boolean)
  const scored = allItems
    .map((item) => {
      const hay = `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase()
      let score = 0
      for (const token of tokens) {
        if (!hay.includes(token)) return null
        if (item.title.toLowerCase().startsWith(token)) score += 30
        else if (item.title.toLowerCase().includes(token)) score += 18
        else score += 8
      }
      if (item.title.toLowerCase().includes(q)) score += 25
      return { item, score }
    })
    .filter((entry): entry is { item: CommandPaletteItem; score: number } => entry !== null)
    .sort((a, b) => b.score - a.score)

  return scored.slice(0, limit).map((s) => s.item)
}

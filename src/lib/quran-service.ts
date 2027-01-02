import { logger } from '@/lib/logger'
// ─── QuranPulse Quran Data Service ───────────────────────
// Offline-first 114-surah Rasm Uthmani + Malay translation service:
// Checks bundled local corpus & IndexedDB FIRST (100% offline from first launch),
// then falls back to api.alquran.cloud when requesting alternate editions or online tafsir.
// Zero Rumi transliteration (KDN Akta 326 & Muzakarah MKI).

import { SURAH_LIST } from './quran/data'
import {
  getOfflineSurah,
  getOfflineAyahByNumber,
  getOfflineJuz,
  getOfflinePage,
  getOfflinePageList,
  searchOfflineQuran,
  stripLeadingBismillah,
} from './quran/offline-store'
import {
  SYAFII_SAJDAH_AYAHS,
  SUJUD_SYUKUR_AYAHS,
  getAyahSajdahStatus,
  QF_ATTRIBUTION_TEXT,
  QF_NO_AI_TRAINING_NOTE,
  QF_CONTENT_API_BASE,
  QURAN_COM_LEGACY_DEPRECATION_DATE,
  RECOMMENDED_MS_TRANSLATION_ID,
  INDONESIAN_SECONDARY_TRANSLATION_IDS,
  HTML_BUG_TRANSLATION_IDS,
  isTafsirAllowed,
  dedupJuzs,
  normalizeReciterAudioUrl,
  sanitizeTimingSegments,
  type AyahSajdahInfo,
} from './malaysia-compliance'

export interface Surah {
  number: number
  name: string
  englishName: string
  malayName: string
  numberOfAyahs: number
  revelationType: 'Meccan' | 'Medinan'
  juz: number[]
}

export interface Ayah {
  number: number
  numberInSurah: number
  text: string
  translationMs: string
  translationEn: string
  audioUrl: string
  sajda: boolean
}

export interface JuzInfo {
  number: number
  startSurah: number
  startAyah: number
  endSurah: number
  endAyah: number
}

export interface HizbInfo {
  number: number
  startSurah: number
  startAyah: number
}

export interface ManzilInfo {
  number: number
  startSurah: number
  startAyah: number
}

export interface RukuInfo {
  number: number
  startSurah: number
  startAyah: number
}

export interface PageInfo {
  number: number
  startSurah: number
  startAyah: number
}

export interface SajdaAyah {
  surah: number
  ayah: number
  type: 'recommended' | 'obligatory'
}

export interface TajwidRule {
  name: string
  nameMs: string
  description: string
  descriptionMs: string
  examples: {
    ayah: string
    surah: number
    ayahNumber: number
  }[]
}

export interface TafsirEntry {
  surah: number
  ayah: number
  textAr: string | null
  textMs: string | null
  language: 'ar' | 'ms' | 'none'
  source: string
  isFallback: boolean
}

export interface Reciter {
  id: string
  name: string
  nameAr: string
}

const SURAH_DATA: Surah[] = SURAH_LIST.map((s) => ({
  number: s.id,
  name: s.name,
  englishName: s.nameEn,
  malayName: s.nameMs,
  numberOfAyahs: s.versesCount,
  revelationType: s.revelationType,
  juz: s.juz,
}))

const JUZ_DATA: JuzInfo[] = [
  { number: 1, startSurah: 1, startAyah: 1, endSurah: 2, endAyah: 141 },
  { number: 2, startSurah: 2, startAyah: 142, endSurah: 2, endAyah: 252 },
  { number: 3, startSurah: 2, startAyah: 253, endSurah: 3, endAyah: 92 },
  { number: 4, startSurah: 3, startAyah: 93, endSurah: 4, endAyah: 23 },
  { number: 5, startSurah: 4, startAyah: 24, endSurah: 4, endAyah: 147 },
  { number: 6, startSurah: 4, startAyah: 148, endSurah: 5, endAyah: 81 },
  { number: 7, startSurah: 5, startAyah: 82, endSurah: 6, endAyah: 110 },
  { number: 8, startSurah: 6, startAyah: 111, endSurah: 7, endAyah: 87 },
  { number: 9, startSurah: 7, startAyah: 88, endSurah: 8, endAyah: 40 },
  { number: 10, startSurah: 8, startAyah: 41, endSurah: 9, endAyah: 92 },
  { number: 11, startSurah: 9, startAyah: 93, endSurah: 11, endAyah: 5 },
  { number: 12, startSurah: 11, startAyah: 6, endSurah: 12, endAyah: 52 },
  { number: 13, startSurah: 12, startAyah: 53, endSurah: 14, endAyah: 52 },
  { number: 14, startSurah: 15, startAyah: 1, endSurah: 16, endAyah: 128 },
  { number: 15, startSurah: 17, startAyah: 1, endSurah: 18, endAyah: 74 },
  { number: 16, startSurah: 18, startAyah: 75, endSurah: 20, endAyah: 135 },
  { number: 17, startSurah: 21, startAyah: 1, endSurah: 22, endAyah: 78 },
  { number: 18, startSurah: 23, startAyah: 1, endSurah: 25, endAyah: 20 },
  { number: 19, startSurah: 25, startAyah: 21, endSurah: 27, endAyah: 55 },
  { number: 20, startSurah: 27, startAyah: 56, endSurah: 29, endAyah: 45 },
  { number: 21, startSurah: 29, startAyah: 46, endSurah: 33, endAyah: 30 },
  { number: 22, startSurah: 33, startAyah: 31, endSurah: 36, endAyah: 27 },
  { number: 23, startSurah: 36, startAyah: 28, endSurah: 39, endAyah: 31 },
  { number: 24, startSurah: 39, startAyah: 32, endSurah: 41, endAyah: 46 },
  { number: 25, startSurah: 41, startAyah: 47, endSurah: 45, endAyah: 37 },
  { number: 26, startSurah: 46, startAyah: 1, endSurah: 51, endAyah: 30 },
  { number: 27, startSurah: 51, startAyah: 31, endSurah: 57, endAyah: 29 },
  { number: 28, startSurah: 58, startAyah: 1, endSurah: 66, endAyah: 12 },
  { number: 29, startSurah: 67, startAyah: 1, endSurah: 77, endAyah: 50 },
  { number: 30, startSurah: 78, startAyah: 1, endSurah: 114, endAyah: 6 },
]

const MANZIL_DATA: ManzilInfo[] = [
  { number: 1, startSurah: 1, startAyah: 1 },
  { number: 2, startSurah: 2, startAyah: 142 },
  { number: 3, startSurah: 5, startAyah: 1 },
  { number: 4, startSurah: 8, startAyah: 1 },
  { number: 5, startSurah: 17, startAyah: 1 },
  { number: 6, startSurah: 26, startAyah: 1 },
  { number: 7, startSurah: 37, startAyah: 1 },
]

const SYAFII_SAJDAH_KEY_SET = new Set<string>(SYAFII_SAJDAH_AYAHS)

/**
 * Tepat 14 ayat Sajdah (Sujud Tilawah) mengikut Mazhab Syafi'i di Malaysia.
 * Semua 14 tempat ialah Sunat Mu'akkad ('recommended'), termasuk 22:77.
 * Ayat 38:24 (Sad) TIDAK termasuk di sini kerana ia Sujud Syukur (di luar solat sahaja).
 */
const SAJDA_DATA: SajdaAyah[] = SYAFII_SAJDAH_AYAHS.map((key) => {
  const [surah, ayah] = key.split(':').map(Number)
  return { surah, ayah, type: 'recommended' as const }
})

export const SUJUD_SYUKUR_DATA: ReadonlyArray<{ surah: number; ayah: number; noteMs: string }> =
  SUJUD_SYUKUR_AYAHS.map((key) => {
    const [surah, ayah] = key.split(':').map(Number)
    return {
      surah,
      ayah,
      noteMs: getAyahSajdahStatus(key).rulingMs,
    }
  })

function getSurahAndAyahFromAbsolute(absoluteNumber: number): { surah: number; ayah: number } | null {
  if (!Number.isFinite(absoluteNumber) || absoluteNumber < 1 || absoluteNumber > 6236) return null
  let remaining = Math.floor(absoluteNumber)
  for (let i = 0; i < SURAH_DATA.length; i++) {
    const count = SURAH_DATA[i].numberOfAyahs
    if (remaining <= count) {
      return { surah: SURAH_DATA[i].number, ayah: remaining }
    }
    remaining -= count
  }
  return null
}

function isSyafiiSajdaByAbsolute(absoluteNumber: number): boolean {
  const ref = getSurahAndAyahFromAbsolute(absoluteNumber)
  if (!ref) return false
  return SYAFII_SAJDAH_KEY_SET.has(`${ref.surah}:${ref.ayah}`)
}

export function getSajdaStatusForAyah(surah: number, ayah: number): AyahSajdahInfo {
  return getAyahSajdahStatus(`${surah}:${ayah}`)
}

export function getQuranFoundationAttribution() {
  return {
    attributionText: QF_ATTRIBUTION_TEXT,
    noAiTrainingNote: QF_NO_AI_TRAINING_NOTE,
    contentApiBase: QF_CONTENT_API_BASE,
    legacyDeprecationDate: QURAN_COM_LEGACY_DEPRECATION_DATE,
  } as const
}

export function getRecommendedTranslationMeta() {
  return {
    malayDefaultId: RECOMMENDED_MS_TRANSLATION_ID,
    malayDefaultAuthor: 'Abdullah Muhammad Basmeih',
    indonesianSecondaryIds: INDONESIAN_SECONDARY_TRANSLATION_IDS,
    htmlBugTranslationIds: HTML_BUG_TRANSLATION_IDS,
  } as const
}

export {
  isTafsirAllowed as isTafsirIdAllowed,
  dedupJuzs as dedupQuranJuzs,
  normalizeReciterAudioUrl as sanitizeAudioUrl,
  sanitizeTimingSegments as sanitizeAudioSegments,
}

const RECITER_DATA: Reciter[] = [
  { id: 'ar.alafasy', name: 'Mishary Alafasy', nameAr: 'مشاري العفاسي' },
  { id: 'ar.abdurrahmaansudais', name: 'Abdurrahman As-Sudais', nameAr: 'عبدالرحمن السديس' },
  { id: 'ar.hudhaify', name: 'Ali Al-Hudhaify', nameAr: 'علي الحذيفي' },
  { id: 'ar.minshawi', name: 'Mohamed Siddiq Al-Minshawi', nameAr: 'محمد صديق المنشاوي' },
  { id: 'ar.husary', name: 'Mahmoud Khalil Al-Husary', nameAr: 'محمود خليل الحصري' },
  { id: 'ar.ahmedajamy', name: 'Ahmed Al-Ajamy', nameAr: 'أحمد العجمي' },
  { id: 'ar.mahermuaiqly', name: 'Maher Al Muaiqly', nameAr: 'ماهر المعيقلي' },
  { id: 'ar.muhammadayyoub', name: 'Muhammad Ayyoub', nameAr: 'محمد أيوب' },
  { id: 'ar.muhammadjibreel', name: 'Muhammad Jibreel', nameAr: 'محمد جبريل' },
  { id: 'ar.shaatree', name: 'Abu Bakr Ash-Shaatree', nameAr: 'أبو بكر الشاطري' },
]

export const ALLOWED_EDITIONS = new Set<string>([
  'quran-uthmani',
  'quran-simple',
  'ms.basmeih',
  'en.sahih',
  'ar.muyassar',
  'ar.abdurrahmaansudais',
  ...RECITER_DATA.map((reciter) => reciter.id),
])

const TAJWID_DATA: TajwidRule[] = [
  {
    name: 'Nun Sakinah & Tanwin',
    nameMs: 'Nun Mati & Tanwin',
    description: 'Rules for pronouncing nun sakinah (نْ) and tanwin (ًٌٍ) when followed by different letters, including Izhar, Idgham, Iqlab, and Ikhfa.',
    descriptionMs: 'Hukum sebutan nun mati (نْ) dan tanwin (ًٌٍ) apabila bertemu dengan huruf-huruf tertentu, termasuk Izhar, Idgham, Iqlab, dan Ikhfa.',
    examples: [
      { ayah: 'يُؤْمِنُونَ بِمَا', surah: 2, ayahNumber: 4 },
      { ayah: 'مِنْ وَلِيٍّ وَلَا نَصِيرٍ', surah: 2, ayahNumber: 107 },
      { ayah: 'مِنْ بَعْدِ', surah: 2, ayahNumber: 37 },
    ],
  },
  {
    name: 'Mim Sakinah',
    nameMs: 'Mim Mati',
    description: 'Rules for pronouncing mim sakinah (مْ) when followed by different letters, including Idgham Mimi, Ikhfa Syafawi, and Izhar Syafawi.',
    descriptionMs: 'Hukum sebutan mim mati (مْ) apabila bertemu dengan huruf-huruf tertentu, termasuk Idgham Mimi, Ikhfa Syafawi, dan Izhar Syafawi.',
    examples: [
      { ayah: 'هُمْ فِيهَا', surah: 2, ayahNumber: 25 },
      { ayah: 'مَا لَكُمْ لَا', surah: 2, ayahNumber: 134 },
      { ayah: 'عَلَيْهِمْ وَلَا', surah: 1, ayahNumber: 7 },
    ],
  },
  {
    name: 'Qalqalah',
    nameMs: 'Qalqalah',
    description: 'The bouncing/echoing sound produced when any of the five qalqalah letters (ق ط ب ج د) have a sukoon. There are Qalqalah Kubra (at the end of ayah) and Qalqalah Sughra (in the middle).',
    descriptionMs: 'Bunyi pantulan yang dihasilkan apabila salah satu daripada lima huruf qalqalah (ق ط ب ج د) berbaris sukun. Terdapat Qalqalah Kubra (di akhir ayat) dan Qalqalah Sughra (di tengah ayat).',
    examples: [
      { ayah: 'وَقَبَ', surah: 113, ayahNumber: 3 },
      { ayah: 'لَمْ يَلِدْ وَلَمْ يُولَدْ', surah: 112, ayahNumber: 3 },
      { ayah: 'أَحَدٌ', surah: 112, ayahNumber: 1 },
    ],
  },
  {
    name: 'Madd',
    nameMs: 'Madd (Panjang Bacaan)',
    description: 'Rules for elongating vowel sounds. Includes Madd Tabii (2 harakat), Madd Wajib Muttasil, Madd Jaiz Munfasil, Madd Lazim, Madd Arid Lil-Sukun, and Madd Lin.',
    descriptionMs: 'Hukum memanjangkan sebutan huruf mad. Termasuk Madd Tabii (2 harakat), Madd Wajib Muttasil, Madd Jaiz Munfasil, Madd Lazim, Madd Arid Lil-Sukun, dan Madd Lin.',
    examples: [
      { ayah: 'الرَّحْمَـٰنِ', surah: 1, ayahNumber: 3 },
      { ayah: 'ٱلضَّآلِّينَ', surah: 1, ayahNumber: 7 },
      { ayah: 'سَمِيعٌ عَلِيمٌ', surah: 2, ayahNumber: 244 },
    ],
  },
  {
    name: 'Idgham',
    nameMs: 'Idgham (Masukkan/Gabung)',
    description: 'The merging of one letter into another when certain letters meet. Includes Idgham Bighunnah, Idgham Bilaghunnah, Idgham Mutajanisayn, and Idgham Mutaqaribayn.',
    descriptionMs: 'Penggabungan satu huruf ke dalam huruf lain apabila huruf-huruf tertentu bertemu. Termasuk Idgham Bighunnah, Idgham Bilaghunnah, Idgham Mutajanisayn, dan Idgham Mutaqaribayn.',
    examples: [
      { ayah: 'مَن يَعْمَلْ', surah: 2, ayahNumber: 62 },
      { ayah: 'وَقَالُوا۟ رَبَّنَآ', surah: 2, ayahNumber: 285 },
      { ayah: 'قُل رَّبِّى', surah: 17, ayahNumber: 80 },
    ],
  },
  {
    name: 'Ikhfa',
    nameMs: 'Ikhfa (Sembunyi)',
    description: 'Pronouncing a letter between Izhar and Idgham with a ghunnah (nasalization). Applied when nun sakinah or tanwin meets any of the 15 letters of Ikhfa.',
    descriptionMs: 'Menyebut huruf di antara Izhar dan Idgham dengan dengung (ghunnah). Digunakan apabila nun mati atau tanwin bertemu mana-mana 15 huruf Ikhfa.',
    examples: [
      { ayah: 'أَنتُمُ', surah: 2, ayahNumber: 24 },
      { ayah: 'مِن ثَمَرَاتٍ', surah: 2, ayahNumber: 25 },
      { ayah: 'يُنزِلُ', surah: 2, ayahNumber: 22 },
    ],
  },
  {
    name: 'Waqaf & Ibtida',
    nameMs: 'Waqaf & Ibtida (Berhenti & Mula)',
    description: 'Rules for proper stopping (Waqaf) and starting (Ibtida) during Quran recitation. Includes Waqaf Tam, Waqaf Hasan, Waqaf Qabil, and signs like Qif, La, and Sad/Lam-Ain.',
    descriptionMs: 'Hukum berhenti (Waqaf) dan memulakan (Ibtida) semasa membaca Al-Quran. Termasuk Waqaf Tam, Waqaf Hasan, Waqaf Qabil, dan tanda-tanda seperti Qif, La, dan Sad/Lam-Ain.',
    examples: [
      { ayah: 'ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ ۝', surah: 1, ayahNumber: 3 },
      { ayah: 'مَـٰلِكِ يَوْمِ ٱلدِّينِ ۝', surah: 1, ayahNumber: 4 },
      { ayah: 'إِيَّاكَ نَعْبُدُ ۝ وَإِيَّاكَ نَسْتَعِينُ', surah: 1, ayahNumber: 5 },
    ],
  },
  {
    name: 'Tafkhim & Tarqiq',
    nameMs: 'Tafkhim & Tarqiq (Tebal & Nipis)',
    description: 'Rules for pronouncing letters with emphasis/heaviness (Tafkhim) or lightness (Tarqiq). The 7 letters of Istila (خص ضغط قظ) are always Mufakhkam. Ra and Lam can be either.',
    descriptionMs: 'Hukum menyebut huruf dengan penekanan/berat (Tafkhim) atau ringan (Tarqiq). 7 huruf Istila (خص ضغط قظ) sentiasa Mufakhkam. Ra dan Lam boleh menjadi kedua-duanya.',
    examples: [
      { ayah: 'ٱلصِّرَٰطَ', surah: 1, ayahNumber: 6 },
      { ayah: 'قُلْ هُوَ ٱللَّهُ', surah: 112, ayahNumber: 1 },
      { ayah: 'غَفُورٌ رَّحِيمٌ', surah: 2, ayahNumber: 173 },
    ],
  },
  {
    name: 'Izhar',
    nameMs: 'Izhar (Nyata/Jelas)',
    description: 'Pronouncing each letter clearly from its point of articulation without ghunnah. Applied when nun sakinah or tanwin meets any of the 6 throat letters (ء ه ع ح غ خ).',
    descriptionMs: 'Menyebut setiap huruf dengan jelas dari titik sebutannya tanpa dengung. Digunakan apabila nun mati atau tanwin bertemu mana-mana 6 huruf halqa (ء ه ع ح غ خ).',
    examples: [
      { ayah: 'مِنْ آيَاتِنَا', surah: 2, ayahNumber: 73 },
      { ayah: 'يَعْلَمُونَ', surah: 2, ayahNumber: 11 },
      { ayah: 'مِنْ خَلْفِهِمْ', surah: 2, ayahNumber: 33 },
    ],
  },
  {
    name: 'Iqlab',
    nameMs: 'Iqlab (Tukar)',
    description: 'Changing nun sakinah or tanwin into a hidden mim when followed by the letter Ba (ب). The lips should be shaped for mim but the sound blends with ba.',
    descriptionMs: 'Menukarkan nun mati atau tanwin menjadi mim yang tersembunyi apabila bertemu dengan huruf Ba (ب). Bibir hendaklah berbentuk untuk mim tetapi bunyi bercampur dengan ba.',
    examples: [
      { ayah: 'يُنۢبِتُ', surah: 2, ayahNumber: 265 },
      { ayah: 'مِنۢ بَعْدِ', surah: 2, ayahNumber: 37 },
      { ayah: 'أَنۢبِئْهُم', surah: 2, ayahNumber: 33 },
    ],
  },
]

interface CacheEntry<T> {
  data: T
  expiry: number
}

const MAX_CACHE_ENTRIES = 500
const cache = new Map<string, CacheEntry<unknown>>()

function getCached<T>(key: string): T | null {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiry) {
    cache.delete(key)
    return null
  }
  // Refresh insertion order for true LRU eviction
  cache.delete(key)
  cache.set(key, entry)
  return entry.data as T
}

function setCache<T>(key: string, data: T, ttlMs: number): void {
  if (cache.has(key)) {
    cache.delete(key)
  } else if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value
    if (oldestKey !== undefined) {
      cache.delete(oldestKey)
    }
  }
  cache.set(key, { data, expiry: Date.now() + ttlMs })
}

function getAbsoluteAyahNumber(surahNumber: number, ayahInSurah: number): number {
  let total = 0
  for (let i = 0; i < surahNumber - 1 && i < SURAH_DATA.length; i++) {
    total += SURAH_DATA[i].numberOfAyahs
  }
  return total + ayahInSurah
}

interface AlQuranMetaRef {
  surah: number
  ayah: number
}

class QuranService {
  private readonly API_BASE = 'https://api.alquran.cloud/v1'
  private readonly CACHE_TTL = 3600000 // 1 hour

  clearCache(): void {
    cache.clear()
  }

  private async fetchWithTimeout(url: string, timeoutMs = 10000): Promise<Response> {
    return fetch(url, { signal: AbortSignal.timeout(timeoutMs) })
  }

  private async fetchMeta(): Promise<{ pages: PageInfo[]; hizbs: HizbInfo[] } | null> {
    const cacheKey = 'alquran-meta'
    const cached = getCached<{ pages: PageInfo[]; hizbs: HizbInfo[] }>(cacheKey)
    if (cached) return cached

    try {
      const response = await this.fetchWithTimeout(`${this.API_BASE}/meta`, 10000)
      if (!response.ok) throw new Error(`Meta API error: ${response.status}`)
      const data = await response.json()
      if (data?.code !== 200 || !data?.data) return null

      const rawPages: AlQuranMetaRef[] = Array.isArray(data.data?.pages?.references)
        ? data.data.pages.references
        : Array.isArray(data.data?.pages)
          ? data.data.pages
          : []

      const pages: PageInfo[] = rawPages.map((p, idx) => ({
        number: idx + 1,
        startSurah: p.surah,
        startAyah: p.ayah,
      }))

      const rawQuarters: AlQuranMetaRef[] = Array.isArray(data.data?.hizbQuarters?.references)
        ? data.data.hizbQuarters.references
        : Array.isArray(data.data?.hizbQuarters)
          ? data.data.hizbQuarters
          : []

      // Every 4th quarter (0, 4, 8, ..., 236) marks the exact start of Hizb 1..60 (Surah 1 -> 114)
      const hizbs: HizbInfo[] = []
      for (let i = 0; i < rawQuarters.length && hizbs.length < 60; i += 4) {
        const ref = rawQuarters[i]
        if (ref && typeof ref.surah === 'number' && typeof ref.ayah === 'number') {
          hizbs.push({
            number: hizbs.length + 1,
            startSurah: ref.surah,
            startAyah: ref.ayah,
          })
        }
      }

      if (pages.length > 0 || hizbs.length > 0) {
        const result = { pages, hizbs }
        setCache(cacheKey, result, this.CACHE_TTL * 24)
        return result
      }
    } catch (error) {
      logger.error(error instanceof Error ? error.message : String(error))
    }

    return null
  }

  async getSurahList(): Promise<Surah[]> {
    // Complete local 114-surah metadata is 100% accurate offline from first launch
    return SURAH_DATA
  }

  async getSurah(
    surahNumber: number,
    edition?: string
  ): Promise<{ surah: Surah; ayahs: Ayah[]; isFallback: boolean }> {
    if (surahNumber < 1 || surahNumber > 114) {
      throw new Error('Surah number must be between 1 and 114')
    }

    const ed = edition && ALLOWED_EDITIONS.has(edition) ? edition : 'quran-uthmani'
    const cacheKey = `surah-${surahNumber}-${ed}`
    const cached = getCached<{ surah: Surah; ayahs: Ayah[]; isFallback: boolean }>(cacheKey)
    if (cached) return cached

    // Offline-first: read bundled 114-surah Rasm Uthmani + Malay corpus & IndexedDB BEFORE network
    if (ed === 'quran-uthmani') {
      const offline = await getOfflineSurah(surahNumber)
      if (offline && offline.ayahs.length > 0) {
        const ayahs: Ayah[] = offline.ayahs.map((a) => ({
          number: a.number,
          numberInSurah: a.numberInSurah,
          text: a.text,
          translationMs: a.translationMs,
          translationEn: a.translationEn,
          audioUrl: a.audioUrl,
          sajda: SYAFII_SAJDAH_KEY_SET.has(`${surahNumber}:${a.numberInSurah}`),
        }))
        const result = { surah: offline.surah, ayahs, isFallback: false }
        setCache(cacheKey, result, this.CACHE_TTL)
        return result
      }
    }

    const localSurah = SURAH_DATA.find((s) => s.number === surahNumber)
    if (!localSurah) throw new Error(`Surah ${surahNumber} not found`)

    try {
      // Parallel fetches for Arabic + Malay + English (only when offline corpus unavailable or custom edition requested)
      const [arRes, msRes, enRes] = await Promise.allSettled([
        this.fetchWithTimeout(`${this.API_BASE}/surah/${surahNumber}/${ed}`),
        this.fetchWithTimeout(`${this.API_BASE}/surah/${surahNumber}/ms.basmeih`),
        this.fetchWithTimeout(`${this.API_BASE}/surah/${surahNumber}/en.sahih`),
      ])

      if (arRes.status !== 'fulfilled' || !arRes.value.ok) {
        throw new Error('Arabic surah fetch failed')
      }
      const arData = await arRes.value.json()

      let msAyahs: { number: number; numberInSurah: number; text: string }[] = []
      if (msRes.status === 'fulfilled' && msRes.value.ok) {
        const msData = await msRes.value.json().catch(() => null)
        if (msData?.code === 200 && msData?.data?.ayahs) msAyahs = msData.data.ayahs
      }

      let enAyahs: { number: number; numberInSurah: number; text: string }[] = []
      if (enRes.status === 'fulfilled' && enRes.value.ok) {
        const enData = await enRes.value.json().catch(() => null)
        if (enData?.code === 200 && enData?.data?.ayahs) enAyahs = enData.data.ayahs
      }

      if (arData?.code === 200 && Array.isArray(arData.data?.ayahs) && arData.data.ayahs.length > 0) {
        const surah: Surah = {
          number: arData.data.number,
          name: arData.data.name,
          englishName: arData.data.englishName,
          malayName: localSurah.malayName,
          numberOfAyahs: arData.data.numberOfAyahs,
          revelationType: arData.data.revelationType === 'Meccan' ? 'Meccan' : 'Medinan',
          juz: localSurah.juz,
        }

        const ayahs: Ayah[] = arData.data.ayahs.map((a: { number: number; numberInSurah: number; text: string; sajda: boolean | { id: number; recommended: boolean; obligatory: boolean } }) => {
          const msTranslation = msAyahs.find((m) => m.numberInSurah === a.numberInSurah)
          const enTranslation = enAyahs.find((e) => e.numberInSurah === a.numberInSurah)

          return {
            number: a.number,
            numberInSurah: a.numberInSurah,
            text: stripLeadingBismillah(a.text, surahNumber, a.numberInSurah),
            translationMs: msTranslation?.text || '',
            translationEn: enTranslation?.text || '',
            audioUrl: `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${a.number}.mp3`,
            sajda: SYAFII_SAJDAH_KEY_SET.has(`${surahNumber}:${a.numberInSurah}`),
          }
        })

        const result = { surah, ayahs, isFallback: false }
        setCache(cacheKey, result, this.CACHE_TTL)
        return result
      }
    } catch (error) {
      logger.error(error instanceof Error ? error.message : String(error))
    }

    // Never cache empty failure responses
    return { surah: localSurah, ayahs: [], isFallback: true }
  }

  async getAyah(surahNumber: number, ayahNumber: number): Promise<Ayah> {
    const absoluteNumber = getAbsoluteAyahNumber(surahNumber, ayahNumber)
    return this.getAyahByNumber(absoluteNumber)
  }

  async getAyahByNumber(number: number): Promise<Ayah> {
    if (number < 1 || number > 6236) {
      throw new Error('Ayah number must be between 1 and 6236')
    }

    const cacheKey = `ayah-${number}`
    const cached = getCached<Ayah>(cacheKey)
    if (cached) return cached

    // Offline-first: check bundled Rasm Uthmani + Malay corpus first
    const offline = await getOfflineAyahByNumber(number)
    if (offline) {
      const ayah: Ayah = {
        number: offline.number,
        numberInSurah: offline.numberInSurah,
        text: offline.text,
        translationMs: offline.translationMs,
        translationEn: offline.translationEn,
        audioUrl: offline.audioUrl,
        sajda: isSyafiiSajdaByAbsolute(offline.number),
      }
      setCache(cacheKey, ayah, this.CACHE_TTL)
      return ayah
    }

    const [arResponse, msResponse, enResponse] = await Promise.allSettled([
      this.fetchWithTimeout(`${this.API_BASE}/ayah/${number}/quran-uthmani`),
      this.fetchWithTimeout(`${this.API_BASE}/ayah/${number}/ms.basmeih`),
      this.fetchWithTimeout(`${this.API_BASE}/ayah/${number}/en.sahih`),
    ])

    let arabicText = ''
    let numberInSurah = 0
    let sajda = false

    if (arResponse.status === 'fulfilled' && arResponse.value.ok) {
      const data = await arResponse.value.json().catch(() => null)
      if (data?.code === 200 && data?.data) {
        numberInSurah = data.data.numberInSurah || 0
        const surahNum = data.data.surah?.number ?? 0
        arabicText = stripLeadingBismillah(data.data.text || '', surahNum, numberInSurah)
        sajda = isSyafiiSajdaByAbsolute(number)
      }
    }

    let translationMs = ''
    if (msResponse.status === 'fulfilled' && msResponse.value.ok) {
      const data = await msResponse.value.json().catch(() => null)
      if (data?.code === 200 && data?.data) translationMs = data.data.text || ''
    }

    let translationEn = ''
    if (enResponse.status === 'fulfilled' && enResponse.value.ok) {
      const data = await enResponse.value.json().catch(() => null)
      if (data?.code === 200 && data?.data) translationEn = data.data.text || ''
    }

    if (!arabicText && !translationMs && !translationEn) {
      throw new Error(`Failed to fetch ayah ${number}`)
    }

    const ayah: Ayah = {
      number,
      numberInSurah,
      text: arabicText,
      translationMs,
      translationEn,
      audioUrl: `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${number}.mp3`,
      sajda,
    }

    if (arabicText) {
      setCache(cacheKey, ayah, this.CACHE_TTL)
    }
    return ayah
  }

  async searchQuran(query: string, language: 'ar' | 'ms' | 'en' = 'ar'): Promise<Ayah[]> {
    if (!query || query.trim().length === 0) return []

    const cacheKey = `search-${language}-${query}`
    const cached = getCached<Ayah[]>(cacheKey)
    if (cached) return cached

    // Offline-first search for Arabic & Malay across all 6,236 bundled ayahs
    if (language === 'ar' || language === 'ms') {
      const offlineMatches = await searchOfflineQuran(query, language, 50)
      if (offlineMatches.length > 0) {
        const mapped: Ayah[] = offlineMatches.map((m) => ({
          number: m.number,
          numberInSurah: m.numberInSurah,
          text: m.text,
          translationMs: m.translationMs,
          translationEn: m.translationEn,
          audioUrl: m.audioUrl,
          sajda: isSyafiiSajdaByAbsolute(m.number),
        }))
        setCache(cacheKey, mapped, this.CACHE_TTL / 2)
        return mapped
      }
    }

    const editionMap: Record<string, string> = {
      ar: 'quran-uthmani',
      ms: 'ms.basmeih',
      en: 'en.sahih',
    }

    try {
      const edition = editionMap[language] || 'quran-uthmani'
      const response = await this.fetchWithTimeout(
        `${this.API_BASE}/search/${encodeURIComponent(query)}/all/${edition}`,
        15000
      )

      if (!response.ok) throw new Error(`Search API error: ${response.status}`)
      const data = await response.json()

      if (data.code === 200 && Array.isArray(data.data?.matches)) {
        const ayahs: Ayah[] = data.data.matches.map((m: { number: number; numberInSurah: number; text: string; surah: { number: number }; sajda: boolean | { id: number; recommended: boolean; obligatory: boolean } }) => ({
          number: m.number,
          numberInSurah: m.numberInSurah,
          text: language === 'ar' ? stripLeadingBismillah(m.text, m.surah?.number ?? 0, m.numberInSurah) : '',
          translationMs: language === 'ms' ? m.text : '',
          translationEn: language === 'en' ? m.text : '',
          audioUrl: `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${m.number}.mp3`,
          sajda: isSyafiiSajdaByAbsolute(m.number),
        }))

        setCache(cacheKey, ayahs, this.CACHE_TTL / 2)
        return ayahs
      }
    } catch (error) {
      logger.error(error instanceof Error ? error.message : String(error))
    }

    return []
  }

  async getJuzList(): Promise<JuzInfo[]> {
    return JUZ_DATA
  }

  async getJuz(juzNumber: number): Promise<{ surahs: Surah[]; ayahs: Ayah[]; isFallback: boolean }> {
    if (juzNumber < 1 || juzNumber > 30) {
      throw new Error('Juz number must be between 1 and 30')
    }

    const cacheKey = `juz-${juzNumber}`
    const cached = getCached<{ surahs: Surah[]; ayahs: Ayah[]; isFallback: boolean }>(cacheKey)
    if (cached) return cached

    const juzInfo = JUZ_DATA.find((j) => j.number === juzNumber)!

    // Offline-first: read Juz directly from bundled 114-surah Rasm Uthmani + Malay corpus
    const offlineJuz = await getOfflineJuz(juzNumber, juzInfo)
    if (offlineJuz && offlineJuz.ayahs.length > 0) {
      const result = {
        surahs: offlineJuz.surahs,
        ayahs: offlineJuz.ayahs.map((a) => ({
          number: a.number,
          numberInSurah: a.numberInSurah,
          text: a.text,
          translationMs: a.translationMs,
          translationEn: a.translationEn,
          audioUrl: a.audioUrl,
          sajda: isSyafiiSajdaByAbsolute(a.number),
        })),
        isFallback: false,
      }
      setCache(cacheKey, result, this.CACHE_TTL)
      return result
    }

    try {
      const response = await this.fetchWithTimeout(
        `${this.API_BASE}/juz/${juzNumber}/quran-uthmani`,
        15000
      )

      if (!response.ok) throw new Error(`Juz API error: ${response.status}`)
      const data = await response.json()

      if (data.code === 200 && Array.isArray(data.data?.ayahs) && data.data.ayahs.length > 0) {
        const surahNumbers = [...new Set(data.data.ayahs.map((a: { surah: { number: number } }) => a.surah.number))] as number[]
        const surahs = surahNumbers
          .map((n) => SURAH_DATA.find((s) => s.number === n))
          .filter((s): s is Surah => s !== undefined)

        const ayahs: Ayah[] = data.data.ayahs.map((a: { number: number; numberInSurah: number; text: string; surah: { number: number }; sajda: boolean | { id: number; recommended: boolean; obligatory: boolean } }) => ({
          number: a.number,
          numberInSurah: a.numberInSurah,
          text: stripLeadingBismillah(a.text, a.surah?.number ?? 0, a.numberInSurah),
          translationMs: '',
          translationEn: '',
          audioUrl: `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${a.number}.mp3`,
          sajda: isSyafiiSajdaByAbsolute(a.number),
        }))

        const result = { surahs, ayahs, isFallback: false }
        setCache(cacheKey, result, this.CACHE_TTL)
        return result
      }
    } catch (error) {
      logger.error(error instanceof Error ? error.message : String(error))
    }

    const surahsInRange: Surah[] = []
    for (let s = juzInfo.startSurah; s <= juzInfo.endSurah; s++) {
      const surah = SURAH_DATA.find((sr) => sr.number === s)
      if (surah) surahsInRange.push(surah)
    }

    return { surahs: surahsInRange, ayahs: [], isFallback: true }
  }

  async getHizbList(): Promise<HizbInfo[]> {
    const meta = await this.fetchMeta()
    return meta?.hizbs || []
  }

  async getManzilList(): Promise<ManzilInfo[]> {
    return MANZIL_DATA
  }

  async getPageList(): Promise<PageInfo[]> {
    const offlinePages = await getOfflinePageList()
    if (offlinePages.length === 604) return offlinePages
    const meta = await this.fetchMeta()
    return meta?.pages || []
  }

  async getPage(pageNumber: number): Promise<{ ayahs: Ayah[]; isFallback: boolean }> {
    if (pageNumber < 1 || pageNumber > 604) {
      throw new Error('Page number must be between 1 and 604')
    }

    const cacheKey = `page-${pageNumber}`
    const cached = getCached<{ ayahs: Ayah[]; isFallback: boolean }>(cacheKey)
    if (cached) return cached

    // Offline-first Mushaf page from bundled corpus
    const offlineAyahs = await getOfflinePage(pageNumber)
    if (offlineAyahs && offlineAyahs.length > 0) {
      const result = {
        ayahs: offlineAyahs.map((a) => ({
          number: a.number,
          numberInSurah: a.numberInSurah,
          text: a.text,
          translationMs: a.translationMs,
          translationEn: a.translationEn,
          audioUrl: a.audioUrl,
          sajda: isSyafiiSajdaByAbsolute(a.number),
        })),
        isFallback: false,
      }
      setCache(cacheKey, result, this.CACHE_TTL)
      return result
    }

    try {
      const response = await this.fetchWithTimeout(
        `${this.API_BASE}/page/${pageNumber}/quran-uthmani`
      )

      if (!response.ok) throw new Error(`Page API error: ${response.status}`)
      const data = await response.json()

      if (data.code === 200 && Array.isArray(data.data?.ayahs) && data.data.ayahs.length > 0) {
        const ayahs: Ayah[] = data.data.ayahs.map((a: { number: number; numberInSurah: number; text: string; surah?: { number: number }; sajda: boolean | { id: number; recommended: boolean; obligatory: boolean } }) => ({
          number: a.number,
          numberInSurah: a.numberInSurah,
          text: stripLeadingBismillah(a.text, a.surah?.number ?? 0, a.numberInSurah),
          translationMs: '',
          translationEn: '',
          audioUrl: `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${a.number}.mp3`,
          sajda: isSyafiiSajdaByAbsolute(a.number),
        }))

        const result = { ayahs, isFallback: false }
        setCache(cacheKey, result, this.CACHE_TTL)
        return result
      }
    } catch (error) {
      logger.error(error instanceof Error ? error.message : String(error))
    }

    return { ayahs: [], isFallback: true }
  }

  async getSajdaAyahs(): Promise<SajdaAyah[]> {
    return SAJDA_DATA
  }

  getTajwidRules(): TajwidRule[] {
    return TAJWID_DATA
  }

  getReciterList(): Reciter[] {
    return RECITER_DATA
  }

  getAudioUrl(surah: number, ayah: number, reciter: string = 'ar.alafasy'): string {
    const safeReciter = ALLOWED_EDITIONS.has(reciter) ? reciter : 'ar.alafasy'
    const absoluteNumber = getAbsoluteAyahNumber(surah, ayah)
    return `https://cdn.islamic.network/quran/audio/128/${safeReciter}/${absoluteNumber}.mp3`
  }

  async getTafsir(surahNumber: number, ayahNumber: number): Promise<TafsirEntry> {
    if (surahNumber < 1 || surahNumber > 114) {
      throw new Error('Surah number must be between 1 and 114')
    }

    const cacheKey = `tafsir-${surahNumber}-${ayahNumber}`
    const cached = getCached<TafsirEntry>(cacheKey)
    if (cached) return cached

    try {
      const response = await this.fetchWithTimeout(
        `${this.API_BASE}/ayah/${surahNumber}:${ayahNumber}/ar.muyassar`
      )

      if (!response.ok) throw new Error(`Tafsir API error: ${response.status}`)
      const data = await response.json()

      if (data.code === 200 && data.data?.text) {
        const entry: TafsirEntry = {
          surah: surahNumber,
          ayah: ayahNumber,
          textAr: data.data.text,
          textMs: null,
          language: 'ar',
          source: 'Tafsir Al-Muyassar (Arabic)',
          isFallback: false,
        }
        setCache(cacheKey, entry, this.CACHE_TTL * 24)
        return entry
      }
    } catch (error) {
      logger.error(error instanceof Error ? error.message : String(error))
    }

    const surah = SURAH_DATA.find((s) => s.number === surahNumber)
    return {
      surah: surahNumber,
      ayah: ayahNumber,
      textAr: null,
      textMs: `Tafsir untuk ${surah?.englishName || 'Surah'} ${surahNumber}:${ayahNumber} tidak tersedia pada masa ini. Sila rujuk kitab tafsir yang muktabar seperti Tafsir Al-Qurtubi, Ibnu Kathir, atau Tafsir Pimpinan Ar-Rahman.`,
      language: 'none',
      source: 'offline-unavailable',
      isFallback: true,
    }
  }
}

export const quranService = new QuranService()


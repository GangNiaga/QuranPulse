/**
 * Spesifikasi Pematuhan Ajaran Islam, Mazhab Syafi'i, Standard KDN Malaysia
 * & Pemetaan Data Quran.com / Quran Foundation (QF Content API v4).
 *
 * Nota integriti: Ini ialah modul konfigurasi & rujukan teknikal aplikasi —
 * bukan fatwa rasmi dan tidak menggantikan perakuan bertulis LPPPQ/KDN, JAKIM,
 * atau Pejabat Mufti Negeri.
 */

// ═══════════════════════════════════════════════════════════
// 1. Kerangka ASWJ & Penafian Wajib Malaysia
// ═══════════════════════════════════════════════════════════

export const ASWJ_FRAMEWORK = {
  akidah: ['Al-Asy\'ariyyah', 'Al-Maturidiyyah'],
  fiqh: 'Mazhab Syafi\'i',
  tasawuf: ['Imam Al-Ghazali', 'Imam Al-Junaid Al-Baghdadi'],
  reference: 'Muzakarah Khas Jawatankuasa Fatwa MKI (5 Mei 1996)',
  respectedMadhhabs: ['Hanafi', 'Maliki', 'Syafi\'i', 'Hanbali'],
  prohibitedDoctrines: [
    'Syiah',
    'Qadiani / Ahmadiah',
    'Liberalisme & Pluralisme Agama (MKI Kali Ke-74, 25–27 Julai 2006)',
    'Ajaran sesat yang difatwakan MKI atau Majlis Agama Islam Negeri',
    'Khurafat, bomoh, ramalan nasib & numerologi ayat al-Quran',
  ],
} as const

export const MALAYSIA_AI_DISCLAIMER =
  'Penjelasan ini ialah ringkasan rujukan umum berasaskan sumber muktabar Ahli Sunnah Wal Jamaah (Mazhab Syafi\'i) dan bukan fatwa rasmi. Untuk kepastian hukum bagi situasi khusus anda, sila rujuk Pejabat Mufti Negeri atau asatizah bertauliah.'

export const MALAYSIA_HIJRI_DISCLAIMER =
  'Tarikh Hijri disandarkan pada takwim rasmi e-Solat JAKIM (kriteria Imkanur Rukyah MABIMS). Permulaan Ramadan, Aidilfitri (Syawal) dan Aidiladha (Zulhijjah) sentiasa tertakluk kepada pengisytiharan rasmi Penyimpan Mohor Besar Raja-Raja Malaysia.'

export const MALAYSIA_OFFLINE_SOLAT_DISCLAIMER =
  'Anggaran kiraan tempatan (luar talian) menggunakan sudut Subuh 18°, Isyak 18° dan Asar Mazhab Syafi\'i (faktor bayang 1) — mungkin berbeza 1–2 minit daripada takwim rasmi JAKIM kerana pelarasan ihtiyati negeri.'

// ═══════════════════════════════════════════════════════════
// 2. Sujud Tilawah (14 Tempat Mazhab Syafi'i vs Sujud Syukur 38:24)
// ═══════════════════════════════════════════════════════════

/**
 * Tepat 14 ayat Sajdah (Sujud Tilawah) menurut muktamad Mazhab Syafi'i di Malaysia.
 * Berbeza daripada kiraan Hanafi / API quran.com:
 * - 22:77 (Al-Hajj) TERMASUK dalam Mazhab Syafi'i (API quran.com menanda null).
 * - 38:24 (Sad) TIDAK termasuk dalam Mazhab Syafi'i (ia Sujud Syukur).
 */
export const SYAFII_SAJDAH_AYAHS = [
  '7:206',
  '13:15',
  '16:50',
  '17:109',
  '19:58',
  '22:18',
  '22:77',
  '25:60',
  '27:26',
  '32:15',
  '41:38',
  '53:62',
  '84:21',
  '96:19',
] as const

/**
 * Ayat Sujud Syukur menurut Mazhab Syafi'i (bukan Sujud Tilawah).
 * Sunat dilakukan di luar solat sahaja; melakukannya dengan sengaja dalam solat
 * boleh membatalkan solat menurut pandangan muktamad Mazhab Syafi'i.
 */
export const SUJUD_SYUKUR_AYAHS = ['38:24'] as const

const SYAFII_SAJDAH_SET = new Set<string>(SYAFII_SAJDAH_AYAHS)
const SUJUD_SYUKUR_SET = new Set<string>(SUJUD_SYUKUR_AYAHS)

export type AyahSajdahStatus = 'sunnah_tilawah' | 'sujud_syukur' | null

export interface AyahSajdahInfo {
  verseKey: string
  status: AyahSajdahStatus
  rulingMs: string
}

export function getAyahSajdahStatus(verseKey: string): AyahSajdahInfo {
  const key = verseKey.trim()
  if (SYAFII_SAJDAH_SET.has(key)) {
    return {
      verseKey: key,
      status: 'sunnah_tilawah',
      rulingMs:
        'Sujud Tilawah (Sunat Mu\'akkad — Mazhab Syafi\'i): 1 takbir turun sujud, baca doa sujud tilawah, bangkit (di luar solat disunatkan beri salam).',
    }
  }
  if (SUJUD_SYUKUR_SET.has(key)) {
    return {
      verseKey: key,
      status: 'sujud_syukur',
      rulingMs:
        'Sujud Syukur (Mazhab Syafi\'i — di luar solat sahaja; BUKAN sujud tilawah di dalam solat).',
    }
  }
  return {
    verseKey: key,
    status: null,
    rulingMs: '',
  }
}

// ═══════════════════════════════════════════════════════════
// 3. Quran.com / Quran Foundation API v4 Metadata & Pelesenan
// ═══════════════════════════════════════════════════════════

export const QURAN_COM_LEGACY_DEPRECATION_DATE = '2026-12-01'
export const QF_CONTENT_API_BASE = 'https://apis.quran.foundation/content/api/v4'
export const QF_ATTRIBUTION_TEXT =
  'Sumber data al-Quran, audio qari dan fon QCF disokong oleh Quran Foundation (quran.foundation). Teks terjemahan Melayu: Abdullah Muhammad Basmeih (ID 39).'
export const QF_NO_AI_TRAINING_NOTE =
  'Kandungan API Quran Foundation dilarang digunakan untuk melatih, menala halus (fine-tune), atau menilai model ML/AI serta dilarang diedarkan semula sebagai API/dataset mentah.'

export const RECOMMENDED_MS_TRANSLATION_ID = 39 // Abdullah Muhammad Basmeih (ms-abdullah)
export const INDONESIAN_SECONDARY_TRANSLATION_IDS = [33, 141] as const // Kemenag RI & The Sabiq Company
export const HTML_BUG_TRANSLATION_IDS = [134] as const // King Fahad Complex Indonesian (nested broken <sup> on 1:2)

// ═══════════════════════════════════════════════════════════
// 4. Katalog & Allowlist Tafsir (ASWJ / Malaysia)
// ═══════════════════════════════════════════════════════════

export type TafsirComplianceStatus = 'allow' | 'review' | 'deny'

export interface TafsirCatalogEntry {
  id: number
  name: string
  author: string | null
  slug: string
  language: string
  legacyV4Available: boolean
  status: TafsirComplianceStatus
  noteMs: string
}

export const TAFSIR_ALLOWLIST_IDS = [926, 14, 169, 15, 90, 94, 925, 168] as const

const TAFSIR_ALLOWLIST_SET = new Set<number>(TAFSIR_ALLOWLIST_IDS)

export const TAFSIR_CATALOG: readonly TafsirCatalogEntry[] = [
  { id: 926, name: 'Arabic Jalalayn Tafseer', author: 'Al-Mahalli & As-Suyuti', slug: 'ar-tafsir-jalalayn', language: 'ar', legacyV4Available: false, status: 'allow', noteMs: 'Muktabar klasik ASWJ (Mazhab Syafi\'i). Hanya tersedia melalui QF Content API v4.' },
  { id: 14, name: 'Tafsir Ibn Kathir', author: 'Hafiz Ibn Kathir', slug: 'ar-tafsir-ibn-kathir', language: 'ar', legacyV4Available: true, status: 'allow', noteMs: 'Muktabar klasik ASWJ (bil-ma\'thur).' },
  { id: 169, name: 'Ibn Kathir (Abridged)', author: 'Hafiz Ibn Kathir', slug: 'en-tafisr-ibn-kathir', language: 'en', legacyV4Available: true, status: 'allow', noteMs: 'Ringkasan muktabar Bahasa Inggeris (slug rasmi API mempunyai ejaan "tafisr").' },
  { id: 160, name: 'Tafsir Ibn Kathir (Urdu)', author: 'Hafiz Ibn Kathir', slug: 'tafseer-ibn-e-kaseer-urdu', language: 'ur', legacyV4Available: true, status: 'review', noteMs: 'Terjemahan Urdu; semak keselarasan sebelum dipaparkan untuk pengguna Malaysia.' },
  { id: 164, name: 'Tafseer ibn Kathir (Bengali)', author: 'Tawheed Publication', slug: 'bn-tafseer-ibn-e-kaseer', language: 'bn', legacyV4Available: true, status: 'review', noteMs: 'Terjemahan Bengali; bukan sasaran utama pengguna ms-MY.' },
  { id: 15, name: 'Tafsir al-Tabari', author: 'Imam al-Tabari', slug: 'ar-tafsir-al-tabari', language: 'ar', legacyV4Available: true, status: 'allow', noteMs: 'Induk tafsir bil-ma\'thur klasik ASWJ.' },
  { id: 90, name: 'Al-Qurtubi', author: 'Imam al-Qurtubi', slug: 'ar-tafseer-al-qurtubi', language: 'ar', legacyV4Available: true, status: 'allow', noteMs: 'Muktabar klasik fiqh dan ahkam ASWJ.' },
  { id: 94, name: 'Tafseer Al-Baghawi', author: 'Imam al-Baghawi', slug: 'ar-tafsir-al-baghawi', language: 'ar', legacyV4Available: true, status: 'allow', noteMs: 'Muktabar klasik ASWJ.' },
  { id: 925, name: 'Arabic Tanweer Tafseer', author: 'Muhammad al-Tahir ibn Ashur', slug: 'arabic-tanweer-tafseer', language: 'ar', legacyV4Available: false, status: 'allow', noteMs: 'At-Tahrir wa at-Tanwir (muktabar kontemporari Maliki). Hanya tersedia melalui QF Content API v4.' },
  { id: 93, name: 'Al-Tafsir al-Wasit (Tantawi)', author: 'Muhammad Sayyid Tantawi', slug: 'ar-tafsir-al-wasit', language: 'ar', legacyV4Available: true, status: 'review', noteMs: 'Tafsir moden Al-Azhar; berbeza daripada Tafsir Al-Wasit terbitan JAKIM (Wahbah al-Zuhaili).' },
  { id: 16, name: 'Tafsir Muyassar', author: 'Panel Mujamma\' Malik Fahd', slug: 'ar-tafsir-muyassar', language: 'ar', legacyV4Available: true, status: 'review', noteMs: 'Ringkas Saudi (KFGQPC); semak nota ayat sifat/mutasyabihat mengikut manhaj Asy\'ariyyah Malaysia.' },
  { id: 91, name: 'Al-Sa\'di (Arabic)', author: 'Abdurrahman bin Nasir as-Sa\'di', slug: 'ar-tafseer-al-saddi', language: 'ar', legacyV4Available: true, status: 'review', noteMs: 'Kontemporari Saudi; semak ayat sifat/mutasyabihat agar selaras ASWJ arus perdana Malaysia.' },
  { id: 170, name: 'Al-Sa\'di (Russian)', author: 'Abdurrahman bin Nasir as-Sa\'di', slug: 'ru-tafseer-al-saddi', language: 'ru', legacyV4Available: true, status: 'review', noteMs: 'Terjemahan Rusia; bukan lalai pengguna Malaysia.' },
  { id: 168, name: 'Ma\'arif al-Qur\'an', author: 'Mufti Muhammad Shafi', slug: 'en-tafsir-maarif-ul-quran', language: 'en', legacyV4Available: true, status: 'allow', noteMs: 'ASWJ Maturidi (Hanafi) dalam Bahasa Inggeris — sesuai sebagai bacaan tambahan.' },
  { id: 165, name: 'Tafsir Ahsanul Bayaan', author: 'Bayaan Foundation', slug: 'bn-tafsir-ahsanul-bayaan', language: 'bn', legacyV4Available: true, status: 'review', noteMs: 'Tafsir Bengali; perlu semakan manhaj sebelum diaktifkan.' },
  { id: 166, name: 'Tafsir Abu Bakr Zakaria', author: 'King Fahd Complex', slug: 'bn-tafsir-abu-bakr-zakaria', language: 'bn', legacyV4Available: true, status: 'review', noteMs: 'Tafsir Bengali; perlu semakan manhaj sebelum diaktifkan.' },
  { id: 381, name: 'Tafsir Fathul Majid', author: 'AbdulRahman Bin Hasan Al-Alshaikh', slug: 'tafisr-fathul-majid-bn', language: 'bn', legacyV4Available: true, status: 'deny', noteMs: 'Tidak selari dengan manhaj rasmi Asy\'ariyyah Malaysia — disekat daripada mod lalai.' },
  { id: 157, name: 'Fi Zilal al-Quran', author: 'Sayyid Qutb', slug: 'tafsir-fe-zalul-quran-syed-qatab', language: 'ur', legacyV4Available: true, status: 'review', noteMs: 'Tafsir sastera & pemikiran haraki — bukan lalai; rujuk guru/tafsir muktabar ASWJ bagi isu akidah & kisah sahabat.' },
  { id: 159, name: 'Bayan ul Quran', author: 'Dr. Israr Ahmad', slug: 'tafsir-bayan-ul-quran', language: 'ur', legacyV4Available: true, status: 'review', noteMs: 'Tafsir Urdu; bukan rujukan utama Malaysia.' },
  { id: 817, name: 'Tazkirul Quran (English)', author: 'Maulana Wahiduddin Khan', slug: 'tazkirul-quran-en', language: 'en', legacyV4Available: true, status: 'review', noteMs: 'Tafsir moden; perlu semakan konteks sebelum dipaparkan.' },
  { id: 818, name: 'Tazkir ul Quran (Urdu)', author: 'Maulana Wahiduddin Khan', slug: 'tazkiru-quran-ur', language: 'ur', legacyV4Available: true, status: 'review', noteMs: 'Tafsir moden Urdu; perlu semakan konteks.' },
  { id: 804, name: 'Rebar Kurdish Tafsir', author: 'Rebar Kurdish Tafsir', slug: 'kurd-tafsir-rebar', language: 'ku', legacyV4Available: true, status: 'review', noteMs: 'Tafsir Kurdi; di luar skop utama Malaysia.' },
  { id: 231, name: 'Swahili Tafsir', author: 'Dr. Abdullah Muhammad Abu Bakr & Sheikh Nasir Khamis', slug: 'dr-abdullah-muhammad-abu-bakr-and-sheikh-nasir-khamis', language: 'sw', legacyV4Available: false, status: 'review', noteMs: 'Tafsir Swahili (QF sahaja); di luar skop utama Malaysia.' },
  { id: 1119, name: 'Tadabbur-e-Quran', author: 'Maulana Amin Ahsan Islahi', slug: 'tadabbur-e-quran', language: 'ur', legacyV4Available: false, status: 'review', noteMs: 'Aliran Farahi Urdu (QF sahaja); perlu semakan sebelum diaktifkan.' },
]

export function isTafsirAllowed(id: number): boolean {
  return TAFSIR_ALLOWLIST_SET.has(id)
}

// ═══════════════════════════════════════════════════════════
// 5. Struktur Al-Quran, Qari & Helper Sanitasi Upstream
// ═══════════════════════════════════════════════════════════

export const QURAN_STRUCTURE_META = {
  chapters: 114,
  ayahs: 6236,
  pages: 604,
  juzs: 30,
  hizbs: 60,
  rubElHizbs: 240,
  rukus: 558,
  manzils: 7,
  sajdahSyafii: 14,
} as const

export interface ChapterReciterMeta {
  id: number
  name: string
  style: string
  qirat: string
  quirkNote?: string
}

export const CHAPTER_RECITERS_META: readonly ChapterReciterMeta[] = [
  { id: 1, name: 'AbdulBaset AbdulSamad', style: 'Mujawwad', qirat: 'Hafs' },
  { id: 2, name: 'AbdulBaset AbdulSamad', style: 'Murattal', qirat: 'Hafs' },
  { id: 3, name: 'Abdur-Rahman as-Sudais', style: 'Murattal', qirat: 'Hafs' },
  { id: 4, name: 'Abu Bakr al-Shatri', style: 'Murattal', qirat: 'Hafs' },
  { id: 5, name: 'Hani ar-Rifai', style: 'Murattal', qirat: 'Hafs' },
  { id: 6, name: 'Mahmoud Khalil Al-Husary', style: 'Murattal', qirat: 'Hafs', quirkNote: 'file_size dipulangkan sebagai float KB (bukan bait integer).' },
  { id: 7, name: 'Mishari Rashid al-Afasy', style: 'Murattal', qirat: 'Hafs', quirkNote: 'Ayat 1:3 mempunyai segmen 1-elemen rosak ([1], [2]); wajib tapis dengan sanitizeTimingSegments().' },
  { id: 9, name: 'Mohamed Siddiq al-Minshawi', style: 'Murattal', qirat: 'Hafs' },
  { id: 10, name: 'Sa\'ud ash-Shuraym', style: 'Murattal', qirat: 'Hafs' },
  { id: 12, name: 'Mahmoud Khalil Al-Husary', style: 'Muallim', qirat: 'Hafs', quirkNote: 'file_size: null.' },
  { id: 97, name: 'Yasser ad-Dussary', style: 'Murattal', qirat: 'Hafs', quirkNote: 'URL mengandungi double-slash //001.mp3; wajib betulkan dengan normalizeReciterAudioUrl().' },
  { id: 161, name: 'Khalifah Al Tunaiji', style: 'Murattal', qirat: 'Hafs' },
  { id: 168, name: 'Mohamed Siddiq al-Minshawi', style: 'Kids repeat', qirat: 'Hafs', quirkNote: 'file_size: null; segmen berulang.' },
  { id: 173, name: 'Mishari Rashid al-Afasy', style: 'Murattal (Streaming)', qirat: 'Hafs', quirkNote: 'file_size: null.' },
]

/**
 * Membuang duplikasi juz_number daripada pepijat Quran.com v4/juzs (60 -> 30).
 */
export function dedupJuzs<T extends { juz_number: number }>(juzs: T[]): T[] {
  const seen = new Set<number>()
  const unique: T[] = []
  for (const item of juzs) {
    if (!seen.has(item.juz_number)) {
      seen.add(item.juz_number)
      unique.push(item)
    }
  }
  return unique
}

/**
 * Membetulkan double-slash dalam laluan URL audio qari (contoh reciter 97: //001.mp3 -> /001.mp3)
 * sambil mengekalkan protokol https://.
 */
export function normalizeReciterAudioUrl(url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return ''
  return trimmed.replace(/^(https?:\/\/)?(.*)$/, (_match, proto: string | undefined, rest: string) => {
    const cleanRest = rest.replace(/\/{2,}/g, '/')
    return `${proto ?? ''}${cleanRest}`
  })
}

/**
 * Menapis tatasusunan segmen masa audio supaya hanya tuple sah [wordPos, startMs, endMs]
 * dengan nilai nombor terhingga dikekalkan (buang elemen rosak seperti [1] atau [2] pada Mishary 1:3).
 */
export function sanitizeTimingSegments(segments: unknown[]): number[][] {
  if (!Array.isArray(segments)) return []
  const valid: number[][] = []
  for (const entry of segments) {
    if (!Array.isArray(entry) || entry.length < 3) continue
    const nums = entry.slice(0, 3)
    if (nums.every((v) => typeof v === 'number' && Number.isFinite(v))) {
      valid.push(nums as number[])
    }
  }
  return valid
}

// ═══════════════════════════════════════════════════════════
// 6. Parameter Waktu Solat, Kiblat, Istiwa' A'zam & Takwim MY
// ═══════════════════════════════════════════════════════════

/** Sudut Subuh rasmi Malaysia sejak Muzakarah MKI Kali Ke-116 (20–21 Nov 2019). */
export const FAJR_ANGLE_MY = 18
/** Sudut Isyak rasmi Malaysia. */
export const ISHA_ANGLE_MY = 18
/** Faktor bayang Asar Mazhab Syafi'i (mithl wahid). */
export const ASR_SHADOW_FACTOR_SYAFII = 1
/** Jarak 2 marhalah rasmi kebangsaan (taqribi) — Muzakarah MKI Kali Ke-118. */
export const JAMAK_QASAR_DISTANCE_KM = 81

export const MABIMS_CRITERIA = {
  altDeg: 3,
  elongDeg: 6.4,
  effectiveHijri: '1443-01-01',
  effectiveGregorian: '2021-08-09',
} as const

export const KAABAH_COORDS = {
  lat: 21.422487,
  lon: 39.826206,
} as const

export interface IstiwaAzamDate {
  month: number
  day: number
  leapYearDay?: number
  timeMyt: string
  labelMs: string
}

export const ISTIWA_AZAM_DATES: readonly IstiwaAzamDate[] = [
  { month: 5, day: 28, leapYearDay: 27, timeMyt: '17:16', labelMs: '28 Mei, 5:16 petang (MYT)' },
  { month: 7, day: 16, leapYearDay: 15, timeMyt: '17:28', labelMs: '16 Julai, 5:28 petang (MYT)' },
]

export interface HijriEvent2027 {
  id: string
  nameMs: string
  hijriLabel: string
  gregorianDate: string // YYYY-MM-DD
  subjectToAnnouncement: boolean
}

export const MALAYSIA_HIJRI_EVENTS_2027: readonly HijriEvent2027[] = [
  { id: 'israk-mikraj-1448', nameMs: 'Israk dan Mikraj', hijriLabel: '27 Rejab 1448H', gregorianDate: '2027-01-06', subjectToAnnouncement: false },
  { id: 'awal-ramadan-1448', nameMs: 'Awal Ramadan', hijriLabel: '1 Ramadan 1448H', gregorianDate: '2027-02-08', subjectToAnnouncement: true },
  { id: 'nuzul-quran-1448', nameMs: 'Nuzul Al-Quran', hijriLabel: '17 Ramadan 1448H', gregorianDate: '2027-02-24', subjectToAnnouncement: false },
  { id: 'aidilfitri-1448', nameMs: 'Hari Raya Aidilfitri', hijriLabel: '1 Syawal 1448H', gregorianDate: '2027-03-10', subjectToAnnouncement: true },
  { id: 'hari-arafah-1448', nameMs: 'Hari Arafah', hijriLabel: '9 Zulhijjah 1448H', gregorianDate: '2027-05-16', subjectToAnnouncement: true },
  { id: 'aidiladha-1448', nameMs: 'Hari Raya Aidiladha', hijriLabel: '10 Zulhijjah 1448H', gregorianDate: '2027-05-17', subjectToAnnouncement: true },
  { id: 'awal-muharam-1449', nameMs: 'Awal Muharam (Maal Hijrah 1449H)', hijriLabel: '1 Muharam 1449H', gregorianDate: '2027-06-06', subjectToAnnouncement: false },
  { id: 'asyura-1449', nameMs: 'Hari Asyura', hijriLabel: '10 Muharam 1449H', gregorianDate: '2027-06-15', subjectToAnnouncement: false },
  { id: 'maulidur-rasul-1449', nameMs: 'Maulidur Rasul', hijriLabel: '12 Rabiulawal 1449H', gregorianDate: '2027-08-15', subjectToAnnouncement: false },
  { id: 'israk-mikraj-1449', nameMs: 'Israk dan Mikraj', hijriLabel: '27 Rejab 1449H', gregorianDate: '2027-12-26', subjectToAnnouncement: false },
]

// ═══════════════════════════════════════════════════════════
// 7. Warna Tajwid & Waqaf KDN + Kelas Tajwid Quran.com + Terminologi ms-MY
// ═══════════════════════════════════════════════════════════

export const KDN_TAJWID_COLORS = {
  mad4or5: { colorName: 'Merah', hex: '#DC2626', labelMs: 'Mad 4/5 harakat (Wajib Muttasil, Jaiz Munfasil, Silah Tawilah)' },
  ghunnah: { colorName: 'Hijau', hex: '#16A34A', labelMs: 'Dengung / Ghunnah (Idgham Ma\'al Ghunnah, Ikhfa\', Iqlab, Nun/Mim Tasydid)' },
  qalqalah: { colorName: 'Biru Muda', hex: '#0284C7', labelMs: 'Qalqalah (ق ط ب ج د)' },
  mad2or4or6: { colorName: 'Jingga', hex: '#EA580C', labelMs: 'Mad 2, 4 atau 6 harakat (Mad \'Aridh Lissukun, Mad Lin)' },
  madLazim: { colorName: 'Coklat Gelap', hex: '#78350F', labelMs: 'Mad Lazim (6 harakat)' },
  raTafkhim: { colorName: 'Ungu', hex: '#7C3AED', labelMs: 'Ra\' Tafkhim (tebal)' },
} as const

export const KDN_WAQAF_COLORS = {
  stopAndRestartRed: { colorName: 'Merah', hex: '#FEE2E2', labelMs: 'Berhenti di hujung blok merah, mula semula dari awal blok merah.' },
  stopAndRestartGreen: { colorName: 'Hijau', hex: '#DCFCE7', labelMs: 'Berhenti di hujung blok hijau, mula semula dari awal blok hijau.' },
  stopAndContinueBlue: { colorName: 'Biru', hex: '#DBEAFE', labelMs: 'Berhenti di hujung blok biru, sambung terus ke perkataan berikutnya.' },
} as const

/**
 * Memetakan kesemua 17 kelas CSS rasmi daripada `uthmani_tajweed` Quran.com
 * (termasuk ejaan typo upstream: `ikhafa`, `ikhafa_shafawi`, `qalaqah`, `idgham_wo_ghunnah`).
 */
export const QURANCOM_TAJWID_CLASS_MAP: Record<string, string> = {
  end: 'ayah-end-marker',
  ghunnah: 'ghunnah',
  ham_wasl: 'hamzah-wasal',
  idgham_ghunnah: 'idgham-maal-ghunnah',
  idgham_mutajanisayn: 'idgham-mutajanisayn',
  idgham_shafawi: 'idgham-shafawi',
  idgham_wo_ghunnah: 'idgham-bila-ghunnah',
  ikhafa: 'ikhfa-haqiqi',
  ikhafa_shafawi: 'ikhfa-syafawi',
  iqlab: 'iqlab',
  laam_shamsiyah: 'lam-syamsiyah',
  madda_necessary: 'mad-lazim',
  madda_normal: 'mad-asli',
  madda_obligatory: 'mad-wajib-muttasil',
  madda_permissible: 'mad-jaiz-munfasil',
  qalaqah: 'qalqalah',
  slnt: 'silent',
}

export const MS_MY_TERMINOLOGY = {
  chapter: 'Surah',
  verse: 'Ayat',
  juz: 'Juzuk',
  hizb: 'Hizb',
  rubElHizb: 'Rubu\' Hizb',
  ruku: 'Ruku\'',
  sajdah: 'Sujud Sajadah',
  translation: 'Terjemahan',
  tafsir: 'Tafsir',
  reciter: 'Qari',
  tajweed: 'Tajwid',
  quranBook: 'Mushaf',
  fajr: 'Subuh',
  dhuhr: 'Zohor',
  asr: 'Asar',
  maghrib: 'Maghrib',
  isha: 'Isyak',
  ablution: 'Wuduk',
  mosque: 'Masjid',
  prayerRoom: 'Surau',
  scholar: 'Asatizah bertauliah',
  charity: 'Infaq',
  waqf: 'Wakaf',
  reward: 'Amalan',
} as const

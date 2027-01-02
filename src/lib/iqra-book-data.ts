/**
 * Authentic Buku Iqra' 1–6 Syllabus & Page Engine
 * Modelled on Ustaz Haji As'ad Humam / Malaysian Darul Fikir (KPM j-QAF · Rasm Uthmani)
 * Pure TypeScript module — zero React/DOM dependencies for fast unit testing.
 */

export type TajwidTag =
  | 'mad'
  | 'qalqalah'
  | 'ghunnah'
  | 'idgham'
  | 'ikhfa'
  | 'iqlab'
  | 'waqaf'
  | 'lam'
  | 'tanwin'
  | 'sukun'
  | 'shaddah'
  | 'layyin'

export type IqraPageKind =
  | 'letters'
  | 'connected'
  | 'harakat'
  | 'tanwin'
  | 'tajwid'
  | 'verses'
  | 'evaluasi'
  | 'reference'

export type IqraPaperTheme = 'sepia' | 'white' | 'dark'

export type IqraProgressStatus = 'lancar' | 'ulang' | 'lulus-ebta'

export interface IqraCell {
  id: string
  arabic: string
  rumi: string
  audioText: string
  tajwid?: TajwidTag
  tajwidLabel?: string
}

export interface IqraPokokBahasan {
  display: string[]
  rumiHint: string
  ruleTag?: string
}

export interface IqraBookPage {
  book: number
  page: number
  titleMs: string
  pageType: IqraPageKind
  pokokBahasan: IqraPokokBahasan
  rows: IqraCell[][]
  teacherNote: string
  isEvaluasi: boolean
  isReferenceChart?: boolean
  ruleFocus?: string
}

export interface IqraBookTheme {
  id: number
  title: string
  arabicNumber: string
  colorNameMs: string
  coverHex: string
  spineHex: string
  accentLightHex: string
  accentTextHex: string
  pages: number
  level: string
  subtitle: string
  focus: string
  ebtaPage: number
}

export interface IqraProgressRecord {
  id: string
  profileId: string // 'utama' or childId
  profileName: string
  book: number
  page: number
  status: IqraProgressStatus
  stuckCount: number
  note: string
  date: string
}

export const TOTAL_IQRA_BOOKS = 6
export const PAGES_PER_BOOK = 32
export const TOTAL_IQRA_PAGES = TOTAL_IQRA_BOOKS * PAGES_PER_BOOK // 192

export const IQRA_TALAQQI_GUIDANCE_MS =
  "Aplikasi ini alat bantu latihan — bacaan Iqra' & Al-Quran hendaklah disemak secara talaqqi & musyafahah bersama guru/asatizah bertauliah."

export const IQRA_BOOK_THEMES: IqraBookTheme[] = [
  {
    id: 1,
    title: "Iqra' 1",
    arabicNumber: '١',
    colorNameMs: 'Kulit Merah',
    coverHex: '#C82333',
    spineHex: '#8E1622',
    accentLightHex: '#FEE2E2',
    accentTextHex: '#991B1B',
    pages: 32,
    level: 'Pemula',
    subtitle: 'Huruf Tunggal · Baris Atas (Fathah)',
    focus: '28 huruf hijaiyah tunggal berbaris atas (Fathah) terus bunyi pendek tanpa mengeja (CBSA)',
    ebtaPage: 31,
  },
  {
    id: 2,
    title: "Iqra' 2",
    arabicNumber: '٢',
    colorNameMs: 'Kulit Hijau',
    coverHex: '#15803D',
    spineHex: '#14532D',
    accentLightHex: '#DCFCE7',
    accentTextHex: '#166534',
    pages: 32,
    level: 'Asas',
    subtitle: 'Huruf Bersambung & Mad Asli (Alif)',
    focus: 'Bentuk huruf bersambung (awal, tengah, akhir) berbaris Fathah + beza pendek 1 harakat vs Mad 2 harakat',
    ebtaPage: 32,
  },
  {
    id: 3,
    title: "Iqra' 3",
    arabicNumber: '٣',
    colorNameMs: 'Kulit Oren',
    coverHex: '#EA580C',
    spineHex: '#9A3412',
    accentLightHex: '#FFEDD5',
    accentTextHex: '#9A3412',
    pages: 32,
    level: 'Pertengahan',
    subtitle: 'Kasrah (i), Dhammah (u) & Mad Ya / Waw',
    focus: 'Pengenalan baris bawah (Kasrah) & baris depan (Dhammah) serta Mad Asli Ya dan Waw',
    ebtaPage: 32,
  },
  {
    id: 4,
    title: "Iqra' 4",
    arabicNumber: '٤',
    colorNameMs: 'Kulit Biru',
    coverHex: '#1D4ED8',
    spineHex: '#1E3A8A',
    accentLightHex: '#DBEAFE',
    accentTextHex: '#1E40AF',
    pages: 32,
    level: 'Lanjutan',
    subtitle: 'Tanwin, Layyin, Sukun & Qalqalah',
    focus: 'Tanwin (an, in, un), huruf Layyin, tanda mati/Sukun, Izhar Halqi, dan pantulan Qalqalah',
    ebtaPage: 32,
  },
  {
    id: 5,
    title: "Iqra' 5",
    arabicNumber: '٥',
    colorNameMs: 'Kulit Ungu',
    coverHex: '#7E22CE',
    spineHex: '#581C87',
    accentLightHex: '#F3E8FF',
    accentTextHex: '#6B21A8',
    pages: 32,
    level: 'Mahir',
    subtitle: 'Alif Lam, Waqaf, Tasydid, Ghunnah & Idgham',
    focus: 'Al-Qamariyah & Syamsiyah, cara Waqaf, Sabdu/Tasydid, Ghunnah, Idgham, Mad Far\'i & Lafzul Jalalah',
    ebtaPage: 32,
  },
  {
    id: 6,
    title: "Iqra' 6",
    arabicNumber: '٦',
    colorNameMs: 'Kulit Kuning',
    coverHex: '#CA8A04',
    spineHex: '#854D0E',
    accentLightHex: '#FEF9C3',
    accentTextHex: '#854D0E',
    pages: 32,
    level: 'Mumtaz',
    subtitle: "Iqlab, Ikhfa', Tanda Waqaf & Ayat Al-Quran",
    focus: "Iqlab, Ikhfa' Haqiqi, Hukum Mim Mati, tanda Waqaf Al-Quran, Fawatihussuwar & ayat Rasm Uthmani",
    ebtaPage: 32,
  },
]

export interface TajwidVisualStyle {
  tag: TajwidTag
  labelMs: string
  lightInk: string
  darkInk: string
  tintBg: string
}

export const TAJWID_STYLES: Record<TajwidTag, TajwidVisualStyle> = {
  mad: {
    tag: 'mad',
    labelMs: 'Mad (Panjang)',
    lightInk: '#1D4ED8',
    darkInk: '#93C5FD',
    tintBg: 'rgba(37, 99, 235, 0.10)',
  },
  qalqalah: {
    tag: 'qalqalah',
    labelMs: 'Qalqalah (Pantul)',
    lightInk: '#B91C1C',
    darkInk: '#FCA5A5',
    tintBg: 'rgba(220, 38, 38, 0.10)',
  },
  ghunnah: {
    tag: 'ghunnah',
    labelMs: 'Ghunnah (Dengung)',
    lightInk: '#15803D',
    darkInk: '#86EFAC',
    tintBg: 'rgba(22, 163, 74, 0.10)',
  },
  idgham: {
    tag: 'idgham',
    labelMs: 'Idgham (Masuk)',
    lightInk: '#0F766E',
    darkInk: '#5EEAD4',
    tintBg: 'rgba(13, 148, 136, 0.10)',
  },
  ikhfa: {
    tag: 'ikhfa',
    labelMs: "Ikhfa' (Samar)",
    lightInk: '#047857',
    darkInk: '#6EE7B7',
    tintBg: 'rgba(5, 150, 105, 0.10)',
  },
  iqlab: {
    tag: 'iqlab',
    labelMs: 'Iqlab (Tukar Mim)',
    lightInk: '#7E22CE',
    darkInk: '#D8B4FE',
    tintBg: 'rgba(126, 34, 206, 0.10)',
  },
  waqaf: {
    tag: 'waqaf',
    labelMs: 'Waqaf (Berhenti)',
    lightInk: '#B45309',
    darkInk: '#FCD34D',
    tintBg: 'rgba(217, 119, 6, 0.10)',
  },
  lam: {
    tag: 'lam',
    labelMs: 'Alif Lam / Jalalah',
    lightInk: '#4338CA',
    darkInk: '#A5B4FC',
    tintBg: 'rgba(67, 56, 202, 0.10)',
  },
  tanwin: {
    tag: 'tanwin',
    labelMs: 'Tanwin (an/in/un)',
    lightInk: '#C2410C',
    darkInk: '#FDBA74',
    tintBg: 'rgba(234, 88, 12, 0.10)',
  },
  sukun: {
    tag: 'sukun',
    labelMs: 'Sukun (Mati)',
    lightInk: '#0369A1',
    darkInk: '#7DD3FC',
    tintBg: 'rgba(2, 132, 199, 0.10)',
  },
  shaddah: {
    tag: 'shaddah',
    labelMs: 'Sabdu / Tasydid',
    lightInk: '#9333EA',
    darkInk: '#E9D5FF',
    tintBg: 'rgba(147, 51, 234, 0.10)',
  },
  layyin: {
    tag: 'layyin',
    labelMs: 'Layyin (Lembut)',
    lightInk: '#A16207',
    darkInk: '#FDE047',
    tintBg: 'rgba(202, 138, 4, 0.10)',
  },
}

// ─── Arabic-Indic Numerals Helper ────────────────────────────────────────────
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']

export function toArabicIndic(num: number): string {
  const safe = Math.max(0, Math.floor(num))
  return String(safe)
    .split('')
    .map((ch) => ARABIC_DIGITS[Number(ch)] ?? ch)
    .join('')
}

// ─── Cell Builder Helpers ────────────────────────────────────────────────────
interface RawEntry {
  a: string
  r: string
  t?: TajwidTag
  l?: string
}

function makeRows(
  book: number,
  page: number,
  entries: RawEntry[],
  cols: number,
  targetRows: number
): IqraCell[][] {
  const rows: IqraCell[][] = []
  let idx = 0
  for (let r = 0; r < targetRows; r++) {
    const row: IqraCell[] = []
    for (let c = 0; c < cols; c++) {
      const entry = entries[idx % entries.length]
      row.push({
        id: `${book}-${page}-r${r}c${c}`,
        arabic: entry.a,
        rumi: entry.r,
        audioText: entry.a,
        tajwid: entry.t,
        tajwidLabel: entry.l || (entry.t ? TAJWID_STYLES[entry.t].labelMs : undefined),
      })
      idx++
    }
    rows.push(row)
  }
  return rows
}

function e(a: string, r: string, t?: TajwidTag, l?: string): RawEntry {
  return { a, r, t, l }
}

// ─── BOOK 1: Authentic Ustaz As'ad Humam Fathah-Only Progression (32 Pages) ──
interface HijaiyahFathah {
  base: string
  fathah: string
  sound: string
  name: string
}

const BOOK1_LETTERS: HijaiyahFathah[] = [
  { base: 'ا', fathah: 'اَ', sound: 'a', name: 'Alif' },
  { base: 'ب', fathah: 'بَ', sound: 'ba', name: 'Ba' },
  { base: 'ت', fathah: 'تَ', sound: 'ta', name: 'Ta' },
  { base: 'ث', fathah: 'ثَ', sound: 'tsa', name: 'Tsa' },
  { base: 'ج', fathah: 'جَ', sound: 'ja', name: 'Jim' },
  { base: 'ح', fathah: 'حَ', sound: 'ha', name: 'Ha' },
  { base: 'خ', fathah: 'خَ', sound: 'kho', name: 'Kho' },
  { base: 'د', fathah: 'دَ', sound: 'da', name: 'Dal' },
  { base: 'ذ', fathah: 'ذَ', sound: 'dza', name: 'Dzal' },
  { base: 'ر', fathah: 'رَ', sound: 'ro', name: 'Ro' },
  { base: 'ز', fathah: 'زَ', sound: 'za', name: 'Zai' },
  { base: 'س', fathah: 'سَ', sound: 'sa', name: 'Sin' },
  { base: 'ش', fathah: 'شَ', sound: 'sya', name: 'Syin' },
  { base: 'ص', fathah: 'صَ', sound: 'sho', name: 'Shod' },
  { base: 'ض', fathah: 'ضَ', sound: 'dho', name: 'Dhod' },
  { base: 'ط', fathah: 'طَ', sound: 'tho', name: 'Tho' },
  { base: 'ظ', fathah: 'ظَ', sound: 'zho', name: 'Zho' },
  { base: 'ع', fathah: 'عَ', sound: "'a", name: 'Ain' },
  { base: 'غ', fathah: 'غَ', sound: 'gho', name: 'Ghoin' },
  { base: 'ف', fathah: 'فَ', sound: 'fa', name: 'Fa' },
  { base: 'ق', fathah: 'قَ', sound: 'qo', name: 'Qof' },
  { base: 'ك', fathah: 'كَ', sound: 'ka', name: 'Kaf' },
  { base: 'ل', fathah: 'لَ', sound: 'la', name: 'Lam' },
  { base: 'م', fathah: 'مَ', sound: 'ma', name: 'Mim' },
  { base: 'ن', fathah: 'نَ', sound: 'na', name: 'Nun' },
  { base: 'و', fathah: 'وَ', sound: 'wa', name: 'Wau' },
  { base: 'ه', fathah: 'هَ', sound: 'ha', name: 'Ha' },
  { base: 'ء', fathah: 'ءَ', sound: 'a', name: 'Hamzah' },
  { base: 'ي', fathah: 'يَ', sound: 'ya', name: 'Ya' },
]

function buildBook1Pages(): IqraBookPage[] {
  const pages: IqraBookPage[] = []

  // Page 1: اَ  بَ (exact classic page 1 of Buku Iqra' 1)
  const p1Entries: RawEntry[] = [
    e('بَ  اَ  بَ', 'ba a ba'),
    e('اَ  بَ  اَ', 'a ba a'),
    e('بَ  اَ  اَ', 'ba a a'),
    e('اَ  اَ  بَ', 'a a ba'),
    e('بَ  بَ  اَ', 'ba ba a'),
    e('اَ  بَ  بَ', 'a ba ba'),
    e('بَ  اَ  بَ', 'ba a ba'),
    e('اَ  اَ  اَ', 'a a a'),
    e('بَ  بَ  بَ', 'ba ba ba'),
    e('اَ  بَ', 'a ba'),
    e('بَ  اَ', 'ba a'),
    e('بَ  بَ', 'ba ba'),
    e('اَ  بَ  اَ', 'a ba a'),
    e('بَ  اَ  بَ', 'ba a ba'),
    e('اَ  بَ  بَ', 'a ba ba'),
    e('بَ  بَ  اَ', 'ba ba a'),
    e('اَ  اَ  بَ', 'a a ba'),
    e('بَ  اَ  اَ', 'ba a a'),
  ]
  pages.push({
    book: 1,
    page: 1,
    titleMs: 'Pengenalan اَ  بَ (Fathah)',
    pageType: 'letters',
    pokokBahasan: {
      display: ['اَ', 'بَ'],
      rumiHint: 'a  ·  ba (terus bunyi pendek)',
      ruleTag: 'CBSA · Fathah',
    },
    rows: makeRows(1, 1, p1Entries, 3, 6),
    teacherNote: 'CBSA: Guru cukup beri contoh baris kotak atas sahaja. Baca terus "a - ba" dengan suara pendek & putus-putus tanpa mengeja.',
    isEvaluasi: false,
    ruleFocus: 'Fathah (a, ba)',
  })

  // Pages 2..28: Introduce 1 new letter per page from تَ (index 2) to يَ (index 28)
  for (let i = 2; i < BOOK1_LETTERS.length; i++) {
    const pageNum = i // page 2 = تَ ... page 28 = يَ
    const curr = BOOK1_LETTERS[i]
    const prev1 = BOOK1_LETTERS[i - 1]
    const prev2 = BOOK1_LETTERS[Math.max(0, i - 2)]
    const pool = BOOK1_LETTERS.slice(0, i + 1)

    // Deterministic 18-cell drill (6 rows × 3 columns) blending new letter with previous letters
    const entries: RawEntry[] = []
    for (let k = 0; k < 18; k++) {
      const a = k % 3 === 0 ? curr : pool[(k * 5 + i) % pool.length]
      const b = k % 3 === 1 ? curr : pool[(k * 7 + i + 1) % pool.length]
      const c = k % 3 === 2 ? curr : pool[(k * 3 + i + 2) % pool.length]
      // Row 0 focuses tightly on new letter + immediate neighbors
      if (k < 3) {
        const seq = k === 0 ? [prev2, prev1, curr] : k === 1 ? [curr, prev1, curr] : [prev1, curr, prev2]
        entries.push(e(`${seq[0].fathah}  ${seq[1].fathah}  ${seq[2].fathah}`, `${seq[0].sound} ${seq[1].sound} ${seq[2].sound}`))
      } else {
        entries.push(e(`${a.fathah}  ${b.fathah}  ${c.fathah}`, `${a.sound} ${b.sound} ${c.sound}`))
      }
    }

    const tipsByRange =
      i <= 6
        ? `Perhatikan titik & makhraj huruf ${curr.fathah} (${curr.sound}). Baca pendek 1 harakat tanpa meleret.`
        : i <= 16
          ? `Bezakan bunyi huruf ${prev1.fathah} (${prev1.sound}) dengan huruf baharu ${curr.fathah} (${curr.sound}). Terus bunyi, jangan dieja.`
          : `Fokus bunyi jelas huruf ${curr.fathah} (${curr.sound}) dan latih bacaan lancar tanpa berhenti lama.`

    pages.push({
      book: 1,
      page: pageNum,
      titleMs: `Huruf Baharu ${curr.fathah} (${curr.name})`,
      pageType: 'letters',
      pokokBahasan: {
        display: [prev1.fathah, curr.fathah],
        rumiHint: `${prev1.sound}  ·  ${curr.sound}`,
        ruleTag: `Huruf #${i + 1}`,
      },
      rows: makeRows(1, pageNum, entries, 3, 6),
      teacherNote: tipsByRange,
      isEvaluasi: false,
      ruleFocus: `Fathah (${curr.sound})`,
    })
  }

  // Page 29: Latihan Huruf Mirip Bentuk (b/t/ts, j/h/kh, d/dz/r/z, s/sy/sh/dh, th/zh/'/gh, f/q)
  const p29Entries: RawEntry[] = [
    e('بَ  تَ  ثَ', 'ba ta tsa'),
    e('ثَ  تَ  بَ', 'tsa ta ba'),
    e('تَ  بَ  ثَ', 'ta ba tsa'),
    e('جَ  حَ  خَ', 'ja ha kho'),
    e('خَ  حَ  جَ', 'kho ha ja'),
    e('حَ  جَ  خَ', 'ha ja kho'),
    e('دَ  ذَ  رَ', 'da dza ro'),
    e('زَ  رَ  ذَ', 'za ro dza'),
    e('دَ  زَ  ذَ', 'da za dza'),
    e('سَ  شَ  صَ', 'sa sya sho'),
    e('ضَ  صَ  شَ', 'dho sho sya'),
    e('سَ  ضَ  صَ', 'sa dho sho'),
    e('طَ  ظَ  عَ', 'tho zho \'a'),
    e('غَ  عَ  ظَ', 'gho \'a zho'),
    e('فَ  قَ  كَ', 'fa qo ka'),
    e('قَ  فَ  غَ', 'qo fa gho'),
    e('هَ  وَ  يَ', 'ha wa ya'),
    e('ءَ  عَ  حَ', 'a \'a ha'),
  ]
  pages.push({
    book: 1,
    page: 29,
    titleMs: 'Ulangan Huruf Mirip Bentuk',
    pageType: 'letters',
    pokokBahasan: {
      display: ['بَ تَ ثَ', 'جَ حَ خَ', 'سَ شَ صَ ضَ'],
      rumiHint: 'Bezakan titik & bunyi huruf yang serupa',
      ruleTag: 'Pemantapan',
    },
    rows: makeRows(1, 29, p29Entries, 3, 6),
    teacherNote: 'Uji ketepatan murid membezakan huruf yang hampir sama bentuk dan makhraj (seperti حَ vs هَ, سَ vs صَ, قَ vs كَ).',
    isEvaluasi: false,
    ruleFocus: 'Beza Makhraj',
  })

  // Page 30: Latihan Kelancaran 3 Huruf Fathah
  const p30Entries: RawEntry[] = [
    e('كَ تَ بَ', 'ka ta ba'),
    e('ذَ هَ بَ', 'dza ha ba'),
    e('دَ خَ لَ', 'da kho la'),
    e('خَ رَ جَ', 'kho ro ja'),
    e('سَ جَ دَ', 'sa ja da'),
    e('شَ كَ رَ', 'sya ka ro'),
    e('صَ بَ رَ', 'sho ba ro'),
    e('ضَ رَ بَ', 'dho ro ba'),
    e('طَ لَ بَ', 'tho la ba'),
    e('عَ بَ دَ', "'a ba da"),
    e('غَ فَ رَ', 'gho fa ro'),
    e('فَ تَ حَ', 'fa ta ha'),
    e('قَ رَ ءَ', 'qo ro a'),
    e('نَ صَ رَ', 'na sho ro'),
    e('وَ جَ دَ', 'wa ja da'),
    e('حَ سَ دَ', 'ha sa da'),
    e('جَ عَ لَ', "ja 'a la"),
    e('خَ لَ قَ', 'kho la qo'),
  ]
  pages.push({
    book: 1,
    page: 30,
    titleMs: 'Latihan Lancar Rangkaian Fathah',
    pageType: 'letters',
    pokokBahasan: {
      display: ['كَ تَ بَ', 'ذَ هَ بَ', 'فَ تَ حَ'],
      rumiHint: 'Baca terus 3 huruf serentak dengan pendek',
      ruleTag: 'Persediaan EBTA',
    },
    rows: makeRows(1, 30, p30Entries, 3, 6),
    teacherNote: 'Pastikan murid boleh membaca 3 huruf secara bersambung bunyi tanpa tersekat sebelum masuk halaman Evaluasi.',
    isEvaluasi: false,
    ruleFocus: 'Kelancaran Fathah',
  })

  // Page 31: EVALUASI / EBTA IQRA' 1
  const p31Entries: RawEntry[] = [
    e('اَ  حَ  دَ', 'a ha da'),
    e('بَ  لَ  غَ', 'ba la gho'),
    e('تَ  رَ  كَ', 'ta ro ka'),
    e('ثَ  بَ  تَ', 'tsa ba ta'),
    e('جَ  مَ  عَ', "ja ma 'a"),
    e('حَ  شَ  رَ', 'ha sya ro'),
    e('خَ  تَ  مَ', 'kho ta ma'),
    e('دَ  فَ  عَ', "da fa 'a"),
    e('ذَ  كَ  رَ', 'dza ka ro'),
    e('رَ  زَ  قَ', 'ro za qo'),
    e('زَ  عَ  مَ', "za 'a ma"),
    e('سَ  اَ  لَ', 'sa a la'),
    e('شَ  رَ  حَ', 'sya ro ha'),
    e('صَ  دَ  قَ', 'sho da qo'),
    e('ضَ  حَ  كَ', 'dho ha ka'),
    e('طَ  بَ  عَ', "tho ba 'a"),
    e('ظَ  لَ  مَ', 'zho la ma'),
    e('غَ  سَ  قَ', 'gho sa qo'),
    e('فَ  صَ  لَ', 'fa sho la'),
    e('قَ  عَ  دَ', "qo 'a da"),
    e('وَ  هَ  بَ', 'wa ha ba'),
  ]
  pages.push({
    book: 1,
    page: 31,
    titleMs: "Evaluasi (EBTA) Iqra' 1",
    pageType: 'evaluasi',
    pokokBahasan: {
      display: ['اَ  بَ  تَ', 'وَ  هَ  يَ'],
      rumiHint: 'Ujian Akhir Jilid 1 — Semua Huruf Baris Atas (Tanpa Rumi)',
      ruleTag: 'EBTA Jilid 1',
    },
    rows: makeRows(1, 31, p31Entries, 3, 7),
    teacherNote: "Syarat naik ke Iqra' 2: Murid mesti lancar membaca semua 7 baris di atas dengan betul, pendek, dan tidak teragak-agak.",
    isEvaluasi: true,
    ruleFocus: 'Ujian Kelancaran Fathah',
  })

  // Page 32: Senarai Rujukan Penuh 28 Huruf Hijaiyah (seperti kulit/ms akhir Iqra' 1)
  const p32Entries: RawEntry[] = BOOK1_LETTERS.slice(0, 28).map((l) => e(l.base, l.name))
  pages.push({
    book: 1,
    page: 32,
    titleMs: 'Senarai Penuh Huruf Hijaiyah',
    pageType: 'reference',
    pokokBahasan: {
      display: ['حُرُوْفُ الْهِجَائِيَّة'],
      rumiHint: 'Rujukan 28 Huruf Hijaiyah Asal',
      ruleTag: 'Rujukan',
    },
    rows: makeRows(1, 32, p32Entries, 4, 7),
    teacherNote: "Rujukan nama-nama huruf Hijaiyah di muka akhir Buku Iqra' 1. Boleh ketik setiap huruf untuk mendengar sebutan asalnya.",
    isEvaluasi: false,
    isReferenceChart: true,
    ruleFocus: 'Rujukan 28 Huruf',
  })

  return pages
}

// ─── BOOK 2: Connected Fathah + Mad Asli Alif (32 Pages) ─────────────────────
interface CuratedPageSpec {
  titleMs: string
  pokok: string[]
  pokokHint: string
  ruleTag?: string
  teacherNote: string
  pageType: IqraPageKind
  cols?: number
  rowsCount?: number
  isEvaluasi?: boolean
  ruleFocus?: string
  entries: RawEntry[]
}

function materializeBook(book: number, specs: CuratedPageSpec[]): IqraBookPage[] {
  return specs.map((spec, idx) => {
    const pageNum = idx + 1
    const cols = spec.cols ?? 3
    const rowsCount = spec.rowsCount ?? 6
    return {
      book,
      page: pageNum,
      titleMs: spec.titleMs,
      pageType: spec.pageType,
      pokokBahasan: {
        display: spec.pokok,
        rumiHint: spec.pokokHint,
        ruleTag: spec.ruleTag,
      },
      rows: makeRows(book, pageNum, spec.entries, cols, rowsCount),
      teacherNote: spec.teacherNote,
      isEvaluasi: Boolean(spec.isEvaluasi),
      ruleFocus: spec.ruleFocus,
    }
  })
}

function buildBook2Pages(): IqraBookPage[] {
  const connectedBank: Array<{ title: string; pokok: string[]; hint: string; note: string; words: RawEntry[] }> = [
    {
      title: 'Sambungan Huruf بَ تَ ثَ',
      pokok: ['بَ تَ = بَتَ', 'بَ ثَ = بَثَ'],
      hint: 'ba ta = bata · bentuk sambung depan & belakang',
      note: 'Perhatikan kedudukan titik apabila huruf بَ، تَ، ثَ disambungkan. Baca pendek-pendek.',
      words: [
        e('بَتَ', 'bata'), e('تَبَ', 'taba'), e('بَثَ', 'batsa'),
        e('ثَبَ', 'tsaba'), e('تَثَ', 'tatsa'), e('بَبَ', 'baba'),
        e('نَبَتَ', 'nabata'), e('ثَبَتَ', 'tsabata'), e('تَبَتَ', 'tabata'),
        e('بَتَثَ', 'batatsa'), e('نَثَ', 'natsa'), e('بَنَ', 'bana'),
        e('تَبَ', 'taba'), e('بَثَ', 'batsa'), e('ثَبَتَ', 'tsabata'),
        e('نَبَ', 'naba'), e('تَنَ', 'tana'), e('بَتَ', 'bata'),
      ],
    },
    {
      title: 'Sambungan Huruf جَ حَ خَ',
      pokok: ['جَ حَ = جَحَ', 'خَ بَ = خَبَ'],
      hint: 'ja ha = jaha · badan huruf mengecil bila bersambung',
      note: 'Huruf جَ، حَ، خَ di awal & tengah cuma kekalkan kepalanya sahaja. Fokus pada titiknya.',
      words: [
        e('جَبَ', 'jaba'), e('حَبَ', 'haba'), e('خَبَ', 'khoba'),
        e('بَجَ', 'baja'), e('تَحَ', 'taha'), e('نَخَ', 'nakho'),
        e('جَحَدَ', 'jahada'), e('حَجَبَ', 'hajaba'), e('خَتَمَ', 'khotama'),
        e('جَثَمَ', 'jatsama'), e('بَحَثَ', 'bahatsa'), e('فَتَحَ', 'fataha'),
        e('نَجَحَ', 'najaha'), e('مَدَحَ', 'madaha'), e('خَرَجَ', 'khoroja'),
        e('حَشَرَ', 'hasyaro'), e('جَمَعَ', "jama'a"), e('دَخَلَ', 'dakhola'),
      ],
    },
    {
      title: 'Huruf Tak Bersambung Selepas (ا د ذ ر ز و)',
      pokok: ['دَ خَ لَ = دَخَلَ', 'ذَ هَ بَ = ذَهَبَ'],
      hint: 'Huruf ا د ذ ر ز و boleh bersambung sebelum, tetapi tidak selepasnya',
      note: 'Terangkan 6 huruf (ا د ذ ر ز و) tidak bersambung dengan huruf di sebelah kirinya.',
      words: [
        e('دَخَلَ', 'dakhola'), e('ذَهَبَ', 'dzahaba'), e('رَجَعَ', "roja'a"),
        e('زَعَمَ', "za'ama"), e('وَجَدَ', 'wajada'), e('اَخَذَ', 'akhodza'),
        e('بَدَاَ', 'bada-a'), e('صَدَرَ', 'shodaro'), e('نَظَرَ', 'nazhoro'),
        e('وَرَدَ', 'waroda'), e('ذَكَرَ', 'dzakaro'), e('زَرَعَ', "zaro'a"),
        e('دَرَسَ', 'darosa'), e('رَزَقَ', 'rozaqo'), e('وَعَدَ', "wa'ada"),
        e('اَمَرَ', 'amaro'), e('بَرَزَ', 'baroza'), e('تَرَكَ', 'taroka'),
      ],
    },
    {
      title: 'Sambungan Huruf سَ شَ صَ ضَ',
      pokok: ['سَ جَ دَ = سَجَدَ', 'صَ بَ رَ = صَبَرَ'],
      hint: 'sa ja da = sajada · sho ba ro = shobaro',
      note: 'Kekalkan gigi huruf سَ، شَ serta lengkung صَ، ضَ ketika bersambung.',
      words: [
        e('سَجَدَ', 'sajada'), e('شَكَرَ', 'syakaro'), e('صَبَرَ', 'shobaro'),
        e('ضَرَبَ', 'dhoroba'), e('سَاَلَ', 'sa-ala'), e('شَرَحَ', 'syaroha'),
        e('صَدَقَ', 'shodaqo'), e('ضَحَكَ', 'dhohaka'), e('حَسَدَ', 'hasada'),
        e('كَشَفَ', 'kasyafa'), e('نَصَرَ', 'nashoro'), e('حَضَرَ', 'hadhoro'),
        e('فَسَدَ', 'fasada'), e('نَشَرَ', 'nasyaro'), e('فَصَلَ', 'fashola'),
        e('قَضَبَ', 'qodhoba'), e('جَلَسَ', 'jalasa'), e('غَشَقَ', 'ghosyaqo'),
      ],
    },
    {
      title: 'Sambungan Huruf طَ ظَ عَ غَ',
      pokok: ['طَ لَ بَ = طَلَبَ', 'عَ بَ دَ = عَبَدَ'],
      hint: "tho la ba = tholaba · 'a ba da = 'abada",
      note: 'Perhatikan bentuk عَ dan غَ di tengah kalimah (berbentuk segitiga tertutup seperti بَعَدَ).',
      words: [
        e('طَلَبَ', 'tholaba'), e('ظَلَمَ', 'zholama'), e('عَبَدَ', "'abada"),
        e('غَفَرَ', 'ghofaro'), e('طَبَعَ', "thoba'a"), e('ظَهَرَ', 'zhoharo'),
        e('بَعَثَ', "ba'atsa"), e('بَلَغَ', 'balagho'), e('قَطَعَ', "qotho'a"),
        e('نَظَمَ', 'nazhoma'), e('جَعَلَ', "ja'ala"), e('شَغَلَ', 'syaghola'),
        e('سَطَحَ', 'sathoha'), e('حَظَرَ', 'hazhoro'), e('سَمَعَ', "sama'a"),
        e('صَبَغَ', 'shobagho'), e('رَفَعَ', "rofa'a"), e('فَرَغَ', 'farogho'),
      ],
    },
    {
      title: 'Sambungan Huruf فَ قَ كَ لَ',
      pokok: ['فَ تَ حَ = فَتَحَ', 'كَ تَ بَ = كَتَبَ'],
      hint: 'Bezakan bentuk كَ di awal (كَـ) dan di akhir (ـكَ)',
      note: 'Tunjukkan perbezaan bentuk Kaf (كَـ / ـكَ) dan Lam (لَـ / ـلَ) supaya murid tidak tertukar dengan Alif.',
      words: [
        e('فَتَحَ', 'fataha'), e('قَرَاَ', 'qoro-a'), e('كَتَبَ', 'kataba'),
        e('لَعَنَ', "la'ana"), e('نَفَعَ', "nafa'a"), e('خَلَقَ', 'kholaqo'),
        e('سَكَتَ', 'sakata'), e('جَلَسَ', 'jalasa'), e('حَلَفَ', 'halafa'),
        e('صَدَقَ', 'shodaqo'), e('مَلَكَ', 'malaka'), e('عَدَلَ', "'adala"),
        e('كَفَرَ', 'kafaro'), e('قَعَدَ', "qo'ada"), e('ذَكَرَ', 'dzakaro'),
        e('فَعَلَ', "fa'ala"), e('شَفَعَ', "syafa'a"), e('سَلَكَ', 'salaka'),
      ],
    },
    {
      title: 'Sambungan Huruf مَ نَ هَ يَ',
      pokok: ['مَ نَ عَ = مَنَعَ', 'هَ جَ رَ = هَجَرَ'],
      hint: 'Perhatikan bentuk هَ di awal (هَـ), tengah (ـهَـ), akhir (ـهَ)',
      note: 'Huruf Ha (هَ) mempunyai 3 rupa bersambung yang berbeza — latih berulang kali hingga cam.',
      words: [
        e('مَنَعَ', "mana'a"), e('نَظَرَ', 'nazhoro'), e('هَجَرَ', 'hajaro'),
        e('يَدَكَ', 'yadaka'), e('جَمَعَ', "jama'a"), e('قَنَطَ', 'qonatho'),
        e('ذَهَبَ', 'dzahaba'), e('بَيَنَ', 'bayana'), e('عَلَمَ', "'alama"),
        e('حَسَنَ', 'hasana'), e('فَقَهَ', 'faqoha'), e('وَيَدَ', 'wayada'),
        e('كَتَمَ', 'katama'), e('سَكَنَ', 'sakana'), e('نَهَرَ', 'naharo'),
        e('جَهَرَ', 'jaharo'), e('شَهِدَ'.replace('ِ', 'َ'), 'syahada'), e('بَهَتَ', 'bahata'),
      ],
    },
    {
      title: 'Rangkaian 3–4 Huruf Bersambung Fathah',
      pokok: ['فَجَعَلَ', 'وَخَلَقَ', 'وَنَصَرَ'],
      hint: 'Baca lancar 4 huruf pendek-pendek serentak',
      note: 'Latihan kelancaran huruf bersambung 4 aksara — pastikan tidak meleretkan mana-mana huruf.',
      words: [
        e('فَجَعَلَ', "faja'ala"), e('وَخَلَقَ', 'wakholaqo'), e('وَنَصَرَ', 'wanashoro'),
        e('فَكَتَبَ', 'fakataba'), e('وَذَهَبَ', 'wadzahaba'), e('فَدَخَلَ', 'fadakhola'),
        e('وَخَرَجَ', 'wakhoroja'), e('فَسَجَدَ', 'fasajada'), e('وَشَكَرَ', 'wasyakaro'),
        e('فَصَبَرَ', 'fashobaro'), e('وَغَفَرَ', 'waghofaro'), e('فَفَتَحَ', 'fafataha'),
        e('وَقَرَاَ', 'waqoro-a'), e('فَحَكَمَ', 'fahakama'), e('وَطَلَبَ', 'watholaba'),
        e('فَعَبَدَ', "fa'abada"), e('وَرَفَعَ', "warofa'a"), e('فَحَسَنَ', 'fahasana'),
      ],
    },
  ]

  const specs: CuratedPageSpec[] = []

  // Pages 1–16: Two progressive pages per connected group (16 pages of pure connected Fathah)
  connectedBank.forEach((grp, idx) => {
    specs.push({
      titleMs: `${grp.title} (Bahagian 1)`,
      pokok: grp.pokok,
      pokokHint: grp.hint,
      ruleTag: 'Huruf Bersambung',
      teacherNote: grp.note,
      pageType: 'connected',
      ruleFocus: 'Sambungan Fathah',
      entries: grp.words,
    })
    specs.push({
      titleMs: `${grp.title} (Latihan Lancar)`,
      pokok: grp.words.slice(0, 3).map((w) => w.a),
      pokokHint: grp.words.slice(0, 3).map((w) => w.r).join(' · '),
      ruleTag: `Latihan #${idx + 1}`,
      teacherNote: 'Ulang bacaan bersambung dengan lancar. Semua huruf berbaris atas dibaca pendek 1 harakat.',
      pageType: 'connected',
      ruleFocus: 'Kelancaran Sambung',
      entries: [...grp.words.slice(6), ...grp.words.slice(0, 6)],
    })
  })

  // Pages 17–30: Authentic Iqra' 2 Mad Asli Fathah (Alif & Fathah Berdiri) — Pendek vs Panjang!
  const madSpecs: Array<{ title: string; pokok: string[]; hint: string; note: string; entries: RawEntry[] }> = [
    {
      title: 'Pengenalan Mad Asli Fathah (بَا تَا)',
      pokok: ['بَ  —  بَا', 'تَ  —  تَا'],
      hint: 'Bezakan pendek 1 harakat (ba) vs panjang 2 harakat (baa)',
      note: 'PENTING: Ajarkan beza nyata antara 1 harakat (pendek) dengan 2 harakat (panjang) apabila Fathah diikuti Alif.',
      entries: [
        e('بَ  بَا', 'ba baa', 'mad'), e('تَ  تَا', 'ta taa', 'mad'), e('ثَ  ثَا', 'tsa tsaa', 'mad'),
        e('جَ  جَا', 'ja jaa', 'mad'), e('حَ  حَا', 'ha haa', 'mad'), e('خَ  خَا', 'kho khoo', 'mad'),
        e('دَ  دَا', 'da daa', 'mad'), e('ذَ  ذَا', 'dza dzaa', 'mad'), e('رَ  رَا', 'ro roo', 'mad'),
        e('زَ  زَا', 'za zaa', 'mad'), e('سَ  سَا', 'sa saa', 'mad'), e('شَ  شَا', 'sya syaa', 'mad'),
        e('بَا  بَ', 'baa ba', 'mad'), e('تَا  تَ', 'taa ta', 'mad'), e('جَا  جَ', 'jaa ja', 'mad'),
        e('دَا  دَ', 'daa da', 'mad'), e('سَا  سَ', 'saa sa', 'mad'), e('رَا  رَ', 'roo ro', 'mad'),
      ],
    },
    {
      title: 'Mad Asli Fathah (صَا — يَا)',
      pokok: ['صَ  —  صَا', 'فَ  —  فَا', 'مَ  —  مَا'],
      hint: 'shoo · faa · maa (2 harakat)',
      note: 'Teruskan latihan pendek vs panjang bagi baki huruf hijaiyah. Pastikan kadar panjang konsisten 2 harakat.',
      entries: [
        e('صَ  صَا', 'sho shoo', 'mad'), e('ضَ  ضَا', 'dho dhoo', 'mad'), e('طَ  طَا', 'tho thoo', 'mad'),
        e('ظَ  ظَا', 'zho zhoo', 'mad'), e('عَ  عَا', "'a 'aa", 'mad'), e('غَ  غَا', 'gho ghoo', 'mad'),
        e('فَ  فَا', 'fa faa', 'mad'), e('قَ  قَا', 'qo qoo', 'mad'), e('كَ  كَا', 'ka kaa', 'mad'),
        e('لَ  لَا', 'la laa', 'mad'), e('مَ  مَا', 'ma maa', 'mad'), e('نَ  نَا', 'na naa', 'mad'),
        e('وَ  وَا', 'wa waa', 'mad'), e('هَ  هَا', 'ha haa', 'mad'), e('يَ  يَا', 'ya yaa', 'mad'),
        e('قَا  لَ', 'qoo la', 'mad'), e('كَا  نَ', 'kaa na', 'mad'), e('تَا  بَ', 'taa ba', 'mad'),
      ],
    },
    {
      title: 'Kalimah Mad Di Awal (قَالَ · كَانَ)',
      pokok: ['قَالَ', 'كَانَ', 'تَابَ'],
      hint: 'qoola · kaana · taaba (huruf pertama panjang 2 harakat)',
      note: 'Panjangkan suku kata pertama sahaja (2 harakat), manakala huruf terakhir tetap pendek.',
      entries: [
        e('قَالَ', 'qoola', 'mad'), e('كَانَ', 'kaana', 'mad'), e('تَابَ', 'taaba', 'mad'),
        e('صَامَ', 'shooma', 'mad'), e('نَامَ', 'naama', 'mad'), e('طَابَ', 'thooba', 'mad'),
        e('سَارَ', 'saaro', 'mad'), e('بَاعَ', "baa'a", 'mad'), e('عَادَ', "'aada", 'mad'),
        e('زَادَ', 'zaada', 'mad'), e('خَافَ', 'khoofa', 'mad'), e('ذَاقَ', 'dzaaqo', 'mad'),
        e('لَامَ', 'laama', 'mad'), e('مَالَ', 'maala', 'mad'), e('نَالَ', 'naala', 'mad'),
        e('جَادَ', 'jaada', 'mad'), e('فَازَ', 'faaza', 'mad'), e('دَامَ', 'daama', 'mad'),
      ],
    },
    {
      title: 'Kalimah Mad Di Tengah (كِتَابَ → كَتَابَ / سَلَامَ)',
      pokok: ['سَلَامَ', 'شَرَابَ', 'عَذَابَ'],
      hint: 'salaama · syarooba · adzaaba (tengah panjang 2 harakat)',
      note: 'Jangan terpanjang huruf awal! Huruf pertama pendek, huruf kedua panjang 2 harakat.',
      entries: [
        e('سَلَامَ', 'salaama', 'mad'), e('شَرَابَ', 'syarooba', 'mad'), e('عَذَابَ', "'adzaaba", 'mad'),
        e('كَلَامَ', 'kalaama', 'mad'), e('طَعَامَ', "tho'aama", 'mad'), e('مَقَامَ', 'maqooma', 'mad'),
        e('غَمَامَ', 'ghomaama', 'mad'), e('تَمَامَ', 'tamaama', 'mad'), e('زَمَانَ', 'zamaana', 'mad'),
        e('مَكَانَ', 'makaana', 'mad'), e('جَوَابَ', 'jawaaba', 'mad'), e('ثَوَابَ', 'tsawaaba', 'mad'),
        e('حَسَابَ', 'hasaaba', 'mad'), e('نَبَاتَ', 'nabaata', 'mad'), e('صَلَاةَ', 'sholaata', 'mad'),
        e('زَكَاةَ', 'zakaata', 'mad'), e('حَيَاةَ', 'hayaata', 'mad'), e('نَجَاةَ', 'najaata', 'mad'),
      ],
    },
    {
      title: 'Kalimah Mad Di Akhir (دَعَا · تَلَا)',
      pokok: ['دَعَا', 'تَلَا', 'نَجَا'],
      hint: "da'aa · talaa · najaa (hujung panjang 2 harakat)",
      note: 'Latih memanjangkan bunyi akhir 2 harakat dengan jelas tanpa terpotong.',
      entries: [
        e('دَعَا', "da'aa", 'mad'), e('تَلَا', 'talaa', 'mad'), e('نَجَا', 'najaa', 'mad'),
        e('عَفَا', "'afaa", 'mad'), e('بَدَا', 'badaa', 'mad'), e('غَزَا', 'ghozaa', 'mad'),
        e('سَمَا', 'samaa', 'mad'), e('نَمَا', 'namaa', 'mad'), e('رَجَا', 'rojaa', 'mad'),
        e('شَفَا', 'syafaa', 'mad'), e('صَفَا', 'shofaa', 'mad'), e('عَلَا', "'alaa", 'mad'),
        e('خَلَا', 'kholaa', 'mad'), e('مَحَا', 'mahaa', 'mad'), e('دَنَا', 'danaa', 'mad'),
        e('وَفَا', 'wafaa', 'mad'), e('كَفَا', 'kafaa', 'mad'), e('قَضَا', 'qodhoo', 'mad'),
      ],
    },
    {
      title: 'Fathah Berdiri (بٰ = بَا) & Alif Maqsurah',
      pokok: ['بٰ = بَا', 'هٰذَا', 'هَدٰى'],
      hint: 'Baris atas berdiri dibaca panjang 2 harakat sama seperti Fathah + Alif',
      note: 'Terangkan bahawa tanda fathah tegak (ـٰ) berbunyi panjang 2 harakat sama seperti diikuti Alif.',
      entries: [
        e('هٰذَا', 'haadzaa', 'mad'), e('اٰمَنَ', 'aamana', 'mad'), e('اٰدَمَ', 'aadama', 'mad'),
        e('هَدٰى', 'hadaa', 'mad'), e('اَتٰى', 'ataa', 'mad'), e('رَاٰى', 'ro-aa', 'mad'),
        e('قَضٰى', 'qodhoo', 'mad'), e('سَعٰى', "sa'aa", 'mad'), e('كَفٰى', 'kafaa', 'mad'),
        e('جَرٰى', 'jaroo', 'mad'), e('بَنٰى', 'banaa', 'mad'), e('نَادٰى', 'naadaa', 'mad'),
        e('تَعَالٰى', "ta'aalaa", 'mad'), e('اٰخَرَ', 'aakhoro', 'mad'), e('اٰثَارَ', 'aatsaaro', 'mad'),
        e('صٰلَحَ', 'shoolaha', 'mad'), e('كٰنَ', 'kaana', 'mad'), e('قٰلَ', 'qoola', 'mad'),
      ],
    },
    {
      title: 'Beza Pendek vs Panjang Dalam 2 Kalimah',
      pokok: ['جَهَدَ — جَاهَدَ', 'قَتَلَ — قَاتَلَ'],
      hint: 'Bandingkan kalimah pendek 1 harakat dengan kalimah Mad 2 harakat',
      note: 'Latihan kritikal Iqra\' 2: murid membaca pasangan kalimah untuk membuktikan perbezaan panjang-pendek.',
      entries: [
        e('جَهَدَ  جَاهَدَ', 'jahada jaahada', 'mad'), e('قَتَلَ  قَاتَلَ', 'qotala qootala', 'mad'), e('بَرَكَ  بَارَكَ', 'baroka baaroka', 'mad'),
        e('سَفَرَ  سَافَرَ', 'safaro saafaro', 'mad'), e('هَجَرَ  هَاجَرَ', 'hajaro haajaro', 'mad'), e('غَدَرَ  غَادَرَ', 'ghodaro ghoodaro', 'mad'),
        e('عَلَمَ  عَالَمَ', "'alama 'aalama", 'mad'), e('خَلَقَ  خَالَقَ', 'kholaqo khoolaqo', 'mad'), e('نَصَرَ  نَاصَرَ', 'nashoro naashoro', 'mad'),
        e('كَتَبَ  كَاتَبَ', 'kataba kaataba', 'mad'), e('سَبَقَ  سَابَقَ', 'sabaqo saabaqo', 'mad'), e('شَرَكَ  شَارَكَ', 'syaroka syaaroka', 'mad'),
        e('تَابَ  تَبَ', 'taaba taba', 'mad'), e('قَالَ  قَلَ', 'qoola qola', 'mad'), e('كَانَ  كَنَ', 'kaana kana', 'mad'),
        e('صَامَ  صَمَ', 'shooma shoma', 'mad'), e('زَادَ  زَدَ', 'zaada zada', 'mad'), e('بَاعَ  بَعَ', "baa'a ba'a", 'mad'),
      ],
    },
  ]

  // Expand 7 core Mad lessons into 14 progressive pages (p.17..30)
  madSpecs.forEach((m) => {
    specs.push({
      titleMs: m.title,
      pokok: m.pokok,
      pokokHint: m.hint,
      ruleTag: 'Mad Asli · 2 Harakat',
      teacherNote: m.note,
      pageType: 'connected',
      ruleFocus: 'Mad Fathah',
      entries: m.entries,
    })
    specs.push({
      titleMs: `${m.title} — Latihan Ulangan`,
      pokok: m.entries.slice(0, 3).map((x) => x.a),
      pokokHint: 'Panjangkan hanya pada tempat Mad (2 harakat)',
      ruleTag: 'Ulangan Mad',
      teacherNote: 'Semak kestabilan tempo bacaan: 1 harakat pendek, 2 harakat panjang.',
      pageType: 'connected',
      ruleFocus: 'Tempo Mad',
      entries: [...m.entries.slice(9), ...m.entries.slice(0, 9)],
    })
  })

  // Page 31: Ulangan Komprehensif Iqra' 2
  specs.push({
    titleMs: "Ulangan Mantap Iqra' 2",
    pokok: ['وَمَا خَلَقَ', 'هٰذَا كَتَابَ', 'قَالَ سَلَامَ'],
    pokokHint: 'Gabungan kalimah bersambung pendek & Mad 2 harakat',
    ruleTag: 'Persediaan EBTA',
    teacherNote: 'Pastikan murid lancar membaca rangkai kata tanpa terkeliru antara pendek dan panjang.',
    pageType: 'connected',
    ruleFocus: 'Ulangan Jilid 2',
    entries: [
      e('وَمَا خَلَقَ', 'wamaa kholaqo', 'mad'), e('وَمَا كَسَبَ', 'wamaa kasaba', 'mad'), e('هٰذَا بَيَانَ', 'haadzaa bayaana', 'mad'),
      e('قَالَ سَلَامَ', 'qoola salaama', 'mad'), e('فَزَادَ هَدٰى', 'fazaada hadaa', 'mad'), e('تَبَارَكَ وَتَعَالٰى', "tabaaroka wata'aalaa", 'mad'),
      e('اٰمَنَ وَصَبَرَ', 'aamana washobaro', 'mad'), e('جَاهَدَ وَهَاجَرَ', 'jaahada wahaajaro', 'mad'), e('مَا كَانَ لَنَا', 'maa kaana lanaa', 'mad'),
      e('لَا خَافَ وَلَا', 'laa khoofa walaa', 'mad'), e('فَدَعَا رَبَنَا', "fada'aa robanaa", 'mad'), e('كَفٰى بَنَا', 'kafaa banaa', 'mad'),
      e('قَدَامَ زَمَانَ', 'qodaama zamaana', 'mad'), e('شَرَابَ طَعَامَ', "syarooba tho'aama", 'mad'), e('وَصَلَاةَ وَزَكَاةَ', 'washolaata wazakaata', 'mad'),
      e('نَادٰى وَتَلَا', 'naadaa watalaa', 'mad'), e('بَارَكَ لَنَا', 'baaroka lanaa', 'mad'), e('سَافَرَ وَعَادَ', "saafaro wa'aada", 'mad'),
    ],
  })

  // Page 32: Evaluasi / EBTA Iqra' 2
  specs.push({
    titleMs: "Evaluasi (EBTA) Iqra' 2",
    pokok: ['اِخْتِبَار', "اِقْرَأْ ٢"],
    pokokHint: 'Ujian Akhir Jilid 2 — Tanpa Panduan Rumi',
    ruleTag: 'EBTA Jilid 2',
    teacherNote: "Syarat naik ke Iqra' 3: Semua huruf bersambung tepat dan beza panjang-pendek (1 vs 2 harakat) dibaca konsisten.",
    pageType: 'evaluasi',
    rowsCount: 7,
    isEvaluasi: true,
    ruleFocus: 'EBTA Jilid 2',
    entries: [
      e('كَتَبَ كَاتَبَ', 'kataba kaataba', 'mad'), e('قَالَ فَتَحَ', 'qoola fataha', 'mad'), e('هٰذَا سَلَامَ', 'haadzaa salaama', 'mad'),
      e('دَعَا وَنَجَا', "da'aa wanajaa", 'mad'), e('جَاهَدَ صَبَرَ', 'jaahada shobaro', 'mad'), e('عَبَدَ وَشَكَرَ', "'abada wasyakaro"),
      e('تَعَالٰى رَبَنَا', "ta'aalaa robanaa", 'mad'), e('وَمَا ذَهَبَ', 'wamaa dzahaba', 'mad'), e('بَارَكَ لَنَا', 'baaroka lanaa', 'mad'),
      e('قَاتَلَ وَفَازَ', 'qootala wafaaza', 'mad'), e('نَادٰى اٰدَمَ', 'naadaa aadama', 'mad'), e('خَلَقَ سَمَا', 'kholaqo samaa', 'mad'),
      e('مَا زَادَ لَنَا', 'maa zaada lanaa', 'mad'), e('سَارَ وَعَادَ', "saaro wa'aada", 'mad'), e('غَفَرَ وَعَفَا', "ghofaro wa'afaa", 'mad'),
      e('طَعَامَ شَرَابَ', "tho'aama syarooba", 'mad'), e('هَجَرَ هَاجَرَ', 'hajaro haajaro', 'mad'), e('نَصَرَ نَاصَرَ', 'nashoro naashoro', 'mad'),
      e('حَيَاةَ نَجَاةَ', 'hayaata najaata', 'mad'), e('قَضٰى وَهَدٰى', 'qodhoo wahadaa', 'mad'), e('فَجَعَلَ لَنَا', "faja'ala lanaa", 'mad'),
    ],
  })

  return materializeBook(2, specs)
}

// ─── BOOK 3: Kasrah, Dhammah & Mad Ya / Waw (32 Pages) ───────────────────────
function buildBook3Pages(): IqraBookPage[] {
  const lessons: Array<{
    title: string
    pokok: string[]
    hint: string
    tag: string
    note: string
    focus: string
    entries: RawEntry[]
  }> = [
    {
      title: 'Pengenalan Baris Bawah — Kasrah (اِ بِ تِ)',
      pokok: ['بَ  —  بِ', 'تَ  —  تِ'],
      hint: 'Baris di bawah dibaca bunyi "i" (pendek 1 harakat)',
      tag: 'Kasrah (i)',
      note: 'Pastikan bunyi Kasrah jelas "i" (bukan "e"). Baca pendek & terus tanpa mengeja.',
      focus: 'Kasrah Asas',
      entries: [
        e('اِ  بِ  تِ', 'i bi ti'), e('ثِ  جِ  حِ', 'tsi ji hi'), e('خِ  دِ  ذِ', 'khi di dzi'),
        e('رِ  زِ  سِ', 'ri zi si'), e('شِ  صِ  ضِ', 'syi shi dhi'), e('طِ  ظِ  عِ', "thi zhi 'i"),
        e('غِ  فِ  قِ', 'ghi fi qi'), e('كِ  لِ  مِ', 'ki li mi'), e('نِ  وِ  هِ', 'ni wi hi'),
        e('بَ  بِ', 'ba bi'), e('تَ  تِ', 'ta ti'), e('سَ  سِ', 'sa si'),
        e('عَلِمَ', "'alima"), e('سَمِعَ', "sami'a"), e('رَحِمَ', 'rohima'),
        e('حَمِدَ', 'hamida'), e('شَهِدَ', 'syahida'), e('عَمِلَ', "'amila"),
      ],
    },
    {
      title: 'Kalimah Campuran Fathah & Kasrah',
      pokok: ['عَلِمَ', 'سَمِعَ', 'رَحِمَ'],
      hint: "'alima · sami'a · rohima (pendek semuanya)",
      tag: 'Fathah + Kasrah',
      note: 'Latih kelancaran menukar bunyi "a" dan "i" dalam satu kalimah tanpa meleret.',
      focus: 'Kombinasi a–i',
      entries: [
        e('عَلِمَ', "'alima"), e('سَمِعَ', "sami'a"), e('رَحِمَ', 'rohima'),
        e('حَمِدَ', 'hamida'), e('شَهِدَ', 'syahida'), e('عَمِلَ', "'amila"),
        e('فَهِمَ', 'fahima'), e('قَدِمَ', 'qodima'), e('لَعِبَ', "la'iba"),
        e('مَرِضَ', 'maridho'), e('نَسِيَ', 'nasiya'), e('وَجِلَ', 'wajila'),
        e('رَكِبَ', 'rokiba'), e('شَرِبَ', 'syariba'), e('غَضِبَ', 'ghodhiba'),
        e('بَخِلَ', 'bakhila'), e('حَسِبَ', 'hasiba'), e('خَسِرَ', 'khosiro'),
      ],
    },
    {
      title: 'Kalimah Kasrah + Mad Alif (مَالِكِ · صَالِحِ)',
      pokok: ['مَالِكِ', 'صَالِحِ', 'خَالِدِ'],
      hint: 'maaliki · shoolihi · khoolidi',
      tag: 'Kasrah + Mad Alif',
      note: 'Ingat semula Mad Alif daripada Iqra\' 2: panjangkan 2 harakat pada Alif, pendekkan huruf berbaris Kasrah.',
      focus: 'Kasrah & Mad Alif',
      entries: [
        e('مَالِكِ', 'maaliki', 'mad'), e('صَالِحِ', 'shoolihi', 'mad'), e('خَالِدِ', 'khoolidi', 'mad'),
        e('عَالِمِ', "'aalimi", 'mad'), e('نَاصِرِ', 'naashiri', 'mad'), e('حَافِظِ', 'haafizhi', 'mad'),
        e('سَاجِدِ', 'saajidi', 'mad'), e('رَاكِعِ', "rooki'i", 'mad'), e('ذَاكِرِ', 'dzaakiri', 'mad'),
        e('شَاكِرِ', 'syaakiri', 'mad'), e('صَادِقِ', 'shoodiqi', 'mad'), e('قَادِرِ', 'qoodiri', 'mad'),
        e('غَافِرِ', 'ghoofiri', 'mad'), e('فَاعِلِ', "faa'ili", 'mad'), e('كَاتِبِ', 'kaatibi', 'mad'),
        e('ذٰلِكَ', 'dzaalika', 'mad'), e('كِتَابِ', 'kitaabi', 'mad'), e('صِرَاطِ', 'shirooti', 'mad'),
      ],
    },
    {
      title: 'Mad Asli Kasrah + Ya (بِيْ · كَبِيْرَ)',
      pokok: ['بِ  —  بِيْ', 'فِيْ  ·  قِيْلَ'],
      hint: 'Kasrah diikuti Ya mati (ـِيْ) atau kasrah berdiri (ـٖ) = panjang 2 harakat',
      tag: 'Mad Ya · 2 Harakat',
      note: 'Bezakan bunyi pendek "bi" dengan panjang "bii" (2 harakat). Jangan dipendekkan!',
      focus: 'Mad Asli Ya',
      entries: [
        e('بِ  بِيْ', 'bi bii', 'mad'), e('تِ  تِيْ', 'ti tii', 'mad'), e('فِ  فِيْ', 'fi fii', 'mad'),
        e('قِيْلَ', 'qiila', 'mad'), e('كَبِيْرَ', 'kabiiro', 'mad'), e('عَلِيْمَ', "'aliima", 'mad'),
        e('سَمِيْعَ', "samii'a", 'mad'), e('بَصِيْرَ', 'bashiiro', 'mad'), e('قَرِيْبَ', 'qoriiba', 'mad'),
        e('كَرِيْمَ', 'kariima', 'mad'), e('رَحِيْمَ', 'rohiima', 'mad'), e('حَكِيْمَ', 'hakiima', 'mad'),
        e('عَظِيْمَ', "'azhiima", 'mad'), e('لَطِيْفَ', 'lathiifa', 'mad'), e('خَبِيْرَ', 'khobiiro', 'mad'),
        e('بِهِۦ', 'bihii', 'mad'), e('فِيْهِۦ', 'fiihii', 'mad'), e('سَبِيْلِ', 'sabiili', 'mad'),
      ],
    },
    {
      title: 'Pengenalan Baris Depan — Dhammah (اُ بُ تُ)',
      pokok: ['بَ  بِ  بُ', 'اُ  بُ  تُ'],
      hint: 'Baris di depan dibaca bunyi "u" dengan memuncungkan bibir',
      tag: 'Dhammah (u)',
      note: 'Pastikan bibir membulat sempurna untuk bunyi "u" (bukan "o") dan dibaca pendek 1 harakat.',
      focus: 'Dhammah Asas',
      entries: [
        e('اُ  بُ  تُ', 'u bu tu'), e('ثُ  جُ  حُ', 'tsu ju hu'), e('خُ  دُ  ذُ', 'khu du dzu'),
        e('رُ  زُ  سُ', 'ru zu su'), e('شُ  صُ  ضُ', 'syu shu dhu'), e('طُ  ظُ  عُ', "thu zhu 'u"),
        e('غُ  فُ  قُ', 'ghu fu qu'), e('كُ  لُ  مُ', 'ku lu mu'), e('نُ  وُ  هُ', 'nu wu hu'),
        e('بَ  بِ  بُ', 'ba bi bu'), e('كُتِبَ', 'kutiba'), e('خُلِقَ', 'khuliqo'),
        e('رُسُلُ', 'rusulu'), e('سُبُلُ', 'subulu'), e('كُتُبُ', 'kutubu'),
        e('نُذُرُ', 'nudzhuru'), e('قُلُبُ', 'qulubu'), e('عُنُقُ', "'unuqu"),
      ],
    },
    {
      title: 'Kestabilan 3 Baris (a – i – u)',
      pokok: ['يَجِدُ', 'يَصِلُ', 'يَقِفُ'],
      hint: 'yajidu · yashilu · yaqifu (campuran Fathah, Kasrah, Dhammah)',
      tag: 'Vokal a–i–u',
      note: 'Uji ketangkasan menukar baris atas, bawah, dan depan dengan lancar tanpa tersasul.',
      focus: 'Campuran a–i–u',
      entries: [
        e('يَجِدُ', 'yajidu'), e('يَصِلُ', 'yashilu'), e('يَقِفُ', 'yaqifu'),
        e('يَضَعُ', "yadho'u"), e('يَهَبُ', 'yahabu'), e('يَعِدُ', "ya'idu"),
        e('فُتِحَ', 'futiha'), e('ذُكِرَ', 'dzukiro'), e('جُعِلَ', "ju'ila"),
        e('ضُرِبَ', 'dhuriba'), e('قُتِلَ', 'qutila'), e('نُصِرَ', 'nushiro'),
        e('حُشِرَ', 'husyiro'), e('عُلِمَ', "'ulima"), e('سُمِعَ', "sumi'a"),
        e('رُحِمَ', 'ruhima'), e('قُرِئَ', "quri-a"), e('هُدِيَ', 'hudiya'),
      ],
    },
    {
      title: 'Mad Asli Dhammah + Waw (بُوْ · يَقُوْلُ)',
      pokok: ['بُ  —  بُوْ', 'يَقُوْلُ  ·  رَسُوْلُ'],
      hint: 'Dhammah diikuti Waw mati (ـُوْ) atau dhammah terbalik (ـٗ) = panjang 2 harakat',
      tag: 'Mad Waw · 2 Harakat',
      note: 'Muncungkan bibir dan panjangkan tepat 2 harakat apabila Dhammah bertemu Waw sukun.',
      focus: 'Mad Asli Waw',
      entries: [
        e('بُ  بُوْ', 'bu buu', 'mad'), e('تُ  تُوْ', 'tu tuu', 'mad'), e('نُ  نُوْ', 'nu nuu', 'mad'),
        e('يَقُوْلُ', 'yaquulu', 'mad'), e('يَكُوْنُ', 'yakuunu', 'mad'), e('يَتُوْبُ', 'yatuubu', 'mad'),
        e('رَسُوْلُ', 'rosuulu', 'mad'), e('غَفُوْرُ', 'ghofuuru', 'mad'), e('شَكُوْرُ', 'syakuuru', 'mad'),
        e('صَبُوْرُ', 'shobuuru', 'mad'), e('نُوْرُ', 'nuuru', 'mad'), e('سُوْرُ', 'suuru', 'mad'),
        e('دُوْنَ', 'duuna', 'mad'), e('قُلُوْبُ', 'quluubu', 'mad'), e('عُلُوْمُ', "'uluumu", 'mad'),
        e('لَهُۥ', 'lahuu', 'mad'), e('مَا لَهُۥ', 'maa lahuu', 'mad'), e('يَدُوْمُ', 'yaduumu', 'mad'),
      ],
    },
    {
      title: 'Gabungan 3 Mad Asli (ا  ي  و)',
      pokok: ['نُوْحِيْهَا', 'قَالُوْا', 'فِيْهَا'],
      hint: 'nuuhiihaa · qooluu · fiihaa (Alif, Ya & Waw dalam 1 kalimah)',
      tag: '3 Mad Asli',
      note: 'Perhatikan tanda Alif tambahan selepas Waw Jama\' (قَالُوْا) — ia tidak dibaca, tetap 2 harakat.',
      focus: '3 Jenis Mad Asli',
      entries: [
        e('نُوْحِيْهَا', 'nuuhiihaa', 'mad'), e('قَالُوْا', 'qooluu', 'mad'), e('فِيْهَا', 'fiihaa', 'mad'),
        e('كَانُوْا', 'kaanuu', 'mad'), e('اٰمَنُوْا', 'aamanuu', 'mad'), e('عَمِلُوْا', "'amiluu", 'mad'),
        e('سَمِعُوْا', "sami'uu", 'mad'), e('صَبَرُوْا', 'shobaruu', 'mad'), e('شَكَرُوْا', 'syakaruu', 'mad'),
        e('مُوْسٰى', 'muusaa', 'mad'), e('عِيْسٰى', "'iisaa", 'mad'), e('يُوْسُفَ', 'yuusufa', 'mad'),
        e('هَارُوْنَ', 'haaruuna', 'mad'), e('دَاوٗدَ', 'daawuuda', 'mad'), e('مَالِكِيْنَ', 'maalikiina', 'mad'),
        e('خَالِدِيْنَ', 'khoolidiina', 'mad'), e('صَادِقِيْنَ', 'shoodiqiina', 'mad'), e('عَالَمِيْنَ', "'aalamiina", 'mad'),
      ],
    },
  ]

  const specs: CuratedPageSpec[] = []
  // 8 lessons × 3-4 progressive pages = 30 pages + page 31 ulangan + page 32 EBTA
  const repeats = [4, 4, 3, 4, 4, 3, 4, 4] // sum = 30
  lessons.forEach((l, li) => {
    const count = repeats[li]
    for (let r = 0; r < count; r++) {
      const shift = (r * 5) % l.entries.length
      const rotated = [...l.entries.slice(shift), ...l.entries.slice(0, shift)]
      specs.push({
        titleMs: r === 0 ? l.title : `${l.title} (Latihan ${r + 1})`,
        pokok: r === 0 ? l.pokok : rotated.slice(0, 3).map((x) => x.a),
        pokokHint: l.hint,
        ruleTag: l.tag,
        teacherNote: l.note,
        pageType: 'harakat',
        ruleFocus: l.focus,
        entries: rotated,
      })
    }
  })

  // Page 31: Ulangan Mantap Iqra' 3
  specs.push({
    titleMs: "Ulangan Lengkap Iqra' 3",
    pokok: ['بَ بِ بُ', 'بَا بِيْ بُوْ'],
    pokokHint: 'Semakan semua vokal pendek (a-i-u) & 3 Mad Asli (aa-ii-uu)',
    ruleTag: 'Persediaan EBTA',
    teacherNote: 'Pastikan tiada bunyi panjang yang dipendekkan dan tiada bunyi pendek yang terpanjang.',
    pageType: 'harakat',
    ruleFocus: 'Ulangan Jilid 3',
    entries: [
      e('مَالِكِ يَوْمِ'.replace('يَوْمِ', 'دِيْنِ'), 'maaliki diini', 'mad'), e('وَمَا كَانُوْا', 'wamaa kaanuu', 'mad'), e('فِيْ سَبِيْلِ', 'fii sabiili', 'mad'),
      e('غَفُوْرُ رَحِيْمُ', 'ghofuuru rohiimu', 'mad'), e('سَمِيْعُ عَلِيْمُ', "samii'u 'aliimu", 'mad'), e('عَزِيْزُ حَكِيْمُ', "'aziizu hakiimu", 'mad'),
      e('كُتِبَ عَلَيْكُ'.replace('عَلَيْكُ', 'لَكُمُ'), 'kutiba lakumu'), e('رُسُلُ رَبِنَا', 'rusulu robinaa', 'mad'), e('خَالِدِيْنَ فِيْهَا', 'khoolidiina fiihaa', 'mad'),
      e('قَالُوْا سَلَامَا', 'qooluu salaamaa', 'mad'), e('اٰمَنُوْا وَعَمِلُوْا', "aamanuu wa'amiluu", 'mad'), e('يَقُوْلُ لَهُۥ', 'yaquulu lahuu', 'mad'),
      e('ذٰلِكَ كِتَابُ', 'dzaalika kitaabu', 'mad'), e('صَادِقِيْنَ هُمُ', 'shoodiqiina humu', 'mad'), e('نُوْرُهُۥ كَبِيْرُ', 'nuuruhuu kabiiru', 'mad'),
      e('مُوْسٰى وَهَارُوْنَ', 'muusaa wahaaruuna', 'mad'), e('قُلُوْبُهُمُ', 'quluubuhumu', 'mad'), e('عِيْسٰى رَسُوْلُ', "'iisaa rosuulu", 'mad'),
    ],
  })

  // Page 32: Evaluasi / EBTA Iqra' 3
  specs.push({
    titleMs: "Evaluasi (EBTA) Iqra' 3",
    pokok: ['اِخْتِبَار', "اِقْرَأْ ٣"],
    pokokHint: 'Ujian Akhir Jilid 3 — Tanpa Panduan Rumi',
    ruleTag: 'EBTA Jilid 3',
    teacherNote: "Syarat naik ke Iqra' 4: Lancar membezakan baris atas/bawah/depan serta 3 jenis Mad Asli (Alif, Ya, Waw).",
    pageType: 'evaluasi',
    rowsCount: 7,
    isEvaluasi: true,
    ruleFocus: 'EBTA Jilid 3',
    entries: [
      e('عَلِمَ عُلِمَ', "'alima 'ulima"), e('سَمِعَ سَمِيْعُ', "sami'a samii'u", 'mad'), e('رَسُوْلُ كَرِيْمُ', 'rosuulu kariimu', 'mad'),
      e('يَقُوْلُوْنَ لَهُۥ', 'yaquuluuna lahuu', 'mad'), e('خَالِدِيْنَ فِيْهَا', 'khoolidiina fiihaa', 'mad'), e('مَالِكِ دِيْنِ', 'maaliki diini', 'mad'),
      e('شَهِدَ وَحَمِدَ', 'syahida wahamida'), e('غَفُوْرُ شَكُوْرُ', 'ghofuuru syakuuru', 'mad'), e('نُوْحِيْهَا اِلَيْ'.replace('اِلَيْ', 'لَنَا'), 'nuuhiihaa lanaa', 'mad'),
      e('قُلُوْبُ عُلُوْمُ', "quluubu 'uluumu", 'mad'), e('اٰمَنُوْا وَصَبَرُوْا', 'aamanuu washobaruu', 'mad'), e('قِيْلَ لَهُمْ'.replace('لَهُمْ', 'لَهُمُ'), 'qiila lahumu', 'mad'),
      e('فُتِحَ بَابُهُۥ', 'futiha baabuhuu', 'mad'), e('ذٰلِكَ عَظِيْمُ', "dzaalika 'azhiimu", 'mad'), e('حَكِيْمُ خَبِيْرُ', 'hakiimu khobiiru', 'mad'),
      e('مُوْسٰى وَعِيْسٰى', "muusaa wa'iisaa", 'mad'), e('صَادِقِيْنَ فِيْهِۦ', 'shoodiqiina fiihii', 'mad'), e('يَجِدُ سَبِيْلَا', 'yajidu sabiilaa', 'mad'),
      e('كُتُبُ قَيِمَةُ', 'kutubu qoyimatu'), e('قَالُوْا سَمِعْنَ'.replace('سَمِعْنَ', 'عَلِمُنَا'), "qooluu 'alimunaa", 'mad'), e('رَحِيْمُ قَرِيْبُ', 'rohiimu qoriibu', 'mad'),
    ],
  })

  return materializeBook(3, specs)
}

// ─── BOOK 4: Tanwin, Layyin, Sukun & Qalqalah (32 Pages) ─────────────────────
function buildBook4Pages(): IqraBookPage[] {
  const lessons: Array<{
    title: string
    pokok: string[]
    hint: string
    tag: string
    note: string
    focus: string
    pageType: IqraPageKind
    entries: RawEntry[]
  }> = [
    {
      title: 'Tanwin Fathatain (ـً — an)',
      pokok: ['بً  تً  ثً', 'اَبَدًا  ·  عَلِيْمًا'],
      hint: 'Baris dua di atas berbunyi "an" (pendek & jelas)',
      tag: 'Fathatain (an)',
      note: 'Tanwin baris dua di atas biasanya diikuti Alif penunjuk (kecuali Ta Marbutah ةً dan Hamzah ءً). Baca jelas "an".',
      focus: 'Fathatain',
      pageType: 'tanwin',
      entries: [
        e('بً  تً  ثً', 'ban tan tsan', 'tanwin'), e('اَبَدًا', 'abadan', 'tanwin'), e('اَحَدًا', 'ahadan', 'tanwin'),
        e('عَلِيْمًا', "'aliiman", 'tanwin'), e('حَكِيْمًا', 'hakiiman', 'tanwin'), e('غَفُوْرًا', 'ghofuuran', 'tanwin'),
        e('رَحِيْمًا', 'rohiiman', 'tanwin'), e('سَمِيْعًا', "samii'an", 'tanwin'), e('بَصِيْرًا', 'bashiiran', 'tanwin'),
        e('كَثِيْرًا', 'katsiiran', 'tanwin'), e('عَظِيْمًا', "'azhiiman", 'tanwin'), e('كَرِيْمًا', 'kariiman', 'tanwin'),
        e('سَبِيْلًا', 'sabiilan', 'tanwin'), e('قَلِيْلًا', 'qoliilan', 'tanwin'), e('رَسُوْلًا', 'rosuulan', 'tanwin'),
        e('كِتَابًا', 'kitaaban', 'tanwin'), e('حِسَابًا', 'hisaaban', 'tanwin'), e('شَرَابًا', 'syarooban', 'tanwin'),
      ],
    },
    {
      title: 'Tanwin Kasratain (ـٍ — in) & Dhammatain (ـٌ — un)',
      pokok: ['بٍ  —  بٌ', 'كِتَابٍ  ·  عَلِيْمٌ'],
      hint: 'Kasratain = "in" · Dhammatain = "un"',
      tag: 'Kasratain & Dhammatain',
      note: 'Latih ketiga-tiga bunyi Tanwin (an, in, un) supaya tidak tertukar antara baris bawah dua dan depan dua.',
      focus: '3 Jenis Tanwin',
      pageType: 'tanwin',
      entries: [
        e('بً  بٍ  بٌ', 'ban bin bun', 'tanwin'), e('كِتَابٍ', 'kitaabin', 'tanwin'), e('رَسُوْلٍ', 'rosuulin', 'tanwin'),
        e('عَذَابٍ', "'adzaabin", 'tanwin'), e('نَعِيْمٍ', "na'iimin", 'tanwin'), e('عَلِيْمٌ', "'aliimun", 'tanwin'),
        e('حَكِيْمٌ', 'hakiimun', 'tanwin'), e('غَفُوْرٌ', 'ghofuurun', 'tanwin'), e('رَحِيْمٌ', 'rohiimun', 'tanwin'),
        e('سَمِيْعٌ', "samii'un", 'tanwin'), e('بَصِيْرٌ', 'bashiirun', 'tanwin'), e('قَدِيْرٌ', 'qodiirun', 'tanwin'),
        e('اَلِيْمٌ', 'aliimun', 'tanwin'), e('عَظِيْمٍ', "'azhiimin", 'tanwin'), e('كَرِيْمٍ', 'kariimin', 'tanwin'),
        e('صِرَاطٍ', 'shiroothin', 'tanwin'), e('مُبِيْنٌ', 'mubiinun', 'tanwin'), e('سَلَامٌ', 'salaamun', 'tanwin'),
      ],
    },
    {
      title: 'Huruf Layyin (اَوْ / اَيْ)',
      pokok: ['خَوْفٍ', 'بَيْتٍ', 'يَوْمٍ'],
      hint: 'Fathah + Waw/Ya sukun dibaca lembut & licin (aw / ay)',
      tag: 'Layyin',
      note: 'Bacaan Layyin hendaklah lembut dan tidak ditarik atau disentak.',
      focus: 'Huruf Layyin',
      pageType: 'tanwin',
      entries: [
        e('خَوْفٍ', 'khowfin', 'layyin'), e('بَيْتٍ', 'baytin', 'layyin'), e('قَوْمٍ', 'qowmin', 'layyin'),
        e('يَوْمٍ', 'yawmin', 'layyin'), e('عَيْنٍ', "'aynin", 'layyin'), e('لَيْلٍ', 'laylin', 'layyin'),
        e('سَوْفَ', 'sawfa', 'layyin'), e('كَيْفَ', 'kayfa', 'layyin'), e('غَيْرِ', 'ghoyri', 'layyin'),
        e('خَيْرٌ', 'khoyrun', 'layyin'), e('قَوْلًا', 'qowlan', 'layyin'), e('طَيْرًا', 'thoyran', 'layyin'),
        e('عَلَيْهِ', "'alayhi", 'layyin'), e('اِلَيْهِ', 'ilayhi', 'layyin'), e('فَوْقَ', 'fawqo', 'layyin'),
        e('حَوْلَ', 'hawla', 'layyin'), e('شَيْءٍ', 'syay-in', 'layyin'), e('صَيْفِ', 'shoyfi', 'layyin'),
      ],
    },
    {
      title: 'Tanda Mati / Sukun (Mim, Lam & Nun Mati)',
      pokok: ['اَلْحَمْدُ', 'اَنْعَمْتَ', 'مِنْ خَوْفٍ'],
      hint: 'Huruf bertanda sukun (ـْ) dimatikan dengan jelas tanpa melantun',
      tag: 'Sukun & Izhar',
      note: 'PENTING: Huruf Mim, Lam, Nun, Sin, Syin, Ain dan Ha yang bertanda mati TIDAK boleh melantun (bukan Qalqalah).',
      focus: 'Sukun Tanpa Lantunan',
      pageType: 'tajwid',
      entries: [
        e('اَلْحَمْدُ', 'al-hamdu', 'sukun'), e('اَلْعَالَمِيْنَ', "al-'aalamiina", 'sukun'), e('اَنْعَمْتَ', "an-'amta", 'sukun'),
        e('لَهُمْ', 'lahum', 'sukun'), e('عَلَيْهِمْ', "'alayhim", 'sukun'), e('مِنْ خَوْفٍ', 'min khowfin', 'sukun'),
        e('مِنْ غَيْرِ', 'min ghoyri', 'sukun'), e('عَنْهُمْ', "'anhum", 'sukun'), e('يَسْمَعُ', "yasma'u", 'sukun'),
        e('يَشْهَدُ', 'yasyhadu', 'sukun'), e('يَفْعَلُ', "yaf-'alu", 'sukun'), e('يَعْلَمُ', "ya'-lamu", 'sukun'),
        e('اَسْلَمَ', 'aslama', 'sukun'), e('اَصْلَحَ', 'ashlaha', 'sukun'), e('يَغْفِرُ', 'yaghfiru', 'sukun'),
        e('مِنْ اَجْلِ', 'min ajli', 'sukun'), e('اَرْسَلْنَا', 'arsalnaa', 'sukun'), e('اَنْزَلْنَا', 'anzalnaa', 'sukun'),
      ],
    },
    {
      title: 'Qalqalah — Pantulan 5 Huruf (ق ط ب ج د)',
      pokok: ['قْ  طْ  بْ  جْ  دْ', 'بَاجِدُ قُطْبٍ'],
      hint: 'Hanya 5 huruf (ق ط ب ج د) yang melantun apabila bertanda mati',
      tag: 'Qalqalah',
      note: 'Tunjukkan perbezaan jelas antara huruf Qalqalah (melantun: اَقْ اَطْ اَبْ اَجْ اَدْ) dengan huruf bukan Qalqalah.',
      focus: '5 Huruf Qalqalah',
      pageType: 'tajwid',
      entries: [
        e('اَقْ  اَطْ  اَبْ', 'aq ath ab', 'qalqalah'), e('اَجْ  اَدْ', 'aj ad', 'qalqalah'), e('يَقْطَعُ', "yaq-tho'u", 'qalqalah'),
        e('يَدْخُلُ', 'yad-khulu', 'qalqalah'), e('يَجْعَلُ', "yaj-'alu", 'qalqalah'), e('اَبْتَرُ', 'ab-taru', 'qalqalah'),
        e('اَقْرَبُ', 'aq-robu', 'qalqalah'), e('اَطْعَمَ', "ath-'ama", 'qalqalah'), e('خَلَقْنَا', 'kholaq-naa', 'qalqalah'),
        e('قَبْلُ', 'qob-lu', 'qalqalah'), e('حَبْلٌ', 'hab-lun', 'qalqalah'), e('فَجْرٍ', 'faj-rin', 'qalqalah'),
        e('قَدْرٍ', 'qod-rin', 'qalqalah'), e('لَقَدْ', 'laqod', 'qalqalah'), e('يُبْدِئُ', 'yub-di-u', 'qalqalah'),
        e('نَجْعَلُ', "naj-'alu", 'qalqalah'), e('سَبْحًا', 'sab-han', 'qalqalah'), e('صَبْرًا', 'shob-ran', 'qalqalah'),
      ],
    },
  ]

  const specs: CuratedPageSpec[] = []
  const repeats = [6, 4, 4, 8, 8] // sum = 30 pages
  lessons.forEach((l, li) => {
    const count = repeats[li]
    for (let r = 0; r < count; r++) {
      const shift = (r * 4) % l.entries.length
      const rotated = [...l.entries.slice(shift), ...l.entries.slice(0, shift)]
      specs.push({
        titleMs: r === 0 ? l.title : `${l.title} (Latihan ${r + 1})`,
        pokok: r === 0 ? l.pokok : rotated.slice(0, 3).map((x) => x.a),
        pokokHint: l.hint,
        ruleTag: l.tag,
        teacherNote: l.note,
        pageType: l.pageType,
        ruleFocus: l.focus,
        entries: rotated,
      })
    }
  })

  // Page 31: Ulangan Campuran Jilid 4
  specs.push({
    titleMs: "Ulangan Campuran Iqra' 4",
    pokok: ['اَلْحَمْدُ', 'لَقَدْ خَلَقْنَا', 'غَفُوْرٌ رَحِيْمٌ'],
    pokokHint: 'Gabungan Tanwin, Layyin, Sukun & Qalqalah',
    ruleTag: 'Persediaan EBTA',
    teacherNote: 'Pastikan lantunan Qalqalah hanya berlaku pada huruf ق ط ب ج د, bukan pada huruf sukun lain.',
    pageType: 'tajwid',
    ruleFocus: 'Ulangan Jilid 4',
    entries: [
      e('اَلْحَمْدُ لِلّٰهِ', 'al-hamdu lillaahi', 'sukun'), e('لَقَدْ خَلَقْنَا', 'laqod kholaq-naa', 'qalqalah'), e('مِنْ خَوْفٍ', 'min khowfin', 'layyin'),
      e('عَلِيْمًا حَكِيْمًا', "'aliiman hakiiman", 'tanwin'), e('يَدْخُلُوْنَ فِيْ', 'yad-khuluuna fii', 'qalqalah'), e('اَطْعَمَهُمْ', "ath-'amahum", 'qalqalah'),
      e('سَمِيْعٌ عَلِيْمٌ', "samii'un 'aliimun", 'tanwin'), e('يَوْمٍ عَظِيْمٍ', "yawmin 'azhiimin", 'layyin'), e('اَنْعَمْتَ عَلَيْهِمْ', "an-'amta 'alayhim", 'sukun'),
      e('وَلَا خَوْفٌ', 'walaa khowfun', 'layyin'), e('مِنْ قَبْلُ', 'min qob-lu', 'qalqalah'), e('فِيْ لَيْلَةِ قَدْرٍ', 'fii laylati qod-rin', 'qalqalah'),
      e('خَيْرٌ وَأَبْقٰى', 'khoyrun wa ab-qoo', 'qalqalah'), e('يَسْمَعُ وَيُبْصِرُ', "yasma'u wayub-shiru", 'qalqalah'), e('غَفُوْرًا رَحِيْمًا', 'ghofuuran rohiiman', 'tanwin'),
      e('مِنْ غَيْرِ حِسَابٍ', 'min ghoyri hisaabin', 'sukun'), e('اَلْمُفْلِحُوْنَ', 'al-muflihuuna', 'sukun'), e('قَوْلًا سَدِيْدًا', 'qowlan sadiidan', 'tanwin'),
    ],
  })

  // Page 32: Evaluasi / EBTA Iqra' 4
  specs.push({
    titleMs: "Evaluasi (EBTA) Iqra' 4",
    pokok: ['اِخْتِبَار', "اِقْرَأْ ٤"],
    pokokHint: 'Ujian Akhir Jilid 4 — Tanpa Panduan Rumi',
    ruleTag: 'EBTA Jilid 4',
    teacherNote: "Syarat naik ke Iqra' 5: Tanwin tepat, huruf sukun selain Qalqalah tidak melantun, dan Qalqalah jelas.",
    pageType: 'evaluasi',
    rowsCount: 7,
    isEvaluasi: true,
    ruleFocus: 'EBTA Jilid 4',
    entries: [
      e('اَنْعَمْتَ عَلَيْهِمْ', "an-'amta 'alayhim", 'sukun'), e('لَقَدْ خَلَقْنَا', 'laqod kholaq-naa', 'qalqalah'), e('مِنْ خَوْفٍ', 'min khowfin', 'layyin'),
      e('اَلْحَمْدُ لِلّٰهِ', 'al-hamdu lillaahi', 'sukun'), e('سَمِيْعٌ بَصِيْرٌ', "samii'un bashiirun", 'tanwin'), e('يَقْطَعُوْنَ', "yaq-tho'uuna", 'qalqalah'),
      e('خَيْرٌ لَكُمْ', 'khoyrun lakum', 'layyin'), e('اَبْصَارُهُمْ', 'ab-shooruhum', 'qalqalah'), e('عَذَابٌ اَلِيْمٌ', "'adzaabun aliimun", 'tanwin'),
      e('يَجْعَلُ لَكُمْ', "yaj-'alu lakum", 'qalqalah'), e('اَطْعَمَهُمْ', "ath-'amahum", 'qalqalah'), e('مِنْ غَيْرِ سُوْءٍ', 'min ghoyri suu-in', 'sukun'),
      e('فَجْرٍ وَقَدْرٍ', 'faj-rin waqod-rin', 'qalqalah'), e('غَفُوْرًا شَكُوْرًا', 'ghofuuran syakuuran', 'tanwin'), e('يَدْخُلُوْنَ', 'yad-khuluuna', 'qalqalah'),
      e('عَيْنٍ جَارِيَةٍ', "'aynin jaariyatin", 'layyin'), e('اَسْلَمَ وَجْهَهُۥ', 'aslama waj-hahuu', 'qalqalah'), e('سَوْفَ يَعْلَمُوْنَ', "sawfa ya'-lamuuna", 'layyin'),
      e('حَبْلٌ مِنْ', 'hab-lun min', 'qalqalah'), e('صَبْرًا جَمِيْلًا', 'shob-ran jamiilan', 'tanwin'), e('نَعِيْمٍ مُقِيْمٍ', "na'iimin muqiimin", 'tanwin'),
    ],
  })

  return materializeBook(4, specs)
}

// ─── BOOK 5: Alif Lam, Waqaf, Tasydid, Ghunnah, Idgham, Mad Far'i & Jalalah ──
function buildBook5Pages(): IqraBookPage[] {
  const lessons: Array<{
    title: string
    pokok: string[]
    hint: string
    tag: string
    note: string
    focus: string
    entries: RawEntry[]
  }> = [
    {
      title: 'Alif Lam Qamariyah & Syamsiyah',
      pokok: ['اَلْقَمَرُ  ·  اَلشَّمْسُ', 'وَالضُّحٰى  ·  وَاللَّيْلِ'],
      hint: 'Qamariyah: Lam dibaca jelas · Syamsiyah: terus masuk ke huruf bersabdu',
      tag: 'Alif Lam',
      note: 'Apabila wasal (bersambung), Hamzah Wasal di tengah tidak dibaca: وَالْقَمَرُ (wal-qomaru), وَالشَّمْسُ (wasy-syamsu).',
      focus: 'Qamariyah & Syamsiyah',
      entries: [
        e('اَلْكِتَابُ', 'al-kitaabu', 'lam'), e('اَلْقَمَرُ', 'al-qomaru', 'lam'), e('اَلْحَكِيْمُ', 'al-hakiimu', 'lam'),
        e('اَلشَّمْسُ', 'asy-syamsu', 'lam'), e('اَلرَّحْمٰنُ', 'ar-rohmaanu', 'lam'), e('اَلنَّاسُ', 'an-naasu', 'lam'),
        e('وَالْقَمَرِ', 'wal-qomari', 'lam'), e('وَالشَّمْسِ', 'wasy-syamsi', 'lam'), e('وَالضُّحٰى', 'wadh-dhuhaa', 'lam'),
        e('وَاللَّيْلِ', 'wal-layli', 'lam'), e('وَالتِّيْنِ', 'wat-tiini', 'lam'), e('وَالزَّيْتُوْنِ', 'waz-zaytuuni', 'lam'),
        e('فِي الْاَرْضِ', 'fil-ardhi', 'lam'), e('فِي الصُّدُوْرِ', 'fish-shuduuri', 'lam'), e('مِنَ السَّمَاءِ', 'minas-samaa-i', 'lam'),
        e('بِالْحَقِّ', 'bil-haqqi', 'lam'), e('اَلصِّرَاطَ', 'ash-shirootho', 'lam'), e('اَلْمُسْتَقِيْمَ', 'al-mustaqiima', 'lam'),
      ],
    },
    {
      title: 'Cara Waqaf (Berhenti Di Hujung Ayat)',
      pokok: ['رَحْمَةٌ ← رَحْمَهْ', 'عَلِيْمًا ← عَلِيْمَا'],
      hint: 'Huruf akhir disukunkan · Ta Marbutah jadi Ha · Fathatain jadi Mad 2 harakat',
      tag: 'Hukum Waqaf',
      note: 'Latih 3 hukum Waqaf utama: mati biasa (الْعَالَمِيْنْ), Ta Marbutah jadi Ha mati (جَنَّهْ), dan Mad \'Iwad (حَكِيْمَا).',
      focus: 'Cara Waqaf',
      entries: [
        e('اَلْعَالَمِيْنَ', "al-'aalamiin", 'waqaf'), e('اَلرَّحِيْمِ', 'ar-rohiim', 'waqaf'), e('نَسْتَعِيْنُ', "nasta'iin", 'waqaf'),
        e('رَحْمَةٌ', 'rohmah', 'waqaf'), e('جَنَّةٌ', 'jannah', 'waqaf'), e('نِعْمَةٌ', "ni'mah", 'waqaf'),
        e('عَلِيْمًا', "'aliimaa", 'waqaf'), e('حَكِيْمًا', 'hakiimaa', 'waqaf'), e('غَفُوْرًا', 'ghofuuroo', 'waqaf'),
        e('اَحَدٌ', 'ahad', 'waqaf'), e('اَلصَّمَدُ', 'ash-shomad', 'waqaf'), e('يُوْلَدْ', 'yuulad', 'waqaf'),
        e('اَلْفَلَقِ', 'al-falaq', 'waqaf'), e('وَقَبَ', 'waqob', 'waqaf'), e('حَسَدَ', 'hasad', 'waqaf'),
        e('اَلْقَارِعَةُ', "al-qoori'ah", 'waqaf'), e('مَشْهُوْدٌ', 'masyhuud', 'waqaf'), e('كَبِيْرًا', 'kabiiroo', 'waqaf'),
      ],
    },
    {
      title: 'Tasydid / Sabdu (ـّ) & Ghunnah (نّ  مّ)',
      pokok: ['اِنَّ  ·  ثُمَّ  ·  عَمَّ', 'رَبِّ  ·  حَقَّ'],
      hint: 'Huruf bersabdu ditekan · Nun & Mim bersabdu didengungkan 2 harakat (Ghunnah)',
      tag: 'Tasydid & Ghunnah',
      note: 'Tahan dengung 2 harakat setiap kali bertemu Nun Sabdu (نّ) atau Mim Sabdu (مّ).',
      focus: 'Sabdu & Ghunnah',
      entries: [
        e('اِنَّ', 'inna (dengung)', 'ghunnah'), e('اَنَّ', 'anna (dengung)', 'ghunnah'), e('ثُمَّ', 'tsumma (dengung)', 'ghunnah'),
        e('عَمَّ', "'amma (dengung)", 'ghunnah'), e('جَنَّةٍ', 'jannatin', 'ghunnah'), e('اُمَّةٌ', 'ummatun', 'ghunnah'),
        e('مِنَ الْجِنَّةِ', 'minal-jinnati', 'ghunnah'), e('وَالنَّاسِ', 'wan-naasi', 'ghunnah'), e('اِنَّا اَعْطَيْنَاكَ', "innaa a'-thoynaaka", 'ghunnah'),
        e('رَبِّ الْعَالَمِيْنَ', "robbil-'aalamiin", 'shaddah'), e('حَقَّ', 'haqqo', 'shaddah'), e('يُحِبُّ', 'yuhibbu', 'shaddah'),
        e('تَبَّتْ', 'tabbat', 'shaddah'), e('اِيَّاكَ', 'iyyaaka', 'shaddah'), e('كَلَّا', 'kallaa', 'shaddah'),
        e('فَاَمَّا', 'fa-ammaa', 'ghunnah'), e('لَظَنَّ', 'lazhonna', 'ghunnah'), e('مِمَّا', 'mimmaa', 'ghunnah'),
      ],
    },
    {
      title: 'Idgham Bighunnah (ي ن م و) & Bilaghunnah (ل ر)',
      pokok: ['مِنْ يَّقُوْلُ  ·  مِنْ مَّاءٍ', 'مِنْ رَّبِّهِمْ  ·  مِنْ لَّدُنْهُ'],
      hint: 'ي ن م و = masuk dengan dengung 2 harakat · ل ر = masuk tanpa dengung',
      tag: 'Idgham',
      note: 'Nun mati atau Tanwin terus dileburkan ke dalam huruf selepasnya. Dengung hanya untuk ي ن م و.',
      focus: 'Idgham Bi & Bila Ghunnah',
      entries: [
        e('مِنْ يَّقُوْلُ', 'miy-yaquulu', 'idgham'), e('مِنْ نِّعْمَةٍ', "min-ni'matin", 'idgham'), e('مِنْ مَّاءٍ', 'mim-maa-in', 'idgham'),
        e('مِنْ وَّرَائِهِمْ', 'miw-waroo-ihim', 'idgham'), e('خَيْرًا يَّرَهُۥ', 'khoyroy-yarohuu', 'idgham'), e('يَوْمَئِذٍ نَّاعِمَةٌ', "yawma-idzin-naa'imah", 'idgham'),
        e('صُحُفًا مُّطَهَّرَةً', 'shuhufam-muthohharoh', 'idgham'), e('وَالِدٍ وَّمَا', 'waalidiw-wamaa', 'idgham'), e('مِنْ لَّدُنْهُ', 'mil-ladunhu', 'idgham'),
        e('مِنْ رَّبِّهِمْ', 'mir-robbihim', 'idgham'), e('هُدًى لِّلْمُتَّقِيْنَ', 'hudal-lilmuttaqiin', 'idgham'), e('غَفُوْرٌ رَّحِيْمٌ', 'ghofuurur-rohiim', 'idgham'),
        e('مَالًا لُّبَدًا', 'maalal-lubadaa', 'idgham'), e('مِنْ رَّسُوْلٍ', 'mir-rosuulin', 'idgham'), e('فَوَيْلٌ لِّلْمُصَلِّيْنَ', 'fawaylul-lilmusholliin', 'idgham'),
        e('مِنْ وَّلِيٍّ', 'miw-waliyyin', 'idgham'), e('عَامِلَةٌ نَّاصِبَةٌ', "'aamilatun-naashibah", 'idgham'), e('لَهَبٍ وَّتَبَّ', 'lahabiw-watab', 'idgham'),
      ],
    },
    {
      title: 'Mad Wajib Muttasil & Mad Jaiz Munfasil',
      pokok: ['جَآءَ  ·  السَّمَآءِ', 'يَآاَيُّهَا  ·  اِنَّآ اَنْزَلْنَاهُ'],
      hint: 'Tanda panjang ombak (ـٓ) dibaca panjang 4–5 harakat',
      tag: 'Mad 4–5 Harakat',
      note: 'Apabila terdapat tanda panjang (ombak) bertemu Hamzah, panjangkan 4 hingga 5 harakat dengan sekata.',
      focus: 'Mad Wajib & Jaiz',
      entries: [
        e('جَآءَ', 'jaaaa-a', 'mad'), e('شَآءَ', 'syaaaa-a', 'mad'), e('السَّمَآءِ', 'as-samaaaa-i', 'mad'),
        e('اُولٰٓئِكَ', 'ulaaaa-ika', 'mad'), e('مَآءً', 'maaaa-an', 'mad'), e('سُوْٓءٍ', 'suuuu-in', 'mad'),
        e('يَآاَيُّهَا', 'yaaaa-ayyuhaa', 'mad'), e('بِمَآ اُنْزِلَ', 'bimaaaa unzila', 'mad'), e('قَالُوْٓا اٰمَنَّا', 'qooluuuu aamannaa', 'mad'),
        e('اِنَّآ اَعْطَيْنَاكَ', "innaaaa a'-thoynaaka", 'mad'), e('فِيْٓ اَحْسَنِ', 'fiiii ahsani', 'mad'), e('وَمَآ اَدْرَاكَ', 'wamaaaa adrooka', 'mad'),
        e('لَآ اَعْبُدُ', "laaaa a'-budu", 'mad'), e('وَلَآ اَنْتُمْ', 'walaaaa antum', 'mad'), e('حُنَفَآءَ', 'hunafaaaa-a', 'mad'),
        e('شُهَدَآءَ', 'syuhadaaaa-a', 'mad'), e('جَزَآؤُهُمْ', 'jazaaaa-uhum', 'mad'), e('اِذَا جَآءَ', 'idzaa jaaaa-a', 'mad'),
      ],
    },
    {
      title: 'Hukum Lafzul Jalalah (اللّٰهُ — Tebal & Nipis)',
      pokok: ['قَالَ اللّٰهُ  (Tebal)', 'بِسْمِ اللّٰهِ  (Nipis)'],
      hint: 'Sebelum Fathah/Dhammah = Tebal (Looh) · Sebelum Kasrah = Nipis (Laah)',
      tag: 'Lafzul Jalalah',
      note: 'Latih membezakan bunyi tebal "Allaah" selepas baris atas/depan dengan bunyi nipis "Lillaah" selepas baris bawah.',
      focus: 'Tafkhim & Tarqiq Jalalah',
      entries: [
        e('قَالَ اللّٰهُ', 'qoolalloohu (tebal)', 'lam'), e('نَصْرُ اللّٰهِ', 'nashrulloohi (tebal)', 'lam'), e('رَسُوْلُ اللّٰهِ', 'rosuululloohi (tebal)', 'lam'),
        e('هُوَ اللّٰهُ', 'huwalloohu (tebal)', 'lam'), e('شَآءَ اللّٰهُ', 'syaaa-alloohu (tebal)', 'lam'), e('عَبْدُ اللّٰهِ', "'abdulloohi (tebal)", 'lam'),
        e('بِسْمِ اللّٰهِ', 'bismillaahi (nipis)', 'lam'), e('فِيْ دِيْنِ اللّٰهِ', 'fii diinillaahi (nipis)', 'lam'), e('اَلْحَمْدُ لِلّٰهِ', 'al-hamdu lillaahi (nipis)', 'lam'),
        e('اَمْرِ اللّٰهِ', 'amrillaahi (nipis)', 'lam'), e('عِنْدِ اللّٰهِ', "'indillaahi (nipis)", 'lam'), e('سَبِيْلِ اللّٰهِ', 'sabiilillaahi (nipis)', 'lam'),
        e('وَاللّٰهُ عَلِيْمٌ', "walloohu 'aliim", 'lam'), e('اِنَّ اللّٰهَ', 'innallooha', 'lam'), e('بِاِذْنِ اللّٰهِ', 'bi-idznillaahi', 'lam'),
        e('خَلْقِ اللّٰهِ', 'kholqillaahi', 'lam'), e('رَحْمَةُ اللّٰهِ', 'rohmatulloohi', 'lam'), e('فَضْلُ اللّٰهِ', 'fadhlulloohi', 'lam'),
      ],
    },
  ]

  const specs: CuratedPageSpec[] = []
  const repeats = [5, 5, 6, 6, 5, 3] // sum = 30 pages
  lessons.forEach((l, li) => {
    const count = repeats[li]
    for (let r = 0; r < count; r++) {
      const shift = (r * 4) % l.entries.length
      const rotated = [...l.entries.slice(shift), ...l.entries.slice(0, shift)]
      specs.push({
        titleMs: r === 0 ? l.title : `${l.title} (Latihan ${r + 1})`,
        pokok: r === 0 ? l.pokok : rotated.slice(0, 2).map((x) => x.a),
        pokokHint: l.hint,
        ruleTag: l.tag,
        teacherNote: l.note,
        pageType: 'tajwid',
        ruleFocus: l.focus,
        entries: rotated,
      })
    }
  })

  // Page 31: Ulangan Campuran Jilid 5
  specs.push({
    titleMs: "Ulangan Mantap Iqra' 5",
    pokok: ['بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ', 'اِذَا جَآءَ نَصْرُ اللّٰهِ'],
    pokokHint: 'Gabungan Alif Lam, Ghunnah, Idgham, Mad Far\'i & Lafzul Jalalah',
    ruleTag: 'Persediaan EBTA',
    teacherNote: 'Semak setiap dengung 2 harakat, Mad 4–5 harakat, dan waqaf hujung kalimah.',
    pageType: 'tajwid',
    cols: 2,
    ruleFocus: 'Ulangan Jilid 5',
    entries: [
      e('بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ', 'bismillaahir-rohmaanir-rohiim', 'lam'),
      e('اَلْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِيْنَ', "al-hamdu lillaahi robbil-'aalamiin", 'lam'),
      e('اِذَا جَآءَ نَصْرُ اللّٰهِ وَالْفَتْحُ', 'idzaa jaaa-a nashrulloohi wal-fath', 'mad'),
      e('اِنَّا اَعْطَيْنَاكَ الْكَوْثَرَ', "innaa a'-thoynaakal-kawtsar", 'ghunnah'),
      e('فَوَيْلٌ لِّلْمُصَلِّيْنَ', 'fawaylul-lilmusholliin', 'idgham'),
      e('مِنْ رَّبِّهِمْ غَفُوْرٌ رَّحِيْمٌ', 'mir-robbihim ghofuurur-rohiim', 'idgham'),
      e('يَآاَيُّهَا الَّذِيْنَ اٰمَنُوْا', 'yaaaa-ayyuhal-ladziina aamanuu', 'mad'),
      e('وَالضُّحٰى وَاللَّيْلِ اِذَا سَجٰى', 'wadh-dhuhaa wal-layli idzaa sajaa', 'lam'),
      e('قُلْ هُوَ اللّٰهُ اَحَدٌ', 'qul huwalloohu ahad', 'qalqalah'),
      e('اَللّٰهُ الصَّمَدُ', 'alloohush-shomad', 'lam'),
      e('عَمَّ يَتَسَآءَلُوْنَ', "'amma yatasaaaa-aluun", 'ghunnah'),
      e('مِنَ الْجِنَّةِ وَالنَّاسِ', 'minal-jinnati wan-naas', 'ghunnah'),
    ],
  })

  // Page 32: Evaluasi / EBTA Iqra' 5
  specs.push({
    titleMs: "Evaluasi (EBTA) Iqra' 5",
    pokok: ['اِخْتِبَار', "اِقْرَأْ ٥"],
    pokokHint: 'Ujian Akhir Jilid 5 — Tanpa Panduan Rumi',
    ruleTag: 'EBTA Jilid 5',
    teacherNote: "Syarat naik ke Iqra' 6: Lancar Alif Lam, Waqaf, Sabdu/Ghunnah, Idgham, Mad 4–5 harakat, dan tebal-nipis Lafzul Jalalah.",
    pageType: 'evaluasi',
    cols: 2,
    rowsCount: 7,
    isEvaluasi: true,
    ruleFocus: 'EBTA Jilid 5',
    entries: [
      e('بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ', 'bismillaahir-rohmaanir-rohiim', 'lam'),
      e('اِنَّ اللّٰهَ غَفُوْرٌ رَّحِيْمٌ', 'innallooha ghofuurur-rohiim', 'ghunnah'),
      e('اِذَا جَآءَ نَصْرُ اللّٰهِ', 'idzaa jaaa-a nashrulloohi', 'mad'),
      e('فِيْ دِيْنِ اللّٰهِ اَفْوَاجًا', 'fii diinillaahi afwaajaa', 'waqaf'),
      e('مِنْ يَّقُوْلُ اٰمَنَّا', 'miy-yaquulu aamannaa', 'idgham'),
      e('هُدًى لِّلْمُتَّقِيْنَ', 'hudal-lilmuttaqiin', 'idgham'),
      e('يَآاَيُّهَا النَّاسُ اعْبُدُوْا', "yaaaa-ayyuhan-naasu'-buduu", 'mad'),
      e('وَالضُّحٰى وَاللَّيْلِ', 'wadh-dhuhaa wal-layli', 'lam'),
      e('ثُمَّ رَدَدْنَاهُ اَسْفَلَ', 'tsumma rodad-naahu asfala', 'ghunnah'),
      e('جَزَآؤُهُمْ عِنْدَ رَبِّهِمْ', "jazaaaa-uhum 'inda robbihim", 'mad'),
      e('مِنْ مَّاءٍ مَّهِيْنٍ', 'mim-maa-im-mahiin', 'idgham'),
      e('رَحْمَةٌ مِّنْ رَّبِّكَ', 'rohmatum-mir-robbika', 'idgham'),
      e('وَاللّٰهُ سَمِيْعٌ عَلِيْمٌ', "walloohu samii'un 'aliim", 'lam'),
      e('تَبَّتْ يَدَآ اَبِيْ لَهَبٍ وَّتَبَّ', 'tabbat yadaaa abii lahabiw-watab', 'shaddah'),
    ],
  })

  return materializeBook(5, specs)
}

// ─── BOOK 6: Iqlab, Ikhfa', Mim Mati, Waqaf Signs, Fawatihussuwar & Quran ───
function buildBook6Pages(): IqraBookPage[] {
  const lessons: Array<{
    title: string
    pokok: string[]
    hint: string
    tag: string
    note: string
    focus: string
    pageType: IqraPageKind
    cols: number
    entries: RawEntry[]
  }> = [
    {
      title: 'Hukum Iqlab (Nun Mati / Tanwin + ب)',
      pokok: ['مِنْ بَعْدِ', 'سَمِيْعٌ بَصِيْرٌ'],
      hint: 'Tukarkan bunyi Nun/Tanwin kepada Mim berserta dengung 2 harakat',
      tag: 'Iqlab',
      note: 'Rapatkan bibir dengan lembut tanpa ditekan kuat ketika menyebut bunyi Mim dengung 2 harakat.',
      focus: 'Iqlab',
      pageType: 'tajwid',
      cols: 3,
      entries: [
        e('مِنْ بَعْدِ', "mim-ba'di", 'iqlab'), e('سَمِيْعٌ بَصِيْرٌ', "samii'um-bashiir", 'iqlab'), e('اَنْبِئْهُمْ', 'ambi-hum', 'iqlab'),
        e('يُنْبِتُ', 'yum-bitu', 'iqlab'), e('لَيُنْبَذَنَّ', 'layum-badzanna', 'iqlab'), e('ذَنْبٍ', 'dzam-bin', 'iqlab'),
        e('عَلِيْمٌ بِذَاتِ', "'aliimum-bidzaati", 'iqlab'), e('مِنْ بَيْنِ', 'mim-bayni', 'iqlab'), e('فَمَنْ بَغٰى', 'famam-baghoo', 'iqlab'),
        e('وَمَنْ بَخِلَ', 'wamam-bakhila', 'iqlab'), e('سُنْبُلَةٍ', 'sum-bulatin', 'iqlab'), e('خَبِيْرٌ بِمَا', 'khobiirum-bimaa', 'iqlab'),
        e('كِرَامٍ بَرَرَةٍ', 'kiroomim-baroroh', 'iqlab'), e('بِاَيِّ ذَنْبٍ', 'bi-ayyi dzam-bin', 'iqlab'), e('مِنْ بَعْدِ مَا', "mim-ba'di maa", 'iqlab'),
        e('جَزَآءً بِمَا', 'jazaaaa-am-bimaa', 'iqlab'), e('شَهِيْدٌ بِمَا', 'syahiidum-bimaa', 'iqlab'), e('تَنْبُتُ', 'tam-butu', 'iqlab'),
      ],
    },
    {
      title: "Hukum Ikhfa' Haqiqi (15 Huruf)",
      pokok: ['مِنْ تَحْتِهَا', 'مِنْ شَرِّ', 'مِنْ قَبْلِ'],
      hint: 'Sembunyikan bunyi Nun/Tanwin berserta dengung 2 harakat bersedia ke huruf depan',
      tag: "Ikhfa' Haqiqi",
      note: "Ikhfa' dibaca samar & berdengung 2 harakat. Tebalkan dengung sebelum huruf ص ض ط ظ ق.",
      focus: "Ikhfa' Haqiqi",
      pageType: 'tajwid',
      cols: 3,
      entries: [
        e('مِنْ تَحْتِهَا', 'min-tahtihaa', 'ikhfa'), e('مِنْ شَرِّ', 'min-syarri', 'ikhfa'), e('مِنْ قَبْلِ', 'ming-qobli', 'ikhfa'),
        e('مِنْ دُوْنِ', 'min-duuni', 'ikhfa'), e('اَنْفُسَهُمْ', 'an-fusahum', 'ikhfa'), e('كُنْتُمْ', 'kun-tum', 'ikhfa'),
        e('يَنْظُرُوْنَ', 'yan-zhuruun', 'ikhfa'), e('مِنْ فَضْلِهِ', 'min-fadhlihi', 'ikhfa'), e('مِنْ صَلْصَالٍ', 'min-sholshoolin', 'ikhfa'),
        e('مِنْ طِيْنٍ', 'min-thiinin', 'ikhfa'), e('مِنْ ذَهَبٍ', 'min-dzahabin', 'ikhfa'), e('مِنْ ثَمَرَةٍ', 'min-tsamarotin', 'ikhfa'),
        e('مِنْ جُوْعٍ', "min-juu'in", 'ikhfa'), e('مِنْ كِتَابٍ', 'ming-kitaabin', 'ikhfa'), e('مِنْ سُوْءٍ', 'min-suu-in', 'ikhfa'),
        e('مِنْ ضُرٍّ', 'min-dhurrin', 'ikhfa'), e('مِنْ زَكَاةٍ', 'min-zakaatin', 'ikhfa'), e('اَلْاِنْسَانَ', 'al-insaana', 'ikhfa'),
      ],
    },
    {
      title: "Hukum Mim Mati (Ikhfa' Syafawi, Idgham Mimi & Izhar)",
      pokok: ['تَرْمِيْهِمْ بِحِجَارَةٍ', 'لَهُمْ مَّغْفِرَةٌ', 'لَكُمْ دِيْنُكُمْ'],
      hint: 'Mim + Ba = dengung · Mim + Mim = masuk dengung · Lain-lain = jelas tanpa dengung',
      tag: 'Hukum Mim Mati',
      note: 'Bezakan Mim mati bertemu Ba/Mim (berdengung 2 harakat) dengan Mim mati bertemu huruf lain (jelas tanpa dengung).',
      focus: 'Mim Sakinah',
      pageType: 'tajwid',
      cols: 2,
      entries: [
        e('تَرْمِيْهِمْ بِحِجَارَةٍ', 'tarmiihim-bihijaaroh', 'ikhfa'), e('رَبَّهُمْ بِهِمْ', 'robbahum-bihim', 'ikhfa'),
        e('وَمَا هُمْ بِمُؤْمِنِيْنَ', 'wamaa hum-bimu-miniin', 'ikhfa'), e('فَاحْكُمْ بَيْنَهُمْ', 'fahkum-baynahum', 'ikhfa'),
        e('لَهُمْ مَّغْفِرَةٌ', 'lahum-maghfiroh', 'idgham'), e('اَطْعَمَهُمْ مِّنْ جُوْعٍ', "ath-'amahum-min-juu'", 'idgham'),
        e('عَلَيْهِمْ مُّؤْصَدَةٌ', "'alayhim-mu-shodah", 'idgham'), e('كَمْ مِّنْ فِئَةٍ', 'kam-min-fi-atin', 'idgham'),
        e('لَكُمْ دِيْنُكُمْ', 'lakum diinukum', 'sukun'), e('هُمْ فِيْهَا خَالِدُوْنَ', 'hum fiihaa khooliduun', 'sukun'),
        e('اَلَمْ نَشْرَحْ لَكَ', 'alam nasyroh laka', 'sukun'), e('عَلَيْهِمْ وَلَا الضَّآلِّيْنَ', "'alayhim waladh-dhooolliin", 'sukun'),
      ],
    },
    {
      title: 'Tanda Waqaf Al-Quran & Huruf Muqatta\'ah (Fawatihussuwar)',
      pokok: ['الٓمٓ  ·  يٰسٓ  ·  حٰمٓ', 'م  ·  لا  ·  ج  ·  قلى  ·  صلى'],
      hint: 'Huruf pembuka surah dibaca nama huruf asalnya (2 atau 6 harakat)',
      tag: 'Fawatih & Waqaf',
      note: 'Huruf bertanda ombak panjang (الٓمٓ) dibaca 6 harakat: Alif — Laaaaaam-Miiiiiiim (disertai dengung 2 harakat).',
      focus: 'Muqatta\'ah & Waqaf',
      pageType: 'tajwid',
      cols: 3,
      entries: [
        e('الٓمٓ', 'alif laaaam-miiiim', 'mad'), e('الٓرٰ', 'alif laaaam-roo', 'mad'), e('حٰمٓ', 'haa-miiiim', 'mad'),
        e('يٰسٓ', 'yaa-siiiin', 'mad'), e('طٰهٰ', 'thoo-haa', 'mad'), e('طٰسٓمٓ', 'thoo-siiiim-miiiim', 'mad'),
        e('كٓهٰيٰعٓصٓ', "kaaaaf-haa-yaa-'aaaain-shooood", 'mad'), e('قٓ', 'qoooof', 'mad'), e('نٓ', 'nuuuun', 'mad'),
        e('م (Waqaf Lazim)', 'Mesti berhenti', 'waqaf'), e('لا (Laa Waqaf)', 'Jangan berhenti', 'waqaf'), e('قلى (Waqaf Awla)', 'Lebih baik berhenti', 'waqaf'),
        e('صلى (Wasal Awla)', 'Lebih baik sambung', 'waqaf'), e('ج (Waqaf Jaiz)', 'Boleh berhenti / terus', 'waqaf'), e('ۛ ۛ (Mu\'anaqah)', 'Berhenti satu tempat', 'waqaf'),
        e('اَنَا (Pendek)', 'ana (Alif tidak dipanjangkan)', 'waqaf'), e('الٓمٓصٓ', 'alif laaaam-miiiim-shooood', 'mad'), e('طٰسٓ', 'thoo-siiiin', 'mad'),
      ],
    },
    {
      title: 'Bacaan Ayat Al-Quran Rasm Uthmani (Juz Amma)',
      pokok: ['بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ', 'قُلْ اَعُوْذُ بِرَبِّ النَّاسِ'],
      hint: 'Terapkan seluruh tajwid Iqra\' 1–6 terus pada ayat Al-Quran',
      tag: 'Ayat Al-Quran',
      note: 'Baca dengan tartil, tenang, jaga makhraj, dengung 2 harakat, Mad 2/4/6 harakat, dan waqaf hujung ayat.',
      focus: 'Tilawah Rasm Uthmani',
      pageType: 'verses',
      cols: 2,
      entries: [
        e('بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ', 'bismillaahir-rohmaanir-rohiim', 'lam'),
        e('اَلْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِيْنَ', "al-hamdu lillaahi robbil-'aalamiin", 'lam'),
        e('اِيَّاكَ نَعْبُدُ وَاِيَّاكَ نَسْتَعِيْنُ', "iyyaaka na'-budu wa-iyyaaka nasta'iin", 'shaddah'),
        e('اِهْدِنَا الصِّرَاطَ الْمُسْتَقِيْمَ', 'ihdinash-shiroothol-mustaqiim', 'lam'),
        e('وَالْعَصْرِ ۝ اِنَّ الْاِنْسَانَ لَفِيْ خُسْرٍ', "wal-'ashr · innal-insaana lafii khusr", 'ikhfa'),
        e('قُلْ هُوَ اللّٰهُ اَحَدٌ ۝ اَللّٰهُ الصَّمَدُ', 'qul huwalloohu ahad · alloohush-shomad', 'qalqalah'),
        e('قُلْ اَعُوْذُ بِرَبِّ الْفَلَقِ ۝ مِنْ شَرِّ مَا خَلَقَ', "qul a'uudzu birobbil-falaq · min-syarri maa kholaq", 'ikhfa'),
        e('قُلْ اَعُوْذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ', "qul a'uudzu birobbin-naas · malikin-naas", 'ghunnah'),
        e('مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ', 'min-syarril-waswaasil-khonnaas', 'ikhfa'),
        e('لِاِيْلَافِ قُرَيْشٍ ۝ اِيْلَافِهِمْ رِحْلَةَ الشِّتَآءِ وَالصَّيْفِ', "li-iilaafi quroysy · rihlatasy-syitaaa-i wash-shoyf", 'mad'),
        e('فَصَلِّ لِرَبِّكَ وَانْحَرْ ۝ اِنَّ شَانِئَكَ هُوَ الْاَبْتَرُ', 'fasholli lirobbika wan-har · inna syaani-aka huwal-abtar', 'qalqalah'),
        e('قُلْ يَآاَيُّهَا الْكَافِرُوْنَ ۝ لَآ اَعْبُدُ مَا تَعْبُدُوْنَ', "qul yaaaa-ayyuhal-kaafiruun · laaaa a'-budu maa ta'-buduun", 'mad'),
      ],
    },
  ]

  const specs: CuratedPageSpec[] = []
  const repeats = [5, 7, 5, 5, 8] // sum = 30 pages
  lessons.forEach((l, li) => {
    const count = repeats[li]
    for (let r = 0; r < count; r++) {
      const shift = (r * 3) % l.entries.length
      const rotated = [...l.entries.slice(shift), ...l.entries.slice(0, shift)]
      specs.push({
        titleMs: r === 0 ? l.title : `${l.title} (Bahagian ${r + 1})`,
        pokok: r === 0 ? l.pokok : rotated.slice(0, 2).map((x) => x.a),
        pokokHint: l.hint,
        ruleTag: l.tag,
        teacherNote: l.note,
        pageType: l.pageType,
        cols: l.cols,
        ruleFocus: l.focus,
        entries: rotated,
      })
    }
  })

  // Page 31: Ulangan Komprehensif Tajwid Iqra' 1–6
  specs.push({
    titleMs: "Ulangan Komprehensif Iqra' 1–6",
    pokok: ['مِنْ بَعْدِ', 'مِنْ شَرِّ', 'الٓمٓ'],
    pokokHint: 'Semakan semua hukum Nun Mati, Mim Mati, Qalqalah, Mad & Waqaf',
    ruleTag: 'Persediaan EBTA Akhir',
    teacherNote: 'Pastikan bacaan tidak tergesa-gesa. Setiap hukum dengung, qalqalah, dan mad dibaca tepat.',
    pageType: 'verses',
    cols: 2,
    ruleFocus: 'Tajwid Lengkap',
    entries: [
      e('الٓمٓ ۝ ذٰلِكَ الْكِتَابُ لَا رَيْبَ فِيْهِ', 'alif laaaam-miiiim · dzaalikal-kitaabu laa royba fiih', 'mad'),
      e('هُدًى لِّلْمُتَّقِيْنَ', 'hudal-lilmuttaqiin', 'idgham'),
      e('اَلَّذِيْنَ يُؤْمِنُوْنَ بِالْغَيْبِ', 'alladziina yu-minuuna bil-ghoyb', 'layyin'),
      e('وَمِمَّا رَزَقْنَاهُمْ يُنْفِقُوْنَ', 'wamimmaa rozaq-naahum yun-fiquun', 'ikhfa'),
      e('مِنْ بَعْدِ مَا جَآءَتْهُمُ الْبَيِّنَاتُ', "mim-ba'di maa jaaa-at-humul-bayyinaat", 'iqlab'),
      e('تَرْمِيْهِمْ بِحِجَارَةٍ مِّنْ سِجِّيْلٍ', 'tarmiihim-bihijaarotim-min-sijjiil', 'ikhfa'),
      e('اِنَّ الْاِنْسَانَ لَفِيْ خُسْرٍ', 'innal-insaana lafii khusr', 'ikhfa'),
      e('اِلَّا الَّذِيْنَ اٰمَنُوْا وَعَمِلُوا الصَّالِحَاتِ', "illal-ladziina aamanuu wa'amilush-shoolihaat", 'lam'),
      e('وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ', 'watawaashow bil-haqqi watawaashow bish-shobr', 'qalqalah'),
      e('وَلَمْ يَكُنْ لَّهُۥ كُفُوًا اَحَدٌ', 'walam yakul-lahuu kufuwan ahad', 'idgham'),
      e('يَآاَيُّهَا الْاِنْسَانُ مَا غَرَّكَ بِرَبِّكَ الْكَرِيْمِ', 'yaaaa-ayyuhal-insaanu maa ghorroka birobbikal-kariim', 'mad'),
      e('فَاِنَّ مَعَ الْعُسْرِ يُسْرًا', "fa-inna ma'al-'usri yusroo", 'ghunnah'),
    ],
  })

  // Page 32: EVALUASI AKHIR (EBTA) IQRA' 6 — Sedia ke Mushaf Al-Quran!
  specs.push({
    titleMs: "Evaluasi Akhir (EBTA) Iqra' 6",
    pokok: ['اِخْتِبَار نِهَائِي', "اِقْرَأْ ٦"],
    pokokHint: 'Ujian Tamat Iqra\' 1–6 — Sedia Naik ke Mushaf Al-Quran Juzuk 1',
    ruleTag: 'EBTA Akhir',
    teacherNote: "Tahniah! Apabila semua 7 baris di bawah dibaca dengan lancar & bertajwid tanpa bantuan rumi, pelajar layak terus membaca Mushaf Al-Quran.",
    pageType: 'evaluasi',
    cols: 2,
    rowsCount: 7,
    isEvaluasi: true,
    ruleFocus: 'Tamat Iqra 1–6',
    entries: [
      e('بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ', 'bismillaahir-rohmaanir-rohiim', 'lam'),
      e('الٓمٓ ۝ ذٰلِكَ الْكِتَابُ لَا رَيْبَ فِيْهِ', 'alif laaaam-miiiim · dzaalikal-kitaabu laa royba fiih', 'mad'),
      e('مِنْ بَعْدِ وَصِيَّةٍ يُّوْصِيْ بِهَا', "mim-ba'di washiyyatiy-yuushii bihaa", 'iqlab'),
      e('مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ', 'min-syarril-waswaasil-khonnaas', 'ikhfa'),
      e('تَرْمِيْهِمْ بِحِجَارَةٍ مِّنْ سِجِّيْلٍ', 'tarmiihim-bihijaarotim-min-sijjiil', 'ikhfa'),
      e('لَهُمْ مَّغْفِرَةٌ وَّاَجْرٌ كَبِيْرٌ', 'lahum-maghfirotuw-wa-ajrun kabiir', 'idgham'),
      e('لَقَدْ خَلَقْنَا الْاِنْسَانَ فِيْٓ اَحْسَنِ تَقْوِيْمٍ', 'laqod kholaq-nal-insaana fiiii ahsani taq-wiim', 'qalqalah'),
      e('اِنَّ الَّذِيْنَ اٰمَنُوْا وَعَمِلُوا الصَّالِحَاتِ', "innal-ladziina aamanuu wa'amilush-shoolihaat", 'ghunnah'),
      e('جَزَآؤُهُمْ عِنْدَ رَبِّهِمْ جَنَّاتُ عَدْنٍ', "jazaaaa-uhum 'inda robbihim jannaatu 'ad-nin", 'mad'),
      e('تَجْرِيْ مِنْ تَحْتِهَا الْاَنْهَارُ خَالِدِيْنَ فِيْهَا', 'taj-rii min-tahtihal-anhaaru khoolidiina fiihaa', 'ikhfa'),
      e('قُلْ هُوَ اللّٰهُ اَحَدٌ ۝ اَللّٰهُ الصَّمَدُ', 'qul huwalloohu ahad · alloohush-shomad', 'qalqalah'),
      e('لَمْ يَلِدْ وَلَمْ يُوْلَدْ ۝ وَلَمْ يَكُنْ لَّهُۥ كُفُوًا اَحَدٌ', 'lam yalid walam yuulad · walam yakul-lahuu kufuwan ahad', 'qalqalah'),
      e('وَالسَّمَآءِ وَالطَّارِقِ ۝ وَمَآ اَدْرَاكَ مَا الطَّارِقُ', 'was-samaaaa-i wath-thooriq · wamaaaa ad-rooka math-thooriq', 'mad'),
      e('فَصَلِّ لِرَبِّكَ وَانْحَرْ ۝ اِنَّ شَانِئَكَ هُوَ الْاَبْتَرُ', 'fasholli lirobbika wan-har · inna syaani-aka huwal-abtar', 'qalqalah'),
    ],
  })

  return materializeBook(6, specs)
}

// ─── Master Registry (192 Authentic Book Pages) ──────────────────────────────
export const ALL_IQRA_BOOK_PAGES: IqraBookPage[] = [
  ...buildBook1Pages(),
  ...buildBook2Pages(),
  ...buildBook3Pages(),
  ...buildBook4Pages(),
  ...buildBook5Pages(),
  ...buildBook6Pages(),
]

export const IQRA_BOOK_PAGE_MAP: Record<string, IqraBookPage> = Object.fromEntries(
  ALL_IQRA_BOOK_PAGES.map((p) => [`${p.book}-${p.page}`, p])
)

export function getIqraBookTheme(bookId: number): IqraBookTheme {
  return IQRA_BOOK_THEMES.find((b) => b.id === bookId) ?? IQRA_BOOK_THEMES[0]
}

export function getIqraBookPage(book: number, page: number): IqraBookPage {
  return IQRA_BOOK_PAGE_MAP[`${book}-${page}`] ?? ALL_IQRA_BOOK_PAGES[0]
}

export function getPagesForBook(book: number): IqraBookPage[] {
  return ALL_IQRA_BOOK_PAGES.filter((p) => p.book === book)
}

// ─── Pure Interactive Helper Functions (Unit Tested) ─────────────────────────
export function flattenPageCells(page: IqraBookPage): IqraCell[] {
  return page.rows.flat()
}

export function stepPointerIndex(
  current: number | null,
  totalCells: number,
  delta: 1 | -1
): number {
  if (totalCells <= 0) return 0
  if (current === null) return delta === 1 ? 0 : totalCells - 1
  const next = current + delta
  if (next < 0) return 0
  if (next >= totalCells) return totalCells - 1
  return next
}

export function toggleStuckCellId(stuckIds: string[], cellId: string): string[] {
  if (!cellId) return stuckIds
  if (stuckIds.includes(cellId)) {
    return stuckIds.filter((id) => id !== cellId)
  }
  return [...stuckIds, cellId].slice(-200)
}

export function getStuckCellsForPage(page: IqraBookPage, stuckIds: string[]): IqraCell[] {
  if (stuckIds.length === 0) return []
  const set = new Set(stuckIds)
  return flattenPageCells(page).filter((c) => set.has(c.id))
}

export function computeBookProgressStats(
  bookId: number,
  completedPages: string[],
  ebtaPassedBooks: number[]
): { completedCount: number; totalPages: number; percent: number; ebtaPassed: boolean } {
  const theme = getIqraBookTheme(bookId)
  const prefix = `${bookId}-`
  const completedCount = completedPages.filter((k) => k.startsWith(prefix)).length
  const totalPages = theme.pages
  const percent = Math.min(100, Math.round((completedCount / totalPages) * 100))
  const ebtaPassed = ebtaPassedBooks.includes(bookId)
  return { completedCount, totalPages, percent, ebtaPassed }
}

export function createSanitizedProgressRecord(input: {
  profileId?: string
  profileName?: string
  book: number
  page: number
  status: IqraProgressStatus
  stuckCount?: number
  note?: string
  date?: string
}): IqraProgressRecord {
  const cleanBook = Math.max(1, Math.min(TOTAL_IQRA_BOOKS, Math.round(input.book || 1)))
  const cleanPage = Math.max(1, Math.min(PAGES_PER_BOOK, Math.round(input.page || 1)))
  const cleanStatus: IqraProgressStatus =
    input.status === 'ulang' || input.status === 'lulus-ebta' ? input.status : 'lancar'
  const cleanProfileId = (input.profileId || 'utama').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 64) || 'utama'
  const cleanProfileName = (input.profileName || 'Profil Utama').trim().slice(0, 60) || 'Profil Utama'
  const cleanNote = (input.note || '').trim().slice(0, 200)
  const cleanStuck = Math.max(0, Math.min(64, Math.round(input.stuckCount || 0)))
  const cleanDate =
    (input.date ||
      new Intl.DateTimeFormat('ms-MY', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date()))
      .trim()
      .slice(0, 40) || 'Hari Ini'

  return {
    id: `iqr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    profileId: cleanProfileId,
    profileName: cleanProfileName,
    book: cleanBook,
    page: cleanPage,
    status: cleanStatus,
    stuckCount: cleanStuck,
    note: cleanNote,
    date: cleanDate,
  }
}

export function getPageTajwidTags(page: IqraBookPage): TajwidTag[] {
  const seen = new Set<TajwidTag>()
  for (const row of page.rows) {
    for (const cell of row) {
      if (cell.tajwid) seen.add(cell.tajwid)
    }
  }
  return Array.from(seen)
}

export interface WhatsAppTasmikInput {
  profileName: string
  currentBook: number
  currentPage: number
  records: IqraProgressRecord[]
  dateLabel?: string
}

const STATUS_LABEL_MS: Record<IqraProgressStatus, string> = {
  lancar: 'Lancar (Naik Muka Surat)',
  ulang: 'Perlu Ulang',
  'lulus-ebta': 'Lulus Evaluasi (EBTA)',
}

export function buildWhatsAppTasmikReport(input: WhatsAppTasmikInput): string {
  const name = (input.profileName || 'Pelajar').trim()
  const book = Math.max(1, Math.min(TOTAL_IQRA_BOOKS, Math.round(input.currentBook || 1)))
  const page = Math.max(1, Math.min(PAGES_PER_BOOK, Math.round(input.currentPage || 1)))
  const theme = getIqraBookTheme(book)
  const latest = input.records[0]
  const lancarCount = input.records.filter(
    (r) => r.status === 'lancar' || r.status === 'lulus-ebta'
  ).length
  const ebtaBooks = Array.from(
    new Set(
      input.records
        .filter((r) => r.status === 'lulus-ebta')
        .map((r) => `Iqra' ${r.book}`)
    )
  )
  const dateText =
    input.dateLabel ||
    latest?.date ||
    new Intl.DateTimeFormat('ms-MY', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date())

  const lines: string[] = [
    `*Laporan Tasmik & Kemajuan Iqra'*`,
    `Assalamualaikum Ustaz/Ustazah & Ibu Bapa,`,
    ``,
    `Nama Pelajar: *${name}*`,
    `Tarikh: ${dateText}`,
    `Semasa: *${theme.title}* (${theme.colorNameMs}) — Muka Surat *${page}/${theme.pages}*`,
  ]

  if (latest) {
    const latestTheme = getIqraBookTheme(latest.book)
    lines.push(
      `Rekod Terkini: ${latestTheme.title} Ms ${latest.page} — *${STATUS_LABEL_MS[latest.status]}*`
    )
    if (latest.stuckCount > 0) {
      lines.push(`Petak Perlu Latihan: ${latest.stuckCount} petak`)
    }
    if (latest.note) {
      lines.push(`Catatan: ${latest.note}`)
    }
  } else {
    lines.push(`Status: Sedang berlatih ${theme.title} Ms ${page}`)
  }

  lines.push(`Jumlah Sesi Lancar: ${lancarCount} rekod`)
  if (ebtaBooks.length > 0) {
    lines.push(`Lulus EBTA: ${ebtaBooks.join(', ')}`)
  }
  lines.push(
    ``,
    `Dijana daripada Kad Kemajuan Iqra' (QuranPulse Malaysia).`,
    IQRA_TALAQQI_GUIDANCE_MS
  )

  return lines.join('\n')
}

export function buildWhatsAppTasmikUrl(input: WhatsAppTasmikInput): string {
  const report = buildWhatsAppTasmikReport(input)
  return `https://wa.me/?text=${encodeURIComponent(report)}`
}


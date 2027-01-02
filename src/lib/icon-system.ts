export type QpActiveTab = 'home' | 'quran' | 'ustaz-ai' | 'ibadah' | 'iqra'

export type QpIbadahToolKey =
  | 'prayer'
  | 'tracker'
  | 'qibla'
  | 'tasbih'
  | 'amalan'
  | 'tahlil'
  | 'hadith'
  | 'khutbah'
  | 'musafir'
  | 'qadha'
  | 'wakaf'
  | 'kalendar'

export type QpIconCategory = 'brand' | 'nav' | 'ibadah' | 'feature'

export type QpIconId =
  | 'logo'
  | QpActiveTab
  | QpIbadahToolKey
  | 'khatam'
  | 'fahami'
  | 'edge-ai'

export interface QpIconSystemSpec {
  readonly systemName: string
  readonly conceptName: string
  readonly taglineMs: string
  readonly gridSize: number
  readonly strokeWidth: number
  readonly lineCap: 'round'
  readonly lineJoin: 'round'
  readonly activeFillOpacity: number
  readonly inactiveFillOpacity: number
  readonly coreMotifs: readonly string[]
}

export interface QpIconMeta {
  readonly id: QpIconId
  readonly labelMs: string
  readonly category: QpIconCategory
  readonly visualMetaphorMs: string
  readonly pulseMotifMs: string
}

/**
 * Spesifikasi sistem jenama & ikon QuranPulse ("Nadi Wahyu").
 * Semua ikon SVG tersuai berkongsi grid optikal 24×24, garisan 1.75px bulat,
 * isian dwi-tona sedar tema, dan motif gelombang nadi tilawah.
 */
export const QP_ICON_SYSTEM: QpIconSystemSpec = {
  systemName: 'QuranPulse Nadi Wahyu Icon System',
  conceptName: 'Nadi Wahyu (Sacred Pulse-Wave)',
  taglineMs: 'Geometri Rub el Hizb Nusantara bertemu gelombang tilawah yang hidup',
  gridSize: 24,
  strokeWidth: 1.75,
  lineCap: 'round',
  lineJoin: 'round',
  activeFillOpacity: 0.18,
  inactiveFillOpacity: 0.08,
  coreMotifs: [
    'Oktagram Rub el Hizb (Bintang Nusantara 8-bucu)',
    'Gelombang Nadi Tilawah (5-bar harmonic pulse-wave)',
    'Lengkung Mihrab & Rehal Mushaf terbuka',
  ],
}

export const QP_ICON_CATALOG: readonly QpIconMeta[] = [
  // Tanda Jenama
  {
    id: 'logo',
    labelMs: 'Logo QuranPulse',
    category: 'brand',
    visualMetaphorMs: 'Oktagram Rub el Hizb membingkai sayap Mushaf terbuka dengan gelombang nadi tilawah 5-puncak di tengah',
    pulseMotifMs: 'Gelombang nadi akustik emas & titik nadi terracotta di pusat oktagram',
  },
  // 5 Tab Navigasi Utama
  {
    id: 'home',
    labelMs: 'Utama',
    category: 'nav',
    visualMetaphorMs: 'Gerbang Mihrab masjid yang tenang melambangkan ruang utama ibadah harian',
    pulseMotifMs: 'Garisan nadi ufuk lembut melintasi pangkal mihrab',
  },
  {
    id: 'quran',
    labelMs: 'Quran',
    category: 'nav',
    visualMetaphorMs: 'Mushaf terbuka di atas rehal dengan lekuk halaman seimbang',
    pulseMotifMs: 'Gelombang bacaan tilawah 3-puncak naik dari tulang mushaf',
  },
  {
    id: 'ustaz-ai',
    labelMs: 'Ustaz AI',
    category: 'nav',
    visualMetaphorMs: 'Gelombang suara harmonik 5-bar dibimbing bintang hikmah 4-bucu di puncak',
    pulseMotifMs: '5 bar nadi suara simetri mencerminkan bimbingan rujukan umum ASWJ',
  },
  {
    id: 'ibadah',
    labelMs: 'Ibadah',
    category: 'nav',
    visualMetaphorMs: 'Anak bulan sabit menaungi bintang 4-bucu Nusantara',
    pulseMotifMs: 'Lengkung nadi waktu solat merentas bawah sabit',
  },
  {
    id: 'iqra',
    labelMs: 'Iqra',
    category: 'nav',
    visualMetaphorMs: 'Papan/buku latihan Iqra terbuka dengan coretan huruf Alif-Ba',
    pulseMotifMs: 'Gelombang sebutan makhraj lembut di bahagian bawah',
  },
  // 12 Alatan Hab Ibadah
  {
    id: 'prayer',
    labelMs: 'Waktu Solat',
    category: 'ibadah',
    visualMetaphorMs: 'Lengkung matahari/waktu solat dalam kubah mihrab',
    pulseMotifMs: 'Titik nadi fajar & ufuk waktu azan',
  },
  {
    id: 'tracker',
    labelMs: 'Rekod Solat',
    category: 'ibadah',
    visualMetaphorMs: '5 bar konsistensi solat fardu dengan tanda semak',
    pulseMotifMs: 'Rentak 5 waktu berdenyut seimbang',
  },
  {
    id: 'qibla',
    labelMs: 'Arah Kiblat',
    category: 'ibadah',
    visualMetaphorMs: 'Kompas oktagram dengan jarum menghala Kaabah (~290.5°–293.0° di Malaysia)',
    pulseMotifMs: 'Gelang nadi kompas dan titik arah emas',
  },
  {
    id: 'tasbih',
    labelMs: 'Tasbih',
    category: 'ibadah',
    visualMetaphorMs: 'Untaian manik tasbih melingkar dengan imamah di atas',
    pulseMotifMs: 'Manik nadi berirama mengelilingi teras zikir',
  },
  {
    id: 'amalan',
    labelMs: 'Amalan Malaysia',
    category: 'ibadah',
    visualMetaphorMs: 'Bintang hikmah Rub el Hizb memancarkan doa pagi & petang',
    pulseMotifMs: 'Sinaran nadi 4-penjuru dari pusat bintang',
  },
  {
    id: 'tahlil',
    labelMs: 'Tahlil & Yasin',
    category: 'ibadah',
    visualMetaphorMs: 'Hati tenang memeluk gelombang doa kesejahteraan',
    pulseMotifMs: 'Nadi doa berdenyut di tengah bentuk hati',
  },
  {
    id: 'hadith',
    labelMs: 'myHadith',
    category: 'ibadah',
    visualMetaphorMs: 'Kitab hadis berpenanda reben dengan bintang sanad sahih',
    pulseMotifMs: 'Garis riwayat nadi di muka kitab',
  },
  {
    id: 'khutbah',
    labelMs: 'Khutbah Jumaat',
    category: 'ibadah',
    visualMetaphorMs: 'Mimbar masjid bertingkat dengan gelombang suara khatib',
    pulseMotifMs: 'Gelombang dakwah memancar dari puncak mimbar',
  },
  {
    id: 'musafir',
    labelMs: 'Solat Musafir',
    category: 'ibadah',
    visualMetaphorMs: 'Laluan perjalanan melengkung dengan petunjuk arah & bulan sabit',
    pulseMotifMs: 'Laluan nadi perjalanan dari titik asal ke destinasi',
  },
  {
    id: 'qadha',
    labelMs: 'Qadha Puasa',
    category: 'ibadah',
    visualMetaphorMs: 'Kalendar bulan sabit dengan tanda ganti selesai',
    pulseMotifMs: 'Tanda semak nadi pada petak hari ganti',
  },
  {
    id: 'wakaf',
    labelMs: 'Wakaf & Fidyah',
    category: 'ibadah',
    visualMetaphorMs: 'Tangan memberi menaungi permata amal infaq & wakaf berterusan',
    pulseMotifMs: 'Riak amalan berterusan di atas tapak tangan',
  },
  {
    id: 'kalendar',
    labelMs: 'Kalendar Hijri',
    category: 'ibadah',
    visualMetaphorMs: 'Bingkai takwim Hijri dengan simbol anak bulan sabit',
    pulseMotifMs: 'Titik tarikh penting Islam berirama',
  },
  // 3 Pintasan Utama
  {
    id: 'khatam',
    labelMs: 'Perancang Khatam',
    category: 'feature',
    visualMetaphorMs: 'Gelang kemajuan 30 Juzuk memeluk puncak bintang khatam',
    pulseMotifMs: 'Arka kemajuan nadi melengkapkan bulatan',
  },
  {
    id: 'fahami',
    labelMs: 'Fahami Solat',
    category: 'feature',
    visualMetaphorMs: 'Mentol kefahaman dengan gelombang makna kalimah Arab',
    pulseMotifMs: 'Gelombang tadabbur di teras kefahaman',
  },
  {
    id: 'edge-ai',
    labelMs: 'Edge AI Offline',
    category: 'feature',
    visualMetaphorMs: 'Cip peranti pintar dengan teras gelombang nadi luar talian',
    pulseMotifMs: 'Isyarat nadi tempatan di dalam teras cip',
  },
] as const

const ICON_MAP = new Map<QpIconId, QpIconMeta>(
  QP_ICON_CATALOG.map((item) => [item.id, item])
)

export function getQpIconMeta(id: QpIconId): QpIconMeta {
  const found = ICON_MAP.get(id)
  if (!found) {
    throw new Error(`Unknown QuranPulse icon id: ${id}`)
  }
  return found
}

export function getQpIconsByCategory(category: QpIconCategory): QpIconMeta[] {
  return QP_ICON_CATALOG.filter((item) => item.category === category)
}

export interface QpIconCatalogAudit {
  valid: boolean
  totalCount: number
  missingRequiredIds: QpIconId[]
  duplicateIds: string[]
}

const REQUIRED_ICON_IDS: readonly QpIconId[] = [
  'logo',
  'home',
  'quran',
  'ustaz-ai',
  'ibadah',
  'iqra',
  'prayer',
  'tracker',
  'qibla',
  'tasbih',
  'amalan',
  'tahlil',
  'hadith',
  'khutbah',
  'musafir',
  'qadha',
  'wakaf',
  'kalendar',
  'khatam',
  'fahami',
  'edge-ai',
]

export function validateQpIconCatalog(): QpIconCatalogAudit {
  const seen = new Set<string>()
  const duplicateIds: string[] = []

  for (const item of QP_ICON_CATALOG) {
    if (seen.has(item.id)) {
      duplicateIds.push(item.id)
    }
    seen.add(item.id)
  }

  const missingRequiredIds = REQUIRED_ICON_IDS.filter((id) => !seen.has(id))

  return {
    valid: duplicateIds.length === 0 && missingRequiredIds.length === 0,
    totalCount: QP_ICON_CATALOG.length,
    missingRequiredIds,
    duplicateIds,
  }
}

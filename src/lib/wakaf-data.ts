export type WakafCategory = 'wakaf-quran' | 'wakaf-tunai' | 'fidyah' | 'infaq-masjid'
export type DedicationType = 'diri' | 'arwah' | 'keluarga'
export type WakafPledgeStatus = 'dirancang' | 'disalurkan'

export interface WakafPledgeRecord {
  id: string
  idempotencyKey?: string
  category: WakafCategory
  packageId: string
  title: string
  quantity: number
  amountRm: number
  dedicationType: DedicationType
  dedicatedTo: string
  organization: string
  status: WakafPledgeStatus
  date: string
  note?: string
}

export interface WakafPackage {
  id: string
  category: WakafCategory
  title: string
  subtitle: string
  unitPriceRm: number
  unitLabel: string
  isMushaf: boolean
  isCustomAmount?: boolean
  organization: string
  officialUrl: string
  officialPortalLabel: string
  taxDeductible?: boolean
  highlights: string[]
  recipientScope: string
}

export interface FidyahRateOption {
  id: string
  authority: string
  label: string
  riceType: string
  ratePerDayRm: number
  referenceNote: string
  officialUrl: string
}

export interface WakafKnowledgeCard {
  id: string
  category: string
  title: string
  summary: string
  arabicQuote?: string
  arabicTranslation?: string
  keyPoints: string[]
  sourceName: string
  sourceUrl: string
}

export interface OfficialWakafChannel {
  id: string
  name: string
  role: string
  description: string
  taxNote?: string
  url: string
  displayUrl: string
}

// ─── Pakej Rasmi Wakaf Al-Quran, Wakaf Tunai & Infaq Malaysia ──────────────
export const WAKAF_PACKAGES: WakafPackage[] = [
  {
    id: 'mushaf-alaqsa-soft',
    category: 'wakaf-quran',
    title: 'Mushaf Al-Aqsa Saiz B5 (Kulit Nipis)',
    subtitle: 'Wakaf al-Quran cetakan Kompleks Nasyrul Quran Putrajaya',
    unitPriceRm: 20,
    unitLabel: 'naskhah',
    isMushaf: true,
    organization: 'Yayasan Restu / Nasyrul Quran',
    officialUrl: 'https://www.yayasanrestu.com',
    officialPortalLabel: 'yayasanrestu.com',
    highlights: [
      'Rasm Uthmani dengan perakuan & hologram KDN Malaysia',
      'Edaran kepada sekolah, tahfiz, hospital & komuniti memerlukan',
      'Boleh diniatkan untuk diri sendiri, ibu bapa atau arwah',
    ],
    recipientScope: 'Sekolah, Maahad Tahfiz, Hospital & Asnaf',
  },
  {
    id: 'mushaf-alaqsa-hard',
    category: 'wakaf-quran',
    title: 'Mushaf Al-Aqsa Saiz B5 (Kulit Keras)',
    subtitle: 'Kulit keras tahan lama untuk kegunaan masjid & surau',
    unitPriceRm: 30,
    unitLabel: 'naskhah',
    isMushaf: true,
    organization: 'Yayasan Restu / Nasyrul Quran',
    officialUrl: 'https://www.yayasanrestu.com',
    officialPortalLabel: 'yayasanrestu.com',
    highlights: [
      'Cetakan Kompleks Nasyrul Quran Putrajaya',
      'Sesuai untuk kegunaan harian berulang di masjid, surau & pusat pengajian',
      'Teks disemak Lajnah Tasheh Al-Quran KDN',
    ],
    recipientScope: 'Masjid, Surau, Madrasah & Pusat Tahfiz',
  },
  {
    id: 'wakaf-sejuta-quran',
    category: 'wakaf-quran',
    title: 'Kempen Wakaf Sejuta Al-Quran',
    subtitle: 'Program solidariti nasional bersama JAKIM, YWM & Yayasan Restu',
    unitPriceRm: 38,
    unitLabel: 'naskhah',
    isMushaf: true,
    organization: 'JAKIM / YWM / Yayasan Restu',
    officialUrl: 'https://gowakaf.ywm.gov.my',
    officialPortalLabel: 'gowakaf.ywm.gov.my',
    taxDeductible: true,
    highlights: [
      'Merangkumi kos percetakan berkualiti & pengedaran dalam dan luar negara',
      'Mushaf terjemahan pelbagai bahasa untuk dakwah global',
      'Sumbangan menerusi YWM layak resit rasmi potongan cukai LHDN',
    ],
    recipientScope: 'Edaran Nasional & Global (Sekolah, Komuniti & Mualaf)',
  },
  {
    id: 'mushaf-tajwid-waqaf-ibtida',
    category: 'wakaf-quran',
    title: 'Al-Quran Tajwid & Panduan Waqaf Ibtida (B5)',
    subtitle: 'Lengkap kod warna tajwid & tanda berhenti/mula bacaan KDN',
    unitPriceRm: 70,
    unitLabel: 'naskhah',
    isMushaf: true,
    organization: 'Yayasan Restu / Kompleks Nasyrul Quran',
    officialUrl: 'https://www.nasyrulquran.com',
    officialPortalLabel: 'nasyrulquran.com',
    highlights: [
      'Memudahkan pelajar tahfiz, mualaf dan warga emas menjaga tajwid',
      'Panduan warna Waqaf & Ibtida membantu berhenti pada makna tepat',
      'Dilengkapi cop kelulusan & pelekat hologram KDN Malaysia',
    ],
    recipientScope: 'Pelajar Tahfiz, Mualaf & Kelas Mengaji Dewasa',
  },
  {
    id: 'wakaf-tunai-ywm',
    category: 'wakaf-tunai',
    title: 'Wakaf Tunai Malaysia (YWM)',
    subtitle: 'Sumbangan tunai abadi untuk pendidikan, kesihatan & ekonomi ummah',
    unitPriceRm: 10,
    unitLabel: 'unit',
    isMushaf: false,
    isCustomAmount: true,
    organization: 'Yayasan Waqaf Malaysia (YWM)',
    officialUrl: 'https://gowakaf.ywm.gov.my',
    officialPortalLabel: 'gowakaf.ywm.gov.my',
    taxDeductible: true,
    highlights: [
      'Layak potongan cukai LHDN sehingga 10% pendapatan agregat (Akta Cukai Pendapatan 1967)',
      'Dana pokok dikekalkan sebagai aset wakaf produktif & manfaat diagih berterusan',
      'Penyata e-Filing rasmi dijana terus melalui Sistem Wakaf Tunai Malaysia',
    ],
    recipientScope: 'Pendidikan, Kesihatan, Masjid & Pembangunan Sosioekonomi',
  },
  {
    id: 'infaq-tahfiz-masjid',
    category: 'infaq-masjid',
    title: 'Infaq Tahfiz, Masjid & Bantuan Asnaf',
    subtitle: 'Tajaan kelengkapan mengaji, makan pelajar tahfiz & baik pulih surau',
    unitPriceRm: 25,
    unitLabel: 'lot',
    isMushaf: false,
    isCustomAmount: true,
    organization: 'MAIWP / Majlis Agama Islam Negeri',
    officialUrl: 'https://www.maiwp.gov.my',
    officialPortalLabel: 'maiwp.gov.my',
    taxDeductible: true,
    highlights: [
      'Menyokong kebajikan pelajar tahfiz, guru al-Quran & keluarga asnaf',
      'Disalurkan melalui Majlis Agama Islam Negeri atau nazir bertauliah',
      'Amalan sedekah jariah yang digalakkan setiap hari khususnya hari Jumaat',
    ],
    recipientScope: 'Asnaf, Pelajar Tahfiz, Masjid & Surau Kariah',
  },
]

// ─── Kadar Rujukan Fidyah Puasa Malaysia ────────────────────────────────────
// Nota: Sentiasa semak kadar tahunan semasa di portal Majlis Agama Islam Negeri.
export const FIDYAH_RATES_MY: FidyahRateOption[] = [
  {
    id: 'maiwp-standard',
    authority: 'MAIWP (KL, Putrajaya & Labuan)',
    label: 'Wilayah Persekutuan — Kadar Tetap',
    riceType: 'Secupak beras asasi (~675g)',
    ratePerDayRm: 4.0,
    referenceNote: 'Kadar rujukan Majlis Agama Islam Wilayah Persekutuan (RM4.00 sehari).',
    officialUrl: 'https://www.maiwp.gov.my',
  },
  {
    id: 'selangor-sst',
    authority: 'Selangor (MAIS / LZS)',
    label: 'Selangor — Beras Super Special Tempatan 5%',
    riceType: 'Beras tempatan harian',
    ratePerDayRm: 2.0,
    referenceNote: 'Kadar asas bagi pengguna beras Super Special Tempatan 5% di Selangor.',
    officialUrl: 'https://www.zakatselangor.com.my',
  },
  {
    id: 'selangor-import',
    authority: 'Selangor (MAIS / LZS)',
    label: 'Selangor — Beras Import / Wangi / Perang / Herba Ponni',
    riceType: 'Beras putih import, beras perang, pulut atau wangi',
    ratePerDayRm: 4.3,
    referenceNote: 'Kadar rujukan bagi pengguna beras putih import, wangi, perang atau herba ponni.',
    officialUrl: 'https://www.zakatselangor.com.my',
  },
  {
    id: 'selangor-basmathi',
    authority: 'Selangor (MAIS / LZS)',
    label: 'Selangor — Beras Basmathi / Jepun / Merah',
    riceType: 'Beras premium basmathi, Jepun atau beras merah',
    ratePerDayRm: 6.3,
    referenceNote: 'Kadar rujukan bagi pengguna beras basmathi, Jepun atau beras merah.',
    officialUrl: 'https://www.zakatselangor.com.my',
  },
]

// ─── Panduan Ilmu Wakaf & Filantropi Islam Malaysia ─────────────────────────
export const WAKAF_KNOWLEDGE_CARDS: WakafKnowledgeCard[] = [
  {
    id: 'hukum-wakaf-quran',
    category: 'Hukum & Dalil',
    title: 'Apakah Wakaf Al-Quran & Kelebihannya?',
    summary:
      'Wakaf Al-Quran ialah Wakaf Khairi (kebajikan am) berbentuk sedekah jariah. Selagi mushaf yang diwakafkan itu dibaca, dihafaz atau dipelajari, ganjaran amalan terus mengalir kepada pewakaf walaupun setelah meninggal dunia.',
    arabicQuote:
      'إِذَا مَاتَ الْإِنْسَانُ انْقَطَعَ عَمَلُهُ إِلَّا مِنْ ثَلَاثَةٍ: صَدَقَةٍ جَارِيَةٍ، أَوْ عِلْمٍ يُنْتَفَعُ بِهِ، أَوْ وَلَدٍ صَالِحٍ يَدْعُو لَهُ',
    arabicTranslation:
      'Apabila meninggal anak Adam, terputuslah amalannya kecuali tiga perkara: sedekah jariah, ilmu yang bermanfaat, atau anak soleh yang mendoakannya. (Riwayat Muslim, No. 1631)',
    keyPoints: [
      'Boleh diniatkan untuk diri sendiri, ibu bapa yang masih hidup, atau dihadiahkan pahala kepada arwah (Mazhab Syafi\'i mengharuskan hadiah pahala sedekah/wakaf).',
      'Rukun wakaf yang sah: Pewakaf (Waqif), Harta Wakaf (Mawquf), Penerima Manfaat (Mawquf Alaih) dan Lafaz Akad (Sighah).',
      'Di Malaysia, Majlis Agama Islam Negeri ialah pemegang amanah tunggal wakaf, manakala YWM dan Yayasan Restu menggerakkan program wakaf nasional.',
    ],
    sourceName: 'Pejabat Mufti Wilayah Persekutuan & MAIWP',
    sourceUrl: 'https://muftiwp.gov.my',
  },
  {
    id: 'lafaz-akad-wakaf',
    category: 'Akad & Niat',
    title: 'Lafaz Akad (Sighah) Wakaf Al-Quran & Wakaf Tunai',
    summary:
      'Ketika menyerahkan sumbangan wakaf sama ada secara fizikal atau melalui portal rasmi dalam talian, pewakaf digalakkan melafazkan niat akad secara jelas agar menepati rukun wakaf.',
    keyPoints: [
      'Niat untuk diri sendiri: "Sahaja aku mewakafkan naskhah al-Quran / wang sebanyak RM___ ini kerana Allah Taala untuk manfaat umat Islam."',
      'Niat atas nama arwah: "Sahaja aku mewakafkan naskhah al-Quran / wang sebanyak RM___ ini kerana Allah Taala dan aku niatkan pahalanya untuk Allahyarham/Allahyarhamah ___."',
      'Salurkan sumbangan terus melalui portal rasmi nazir/agensi berdaftar sahaja — aplikasi ini tidak mengutip wang wakaf atau menyimpan nombor akaun peribadi.',
    ],
    sourceName: 'Yayasan Waqaf Malaysia (YWM)',
    sourceUrl: 'https://gowakaf.ywm.gov.my',
  },
  {
    id: 'pelepasan-cukai-lhdn',
    category: 'Cukai & YWM',
    title: 'Potongan Cukai LHDN Sehingga 10% (Wakaf Tunai YWM)',
    summary:
      'Sumbangan Wakaf Tunai melalui Yayasan Waqaf Malaysia (YWM) layak mendapat potongan cukai pendapatan LHDN di bawah Seksyen 44(11C) / 44(11D) Akta Cukai Pendapatan 1967.',
    keyPoints: [
      'Had maksimum potongan cukai ialah sehingga 10% daripada pendapatan agregat bagi tahun taksiran tersebut (individu dan syarikat).',
      'Sumbangan dibuat terus melalui Sistem Wakaf Tunai Malaysia (gowakaf.ywm.gov.my) bagi mendapatkan resit rasmi e-Filing.',
      'Simpan resit rasmi YWM sekurang-kurangnya 7 tahun sebagai dokumen sokongan semakan LHDN.',
    ],
    sourceName: 'Yayasan Waqaf Malaysia & LHDN',
    sourceUrl: 'https://gowakaf.ywm.gov.my',
  },
  {
    id: 'semakan-kdn-mushaf',
    category: 'Piawaian KDN',
    title: 'Pastikan Mushaf Wakaf Mempunyai Kelulusan & Hologram KDN',
    summary:
      'Di Malaysia, setiap naskhah al-Quran yang dicetak, diedar atau diwakafkan wajib mendapat perakuan sah daripada Lembaga Pengawalan dan Pelesenan Pencetakan Al-Quran (LPPPQ), Kementerian Dalam Negeri (KDN).',
    keyPoints: [
      'Semak pelekat hologram rasmi KDN yang mempunyai nombor siri unik pada kulit atau halaman hadapan mushaf.',
      'Semak cop perakuan rasmi Lajnah Tasheh Al-Quran KDN pada halaman awal atau akhir naskhah.',
      'Elakkan mewakafkan naskhah import yang tiada kelulusan KDN bagi mengelakkan kesilapan baris, huruf atau kekurangan ayat.',
    ],
    sourceName: 'Bahagian Kawalan Penerbitan & Teks Al-Quran, KDN',
    sourceUrl: 'https://www.moha.gov.my',
  },
]

// ─── Saluran Rasmi Filantropi Islam Malaysia (Tiada Akaun Peribadi) ────────
export const OFFICIAL_WAKAF_CHANNELS: OfficialWakafChannel[] = [
  {
    id: 'ywm',
    name: 'Yayasan Waqaf Malaysia (YWM)',
    role: 'Agensi Wakaf Nasional (Di bawah Jabatan Perdana Menteri)',
    description:
      'Portal rasmi Sistem Wakaf Tunai Malaysia untuk wakaf tunai, wakaf pendidikan, wakaf kesihatan dan Kempen Wakaf Sejuta Al-Quran.',
    taxNote: 'Layak potongan cukai LHDN hingga 10% pendapatan agregat',
    url: 'https://gowakaf.ywm.gov.my',
    displayUrl: 'gowakaf.ywm.gov.my',
  },
  {
    id: 'nasyrul-quran',
    name: 'Yayasan Restu & Kompleks Nasyrul Quran (Putrajaya)',
    role: 'Pusat Percetakan Al-Quran Bertaraf Antarabangsa',
    description:
      'Program Wakaf Mushaf Al-Aqsa, Al-Quran Tajwid Waqaf Ibtida dan cetakan mushaf rasmi Rasm Uthmani bertasheh KDN.',
    url: 'https://www.yayasanrestu.com',
    displayUrl: 'yayasanrestu.com',
  },
  {
    id: 'maiwp',
    name: 'Majlis Agama Islam Wilayah Persekutuan (MAIWP)',
    role: 'Pemegang Amanah Tunggal Wakaf & Bayaran Fidyah Wilayah Persekutuan',
    description:
      'Saluran rasmi pembayaran Fidyah Puasa, Wakaf Am dan bantuan asnaf bagi Kuala Lumpur, Putrajaya & Labuan.',
    url: 'https://www.maiwp.gov.my',
    displayUrl: 'maiwp.gov.my',
  },
  {
    id: 'lzs',
    name: 'Lembaga Zakat Selangor (MAIS / LZS)',
    role: 'Pengurusan Zakat & Fidyah Negeri Selangor',
    description:
      'Saluran rasmi pembayaran Fidyah mengikut jenis beras harian dan bantuan asnaf Selangor.',
    url: 'https://www.zakatselangor.com.my',
    displayUrl: 'zakatselangor.com.my',
  },
]

// ─── Fungsi Kiraan & Pemformatan Tulen (Unit-Tested) ────────────────────────

export function calculateWakafTotal(unitPriceRm: number, quantity: number): number {
  const safePrice = Number.isFinite(unitPriceRm) ? Math.max(0, unitPriceRm) : 0
  const safeQty = Number.isFinite(quantity) ? Math.max(1, Math.min(1000, Math.round(quantity))) : 1
  return Math.round(safePrice * safeQty * 100) / 100
}

export interface FidyahCalculationResult {
  daysMissed: number
  ratePerDayRm: number
  yearsDelayed: number
  multiplier: number
  totalRm: number
  formulaLabel: string
}

export function calculateFidyah(
  daysMissed: number,
  ratePerDayRm: number,
  yearsDelayed: number,
  isChronicUzur: boolean
): FidyahCalculationResult {
  const safeDays = Number.isFinite(daysMissed) ? Math.max(0, Math.min(3650, Math.round(daysMissed))) : 0
  const safeRate = Number.isFinite(ratePerDayRm) ? Math.max(0, ratePerDayRm) : 0
  const safeYears = Number.isFinite(yearsDelayed) ? Math.max(1, Math.min(60, Math.round(yearsDelayed))) : 1

  const multiplier = isChronicUzur ? 1 : safeYears
  const totalRm = Math.round(safeDays * safeRate * multiplier * 100) / 100
  const formulaLabel = isChronicUzur
    ? `${safeDays} hari × RM${safeRate.toFixed(2)} (Uzur kekal — tidak berganda)`
    : `${safeDays} hari × ${multiplier} tahun × RM${safeRate.toFixed(2)}`

  return {
    daysMissed: safeDays,
    ratePerDayRm: safeRate,
    yearsDelayed: safeYears,
    multiplier,
    totalRm,
    formulaLabel,
  }
}

export interface LhdnTaxDeductionResult {
  maxEligibleRm: number
  claimableRm: number
  remainingRoomRm: number
}

export function calculateLhdnTaxDeductionCap(
  annualAggregateIncomeRm: number,
  wakafAmountRm: number
): LhdnTaxDeductionResult {
  const safeIncome = Number.isFinite(annualAggregateIncomeRm) ? Math.max(0, annualAggregateIncomeRm) : 0
  const safeWakaf = Number.isFinite(wakafAmountRm) ? Math.max(0, wakafAmountRm) : 0
  const maxEligibleRm = Math.round(safeIncome * 0.1 * 100) / 100
  const claimableRm = Math.round(Math.min(safeWakaf, maxEligibleRm) * 100) / 100
  const remainingRoomRm = Math.round(Math.max(0, maxEligibleRm - claimableRm) * 100) / 100
  return { maxEligibleRm, claimableRm, remainingRoomRm }
}

export interface WakafImpactSummary {
  totalRm: number
  totalMushaf: number
  completedCount: number
  plannedCount: number
}

export function summarizeWakafImpact(pledges: WakafPledgeRecord[]): WakafImpactSummary {
  let totalRm = 0
  let totalMushaf = 0
  let completedCount = 0
  let plannedCount = 0

  for (const item of pledges) {
    const amount = Number.isFinite(item.amountRm) ? Math.max(0, item.amountRm) : 0
    totalRm += amount
    if (item.category === 'wakaf-quran') {
      const qty = Number.isFinite(item.quantity) ? Math.max(0, Math.round(item.quantity)) : 0
      totalMushaf += qty
    }
    if (item.status === 'disalurkan') {
      completedCount += 1
    } else {
      plannedCount += 1
    }
  }

  return {
    totalRm: Math.round(totalRm * 100) / 100,
    totalMushaf,
    completedCount,
    plannedCount,
  }
}

export function buildAkadWakafText(
  category: WakafCategory,
  title: string,
  amountRm: number,
  quantity: number,
  dedicationType: DedicationType,
  dedicatedTo: string
): string {
  const cleanRecipient = dedicatedTo.trim()
  const amountStr = `RM${Math.max(0, amountRm).toFixed(2)}`
  const itemPart =
    category === 'wakaf-quran'
      ? `${Math.max(1, Math.round(quantity))} naskhah ${title} (${amountStr})`
      : category === 'fidyah'
        ? `bayaran fidyah puasa sebanyak ${amountStr}`
        : `sumbangan ${title} sebanyak ${amountStr}`

  if (dedicationType === 'arwah') {
    const target = cleanRecipient || 'arwah ibu bapa dan ahli keluarga'
    return `Sahaja aku meniatkan ${itemPart} kerana Allah Taala, dan aku hadiahkan pahalanya kepada Allahyarham/Allahyarhamah ${target}.`
  }
  if (dedicationType === 'keluarga') {
    const target = cleanRecipient || 'ibu bapa dan seluruh ahli keluarga'
    return `Sahaja aku meniatkan ${itemPart} kerana Allah Taala atas nama ${target} sebagai amal jariah yang berpanjangan.`
  }
  return `Sahaja aku meniatkan ${itemPart} kerana Allah Taala untuk manfaat umat Islam sebagai sedekah jariah.`
}

export function formatWakafCertificateText(pledge: WakafPledgeRecord): string {
  const statusLabel = pledge.status === 'disalurkan' ? 'Telah Disalurkan' : 'Niat & Ikrar Dirancang'
  const dedicationLabel =
    pledge.dedicationType === 'arwah'
      ? `Atas Nama Arwah: ${pledge.dedicatedTo || 'Ahli Keluarga'}`
      : pledge.dedicationType === 'keluarga'
        ? `Untuk Keluarga: ${pledge.dedicatedTo || 'Ahli Keluarga'}`
        : `Pewakaf: ${pledge.dedicatedTo || 'Diri Sendiri'}`

  const lines = [
    '════════════════════════════════',
    '  REKOD IKRAR WAKAF & INFAQ',
    '  QuranPulse Malaysia',
    '════════════════════════════════',
    `Program   : ${pledge.title}`,
    `Kuantiti  : ${pledge.category === 'wakaf-quran' ? `${pledge.quantity} naskhah al-Quran` : `${pledge.quantity} unit`}`,
    `Jumlah    : RM${pledge.amountRm.toFixed(2)}`,
    `${dedicationLabel}`,
    `Saluran   : ${pledge.organization}`,
    `Status    : ${statusLabel}`,
    `Tarikh    : ${pledge.date}`,
  ]
  if (pledge.note && pledge.note.trim()) {
    lines.push(`Catatan   : ${pledge.note.trim()}`)
  }
  lines.push('────────────────────────────────')
  lines.push('Nota: Rekod peribadi ini bukan resit rasmi LHDN.')
  lines.push('Sila simpan resit daripada saluran rasmi (YWM/MAIWP/LZS/Yayasan Restu).')
  return lines.join('\n')
}

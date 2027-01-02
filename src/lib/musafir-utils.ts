import {
  JAKIM_ZONE_COORDS,
  getZoneCoordinates,
  resolveCanonicalZoneCode,
} from '@/components/quranpulse/tabs/ibadah/qibla-utils'

/**
 * Standard Malaysian 2 marhalah threshold per Muzakarah MKI Kali Ke-118,
 * JAKIM & Pejabat Mufti Wilayah Persekutuan (Mazhab Al-Syafi'i).
 */
export const MARHALAH_TWO_KM = 81 as const

export const MARHALAH_MKI_REFERENCE = 'Muzakarah MKI Kali Ke-118' as const

export const MUSAFIR_HOME_ZONE_STORAGE_KEY = 'qp-musafir-home-zone'

export const MUSAFIR_GUIDE_TITLE_MS = "Panduan Musafir (Mazhab Syafi'i)" as const

const EARTH_RADIUS_KM = 6371
const DEG_TO_RAD = Math.PI / 180

export interface NearestJakimZoneResult {
  zoneCode: string
  label: string
  distanceKm: number
}

export interface MusafirConditionChecklistItem {
  id: 'sempadan-kariah' | 'jarak-darat-81km' | 'tempoh-3-hari' | 'niat-bukan-maksiat'
  titleMs: string
  detailMs: string
  requiresSelfVerification: boolean
}

export interface MusafirGuidanceResult {
  titleMs: string
  homeZoneCode: string
  homeZoneLabel: string
  nearestZoneCode: string
  nearestZoneLabel: string
  /** Straight-line Haversine distance estimate in kilometers (road distance is typically longer). */
  straightLineDistanceKm: number
  /** Alias preserved for reading distance value consistently. */
  distanceKm: number
  thresholdKm: number
  /** Informational distance indicator only — NEVER a standalone hukum/fatwa decision. */
  exceedsStraightLineReference: boolean
  checklist: readonly MusafirConditionChecklistItem[]
  summaryMs: string
  consultationNoteMs: string
}

export interface JamakQasarGuideSection {
  id: string
  titleMs: string
  badgeMs: string
  pointsMs: string[]
  referenceMs: string
}

/**
 * Structured checklist of valid Syafi'i Musafir conditions (Malaysia).
 * Users must self-verify every condition rather than relying on an automated hukum verdict.
 */
export const SYAFII_MUSAFIR_CHECKLIST: readonly MusafirConditionChecklistItem[] = [
  {
    id: 'sempadan-kariah',
    titleMs: 'Melepasi sempadan kariah / mukim bermastautin',
    detailMs:
      'Rukhsah solat musafir hanya bermula selepas keluar melepasi sempadan kariah atau bandar tempat tinggal tetap.',
    requiresSelfVerification: true,
  },
  {
    id: 'jarak-darat-81km',
    titleMs: 'Perjalanan darat sehala >= 81 km (2 marhalah)',
    detailMs:
      'Ukuran muktabar ialah jarak laluan sebenar perjalanan sehala (sekurang-kurangnya 2 marhalah ≈ 81 km), bukan sekadar jarak garis lurus GPS.',
    requiresSelfVerification: true,
  },
  {
    id: 'tempoh-3-hari',
    titleMs: 'Tempoh tinggal <= 3 hari penuh (tidak termasuk hari pergi & pulang)',
    detailMs:
      'Jika sejak awal berniat menetap 4 hari penuh atau lebih di destinasi, status menjadi mukim sebaik tiba dan wajib solat tamam.',
    requiresSelfVerification: true,
  },
  {
    id: 'niat-bukan-maksiat',
    titleMs: 'Niat perjalanan harus dan bukan untuk maksiat',
    detailMs:
      'Tujuan perjalanan mesti diketahui destinasinya serta diharuskan syarak, bukan bertujuan melakukan maksiat.',
    requiresSelfVerification: true,
  },
] as const

export const MUSAFIR_CONSULTATION_NOTE_MS =
  "Anggaran jarak GPS hanyalah panduan garis lurus dan bukan keputusan hukum automatik. Bagi kes perjalanan kompleks (berulang-alik kerja, singgah beberapa negeri, atau tempoh tidak pasti), sila rujuk ustaz bertauliah atau Pejabat Mufti Negeri (https://muftiwp.gov.my / https://e-smaf.islam.gov.my)."

/**
 * Pure Haversine great-circle distance between two WGS-84 coordinates in kilometers.
 */
export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lng1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lng2)
  ) {
    return 0
  }

  if (lat1 === lat2 && lng1 === lng2) {
    return 0
  }

  const dLat = (lat2 - lat1) * DEG_TO_RAD
  const dLng = (lng2 - lng1) * DEG_TO_RAD
  const phi1 = lat1 * DEG_TO_RAD
  const phi2 = lat2 * DEG_TO_RAD

  const sinHalfLat = Math.sin(dLat / 2)
  const sinHalfLng = Math.sin(dLng / 2)

  const a =
    sinHalfLat * sinHalfLat +
    Math.cos(phi1) * Math.cos(phi2) * sinHalfLng * sinHalfLng

  const clampedA = Math.min(1, Math.max(0, a))
  const c = 2 * Math.atan2(Math.sqrt(clampedA), Math.sqrt(1 - clampedA))

  return EARTH_RADIUS_KM * c
}

function getDefaultHomeZoneCode(): string {
  if (JAKIM_ZONE_COORDS.WLY01) return 'WLY01'
  if (JAKIM_ZONE_COORDS.WPKL01) return 'WPKL01'
  return Object.keys(JAKIM_ZONE_COORDS)[0] ?? 'WLY01'
}

/**
 * Find the nearest Malaysian JAKIM prayer zone from canonical JAKIM_ZONE_COORDS.
 */
export function findNearestJakimZone(
  lat: number,
  lng: number
): NearestJakimZoneResult {
  let nearestCode = getDefaultHomeZoneCode()
  let nearestLabel = JAKIM_ZONE_COORDS[nearestCode]?.label ?? 'Kuala Lumpur'
  let minDistance = Number.POSITIVE_INFINITY

  for (const [zoneCode, coords] of Object.entries(JAKIM_ZONE_COORDS)) {
    const dist = calculateDistanceKm(lat, lng, coords.lat, coords.lon)
    if (dist < minDistance) {
      minDistance = dist
      nearestCode = zoneCode
      nearestLabel = coords.label
    }
  }

  const normalizedDistance = Number.isFinite(minDistance)
    ? Math.round(minDistance * 100) / 100
    : 0

  return {
    zoneCode: nearestCode,
    label: nearestLabel,
    distanceKm: normalizedDistance,
  }
}

/**
 * Compute Panduan Musafir (Mazhab Syafi'i) straight-line distance estimate
 * plus the 4 mandatory Syafi'i verification checklist conditions.
 *
 * Intentionally does NOT emit an automated hukum verdict ("Layak" / "Tidak Layak").
 */
export function buildMusafirGuidance(
  homeZoneCode: string,
  currentLat: number,
  currentLng: number
): MusafirGuidanceResult {
  const canonical = resolveCanonicalZoneCode(homeZoneCode || '')
  const resolvedHomeCode = JAKIM_ZONE_COORDS[canonical]
    ? canonical
    : getDefaultHomeZoneCode()
  const homeCoords = getZoneCoordinates(resolvedHomeCode)

  const nearest = findNearestJakimZone(currentLat, currentLng)
  const rawDistanceKm = calculateDistanceKm(
    homeCoords.lat,
    homeCoords.lon,
    currentLat,
    currentLng
  )
  const straightLineDistanceKm = Math.round(rawDistanceKm * 100) / 100
  const exceedsStraightLineReference = straightLineDistanceKm >= MARHALAH_TWO_KM

  const summaryMs = exceedsStraightLineReference
    ? `Anggaran jarak garis lurus dari zon asal ${resolvedHomeCode} (${homeCoords.label}) ialah ${straightLineDistanceKm.toFixed(1)} km (melebihi rujukan 2 marhalah ${MARHALAH_TWO_KM} km). Sila sahkan keempat-empat syarat sah musafir Mazhab Syafi'i di bawah sebelum melaksanakan Jamak atau Qasar.`
    : `Anggaran jarak garis lurus dari zon asal ${resolvedHomeCode} (${homeCoords.label}) ialah ${straightLineDistanceKm.toFixed(1)} km (di bawah rujukan garis lurus ${MARHALAH_TWO_KM} km). Semak jarak perjalanan darat sebenar serta keempat-empat syarat sah musafir Mazhab Syafi'i sebelum menentukan rukhsah.`

  return {
    titleMs: MUSAFIR_GUIDE_TITLE_MS,
    homeZoneCode: resolvedHomeCode,
    homeZoneLabel: homeCoords.label,
    nearestZoneCode: nearest.zoneCode,
    nearestZoneLabel: nearest.label,
    straightLineDistanceKm,
    distanceKm: straightLineDistanceKm,
    thresholdKm: MARHALAH_TWO_KM,
    exceedsStraightLineReference,
    checklist: SYAFII_MUSAFIR_CHECKLIST,
    summaryMs,
    consultationNoteMs: MUSAFIR_CONSULTATION_NOTE_MS,
  }
}

export const JAMAK_QASAR_SOURCE_CITATION = {
  authorityMs: "Pejabat Mufti Wilayah Persekutuan & JAKIM (Mazhab Al-Syafi'i)",
  url: 'https://muftiwp.gov.my',
  noteMs:
    "Panduan Musafir (Mazhab Syafi'i) untuk rujukan pendidikan di Malaysia. Pengiraan GPS hanya memberi anggaran jarak garis lurus antara pusat zon asal dan lokasi semasa — bukan penentuan hukum automatik. Sila rujuk ustaz bertauliah atau Pejabat Mufti bagi kes kompleks.",
} as const

export const JAMAK_QASAR_GUIDE: readonly JamakQasarGuideSection[] = [
  {
    id: 'syarat-sah-musafir',
    titleMs: 'Syarat Sah Musafir',
    badgeMs: '>= 81 km',
    pointsMs: [
      'Jarak perjalanan darat sehala melebihi 2 marhalah (anggaran 81 km menurut Pejabat Mufti Wilayah Persekutuan & JAKIM).',
      'Telah melepasi sempadan mukim atau kariah tempat bermastautin.',
      'Tujuan perjalanan adalah harus dan bukan untuk melakukan maksiat.',
      'Mengetahui destinasi yang dituju dan tidak berniat menetap 4 hari penuh atau lebih.',
    ],
    referenceMs: 'Pejabat Mufti Wilayah Persekutuan — Al-Kafi li al-Fatawi (Hukum Solat Musafir)',
  },
  {
    id: 'jamak-taqdim',
    titleMs: 'Jamak Taqdim (Zohor + Asar / Maghrib + Isyak)',
    badgeMs: 'Waktu Pertama',
    pointsMs: [
      'Menghimpunkan Zohor & Asar dalam waktu Zohor, atau Maghrib & Isyak dalam waktu Maghrib.',
      'Tertib: wajib dimulakan dengan solat waktu pertama (Zohor sebelum Asar; Maghrib sebelum Isyak).',
      'Berniat jamak dalam solat pertama (sebelum memberi salam) dan muwalat (berturut-turut tanpa diselangi jarak masa lama).',
      'Masih kekal dalam status musafir sehingga takbiratul ihram solat kedua.',
    ],
    referenceMs: 'Pejabat Mufti Wilayah Persekutuan — Panduan Solat Jamak & Qasar',
  },
  {
    id: 'jamak-takhir',
    titleMs: "Jamak Ta'khir (Zohor + Asar / Maghrib + Isyak)",
    badgeMs: 'Waktu Kedua',
    pointsMs: [
      'Menghimpunkan Zohor & Asar dalam waktu Asar, atau Maghrib & Isyak dalam waktu Isyak.',
      "Wajib berniat Jamak Ta'khir sebelum habis waktu solat pertama.",
      'Kekal dalam status musafir sehingga selesai kedua-dua solat.',
      'Tertib adalah sunat (boleh mulakan mana-mana antara dua solat, namun memulakan waktu pertama lebih afdal).',
    ],
    referenceMs: 'Pejabat Mufti Wilayah Persekutuan — Panduan Solat Jamak & Qasar',
  },
  {
    id: 'niat-qasar',
    titleMs: 'Niat & Pelaksanaan Qasar (2 Rakaat)',
    badgeMs: '4 -> 2 Rakaat',
    pointsMs: [
      'Hanya solat fardu 4 rakaat (Zohor, Asar, Isyak) boleh dipendekkan menjadi 2 rakaat.',
      'Solat Subuh (2 rakaat) dan Maghrib (3 rakaat) TIDAK boleh diqasarkan (Maghrib kekal 3 rakaat walaupun dijamak bersama Isyak).',
      'Wajib berniat qasar ketika takbiratul ihram dan tidak boleh berimamkan imam yang mendirikan solat tamam (sempurna 4 rakaat).',
      'Lafaz niat ringkas: "Sahaja aku solat fardu Zohor/Asar/Isyak dua rakaat qasar kerana Allah Taala."',
    ],
    referenceMs: 'Pejabat Mufti Wilayah Persekutuan — Irsyad Al-Fatwa (Solat Qasar)',
  },
  {
    id: 'tempoh-musafir',
    titleMs: 'Tempoh Sah Musafir (<= 3 Hari Penuh)',
    badgeMs: '<= 3 Hari',
    pointsMs: [
      'Rukhsah Jamak & Qasar dibenarkan jika tempoh tinggal tidak melebihi 3 hari penuh, tidak termasuk hari pergi (ketibaan) dan hari balik (bertolak).',
      'Jika sejak awal berniat menetap 4 hari penuh atau lebih di destinasi, status bertukar menjadi mukim sebaik tiba dan wajib solat tamam.',
      "Jika musafir atas urusan yang tidak pasti tarikh selesai (hajat yang dijangka selesai bila-bila masa), boleh meneruskan qasar sehingga maksimum 18 hari menurut Mazhab Al-Syafi'i.",
    ],
    referenceMs: 'Pejabat Mufti Wilayah Persekutuan — Al-Kafi li al-Fatawi (Tempoh Musafir)',
  },
] as const

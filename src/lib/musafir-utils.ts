import {
  JAKIM_ZONE_COORDS,
  getZoneCoordinates,
} from '@/components/quranpulse/tabs/ibadah/qibla-utils'

/**
 * Standard Malaysian 2 marhalah threshold per JAKIM & Pejabat Mufti Wilayah Persekutuan (Mazhab Syafie).
 */
export const MARHALAH_TWO_KM = 81 as const

export const MUSAFIR_HOME_ZONE_STORAGE_KEY = 'qp-musafir-home-zone'

const EARTH_RADIUS_KM = 6371
const DEG_TO_RAD = Math.PI / 180

export interface NearestJakimZoneResult {
  zoneCode: string
  label: string
  distanceKm: number
}

export interface MusafirEligibilityResult {
  homeZoneCode: string
  homeZoneLabel: string
  nearestZoneCode: string
  nearestZoneLabel: string
  distanceKm: number
  isEligibleJamakQasar: boolean
  thresholdKm: number
  summaryMs: string
}

export interface JamakQasarGuideSection {
  id: string
  titleMs: string
  badgeMs: string
  pointsMs: string[]
  referenceMs: string
}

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

/**
 * Find the nearest Malaysian JAKIM prayer zone from all 52 zones in JAKIM_ZONE_COORDS.
 */
export function findNearestJakimZone(
  lat: number,
  lng: number
): NearestJakimZoneResult {
  let nearestCode = 'WPKL01'
  let nearestLabel = JAKIM_ZONE_COORDS.WPKL01.label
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
 * Evaluate Malaysian Musafir Jamak & Qasar eligibility (>= 81 km / 2 marhalah)
 * from a saved home JAKIM zone to current GPS coordinates.
 */
export function evaluateMusafirEligibility(
  homeZoneCode: string,
  currentLat: number,
  currentLng: number
): MusafirEligibilityResult {
  const upperCode = (homeZoneCode || '').trim().toUpperCase()
  const resolvedHomeCode = JAKIM_ZONE_COORDS[upperCode] ? upperCode : 'WPKL01'
  const homeCoords = getZoneCoordinates(resolvedHomeCode)

  const nearest = findNearestJakimZone(currentLat, currentLng)
  const rawDistanceKm = calculateDistanceKm(
    homeCoords.lat,
    homeCoords.lon,
    currentLat,
    currentLng
  )
  const distanceKm = Math.round(rawDistanceKm * 100) / 100
  const isEligibleJamakQasar = distanceKm >= MARHALAH_TWO_KM

  const summaryMs = isEligibleJamakQasar
    ? `Anggaran jarak garis lurus ${distanceKm.toFixed(1)} km dari zon asal ${resolvedHomeCode} (${homeCoords.label}) melepasi had 2 marhalah (${MARHALAH_TWO_KM} km). Layak Jamak & Qasar sekiranya memenuhi semua syarat sah musafir.`
    : `Anggaran jarak garis lurus ${distanceKm.toFixed(1)} km dari zon asal ${resolvedHomeCode} (${homeCoords.label}) belum mencapai had 2 marhalah (${MARHALAH_TWO_KM} km). Kekal solat tamam kecuali jarak jalan darat sebenar melebihi ${MARHALAH_TWO_KM} km.`

  return {
    homeZoneCode: resolvedHomeCode,
    homeZoneLabel: homeCoords.label,
    nearestZoneCode: nearest.zoneCode,
    nearestZoneLabel: nearest.label,
    distanceKm,
    isEligibleJamakQasar,
    thresholdKm: MARHALAH_TWO_KM,
    summaryMs,
  }
}

export const JAMAK_QASAR_SOURCE_CITATION = {
  authorityMs: 'Pejabat Mufti Wilayah Persekutuan & JAKIM (Mazhab Syafie)',
  url: 'https://muftiwp.gov.my',
  noteMs:
    'Rujukan ringkas fiqh musafir mengikut Mazhab Syafie di Malaysia. Pengiraan GPS menggunakan jarak garis lurus antara pusat zon asal dan lokasi semasa; jarak jalan darat sebenar mungkin lebih jauh.',
} as const

export const JAMAK_QASAR_GUIDE: readonly JamakQasarGuideSection[] = [
  {
    id: 'syarat-sah-musafir',
    titleMs: 'Syarat Sah Musafir',
    badgeMs: '>= 81 km',
    pointsMs: [
      'Jarak perjalanan sehala melebihi 2 marhalah (anggaran 81 km menurut Pejabat Mufti Wilayah Persekutuan & JAKIM).',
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
      'Jika musafir atas urusan yang tidak pasti tarikh selesai (hajat yang dijangka selesai bila-bila masa), boleh meneruskan qasar sehingga maksimum 18 hari menurut Mazhab Syafie.',
    ],
    referenceMs: 'Pejabat Mufti Wilayah Persekutuan — Al-Kafi li al-Fatawi (Tempoh Musafir)',
  },
] as const

import { logger } from '@/lib/logger'
import {
  FAJR_ANGLE_MY,
  ISHA_ANGLE_MY,
  ASR_SHADOW_FACTOR_SYAFII,
  JAMAK_QASAR_DISTANCE_KM,
  MALAYSIA_OFFLINE_SOLAT_DISCLAIMER,
} from '@/lib/malaysia-compliance'
// ─── QuranPulse JAKIM Malaysia Data Service ──────────────
// Prayer times (incl. Dhuha), dynamic remote zones (2027-ready),
// halal status, khutbah, Islamic calendar & Malay Hijri formatting.
// Uses Asia/Kuala_Lumpur (UTC+8) deterministically and honest failure states.

// ═══════════════════════════════════════════════════════════
// Constants & Core Data Types
// ═══════════════════════════════════════════════════════════

export const MALAYSIA_TIMEZONE = 'Asia/Kuala_Lumpur'
export const ESOLAT_API_BASE = 'https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat'
export const MALAYSIA_PRAYER_CALC_PARAMS = {
  fajrAngle: FAJR_ANGLE_MY,
  ishaAngle: ISHA_ANGLE_MY,
  asrShadowFactor: ASR_SHADOW_FACTOR_SYAFII,
  madhab: 'Syafii' as const,
  imsakOffsetMinutes: -10,
  dhuhaEstimateOffsetMinutes: 28,
  jamakQasarDistanceKm: JAMAK_QASAR_DISTANCE_KM,
  offlineDisclaimerMs: MALAYSIA_OFFLINE_SOLAT_DISCLAIMER,
} as const
export const ZONES_CACHE_KEY = 'quranpulse_jakim_zones_v1'
export const ZONES_CACHE_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours
export const ZONE_SPLIT_2027_CONFIRMED_KEY = 'quranpulse_zone_split_2027_confirmed_v1'
export const PRAYER_TIMES_ERROR_MESSAGE_MS =
  'Gagal memuat waktu solat rasmi — sila semak sambungan'
export const PRAYER_TIMES_STALE_CACHE_MESSAGE_MS =
  'Jadual waktu solat luar talian sudah luput — sambung internet untuk kemas kini'
export const OFFICIAL_HALAL_PORTAL_URL = 'https://www.islam.gov.my/ms/semakan-status-halal'
export const ZONE_SPLIT_2027_BANNER_MESSAGE_MS =
  'Zon JAKIM 2027 telah dikemas kini — sila sahkan daerah anda'

export interface PrayerTimes {
  zone: string
  date: string            // YYYY-MM-DD (Asia/Kuala_Lumpur)
  hijriDate: string       // Malay formatted, e.g. "19 Rejab 1448H"
  hijriDateRaw?: string   // Raw upstream Hijri date if returned (e.g. "1448-07-19")
  imsak?: string          // Imsak (HH:mm)
  fajr: string            // Subuh (HH:mm)
  syuruk: string          // Syuruk (HH:mm)
  dhuha: string           // Dhuha (HH:mm — official JAKIM or syuruk + 28 min estimate)
  dhuhaIsEstimate: boolean
  dhuhr: string           // Zohor (HH:mm)
  asr: string             // Asar (HH:mm)
  maghrib: string         // Maghrib (HH:mm)
  isha: string            // Isyak (HH:mm)
  source: string
  isFallback: boolean
}

export type JakimPrayerErrorCode =
  | 'UPSTREAM_UNAVAILABLE'
  | 'INVALID_RESPONSE'
  | 'INVALID_ZONE'

export class JakimPrayerTimesError extends Error {
  readonly code: JakimPrayerErrorCode
  readonly zone: string
  readonly date: string
  readonly userMessageMs: string

  constructor(
    message: string,
    opts: {
      code: JakimPrayerErrorCode
      zone: string
      date: string
      userMessageMs?: string
    }
  ) {
    super(message)
    this.name = 'JakimPrayerTimesError'
    this.code = opts.code
    this.zone = opts.zone
    this.date = opts.date
    this.userMessageMs = opts.userMessageMs ?? PRAYER_TIMES_ERROR_MESSAGE_MS
  }
}

export type PrayerTimesResult =
  | {
      ok: true
      status: 'ok'
      data: PrayerTimes
      source: string
      unavailable: false
    }
  | {
      ok: false
      status: 'unavailable'
      data: null
      error: string
      errorCode: JakimPrayerErrorCode
      zone: string
      date: string
      source: 'jakim-unavailable'
      unavailable: true
    }

export interface JakimZone {
  code: string
  name: string
  nameMs: string
  state: string
  stateMs: string
}

export interface JakimZonesResult {
  zones: JakimZone[]
  source: 'waktusolat.app' | 'local-cache' | 'static-fallback'
  isStaticFallback: boolean
  updatedAt: number
}

export interface HalalStatus {
  code: string
  name: string
  status: 'halal' | 'not-halal' | 'pending' | 'unknown'
  certExpiry: string
  source: string
  portalUrl?: string
  isFallback: boolean
}

export interface KhutbahEntry {
  id: string
  title: string
  titleMs: string
  date: string
  type: 'friday' | 'eid' | 'ramadan'
  contentUrl: string
  source: string
  isFallback: boolean
}

export interface IslamicCalendarEntry {
  hijriYear: number
  hijriMonth: number
  hijriMonthName: string
  hijriMonthNameMs: string
  gregorianStart: string
  gregorianEnd: string
  notableDays: { day: number; name: string; nameMs: string }[]
  isFallback: boolean
}

export interface HijriDate {
  year: number
  month: number
  day: number
  monthName: string
  monthNameMs: string
}

// ═══════════════════════════════════════════════════════════
// Official Malaysia JAKIM Prayer Time Zones (Static Fallback)
// Synced with official JAKIM e-Solat / waktusolat.app codes:
// - Negeri Sembilan: NGS01–NGS03
// - Pahang: PHG01–PHG07
// - Full 9-district Selangor 2027 schema supported via SELANGOR_2027_ZONES
// ═══════════════════════════════════════════════════════════

export const OFFICIAL_STATIC_ZONES: JakimZone[] = [
  // Wilayah Persekutuan
  { code: 'WLY01', name: 'Kuala Lumpur, Putrajaya', nameMs: 'Kuala Lumpur, Putrajaya', state: 'Wilayah Persekutuan', stateMs: 'Wilayah Persekutuan' },
  { code: 'WLY02', name: 'Labuan', nameMs: 'Labuan', state: 'Wilayah Persekutuan', stateMs: 'Wilayah Persekutuan' },

  // Johor
  { code: 'JHR01', name: 'Pulau Aur dan Pulau Pemanggil', nameMs: 'Pulau Aur dan Pulau Pemanggil', state: 'Johor', stateMs: 'Johor' },
  { code: 'JHR02', name: 'Johor Bahru, Kota Tinggi, Mersing, Kulai', nameMs: 'Johor Bahru, Kota Tinggi, Mersing, Kulai', state: 'Johor', stateMs: 'Johor' },
  { code: 'JHR03', name: 'Kluang, Pontian', nameMs: 'Kluang, Pontian', state: 'Johor', stateMs: 'Johor' },
  { code: 'JHR04', name: 'Batu Pahat, Muar, Segamat, Gemas Johor, Tangkak', nameMs: 'Batu Pahat, Muar, Segamat, Gemas Johor, Tangkak', state: 'Johor', stateMs: 'Johor' },

  // Kedah
  { code: 'KDH01', name: 'Kota Setar, Kubang Pasu, Pokok Sena (Daerah Kecil)', nameMs: 'Kota Setar, Kubang Pasu, Pokok Sena (Daerah Kecil)', state: 'Kedah', stateMs: 'Kedah' },
  { code: 'KDH02', name: 'Kuala Muda, Yan, Pendang', nameMs: 'Kuala Muda, Yan, Pendang', state: 'Kedah', stateMs: 'Kedah' },
  { code: 'KDH03', name: 'Padang Terap, Sik', nameMs: 'Padang Terap, Sik', state: 'Kedah', stateMs: 'Kedah' },
  { code: 'KDH04', name: 'Baling', nameMs: 'Baling', state: 'Kedah', stateMs: 'Kedah' },
  { code: 'KDH05', name: 'Bandar Baharu, Kulim', nameMs: 'Bandar Baharu, Kulim', state: 'Kedah', stateMs: 'Kedah' },
  { code: 'KDH06', name: 'Langkawi', nameMs: 'Langkawi', state: 'Kedah', stateMs: 'Kedah' },
  { code: 'KDH07', name: 'Puncak Gunung Jerai', nameMs: 'Puncak Gunung Jerai', state: 'Kedah', stateMs: 'Kedah' },

  // Kelantan
  { code: 'KTN01', name: 'Bachok, Kota Bharu, Machang, Pasir Mas, Pasir Puteh, Tanah Merah, Tumpat, Kuala Krai, Mukim Chiku', nameMs: 'Bachok, Kota Bharu, Machang, Pasir Mas, Pasir Puteh, Tanah Merah, Tumpat, Kuala Krai, Mukim Chiku', state: 'Kelantan', stateMs: 'Kelantan' },
  { code: 'KTN02', name: 'Gua Musang (Daerah Galas Dan Bertam), Jeli, Jajahan Kecil Lojing', nameMs: 'Gua Musang (Daerah Galas Dan Bertam), Jeli, Jajahan Kecil Lojing', state: 'Kelantan', stateMs: 'Kelantan' },

  // Melaka
  { code: 'MLK01', name: 'Seluruh Negeri Melaka', nameMs: 'Seluruh Negeri Melaka', state: 'Melaka', stateMs: 'Melaka' },

  // Negeri Sembilan (Official NGS01–NGS03)
  { code: 'NGS01', name: 'Tampin, Jempol', nameMs: 'Tampin, Jempol', state: 'Negeri Sembilan', stateMs: 'Negeri Sembilan' },
  { code: 'NGS02', name: 'Jelebu, Kuala Pilah, Rembau', nameMs: 'Jelebu, Kuala Pilah, Rembau', state: 'Negeri Sembilan', stateMs: 'Negeri Sembilan' },
  { code: 'NGS03', name: 'Port Dickson, Seremban', nameMs: 'Port Dickson, Seremban', state: 'Negeri Sembilan', stateMs: 'Negeri Sembilan' },

  // Pahang (Official PHG01–PHG07)
  { code: 'PHG01', name: 'Pulau Tioman', nameMs: 'Pulau Tioman', state: 'Pahang', stateMs: 'Pahang' },
  { code: 'PHG02', name: 'Kuantan, Pekan, Muadzam Shah', nameMs: 'Kuantan, Pekan, Muadzam Shah', state: 'Pahang', stateMs: 'Pahang' },
  { code: 'PHG03', name: 'Jerantut, Temerloh, Maran, Bera, Chenor, Jengka', nameMs: 'Jerantut, Temerloh, Maran, Bera, Chenor, Jengka', state: 'Pahang', stateMs: 'Pahang' },
  { code: 'PHG04', name: 'Bentong, Lipis, Raub', nameMs: 'Bentong, Lipis, Raub', state: 'Pahang', stateMs: 'Pahang' },
  { code: 'PHG05', name: 'Genting Sempah, Janda Baik, Bukit Tinggi', nameMs: 'Genting Sempah, Janda Baik, Bukit Tinggi', state: 'Pahang', stateMs: 'Pahang' },
  { code: 'PHG06', name: 'Cameron Highlands, Genting Highlands, Bukit Fraser', nameMs: 'Cameron Highlands, Genting Highlands, Bukit Fraser', state: 'Pahang', stateMs: 'Pahang' },
  { code: 'PHG07', name: 'Zon Khas Daerah Rompin (Mukim Rompin, Mukim Endau, Mukim Pontian)', nameMs: 'Zon Khas Daerah Rompin (Mukim Rompin, Mukim Endau, Mukim Pontian)', state: 'Pahang', stateMs: 'Pahang' },

  // Perak
  { code: 'PRK01', name: 'Tapah, Slim River, Tanjung Malim', nameMs: 'Tapah, Slim River, Tanjung Malim', state: 'Perak', stateMs: 'Perak' },
  { code: 'PRK02', name: 'Kuala Kangsar, Sg. Siput, Ipoh, Batu Gajah, Kampar', nameMs: 'Kuala Kangsar, Sg. Siput, Ipoh, Batu Gajah, Kampar', state: 'Perak', stateMs: 'Perak' },
  { code: 'PRK03', name: 'Lenggong, Pengkalan Hulu, Grik', nameMs: 'Lenggong, Pengkalan Hulu, Grik', state: 'Perak', stateMs: 'Perak' },
  { code: 'PRK04', name: 'Temengor, Belum', nameMs: 'Temengor, Belum', state: 'Perak', stateMs: 'Perak' },
  { code: 'PRK05', name: 'Kg Gajah, Teluk Intan, Bagan Datuk, Seri Iskandar, Beruas, Parit, Lumut, Sitiawan, Pulau Pangkor', nameMs: 'Kg Gajah, Teluk Intan, Bagan Datuk, Seri Iskandar, Beruas, Parit, Lumut, Sitiawan, Pulau Pangkor', state: 'Perak', stateMs: 'Perak' },
  { code: 'PRK06', name: 'Selama, Taiping, Bagan Serai, Parit Buntar', nameMs: 'Selama, Taiping, Bagan Serai, Parit Buntar', state: 'Perak', stateMs: 'Perak' },
  { code: 'PRK07', name: 'Bukit Larut', nameMs: 'Bukit Larut', state: 'Perak', stateMs: 'Perak' },

  // Perlis
  { code: 'PLS01', name: 'Seluruh Negeri Perlis', nameMs: 'Seluruh Negeri Perlis', state: 'Perlis', stateMs: 'Perlis' },

  // Pulau Pinang
  { code: 'PNG01', name: 'Seluruh Negeri Pulau Pinang', nameMs: 'Seluruh Negeri Pulau Pinang', state: 'Pulau Pinang', stateMs: 'Pulau Pinang' },

  // Sabah
  { code: 'SBH01', name: 'Bahagian Sandakan (Timur), Bukit Garam, Semawang, Temanggong, Tambisan, Bandar Sandakan, Sukau', nameMs: 'Bahagian Sandakan (Timur), Bukit Garam, Semawang, Temanggong, Tambisan, Bandar Sandakan, Sukau', state: 'Sabah', stateMs: 'Sabah' },
  { code: 'SBH02', name: 'Beluran, Telupid, Pinangah, Terusan, Kuamut, Bahagian Sandakan (Barat)', nameMs: 'Beluran, Telupid, Pinangah, Terusan, Kuamut, Bahagian Sandakan (Barat)', state: 'Sabah', stateMs: 'Sabah' },
  { code: 'SBH03', name: 'Lahad Datu, Silabukan, Kunak, Sahabat, Semporna, Tungku, Bahagian Tawau (Timur)', nameMs: 'Lahad Datu, Silabukan, Kunak, Sahabat, Semporna, Tungku, Bahagian Tawau (Timur)', state: 'Sabah', stateMs: 'Sabah' },
  { code: 'SBH04', name: 'Bandar Tawau, Balong, Merotai, Kalabakan, Bahagian Tawau (Barat)', nameMs: 'Bandar Tawau, Balong, Merotai, Kalabakan, Bahagian Tawau (Barat)', state: 'Sabah', stateMs: 'Sabah' },
  { code: 'SBH05', name: 'Kudat, Kota Marudu, Pitas, Pulau Banggi, Bahagian Kudat', nameMs: 'Kudat, Kota Marudu, Pitas, Pulau Banggi, Bahagian Kudat', state: 'Sabah', stateMs: 'Sabah' },
  { code: 'SBH06', name: 'Gunung Kinabalu', nameMs: 'Gunung Kinabalu', state: 'Sabah', stateMs: 'Sabah' },
  { code: 'SBH07', name: 'Kota Kinabalu, Ranau, Kota Belud, Tuaran, Penampang, Papar, Putatan, Bahagian Pantai Barat', nameMs: 'Kota Kinabalu, Ranau, Kota Belud, Tuaran, Penampang, Papar, Putatan, Bahagian Pantai Barat', state: 'Sabah', stateMs: 'Sabah' },
  { code: 'SBH08', name: 'Pensiangan, Keningau, Tambunan, Nabawan, Bahagian Pendalaman (Atas)', nameMs: 'Pensiangan, Keningau, Tambunan, Nabawan, Bahagian Pendalaman (Atas)', state: 'Sabah', stateMs: 'Sabah' },
  { code: 'SBH09', name: 'Beaufort, Kuala Penyu, Sipitang, Tenom, Long Pasia, Membakut, Weston, Bahagian Pendalaman (Bawah)', nameMs: 'Beaufort, Kuala Penyu, Sipitang, Tenom, Long Pasia, Membakut, Weston, Bahagian Pendalaman (Bawah)', state: 'Sabah', stateMs: 'Sabah' },

  // Sarawak
  { code: 'SWK01', name: 'Limbang, Lawas, Sundar, Trusan', nameMs: 'Limbang, Lawas, Sundar, Trusan', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK02', name: 'Miri, Niah, Bekenu, Sibuti, Marudi', nameMs: 'Miri, Niah, Bekenu, Sibuti, Marudi', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK03', name: 'Pandan, Belaga, Suai, Tatau, Sebauh, Bintulu', nameMs: 'Pandan, Belaga, Suai, Tatau, Sebauh, Bintulu', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK04', name: 'Sibu, Mukah, Dalat, Song, Igan, Oya, Balingian, Kanowit, Kapit', nameMs: 'Sibu, Mukah, Dalat, Song, Igan, Oya, Balingian, Kanowit, Kapit', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK05', name: 'Sarikei, Matu, Julau, Rajang, Daro, Bintangor, Belawai', nameMs: 'Sarikei, Matu, Julau, Rajang, Daro, Bintangor, Belawai', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK06', name: 'Lubok Antu, Sri Aman, Roban, Debak, Kabong, Lingga, Engkelili, Betong, Spaoh, Pusa, Saratok', nameMs: 'Lubok Antu, Sri Aman, Roban, Debak, Kabong, Lingga, Engkelili, Betong, Spaoh, Pusa, Saratok', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK07', name: 'Serian, Simunjan, Samarahan, Sebuyau, Meludam', nameMs: 'Serian, Simunjan, Samarahan, Sebuyau, Meludam', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK08', name: 'Kuching, Bau, Lundu, Sematan', nameMs: 'Kuching, Bau, Lundu, Sematan', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK09', name: 'Zon Khas (Kampung Patarikan)', nameMs: 'Zon Khas (Kampung Patarikan)', state: 'Sarawak', stateMs: 'Sarawak' },

  // Selangor (pre-2027 3-zone schema; dynamic fetch supersedes automatically on 1 Jan 2027)
  { code: 'SGR01', name: 'Gombak, Petaling, Sepang, Hulu Langat, Hulu Selangor, Shah Alam', nameMs: 'Gombak, Petaling, Sepang, Hulu Langat, Hulu Selangor, Shah Alam', state: 'Selangor', stateMs: 'Selangor' },
  { code: 'SGR02', name: 'Kuala Selangor, Sabak Bernam', nameMs: 'Kuala Selangor, Sabak Bernam', state: 'Selangor', stateMs: 'Selangor' },
  { code: 'SGR03', name: 'Klang, Kuala Langat', nameMs: 'Klang, Kuala Langat', state: 'Selangor', stateMs: 'Selangor' },

  // Terengganu
  { code: 'TRG01', name: 'Kuala Terengganu, Marang, Kuala Nerus', nameMs: 'Kuala Terengganu, Marang, Kuala Nerus', state: 'Terengganu', stateMs: 'Terengganu' },
  { code: 'TRG02', name: 'Besut, Setiu', nameMs: 'Besut, Setiu', state: 'Terengganu', stateMs: 'Terengganu' },
  { code: 'TRG03', name: 'Hulu Terengganu', nameMs: 'Hulu Terengganu', state: 'Terengganu', stateMs: 'Terengganu' },
  { code: 'TRG04', name: 'Dungun, Kemaman', nameMs: 'Dungun, Kemaman', state: 'Terengganu', stateMs: 'Terengganu' },
]

// Selangor 9-district split effective 1 January 2027 — live verified on e-solat.gov.my
// & api.waktusolat.app/zones (2 Jan 2027): SGR01–SGR09 all return status OK!
// (SGR10–SGR12 return NO_RECORD! and must NOT be used.)
export const SELANGOR_2027_ZONES: JakimZone[] = [
  { code: 'SGR01', name: 'Hulu Selangor', nameMs: 'Hulu Selangor', state: 'Selangor', stateMs: 'Selangor' },
  { code: 'SGR02', name: 'Gombak', nameMs: 'Gombak', state: 'Selangor', stateMs: 'Selangor' },
  { code: 'SGR03', name: 'Petaling', nameMs: 'Petaling', state: 'Selangor', stateMs: 'Selangor' },
  { code: 'SGR04', name: 'Hulu Langat', nameMs: 'Hulu Langat', state: 'Selangor', stateMs: 'Selangor' },
  { code: 'SGR05', name: 'Sepang', nameMs: 'Sepang', state: 'Selangor', stateMs: 'Selangor' },
  { code: 'SGR06', name: 'Sabak Bernam', nameMs: 'Sabak Bernam', state: 'Selangor', stateMs: 'Selangor' },
  { code: 'SGR07', name: 'Kuala Selangor', nameMs: 'Kuala Selangor', state: 'Selangor', stateMs: 'Selangor' },
  { code: 'SGR08', name: 'Klang', nameMs: 'Klang', state: 'Selangor', stateMs: 'Selangor' },
  { code: 'SGR09', name: 'Kuala Langat', nameMs: 'Kuala Langat', state: 'Selangor', stateMs: 'Selangor' },
]

// Sarawak 12-zone schema effective 1 January 2027 — live verified on e-solat.gov.my
// & api.waktusolat.app/zones (2 Jan 2027): SWK01–SWK12 all return status OK! (east-to-west).
export const SARAWAK_2027_ZONES: JakimZone[] = [
  { code: 'SWK01', name: "Bario, Ba'kelalan", nameMs: "Bario, Ba'kelalan", state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK02', name: 'Merapok', nameMs: 'Merapok', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK03', name: 'Lawas, Sundar, Trusan, Limbang, Nanga Mendamit', nameMs: 'Lawas, Sundar, Trusan, Limbang, Nanga Mendamit', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK04', name: 'Sungai Asap, Long Murum, Long Busang, Belaga', nameMs: 'Sungai Asap, Long Murum, Long Busang, Belaga', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK05', name: 'Miri, Bekenu, Sibuti, Marudi, Mulu, Subis, Beluru, Tinjar, Telang Usan, Long Lama, Long Bedian, Niah, Suai', nameMs: 'Miri, Bekenu, Sibuti, Marudi, Mulu, Subis, Beluru, Tinjar, Telang Usan, Long Lama, Long Bedian, Niah, Suai', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK06', name: 'Sebauh, Pandan, Bintulu, Tatau', nameMs: 'Sebauh, Pandan, Bintulu, Tatau', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK07', name: 'Bukit Mabong, Nanga Merit, Kapit, Song', nameMs: 'Bukit Mabong, Nanga Merit, Kapit, Song', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK08', name: 'Balingian, Mukah, Oya, Dalat, Igan, Selangau, Kanowit, Sibu', nameMs: 'Balingian, Mukah, Oya, Dalat, Igan, Selangau, Kanowit, Sibu', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK09', name: 'Matu, Daro, Julau, Bintangor, Pakan, Meradong, Sarikei, Tanjung Manis, Belawai, Rajang', nameMs: 'Matu, Daro, Julau, Bintangor, Pakan, Meradong, Sarikei, Tanjung Manis, Belawai, Rajang', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK10', name: 'Kabong, Roban, Saratok, Nanga Budu, Pusa, Debak, Spaoh, Betong, Lubok Antu, Engkilili, Sri Aman, Lingga, Pantu', nameMs: 'Kabong, Roban, Saratok, Nanga Budu, Pusa, Debak, Spaoh, Betong, Lubok Antu, Engkilili, Sri Aman, Lingga, Pantu', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK11', name: 'Maludam, Sebuyau, Simunjan, Gedong, Tebedu, Balai Ringin, Serian, Sadong Jaya, Asajaya, Samarahan', nameMs: 'Maludam, Sebuyau, Simunjan, Gedong, Tebedu, Balai Ringin, Serian, Sadong Jaya, Asajaya, Samarahan', state: 'Sarawak', stateMs: 'Sarawak' },
  { code: 'SWK12', name: 'Siburan, Padawan, Bau, Kuching, Lundu, Sematan', nameMs: 'Siburan, Padawan, Bau, Kuching, Lundu, Sematan', state: 'Sarawak', stateMs: 'Sarawak' },
]

export const LEGACY_SELANGOR_SPLIT_CODES = ['SGR01', 'SGR02', 'SGR03'] as const
export const LEGACY_SARAWAK_SPLIT_CODES = [
  'SWK01',
  'SWK02',
  'SWK03',
  'SWK04',
  'SWK05',
  'SWK06',
  'SWK07',
  'SWK08',
  'SWK09',
] as const

export interface ZoneSplit2027Notice {
  affected: boolean
  state: 'Selangor' | 'Sarawak' | null
  currentZone: string
  messageMs: string
  candidateZones: JakimZone[]
}

/**
 * Checks whether a stored zone code belongs to legacy Selangor (SGR01–SGR03) or
 * Sarawak (SWK01–SWK09) affected by the 1 Jan 2027 JAKIM/MIS district split.
 */
export function getZoneSplit2027Notice(
  zoneCode: string,
  confirmedCodes?: ReadonlySet<string> | string[]
): ZoneSplit2027Notice {
  const upper = zoneCode.trim().toUpperCase()
  const confirmedSet = new Set(
    Array.from(confirmedCodes ?? []).map((c) => c.trim().toUpperCase())
  )

  if (confirmedSet.has(upper)) {
    return {
      affected: false,
      state: null,
      currentZone: upper,
      messageMs: ZONE_SPLIT_2027_BANNER_MESSAGE_MS,
      candidateZones: [],
    }
  }

  if ((LEGACY_SELANGOR_SPLIT_CODES as readonly string[]).includes(upper)) {
    return {
      affected: true,
      state: 'Selangor',
      currentZone: upper,
      messageMs: ZONE_SPLIT_2027_BANNER_MESSAGE_MS,
      candidateZones: [...SELANGOR_2027_ZONES],
    }
  }

  if ((LEGACY_SARAWAK_SPLIT_CODES as readonly string[]).includes(upper)) {
    return {
      affected: true,
      state: 'Sarawak',
      currentZone: upper,
      messageMs: ZONE_SPLIT_2027_BANNER_MESSAGE_MS,
      candidateZones: [...SARAWAK_2027_ZONES],
    }
  }

  return {
    affected: false,
    state: null,
    currentZone: upper,
    messageMs: ZONE_SPLIT_2027_BANNER_MESSAGE_MS,
    candidateZones: [],
  }
}

export function readConfirmedZoneSplit2027(): string[] {
  try {
    if (typeof localStorage === 'undefined') return []
    const raw = localStorage.getItem(ZONE_SPLIT_2027_CONFIRMED_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string').map((v) => v.trim().toUpperCase())
      : []
  } catch {
    return []
  }
}

export function markZoneSplit2027Confirmed(zoneCode: string): string[] {
  const upper = zoneCode.trim().toUpperCase()
  const current = new Set(readConfirmedZoneSplit2027())
  if (upper) current.add(upper)
  const list = Array.from(current)
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ZONE_SPLIT_2027_CONFIRMED_KEY, JSON.stringify(list))
    }
  } catch {
    // Ignore storage quota errors
  }
  return list
}

export function getOfficialHalalPortalLink(query?: string): {
  url: string
  labelMs: string
  noteMs: string
} {
  const trimmed = query?.trim()
  return {
    url: OFFICIAL_HALAL_PORTAL_URL,
    labelMs: trimmed
      ? `Semak "${trimmed}" di Portal Rasmi Semakan Halal JAKIM`
      : 'Portal Rasmi Semakan Status Halal JAKIM',
    noteMs:
      'Semakan status halal dibuka terus di portal rasmi JAKIM (HTTPS) tanpa pengikisan automatik.',
  }
}

// Official waktusolat.app / e-Solat alias mapping for Wilayah Persekutuan codes
const WAKTUSOLAT_ZONE_ALIASES: Record<string, string> = {
  WPKL01: 'WLY01',
  WPS01: 'WLY01',
  WPL01: 'WLY02',
  WLY01: 'WLY01',
  WLY02: 'WLY02',
}

// ═══════════════════════════════════════════════════════════
// Hijri Month Names (Official Malaysian Spelling)
// ═══════════════════════════════════════════════════════════

export const HIJRI_MONTHS = [
  { name: 'Muharram', nameMs: 'Muharram' },
  { name: 'Safar', nameMs: 'Safar' },
  { name: 'Rabi al-Awwal', nameMs: 'Rabiulawal' },
  { name: 'Rabi al-Thani', nameMs: 'Rabiulakhir' },
  { name: 'Jumada al-Ula', nameMs: 'Jumadilawal' },
  { name: 'Jumada al-Thani', nameMs: 'Jumadilakhir' },
  { name: 'Rajab', nameMs: 'Rejab' },
  { name: 'Shaban', nameMs: "Sya'ban" },
  { name: 'Ramadan', nameMs: 'Ramadan' },
  { name: 'Shawwal', nameMs: 'Syawal' },
  { name: 'Dhu al-Qadah', nameMs: 'Zulkaedah' },
  { name: 'Dhu al-Hijjah', nameMs: 'Zulhijjah' },
] as const

// ═══════════════════════════════════════════════════════════
// Timezone (Asia/Kuala_Lumpur) & Formatting Helpers
// ═══════════════════════════════════════════════════════════

/**
 * Returns YYYY-MM-DD in Asia/Kuala_Lumpur (UTC+8) deterministically,
 * preventing 00:00–08:00 MYT from rolling back to yesterday's UTC date.
 */
export function getMalaysiaDateString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: MALAYSIA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

export function getMalaysiaDateParts(date: Date = new Date()): {
  year: number
  month: number
  day: number
  dateStr: string
} {
  const dateStr = getMalaysiaDateString(date)
  const [year, month, day] = dateStr.split('-').map(Number)
  return { year, month, day, dateStr }
}

/**
 * Returns static fallback zones. On/after 2027-01-01 (MYT), switches Selangor
 * fallback to the 9-district SELANGOR_2027_ZONES schema and Sarawak fallback
 * to the 12-zone SARAWAK_2027_ZONES schema (69 total zones).
 */
export function getStaticFallbackZones(referenceDate: Date = new Date()): JakimZone[] {
  const dateStr = getMalaysiaDateString(referenceDate)
  if (dateStr >= '2027-01-01') {
    const withoutLegacySplitStates = OFFICIAL_STATIC_ZONES.filter(
      (z) => !z.code.startsWith('SGR') && !z.code.startsWith('SWK')
    )
    return [...withoutLegacySplitStates, ...SELANGOR_2027_ZONES, ...SARAWAK_2027_ZONES]
  }
  return [...OFFICIAL_STATIC_ZONES]
}

// Normalize HH:mm:ss or unix epoch seconds (MYT UTC+8) into HH:mm
export function formatTimeValue(val: unknown): string {
  if (typeof val === 'string') {
    const trimmed = val.trim()
    const match = trimmed.match(/^(\d{1,2}):(\d{2})/)
    if (match) {
      const hh = match[1].padStart(2, '0')
      const mm = match[2]
      return `${hh}:${mm}`
    }
    return ''
  }
  if (typeof val === 'number' && Number.isFinite(val)) {
    const d = new Date(val * 1000)
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: MALAYSIA_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(d)
    const hh = parts.find((p) => p.type === 'hour')?.value ?? '00'
    const mm = parts.find((p) => p.type === 'minute')?.value ?? '00'
    return `${hh === '24' ? '00' : hh}:${mm}`
  }
  return ''
}

export function addMinutesToTime(hhmm: string, minutesToAdd: number): string {
  const match = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/)
  if (!match) return ''
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return ''
  const total = ((hours * 60 + minutes + minutesToAdd) % 1440 + 1440) % 1440
  const outH = Math.floor(total / 60)
  const outM = total % 60
  return `${String(outH).padStart(2, '0')}:${String(outM).padStart(2, '0')}`
}

export function computeDhuhaTime(
  rawDhuha: unknown,
  syuruk: string
): { dhuha: string; dhuhaIsEstimate: boolean } {
  const officialDhuha = formatTimeValue(rawDhuha)
  if (officialDhuha) {
    return { dhuha: officialDhuha, dhuhaIsEstimate: false }
  }
  if (syuruk) {
    const estimated = addMinutesToTime(syuruk, 28)
    if (estimated) {
      return { dhuha: estimated, dhuhaIsEstimate: true }
    }
  }
  return { dhuha: '', dhuhaIsEstimate: false }
}

/**
 * Formats an official JAKIM Hijri string (e.g. "1448-07-19" or "19-07-1448")
 * or HijriDate object into Malay format: "19 Rejab 1448H".
 * Never returns raw ISO-like Hijri strings ("1448-07-18") or non-Malaysian Intl calendars.
 */
export function formatHijriDateMs(
  rawHijri?: string | HijriDate | null,
  fallbackDate?: Date
): string {
  if (rawHijri && typeof rawHijri === 'object') {
    const monthInfo = HIJRI_MONTHS[rawHijri.month - 1]
    const monthName = rawHijri.monthNameMs || monthInfo?.nameMs || ''
    if (rawHijri.day && monthName && rawHijri.year) {
      return `${rawHijri.day} ${monthName} ${rawHijri.year}H`
    }
  }

  if (typeof rawHijri === 'string') {
    const trimmed = rawHijri.trim()
    // Format: YYYY-MM-DD (waktusolat.app v2 standard, e.g. "1448-07-19")
    const ymd = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
    if (ymd) {
      const year = Number(ymd[1])
      const month = Number(ymd[2])
      const day = Number(ymd[3])
      const monthInfo = HIJRI_MONTHS[month - 1]
      if (monthInfo && day >= 1 && day <= 30) {
        return `${day} ${monthInfo.nameMs} ${year}H`
      }
    }

    // Format: DD-MM-YYYY (legacy e-Solat / AlAdhan, e.g. "19-07-1448")
    const dmy = trimmed.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/)
    if (dmy) {
      const day = Number(dmy[1])
      const month = Number(dmy[2])
      const year = Number(dmy[3])
      const monthInfo = HIJRI_MONTHS[month - 1]
      if (monthInfo && day >= 1 && day <= 30) {
        return `${day} ${monthInfo.nameMs} ${year}H`
      }
    }

    // Already formatted Malay Hijri string (e.g. "19 Rejab 1448H" or "19 Rejab 1448")
    if (/^\d{1,2}\s+[A-Za-z'\-]+\s+\d{4}H?$/.test(trimmed)) {
      return trimmed.endsWith('H') ? trimmed : `${trimmed}H`
    }
  }

  if (fallbackDate) {
    const approx = jakimService.gregorianToHijri(fallbackDate)
    return `${approx.day} ${approx.monthNameMs} ${approx.year}H`
  }

  return ''
}

// ═══════════════════════════════════════════════════════════
// In-Memory & LocalStorage Cache Helpers
// ═══════════════════════════════════════════════════════════

interface CacheEntry<T> {
  data: T
  expiry: number
}

interface StoredZonesPayload {
  zones: JakimZone[]
  updatedAt: number
}

// Bounded LRU in-memory cache: prevents unbounded growth during long-lived sessions
// and multi-day / multi-zone browsing (TUGAS-20a).
export const JAKIM_CACHE_MAX_ENTRIES = 500
const cache = new Map<string, CacheEntry<unknown>>()

function getCached<T>(key: string): T | null {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiry) {
    cache.delete(key)
    return null
  }
  // Refresh insertion order so eviction is true least-recently-used
  cache.delete(key)
  cache.set(key, entry)
  return entry.data as T
}

function setCache<T>(key: string, data: T, ttlMs: number): void {
  if (cache.has(key)) {
    cache.delete(key)
  }
  while (cache.size >= JAKIM_CACHE_MAX_ENTRIES) {
    const oldestKey = cache.keys().next().value
    if (oldestKey === undefined) break
    cache.delete(oldestKey)
  }
  cache.set(key, { data, expiry: Date.now() + ttlMs })
}

function readLocalStorageZones(): StoredZonesPayload | null {
  try {
    if (typeof localStorage === 'undefined') return null
    const raw = localStorage.getItem(ZONES_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredZonesPayload>
    if (
      !Array.isArray(parsed?.zones) ||
      parsed.zones.length === 0 ||
      typeof parsed.updatedAt !== 'number'
    ) {
      return null
    }
    return { zones: parsed.zones, updatedAt: parsed.updatedAt }
  } catch {
    return null
  }
}

function writeLocalStorageZones(payload: StoredZonesPayload): void {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(ZONES_CACHE_KEY, JSON.stringify(payload))
  } catch {
    // Ignore storage quota / SSR errors cleanly
  }
}

function parseRemoteZones(raw: unknown): JakimZone[] {
  if (!Array.isArray(raw)) return []
  const parsed: JakimZone[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    const code = String(rec.jakimCode ?? rec.code ?? '').trim().toUpperCase()
    const state = String(rec.negeri ?? rec.state ?? '').trim()
    const district = String(rec.daerah ?? rec.name ?? rec.nameMs ?? '').trim()
    if (!code || !state || !district) continue
    parsed.push({
      code,
      name: district,
      nameMs: district,
      state,
      stateMs: state,
    })
  }
  return parsed
}

// ═══════════════════════════════════════════════════════════
// JakimService Class
// ═══════════════════════════════════════════════════════════

class JakimService {
  private readonly API_BASE = 'https://api.waktusolat.app'
  private readonly CACHE_TTL = 3600000 // 1 hour

  private async fetchWithTimeout(url: string, timeoutMs = 15000): Promise<Response> {
    return fetch(url, { signal: AbortSignal.timeout(timeoutMs) })
  }

  /**
   * Clears in-memory and localStorage caches (useful for testing or manual refresh).
   */
  clearCache(): void {
    cache.clear()
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(ZONES_CACHE_KEY)
      }
    } catch {
      // Ignore storage errors
    }
  }

  // ─── Prayer times from e-solat.gov.my via waktusolat.app v2 ──
  // Throws JakimPrayerTimesError on failure — NEVER returns fabricated times.
  async getPrayerTimes(zone: string, date?: string | Date): Promise<PrayerTimes> {
    const normalizedZone = zone.trim().toUpperCase()

    let year: number
    let month: number
    let day: number
    let dateStr: string

    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
      dateStr = date.trim()
      const parts = dateStr.split('-').map(Number)
      year = parts[0]
      month = parts[1]
      day = parts[2]
    } else {
      const refDate = date instanceof Date ? date : new Date()
      const myt = getMalaysiaDateParts(refDate)
      year = myt.year
      month = myt.month
      day = myt.day
      dateStr = myt.dateStr
    }

    const cacheKey = `solat-${normalizedZone}-${dateStr}`
    const cached = getCached<PrayerTimes>(cacheKey)
    if (cached) return cached

    const apiZone = WAKTUSOLAT_ZONE_ALIASES[normalizedZone] || normalizedZone

    try {
      // waktusolat.app v2 returns monthly array for the requested zone/year/month
      const response = await this.fetchWithTimeout(
        `${this.API_BASE}/v2/solat/${encodeURIComponent(apiZone)}?year=${year}&month=${month}`
      )

      if (!response.ok) {
        throw new JakimPrayerTimesError(
          `Prayer time API error: HTTP ${response.status}`,
          {
            code: 'UPSTREAM_UNAVAILABLE',
            zone: normalizedZone,
            date: dateStr,
          }
        )
      }

      const data = await response.json()

      const prayerList: Array<Record<string, unknown>> | null = Array.isArray(data?.prayerTime)
        ? data.prayerTime
        : Array.isArray(data?.prayers)
          ? data.prayers
          : null

      let dayEntry: Record<string, unknown> | null = null
      if (prayerList && prayerList.length > 0) {
        dayEntry =
          prayerList.find((item) => {
            if (typeof item.day === 'number') return item.day === day
            if (typeof item.date === 'string') {
              const dayNum = parseInt(item.date, 10)
              return dayNum === day
            }
            return false
          }) ||
          prayerList[day - 1] ||
          null
      } else if (data && (data.data || data.fajr || data.subuh)) {
        dayEntry = (data.data || data) as Record<string, unknown>
      }

      if (!dayEntry) {
        throw new JakimPrayerTimesError(
          `No prayer time entry found for ${normalizedZone} on ${dateStr}`,
          {
            code: 'INVALID_RESPONSE',
            zone: normalizedZone,
            date: dateStr,
          }
        )
      }

      const imsak = formatTimeValue(dayEntry.imsak ?? dayEntry.Imsak)
      const fajr = formatTimeValue(dayEntry.fajr ?? dayEntry.subuh ?? dayEntry.Fajr)
      const syuruk = formatTimeValue(dayEntry.syuruk ?? dayEntry.Syuruk ?? dayEntry.sunrise)
      const { dhuha, dhuhaIsEstimate } = computeDhuhaTime(
        dayEntry.dhuha ?? dayEntry.Dhuha,
        syuruk
      )
      const dhuhr = formatTimeValue(dayEntry.dhuhr ?? dayEntry.zohor ?? dayEntry.Dhuhr)
      const asr = formatTimeValue(dayEntry.asr ?? dayEntry.Asr)
      const maghrib = formatTimeValue(dayEntry.maghrib ?? dayEntry.Maghrib)
      const isha = formatTimeValue(dayEntry.isha ?? dayEntry.isyak ?? dayEntry.Isha)

      if (!fajr || !dhuhr || !asr || !maghrib || !isha) {
        throw new JakimPrayerTimesError(
          `Incomplete prayer time payload for ${normalizedZone} on ${dateStr}`,
          {
            code: 'INVALID_RESPONSE',
            zone: normalizedZone,
            date: dateStr,
          }
        )
      }

      const rawHijriValue = dayEntry.hijri ?? dayEntry.hijriDate
      const hijriDateRaw =
        typeof rawHijriValue === 'string' && rawHijriValue.trim()
          ? rawHijriValue.trim()
          : undefined
      const fallbackGregorian = new Date(`${dateStr}T12:00:00+08:00`)
      const hijriDate = formatHijriDateMs(hijriDateRaw, fallbackGregorian)

      const result: PrayerTimes = {
        zone: normalizedZone,
        date: dateStr,
        hijriDate,
        ...(hijriDateRaw ? { hijriDateRaw } : {}),
        ...(imsak ? { imsak } : {}),
        fajr,
        syuruk: syuruk || '',
        dhuha,
        dhuhaIsEstimate,
        dhuhr,
        asr,
        maghrib,
        isha,
        source: 'waktusolat.app (JAKIM e-Solat)',
        isFallback: false,
      }
      setCache(cacheKey, result, this.CACHE_TTL)
      return result
    } catch (error) {
      if (error instanceof JakimPrayerTimesError) {
        logger.error(error.message)
        throw error
      }
      const message = error instanceof Error ? error.message : String(error)
      logger.error(message)
      throw new JakimPrayerTimesError(
        `Failed to fetch official prayer times: ${message}`,
        {
          code: 'UPSTREAM_UNAVAILABLE',
          zone: normalizedZone,
          date: dateStr,
        }
      )
    }
  }

  /**
   * Non-throwing wrapper around getPrayerTimes() returning an explicit discriminated union
   * so API routes and UI hooks can display the honest error state cleanly.
   */
  async getPrayerTimesResult(
    zone: string,
    date?: string | Date
  ): Promise<PrayerTimesResult> {
    const normalizedZone = zone.trim().toUpperCase()
    const dateStr =
      typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim())
        ? date.trim()
        : getMalaysiaDateString(date instanceof Date ? date : new Date())

    try {
      const data = await this.getPrayerTimes(normalizedZone, date)
      return {
        ok: true,
        status: 'ok',
        data,
        source: data.source,
        unavailable: false,
      }
    } catch (error) {
      if (error instanceof JakimPrayerTimesError) {
        return {
          ok: false,
          status: 'unavailable',
          data: null,
          error: error.userMessageMs,
          errorCode: error.code,
          zone: error.zone,
          date: error.date,
          source: 'jakim-unavailable',
          unavailable: true,
        }
      }
      return {
        ok: false,
        status: 'unavailable',
        data: null,
        error: PRAYER_TIMES_ERROR_MESSAGE_MS,
        errorCode: 'UPSTREAM_UNAVAILABLE',
        zone: normalizedZone,
        date: dateStr,
        source: 'jakim-unavailable',
        unavailable: true,
      }
    }
  }

  // ─── Dynamic + Cached Malaysia JAKIM Zones ────────────
  /**
   * Synchronous accessor: returns cached dynamic zones (memory / localStorage within 24h TTL)
   * if available, otherwise the corrected official static fallback.
   */
  getZones(): JakimZone[] {
    const memCached = getCached<StoredZonesPayload>('jakim-zones-dynamic')
    if (memCached && memCached.zones.length > 0) {
      return memCached.zones
    }

    const stored = readLocalStorageZones()
    if (stored && Date.now() - stored.updatedAt < ZONES_CACHE_TTL_MS) {
      setCache('jakim-zones-dynamic', stored, ZONES_CACHE_TTL_MS)
      return stored.zones
    }

    return getStaticFallbackZones()
  }

  /**
   * Fetches official JAKIM zones dynamically from https://api.waktusolat.app/zones
   * with 24h TTL caching in memory & localStorage so future zone splits
   * (e.g. Selangor 9 zones on 1 Jan 2027) take effect without APK updates.
   */
  async fetchZonesWithMeta(options?: {
    forceRefresh?: boolean
  }): Promise<JakimZonesResult> {
    const forceRefresh = Boolean(options?.forceRefresh)

    if (!forceRefresh) {
      const memCached = getCached<StoredZonesPayload>('jakim-zones-dynamic')
      if (memCached && memCached.zones.length > 0) {
        return {
          zones: memCached.zones,
          source: 'local-cache',
          isStaticFallback: false,
          updatedAt: memCached.updatedAt,
        }
      }

      const stored = readLocalStorageZones()
      if (stored && Date.now() - stored.updatedAt < ZONES_CACHE_TTL_MS) {
        setCache('jakim-zones-dynamic', stored, ZONES_CACHE_TTL_MS)
        return {
          zones: stored.zones,
          source: 'local-cache',
          isStaticFallback: false,
          updatedAt: stored.updatedAt,
        }
      }
    }

    try {
      const response = await this.fetchWithTimeout(`${this.API_BASE}/zones`, 8000)
      if (!response.ok) {
        throw new Error(`Zones API error: HTTP ${response.status}`)
      }
      const raw = await response.json()
      const parsed = parseRemoteZones(raw)
      if (parsed.length > 0) {
        const payload: StoredZonesPayload = {
          zones: parsed,
          updatedAt: Date.now(),
        }
        setCache('jakim-zones-dynamic', payload, ZONES_CACHE_TTL_MS)
        writeLocalStorageZones(payload)
        return {
          zones: parsed,
          source: 'waktusolat.app',
          isStaticFallback: false,
          updatedAt: payload.updatedAt,
        }
      }
    } catch (error) {
      logger.error(error instanceof Error ? error.message : String(error))
    }

    // Prefer stale localStorage cache over static fallback if available
    const stale = readLocalStorageZones()
    if (stale && stale.zones.length > 0) {
      return {
        zones: stale.zones,
        source: 'local-cache',
        isStaticFallback: false,
        updatedAt: stale.updatedAt,
      }
    }

    return {
      zones: getStaticFallbackZones(),
      source: 'static-fallback',
      isStaticFallback: true,
      updatedAt: Date.now(),
    }
  }

  async fetchZones(options?: { forceRefresh?: boolean }): Promise<JakimZone[]> {
    const res = await this.fetchZonesWithMeta(options)
    return res.zones
  }

  // Accept official e-Solat zone aliases such as WLY01 (KL/Putrajaya) and WLY02 (Labuan)
  isAcceptedZoneAlias(code: string): boolean {
    const upper = code.trim().toUpperCase()
    return Object.prototype.hasOwnProperty.call(WAKTUSOLAT_ZONE_ALIASES, upper)
  }

  /**
   * Fetches full-year prayer times from official e-Solat JAKIM (`period=year`)
   * with 24h in-memory caching. Explicitly IGNORES e-Solat's broken `bearing`
   * field (e.g. KDH05=219, blank strings, generic 292° 0' 0").
   * Always compute Qibla via spherical great-circle bearing to KAABAH_COORDS.
   */
  async getYearlyPrayerTimesESolat(zone: string): Promise<PrayerTimes[]> {
    const normalizedZone = zone.trim().toUpperCase()
    const apiZone = WAKTUSOLAT_ZONE_ALIASES[normalizedZone] || normalizedZone
    const cacheKey = `esolat-year-${apiZone}-${getMalaysiaDateString().slice(0, 4)}`
    const cached = getCached<PrayerTimes[]>(cacheKey)
    if (cached) return cached

    const url = `${ESOLAT_API_BASE}&period=year&zone=${encodeURIComponent(apiZone)}`
    const response = await this.fetchWithTimeout(url, 15000)
    if (!response.ok) {
      throw new JakimPrayerTimesError(`e-Solat yearly API error: HTTP ${response.status}`, {
        code: 'UPSTREAM_UNAVAILABLE',
        zone: normalizedZone,
        date: getMalaysiaDateString(),
      })
    }

    const data = (await response.json()) as {
      status?: string
      prayerTime?: Array<Record<string, unknown>>
      bearing?: unknown
    }
    if (data?.status !== 'OK!' || !Array.isArray(data.prayerTime) || data.prayerTime.length === 0) {
      throw new JakimPrayerTimesError(
        `e-Solat yearly API returned no valid records for ${normalizedZone}`,
        {
          code: 'INVALID_RESPONSE',
          zone: normalizedZone,
          date: getMalaysiaDateString(),
        }
      )
    }

    // Intentionally omit/discard data.bearing — upstream e-Solat bearings contain data errors.
    const monthIndex: Record<string, string> = {
      Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06',
      Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12',
    }

    const parsed: PrayerTimes[] = []
    for (const entry of data.prayerTime) {
      const rawDate = typeof entry.date === 'string' ? entry.date.trim() : ''
      const m = rawDate.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/)
      const isoDate = m && monthIndex[m[2]] ? `${m[3]}-${monthIndex[m[2]]}-${m[1].padStart(2, '0')}` : rawDate
      const fajr = formatTimeValue(entry.fajr)
      const syuruk = formatTimeValue(entry.syuruk)
      const { dhuha, dhuhaIsEstimate } = computeDhuhaTime(entry.dhuha, syuruk)
      const dhuhr = formatTimeValue(entry.dhuhr)
      const asr = formatTimeValue(entry.asr)
      const maghrib = formatTimeValue(entry.maghrib)
      const isha = formatTimeValue(entry.isha)
      const imsak = formatTimeValue(entry.imsak)
      if (!fajr || !dhuhr || !asr || !maghrib || !isha) continue

      const hijriDateRaw = typeof entry.hijri === 'string' ? entry.hijri.trim() : undefined
      parsed.push({
        zone: apiZone,
        date: isoDate,
        hijriDate: formatHijriDateMs(hijriDateRaw),
        ...(hijriDateRaw ? { hijriDateRaw } : {}),
        ...(imsak ? { imsak } : {}),
        fajr,
        syuruk,
        dhuha,
        dhuhaIsEstimate,
        dhuhr,
        asr,
        maghrib,
        isha,
        source: 'e-solat.gov.my (JAKIM)',
        isFallback: false,
      })
    }

    if (parsed.length > 0) {
      setCache(cacheKey, parsed, ZONES_CACHE_TTL_MS)
    }
    return parsed
  }

  /**
   * Validates a zone code against dynamic/cached zones, official static zones,
   * Selangor 2027 9-district schema (SGR01–SGR09), Sarawak 2027 12-zone schema
   * (SWK01–SWK12), and WP aliases. Explicitly excludes known dead codes (SGR10–SGR12, KTN03, PNG02).
   */
  isValidZoneCode(code: string, dynamicZones?: JakimZone[]): boolean {
    const upper = code.trim().toUpperCase()
    if (!upper) return false
    const activeZones = dynamicZones ?? this.getZones()
    if (activeZones.some((z) => z.code === upper)) return true
    if (OFFICIAL_STATIC_ZONES.some((z) => z.code === upper)) return true
    if (SELANGOR_2027_ZONES.some((z) => z.code === upper)) return true
    if (SARAWAK_2027_ZONES.some((z) => z.code === upper)) return true
    if (this.isAcceptedZoneAlias(upper)) return true
    return false
  }

  // ─── Official JAKIM Halal Portal Deep-Link (No Dead API / No Scraping) ──
  async checkHalal(code: string): Promise<HalalStatus> {
    const portal = getOfficialHalalPortalLink(code)
    return {
      code: code.trim(),
      name: '',
      status: 'unknown',
      certExpiry: '',
      source: portal.labelMs,
      portalUrl: portal.url,
      isFallback: true,
    }
  }

  // ─── Get Khutbah from JAKIM ──────────────────────────
  async getKhutbah(date?: string): Promise<{ entries: KhutbahEntry[]; source: string; isFallback: boolean }> {
    const d = date || getMalaysiaDateString()
    const cacheKey = `khutbah-${d}`
    const cached = getCached<{ entries: KhutbahEntry[]; source: string; isFallback: boolean }>(cacheKey)
    if (cached) return cached

    try {
      const response = await this.fetchWithTimeout(
        `https://www.islam.gov.my/api/khutbah?date=${encodeURIComponent(d)}`,
        8000
      )

      if (response.ok) {
        const data = await response.json()
        if (Array.isArray(data) && data.length > 0) {
          const entries: KhutbahEntry[] = data.map((k: { id?: string; title?: string; tajuk?: string; date?: string; type?: string; url?: string }) => ({
            id: k.id || `khutbah-${d}-${Math.random().toString(36).slice(2, 8)}`,
            title: k.title || k.tajuk || '',
            titleMs: k.tajuk || k.title || '',
            date: k.date || d,
            type: (k.type === 'eid' ? 'eid' : k.type === 'ramadan' ? 'ramadan' : 'friday') as KhutbahEntry['type'],
            contentUrl: k.url || 'https://www.islam.gov.my/ms/e-khutbah',
            source: 'JAKIM e-Khutbah',
            isFallback: false,
          }))
          const payload = { entries, source: 'JAKIM e-Khutbah', isFallback: false }
          setCache(cacheKey, payload, this.CACHE_TTL * 24)
          return payload
        }
      }
    } catch (error) {
      logger.error(error instanceof Error ? error.message : String(error))
    }

    // Explicit offline sample fallback — never disguise as live JAKIM feed
    const fallbackEntries: KhutbahEntry[] = [
      {
        id: 'sample-1',
        title: 'Keistimewaan Bulan Ramadan',
        titleMs: 'Keistimewaan Bulan Ramadan',
        date: d,
        type: 'friday',
        contentUrl: 'https://www.islam.gov.my/ms/e-khutbah',
        source: 'sample-offline',
        isFallback: true,
      },
    ]
    const payload = { entries: fallbackEntries, source: 'sample-offline', isFallback: true }
    setCache(cacheKey, payload, 120_000)
    return payload
  }

  // ─── Get Islamic calendar (Takwim via AlAdhan hToGCalendar) ────
  async getIslamicCalendar(year?: number): Promise<IslamicCalendarEntry[]> {
    const hYear = year || this.gregorianToHijri(new Date()).year
    const cacheKey = `takwim-${hYear}`
    const cached = getCached<IslamicCalendarEntry[]>(cacheKey)
    if (cached) return cached

    try {
      const monthRequests: Promise<IslamicCalendarEntry | null>[] = Array.from({ length: 12 }, (_, i) =>
        this.fetchWithTimeout(`https://api.aladhan.com/v1/hToGCalendar/${i + 1}/${hYear}`, 10000)
          .then(async (res): Promise<IslamicCalendarEntry | null> => {
            if (!res.ok) return null
            const json = await res.json()
            if (json?.code !== 200 || !Array.isArray(json.data) || json.data.length === 0) return null
            const first = json.data[0]
            const last = json.data[json.data.length - 1]
            const monthNum = i + 1
            const monthInfo = HIJRI_MONTHS[monthNum - 1]
            return {
              hijriYear: hYear,
              hijriMonth: monthNum,
              hijriMonthName: monthInfo.name,
              hijriMonthNameMs: monthInfo.nameMs,
              gregorianStart: String(first?.gregorian?.date || ''),
              gregorianEnd: String(last?.gregorian?.date || ''),
              notableDays: this.getNotableDays(monthNum),
              isFallback: false,
            }
          })
          .catch(() => null)
      )

      const settled = await Promise.all(monthRequests)
      const valid = settled.filter((e): e is IslamicCalendarEntry => e !== null)
      if (valid.length === 12) {
        setCache(cacheKey, valid, this.CACHE_TTL * 24 * 30)
        return valid
      }
    } catch (error) {
      logger.error(error instanceof Error ? error.message : String(error))
    }

    // Explicit offline calendar without fabricated Gregorian start/end dates
    const entries: IslamicCalendarEntry[] = HIJRI_MONTHS.map((m, i) => ({
      hijriYear: hYear,
      hijriMonth: i + 1,
      hijriMonthName: m.name,
      hijriMonthNameMs: m.nameMs,
      gregorianStart: '',
      gregorianEnd: '',
      notableDays: this.getNotableDays(i + 1),
      isFallback: true,
    }))

    setCache(cacheKey, entries, 120_000)
    return entries
  }

  // ─── Notable Islamic Days ─────────────────────────────
  private getNotableDays(month: number): { day: number; name: string; nameMs: string }[] {
    const days: Record<number, { day: number; name: string; nameMs: string }[]> = {
      1: [
        { day: 1, name: 'Islamic New Year', nameMs: 'Awal Tahun Hijrah' },
        { day: 10, name: 'Day of Ashura', nameMs: 'Hari Asyura' },
      ],
      3: [
        { day: 12, name: 'Mawlid al-Nabi', nameMs: 'Maulidur Rasul' },
      ],
      7: [
        { day: 27, name: 'Isra and Miraj', nameMs: 'Israk dan Mikraj' },
      ],
      8: [
        { day: 15, name: "Laylat al-Bara'ah", nameMs: 'Malam Nisfu Syaban' },
      ],
      9: [
        { day: 1, name: 'Start of Ramadan', nameMs: 'Awal Ramadan' },
        { day: 17, name: 'Nuzul Al-Quran', nameMs: 'Nuzul Al-Quran' },
        { day: 27, name: 'Laylat al-Qadr', nameMs: 'Malam Lailatulqadar' },
      ],
      10: [
        { day: 1, name: 'Eid al-Fitr', nameMs: 'Hari Raya Aidilfitri' },
      ],
      12: [
        { day: 8, name: 'Day of Tarwiyah', nameMs: 'Hari Tarwiyah' },
        { day: 9, name: 'Day of Arafah', nameMs: 'Hari Arafah' },
        { day: 10, name: 'Eid al-Adha', nameMs: 'Hari Raya Aidiladha' },
      ],
    }
    return days[month] || []
  }

  // ─── Hijri date converter (Malaysia-aligned epoch 622-07-19, MYT calendar date) ──
  // Uses Malaysia-aligned linear epoch instead of non-Malaysian Intl Islamic calendars.
  gregorianToHijri(date: Date): HijriDate {
    const { year, month: gMonth, day: gDay } = getMalaysiaDateParts(date)
    const targetMs = new Date(year, gMonth - 1, gDay).getTime()
    const epochMs = new Date(622, 6, 19).getTime()
    const diffDays = Math.round((targetMs - epochMs) / (1000 * 60 * 60 * 24))

    const hijriYearApprox = Math.floor(diffDays / 354.36667) + 1
    const remainingDays = diffDays - Math.floor((hijriYearApprox - 1) * 354.36667)
    const hijriMonthApprox = Math.floor(remainingDays / 29.53056) + 1
    const hijriDayApprox = Math.floor(remainingDays - (hijriMonthApprox - 1) * 29.53056) + 1

    const month = Math.min(Math.max(hijriMonthApprox, 1), 12)
    const monthInfo = HIJRI_MONTHS[month - 1]

    return {
      year: hijriYearApprox,
      month,
      day: Math.min(Math.max(hijriDayApprox, 1), 30),
      monthName: monthInfo.name,
      monthNameMs: monthInfo.nameMs,
    }
  }

  // ─── Hijri month length (29/30), consistent with the Malaysia-aligned
  // linear-epoch converter above so KalendarView never hardcodes 30 days. ───
  getHijriDaysInMonth(year: number, month: number): number {
    if (!Number.isFinite(year) || !Number.isFinite(month)) return 30
    const normalizedMonth = Math.min(Math.max(Math.floor(month), 1), 12)
    const monthInfo = HIJRI_MONTHS[normalizedMonth - 1]
    const start = this.hijriToGregorian({
      year: Math.floor(year),
      month: normalizedMonth,
      day: 1,
      monthName: monthInfo.name,
      monthNameMs: monthInfo.nameMs,
    })
    const next =
      normalizedMonth === 12
        ? this.hijriToGregorian({
            year: Math.floor(year) + 1,
            month: 1,
            day: 1,
            monthName: HIJRI_MONTHS[0].name,
            monthNameMs: HIJRI_MONTHS[0].nameMs,
          })
        : this.hijriToGregorian({
            year: Math.floor(year),
            month: normalizedMonth + 1,
            day: 1,
            monthName: HIJRI_MONTHS[normalizedMonth].name,
            monthNameMs: HIJRI_MONTHS[normalizedMonth].nameMs,
          })
    const days = Math.round((next.getTime() - start.getTime()) / (24 * 60 * 60 * 1000))
    return days >= 30 ? 30 : 29
  }

  // ─── Hijri to Gregorian (Malaysia-aligned epoch 622-07-19) ────
  hijriToGregorian(hijri: HijriDate): Date {
    const epochMs = new Date(622, 6, 19).getTime()
    const totalDays =
      Math.floor((hijri.year - 1) * 354.36667) +
      Math.floor((hijri.month - 1) * 29.53056) +
      (hijri.day - 1)

    return new Date(epochMs + totalDays * 24 * 60 * 60 * 1000)
  }
}

export const jakimService = new JakimService()


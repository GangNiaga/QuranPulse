import { KAABAH_COORDS, ISTIWA_AZAM_DATES } from '@/lib/malaysia-compliance'

export const MAKKAH_COORDS = KAABAH_COORDS
export { ISTIWA_AZAM_DATES }

export interface GeoCoords {
  lat: number
  lon: number
  label: string
}

const DEG_TO_RAD = Math.PI / 180
const RAD_TO_DEG = 180 / Math.PI

/**
 * Compute initial great-circle bearing (forward azimuth) in degrees [0, 360)
 * from (lat, lon) toward the Kaabah in Makkah (21.422487, 39.826206).
 *
 * NOTE: NEVER trust e-Solat JAKIM API's `bearing` field (contains errors such as
 * KDH05=219, blank strings, and generic 292° 0′ 0″). Always calculate directly.
 */
export function calculateQiblaBearing(lat: number, lon: number): number {
  const phi1 = lat * DEG_TO_RAD
  const phi2 = MAKKAH_COORDS.lat * DEG_TO_RAD
  const deltaLambda = (MAKKAH_COORDS.lon - lon) * DEG_TO_RAD

  const y = Math.sin(deltaLambda)
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(deltaLambda)

  const theta = Math.atan2(y, x) * RAD_TO_DEG
  const normalized = (theta + 360) % 360
  return Math.round(normalized * 10) / 10
}

/**
 * Format a Date as YYYY-MM-DD in Asia/Kuala_Lumpur timezone (avoids UTC off-by-one 00:00–08:00 MYT).
 */
export function getLocalDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kuala_Lumpur',
  }).format(date)
}

/**
 * Legacy pre-2027 zone code aliases kept strictly for backwards compatibility with
 * stored user preferences and legacy callers (never silently remaps a valid 2027
 * code to a different district).
 */
export const LEGACY_ZONE_ALIASES: Record<string, string> = {
  WPKL01: 'WLY01',
  WPS01: 'WLY01',
  WPL01: 'WLY02',
  NSN01: 'NGS03',
  NSN02: 'NGS01',
  PHS01: 'PHG02',
  PHS02: 'PHG03',
}

/**
 * Approximate center coordinates for all 69 active Malaysian JAKIM 2027 zones,
 * 100% aligned with `jakim-service.ts`, live `e-solat.gov.my`, and `api.waktusolat.app/zones`
 * (verified 2 Jan 2027).
 *
 * Counts: WLY(2) + JHR(4) + KDH(7) + KTN(2) + MLK(1) + NGS(3) + PHG(7) +
 *         PLS(1) + PNG(1) + PRK(7) + SBH(9) + SGR(9) + SWK(12) + TRG(4) = 69.
 * Dead codes excluded: KTN03, PNG02, SGR10–SGR12.
 */
export const JAKIM_ZONE_COORDS: Record<string, GeoCoords> = {
  // Wilayah Persekutuan (2)
  WLY01: { lat: 3.139, lon: 101.6869, label: 'Kuala Lumpur, Putrajaya' },
  WLY02: { lat: 5.2831, lon: 115.2308, label: 'Labuan' },

  // Johor (4)
  JHR01: { lat: 2.4481, lon: 104.5256, label: 'Pulau Aur dan Pulau Pemanggil' },
  JHR02: { lat: 1.4927, lon: 103.7414, label: 'Johor Bahru, Kota Tinggi, Mersing, Kulai' },
  JHR03: { lat: 2.0305, lon: 103.3185, label: 'Kluang, Pontian' },
  JHR04: { lat: 1.8548, lon: 102.9325, label: 'Batu Pahat, Muar, Segamat, Gemas Johor, Tangkak' },

  // Kedah (7)
  KDH01: { lat: 6.1184, lon: 100.3685, label: 'Kota Setar, Kubang Pasu, Pokok Sena' },
  KDH02: { lat: 5.647, lon: 100.4877, label: 'Kuala Muda, Yan, Pendang' },
  KDH03: { lat: 6.2508, lon: 100.6108, label: 'Padang Terap, Sik' },
  KDH04: { lat: 5.6776, lon: 100.9163, label: 'Baling' },
  KDH05: { lat: 5.3667, lon: 100.55, label: 'Bandar Baharu, Kulim' },
  KDH06: { lat: 6.35, lon: 99.8, label: 'Langkawi' },
  KDH07: { lat: 5.7867, lon: 100.4339, label: 'Puncak Gunung Jerai' },

  // Kelantan (2)
  KTN01: { lat: 6.1254, lon: 102.2386, label: 'Kota Bharu, Bachok, Machang, Pasir Mas, Tanah Merah, Tumpat, Kuala Krai' },
  KTN02: { lat: 4.8833, lon: 101.9667, label: 'Gua Musang, Jeli, Lojing' },

  // Melaka (1)
  MLK01: { lat: 2.1896, lon: 102.2501, label: 'Seluruh Negeri Melaka' },

  // Negeri Sembilan (3)
  NGS01: { lat: 2.8169, lon: 102.3712, label: 'Tampin, Jempol' },
  NGS02: { lat: 2.7524, lon: 102.1869, label: 'Jelebu, Kuala Pilah, Rembau' },
  NGS03: { lat: 2.7258, lon: 101.9424, label: 'Port Dickson, Seremban' },

  // Pahang (7)
  PHG01: { lat: 2.8136, lon: 104.1604, label: 'Pulau Tioman' },
  PHG02: { lat: 3.8077, lon: 103.326, label: 'Kuantan, Pekan, Muadzam Shah' },
  PHG03: { lat: 3.9371, lon: 102.3627, label: 'Jerantut, Temerloh, Maran, Bera, Chenor, Jengka' },
  PHG04: { lat: 3.5223, lon: 101.9086, label: 'Bentong, Lipis, Raub' },
  PHG05: { lat: 3.4236, lon: 101.7932, label: 'Genting Sempah, Janda Baik, Bukit Tinggi' },
  PHG06: { lat: 4.4721, lon: 101.3801, label: 'Cameron Highlands, Genting Highlands, Bukit Fraser' },
  PHG07: { lat: 2.814, lon: 103.489, label: 'Daerah Rompin (Mukim Rompin, Endau, Pontian)' },

  // Perlis (1)
  PLS01: { lat: 6.4414, lon: 100.1986, label: 'Seluruh Negeri Perlis' },

  // Pulau Pinang (1)
  PNG01: { lat: 5.4164, lon: 100.3327, label: 'Seluruh Negeri Pulau Pinang' },

  // Perak (7)
  PRK01: { lat: 4.1972, lon: 101.2625, label: 'Tapah, Slim River, Tanjung Malim' },
  PRK02: { lat: 4.5975, lon: 101.0901, label: 'Kuala Kangsar, Sg. Siput, Ipoh, Batu Gajah, Kampar' },
  PRK03: { lat: 5.1066, lon: 100.9672, label: 'Lenggong, Pengkalan Hulu, Gerik' },
  PRK04: { lat: 5.55, lon: 101.35, label: 'Temenggor, Belum' },
  PRK05: { lat: 4.0222, lon: 101.0211, label: 'Kg Gajah, Teluk Intan, Bagan Datuk, Seri Iskandar, Lumut, Sitiawan, Pangkor' },
  PRK06: { lat: 4.85, lon: 100.7333, label: 'Selama, Taiping, Bagan Serai, Parit Buntar' },
  PRK07: { lat: 4.8622, lon: 100.7931, label: 'Bukit Larut' },

  // Sabah (9)
  SBH01: { lat: 5.8402, lon: 118.1179, label: 'Bahagian Sandakan (Timur), Bandar Sandakan, Kinabatangan, Sukau' },
  SBH02: { lat: 5.89, lon: 117.56, label: 'Beluran, Telupid, Sandakan (Barat)' },
  SBH03: { lat: 5.0229, lon: 118.327, label: 'Lahad Datu, Kunak, Semporna, Tawau (Timur)' },
  SBH04: { lat: 4.2446, lon: 117.8912, label: 'Bandar Tawau, Balung, Merotai, Kalabakan, Tawau (Barat)' },
  SBH05: { lat: 6.8831, lon: 116.8278, label: 'Kudat, Kota Marudu, Pitas, Pulau Banggi' },
  SBH06: { lat: 6.075, lon: 116.5583, label: 'Gunung Kinabalu' },
  SBH07: { lat: 5.9804, lon: 116.0735, label: 'Kota Kinabalu, Ranau, Kota Belud, Tuaran, Penampang, Papar, Putatan' },
  SBH08: { lat: 5.3378, lon: 116.1602, label: 'Pensiangan, Keningau, Tambunan, Nabawan' },
  SBH09: { lat: 5.3473, lon: 115.7455, label: 'Beaufort, Kuala Penyu, Sipitang, Tenom, Membakut, Weston' },

  // Selangor — 9 zon baharu berkuat kuasa 1 Januari 2027 (disahkan hidup e-solat.gov.my)
  SGR01: { lat: 3.5567, lon: 101.6531, label: 'Hulu Selangor' },
  SGR02: { lat: 3.2266, lon: 101.6626, label: 'Gombak' },
  SGR03: { lat: 3.1073, lon: 101.6067, label: 'Petaling' },
  SGR04: { lat: 2.9935, lon: 101.7874, label: 'Hulu Langat' },
  SGR05: { lat: 2.8174, lon: 101.7498, label: 'Sepang' },
  SGR06: { lat: 3.7695, lon: 100.9879, label: 'Sabak Bernam' },
  SGR07: { lat: 3.3401, lon: 101.2489, label: 'Kuala Selangor' },
  SGR08: { lat: 3.0449, lon: 101.4456, label: 'Klang' },
  SGR09: { lat: 2.8062, lon: 101.4981, label: 'Kuala Langat' },

  // Sarawak — 12 zon baharu berkuat kuasa 1 Januari 2027 (disahkan hidup e-solat.gov.my, timur ke barat)
  SWK01: { lat: 3.7333, lon: 115.4667, label: "Bario, Ba'kelalan" },
  SWK02: { lat: 4.8667, lon: 115.45, label: 'Merapok' },
  SWK03: { lat: 4.75, lon: 115.0, label: 'Lawas, Sundar, Trusan, Limbang, Nanga Mendamit' },
  SWK04: { lat: 2.7, lon: 113.7833, label: 'Sungai Asap, Long Murum, Long Busang, Belaga' },
  SWK05: { lat: 4.3995, lon: 113.9914, label: 'Miri, Bekenu, Sibuti, Marudi, Mulu, Subis, Beluru, Niah, Suai' },
  SWK06: { lat: 3.1667, lon: 113.0333, label: 'Sebauh, Pandan, Bintulu, Tatau' },
  SWK07: { lat: 2.0167, lon: 112.9333, label: 'Bukit Mabong, Nanga Merit, Kapit, Song' },
  SWK08: { lat: 2.2873, lon: 111.8305, label: 'Balingian, Mukah, Oya, Dalat, Igan, Selangau, Kanowit, Sibu' },
  SWK09: { lat: 2.1281, lon: 111.5197, label: 'Matu, Daro, Julau, Bintangor, Pakan, Meradong, Sarikei, Belawai, Rajang' },
  SWK10: { lat: 1.4119, lon: 111.5297, label: 'Kabong, Roban, Saratok, Pusa, Debak, Betong, Lubok Antu, Sri Aman, Lingga' },
  SWK11: { lat: 1.1683, lon: 110.5674, label: 'Maludam, Sebuyau, Simunjan, Gedong, Tebedu, Serian, Asajaya, Samarahan' },
  SWK12: { lat: 1.5533, lon: 110.3592, label: 'Siburan, Padawan, Bau, Kuching, Lundu, Sematan' },

  // Terengganu (4)
  TRG01: { lat: 5.3117, lon: 103.1324, label: 'Kuala Terengganu, Marang, Kuala Nerus' },
  TRG02: { lat: 5.7333, lon: 102.55, label: 'Besut, Setiu' },
  TRG03: { lat: 5.075, lon: 103.0083, label: 'Hulu Terengganu' },
  TRG04: { lat: 4.2333, lon: 103.4167, label: 'Dungun, Kemaman' },
}

export function resolveCanonicalZoneCode(zoneCode: string): string {
  const upper = zoneCode.trim().toUpperCase()
  return LEGACY_ZONE_ALIASES[upper] ?? upper
}

export function getZoneCoordinates(zoneCode: string): GeoCoords {
  const canonical = resolveCanonicalZoneCode(zoneCode)
  return JAKIM_ZONE_COORDS[canonical] || JAKIM_ZONE_COORDS.WLY01
}

export function calculateQiblaBearingFromZone(zoneCode: string): number {
  const coords = getZoneCoordinates(zoneCode)
  return calculateQiblaBearing(coords.lat, coords.lon)
}

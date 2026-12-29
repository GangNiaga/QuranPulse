export const MAKKAH_COORDS = {
  lat: 21.422487,
  lon: 39.826206,
} as const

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
 * Approximate city-center coordinates for the canonical 52 Malaysian JAKIM zones.
 */
export const JAKIM_ZONE_COORDS: Record<string, GeoCoords> = {
  // Wilayah Persekutuan
  WPKL01: { lat: 3.139, lon: 101.6869, label: 'Kuala Lumpur' },
  WPS01: { lat: 2.9264, lon: 101.6964, label: 'Putrajaya' },
  WPL01: { lat: 5.2831, lon: 115.2308, label: 'Labuan' },

  // Johor
  JHR01: { lat: 1.4927, lon: 103.7414, label: 'Johor Bahru' },
  JHR02: { lat: 2.0305, lon: 103.3185, label: 'Kluang' },
  JHR03: { lat: 1.8548, lon: 102.9325, label: 'Batu Pahat' },
  JHR04: { lat: 2.4309, lon: 103.8361, label: 'Mersing' },

  // Kedah
  KDH01: { lat: 6.1184, lon: 100.3685, label: 'Kota Setar' },
  KDH02: { lat: 5.647, lon: 100.4877, label: 'Kuala Muda' },
  KDH03: { lat: 6.2508, lon: 100.6108, label: 'Padang Terap' },
  KDH04: { lat: 5.6776, lon: 100.9163, label: 'Baling' },
  KDH05: { lat: 6.2656, lon: 100.4227, label: 'Kubang Pasu' },
  KDH06: { lat: 5.9901, lon: 100.4785, label: 'Pendang' },
  KDH07: { lat: 5.8172, lon: 100.7438, label: 'Sik' },

  // Kelantan
  KTN01: { lat: 6.1254, lon: 102.2386, label: 'Kota Bharu' },
  KTN02: { lat: 5.7679, lon: 102.2154, label: 'Machang' },

  // Melaka
  MLK01: { lat: 2.1896, lon: 102.2501, label: 'Melaka' },

  // Negeri Sembilan
  NSN01: { lat: 2.7258, lon: 101.9424, label: 'Seremban' },
  NSN02: { lat: 2.8169, lon: 102.3712, label: 'Jempol' },

  // Pahang
  PHS01: { lat: 3.8077, lon: 103.326, label: 'Kuantan' },
  PHS02: { lat: 3.9371, lon: 102.3627, label: 'Jerantut' },

  // Pulau Pinang
  PNG01: { lat: 5.4164, lon: 100.3327, label: 'Pulau Pinang' },

  // Perak
  PRK01: { lat: 4.5975, lon: 101.0901, label: 'Ipoh' },
  PRK02: { lat: 4.85, lon: 100.7333, label: 'Taiping' },
  PRK03: { lat: 4.4775, lon: 100.9096, label: 'Parit' },
  PRK04: { lat: 4.0222, lon: 101.0211, label: 'Teluk Intan' },
  PRK05: { lat: 3.8286, lon: 101.4043, label: 'Slim River' },
  PRK06: { lat: 4.7731, lon: 100.9412, label: 'Kuala Kangsar' },
  PRK07: { lat: 4.2333, lon: 100.6333, label: 'Lumut' },

  // Sabah
  SBH01: { lat: 5.9804, lon: 116.0735, label: 'Kota Kinabalu' },
  SBH02: { lat: 5.8402, lon: 118.1179, label: 'Sandakan' },
  SBH03: { lat: 5.0229, lon: 118.327, label: 'Lahad Datu' },
  SBH04: { lat: 6.8831, lon: 116.8278, label: 'Kudat' },
  SBH05: { lat: 4.2446, lon: 117.8912, label: 'Tawau' },
  SBH06: { lat: 5.3378, lon: 116.1602, label: 'Keningau' },
  SBH07: { lat: 4.4818, lon: 118.6112, label: 'Semporna' },

  // Sarawak
  SWK01: { lat: 1.5533, lon: 110.3592, label: 'Kuching' },
  SWK02: { lat: 1.2375, lon: 111.4628, label: 'Sri Aman' },
  SWK03: { lat: 2.2873, lon: 111.8305, label: 'Sibu' },
  SWK04: { lat: 4.3995, lon: 113.9914, label: 'Miri' },
  SWK05: { lat: 3.1667, lon: 113.0333, label: 'Bintulu' },
  SWK06: { lat: 4.75, lon: 115.0, label: 'Limbang' },
  SWK07: { lat: 2.0167, lon: 112.9333, label: 'Kapit' },
  SWK08: { lat: 2.1281, lon: 111.5197, label: 'Sarikei' },
  SWK09: { lat: 1.4119, lon: 111.5297, label: 'Betong' },

  // Selangor
  SGR01: { lat: 3.2266, lon: 101.6626, label: 'Gombak' },
  SGR02: { lat: 3.5567, lon: 101.6531, label: 'Hulu Selangor' },
  SGR03: { lat: 3.1073, lon: 101.6067, label: 'Petaling' },
  SGR04: { lat: 2.6929, lon: 101.7498, label: 'Sepang' },

  // Terengganu
  TRG01: { lat: 5.3117, lon: 103.1324, label: 'Kuala Terengganu' },
  TRG02: { lat: 4.2333, lon: 103.4167, label: 'Kemaman' },

  // Perlis
  PLS01: { lat: 6.4414, lon: 100.1986, label: 'Kangar' },
}

const EXTENDED_ZONE_COORDS: Record<string, GeoCoords> = {
  WLY01: { lat: 3.139, lon: 101.6869, label: 'Kuala Lumpur & Putrajaya' },
  WLY02: { lat: 5.2831, lon: 115.2308, label: 'Labuan' },
  NGS01: { lat: 2.8169, lon: 102.3712, label: 'Tampin & Jempol' },
  NGS02: { lat: 2.7524, lon: 102.1869, label: 'Jelebu, Kuala Pilah & Rembau' },
  NGS03: { lat: 2.7258, lon: 101.9424, label: 'Port Dickson & Seremban' },
  PHG01: { lat: 2.8136, lon: 104.1604, label: 'Pulau Tioman' },
  PHG02: { lat: 3.8077, lon: 103.326, label: 'Kuantan, Pekan & Muadzam Shah' },
  PHG03: { lat: 3.9371, lon: 102.3627, label: 'Jerantut, Temerloh, Maran & Bera' },
  PHG04: { lat: 3.5223, lon: 101.9086, label: 'Bentong, Lipis & Raub' },
  PHG05: { lat: 3.4236, lon: 101.7932, label: 'Genting Sempah, Janda Baik & Bukit Tinggi' },
  PHG06: { lat: 4.4721, lon: 101.3801, label: 'Cameron Highlands, Genting Highlands & Bukit Fraser' },
  PHG07: { lat: 2.814, lon: 103.489, label: 'Zon Khas Rompin' },
  SGR05: { lat: 3.1073, lon: 101.6067, label: 'Petaling' },
  SGR06: { lat: 2.8174, lon: 101.7498, label: 'Sepang' },
  SGR07: { lat: 3.0056, lon: 101.7874, label: 'Hulu Langat' },
  SGR08: { lat: 3.5567, lon: 101.6531, label: 'Hulu Selangor' },
  SGR09: { lat: 3.3401, lon: 101.2489, label: 'Kuala Selangor' },
  SGR10: { lat: 3.7695, lon: 100.9879, label: 'Sabak Bernam' },
  SGR11: { lat: 3.0449, lon: 101.4456, label: 'Klang' },
  SGR12: { lat: 2.8062, lon: 101.4981, label: 'Kuala Langat' },
}

export function getZoneCoordinates(zoneCode: string): GeoCoords {
  const key = zoneCode.toUpperCase()
  return JAKIM_ZONE_COORDS[key] || EXTENDED_ZONE_COORDS[key] || JAKIM_ZONE_COORDS.WPKL01
}

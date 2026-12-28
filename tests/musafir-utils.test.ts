import { describe, expect, test } from 'bun:test'
import { JAKIM_ZONE_COORDS } from '../src/components/quranpulse/tabs/ibadah/qibla-utils'
import {
  MARHALAH_TWO_KM,
  JAMAK_QASAR_GUIDE,
  JAMAK_QASAR_SOURCE_CITATION,
  calculateDistanceKm,
  findNearestJakimZone,
  evaluateMusafirEligibility,
} from '../src/lib/musafir-utils'

describe('Musafir Mode — Haversine, Nearest JAKIM Zone & 2 Marhalah Eligibility', () => {
  test('uses JAKIM / Pejabat Mufti WP 2 marhalah threshold of 81 km', () => {
    expect(MARHALAH_TWO_KM).toBe(81)
  })

  describe('calculateDistanceKm (Haversine)', () => {
    test('returns 0 for identical coordinates and non-finite inputs', () => {
      expect(calculateDistanceKm(3.139, 101.6869, 3.139, 101.6869)).toBe(0)
      expect(calculateDistanceKm(Number.NaN, 101.6869, 3.139, 101.6869)).toBe(0)
    })

    test('KL to Johor Bahru is > 280 km', () => {
      const kl = JAKIM_ZONE_COORDS.WPKL01
      const jb = JAKIM_ZONE_COORDS.JHR01
      const dist = calculateDistanceKm(kl.lat, kl.lon, jb.lat, jb.lon)
      expect(dist).toBeGreaterThan(280)
      expect(dist).toBeLessThan(330)
    })

    test('KL to Kota Bharu is > 300 km', () => {
      const kl = JAKIM_ZONE_COORDS.WPKL01
      const kb = JAKIM_ZONE_COORDS.KTN01
      const dist = calculateDistanceKm(kl.lat, kl.lon, kb.lat, kb.lon)
      expect(dist).toBeGreaterThan(300)
      expect(dist).toBeLessThan(380)
    })

    test('KL to Shah Alam is < 40 km', () => {
      const kl = JAKIM_ZONE_COORDS.WPKL01
      const shahAlam = { lat: 3.0738, lng: 101.5183 }
      const dist = calculateDistanceKm(kl.lat, kl.lon, shahAlam.lat, shahAlam.lng)
      expect(dist).toBeGreaterThan(15)
      expect(dist).toBeLessThan(40)
    })

    test('is symmetric between any two coordinates', () => {
      const d1 = calculateDistanceKm(3.139, 101.6869, 5.9804, 116.0735)
      const d2 = calculateDistanceKm(5.9804, 116.0735, 3.139, 101.6869)
      expect(d1).toBeCloseTo(d2, 6)
    })
  })

  describe('findNearestJakimZone', () => {
    test('detects KL (WPKL01), JB (JHR01), Kota Kinabalu (SBH01), and Penang (PNG01)', () => {
      // Kuala Lumpur City Centre (KLCC)
      const kl = findNearestJakimZone(3.1579, 101.7116)
      expect(kl.zoneCode).toBe('WPKL01')
      expect(kl.distanceKm).toBeLessThan(5)

      // Johor Bahru Sentral
      const jb = findNearestJakimZone(1.4626, 103.7647)
      expect(jb.zoneCode).toBe('JHR01')
      expect(jb.distanceKm).toBeLessThan(10)

      // Kota Kinabalu Waterfront
      const kk = findNearestJakimZone(5.9825, 116.0725)
      expect(kk.zoneCode).toBe('SBH01')
      expect(kk.distanceKm).toBeLessThan(5)

      // George Town, Pulau Pinang
      const penang = findNearestJakimZone(5.4141, 100.3288)
      expect(penang.zoneCode).toBe('PNG01')
      expect(penang.distanceKm).toBeLessThan(5)
    })

    test('covers all 52 Malaysian JAKIM zones accurately', () => {
      const allZones = Object.entries(JAKIM_ZONE_COORDS)
      expect(allZones.length).toBe(52)

      for (const [code, coords] of allZones) {
        const result = findNearestJakimZone(coords.lat, coords.lon)
        expect(result.zoneCode).toBe(code)
        expect(result.distanceKm).toBe(0)
      }
    })
  })

  describe('evaluateMusafirEligibility', () => {
    test('marks distance just below 81 km as NOT eligible and >= 81 km as eligible', () => {
      const kl = JAKIM_ZONE_COORDS.WPKL01
      // 1 degree of latitude on a 6371 km sphere is ~111.1949 km
      const kmPerDegLat = (Math.PI / 180) * 6371

      const belowLat = kl.lat + 80.5 / kmPerDegLat
      const below = evaluateMusafirEligibility('WPKL01', belowLat, kl.lon)
      expect(below.thresholdKm).toBe(81)
      expect(below.distanceKm).toBeGreaterThan(80)
      expect(below.distanceKm).toBeLessThan(81)
      expect(below.isEligibleJamakQasar).toBe(false)

      const atThresholdLat = kl.lat + 81.05 / kmPerDegLat
      const atThreshold = evaluateMusafirEligibility('WPKL01', atThresholdLat, kl.lon)
      expect(atThreshold.thresholdKm).toBe(81)
      expect(atThreshold.distanceKm).toBeGreaterThanOrEqual(81)
      expect(atThreshold.isEligibleJamakQasar).toBe(true)
    })

    test('KL home traveling to JB is eligible; KL home in Shah Alam is not eligible', () => {
      const jb = JAKIM_ZONE_COORDS.JHR01
      const klToJb = evaluateMusafirEligibility('WPKL01', jb.lat, jb.lon)
      expect(klToJb.homeZoneCode).toBe('WPKL01')
      expect(klToJb.nearestZoneCode).toBe('JHR01')
      expect(klToJb.distanceKm).toBeGreaterThan(280)
      expect(klToJb.isEligibleJamakQasar).toBe(true)
      expect(klToJb.summaryMs).toContain('Layak Jamak & Qasar')

      const klToShahAlam = evaluateMusafirEligibility('WPKL01', 3.0738, 101.5183)
      expect(klToShahAlam.homeZoneCode).toBe('WPKL01')
      expect(klToShahAlam.distanceKm).toBeLessThan(40)
      expect(klToShahAlam.isEligibleJamakQasar).toBe(false)
      expect(klToShahAlam.summaryMs).toContain('belum mencapai')
    })

    test('normalizes lowercase and safely falls back for unknown home zone codes', () => {
      const jb = JAKIM_ZONE_COORDS.JHR01
      const lower = evaluateMusafirEligibility('wpkl01', jb.lat, jb.lon)
      expect(lower.homeZoneCode).toBe('WPKL01')
      expect(lower.isEligibleJamakQasar).toBe(true)

      const unknown = evaluateMusafirEligibility('INVALID99', jb.lat, jb.lon)
      expect(unknown.homeZoneCode).toBe('WPKL01')
      expect(unknown.isEligibleJamakQasar).toBe(true)
    })
  })

  describe('JAMAK_QASAR_GUIDE curation', () => {
    test('includes all 5 curated Malaysian musafir sections citing Pejabat Mufti WP', () => {
      const ids = JAMAK_QASAR_GUIDE.map((s) => s.id)
      expect(ids).toEqual([
        'syarat-sah-musafir',
        'jamak-taqdim',
        'jamak-takhir',
        'niat-qasar',
        'tempoh-musafir',
      ])
      expect(JAMAK_QASAR_SOURCE_CITATION.authorityMs).toContain('Pejabat Mufti Wilayah Persekutuan')
      for (const section of JAMAK_QASAR_GUIDE) {
        expect(section.pointsMs.length).toBeGreaterThanOrEqual(3)
        expect(section.referenceMs).toContain('Pejabat Mufti Wilayah Persekutuan')
      }
    })
  })
})

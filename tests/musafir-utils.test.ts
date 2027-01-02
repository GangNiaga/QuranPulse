import { describe, expect, test } from 'bun:test'
import { JAKIM_ZONE_COORDS } from '../src/components/quranpulse/tabs/ibadah/qibla-utils'
import {
  MARHALAH_MKI_REFERENCE,
  MARHALAH_TWO_KM,
  MUSAFIR_GUIDE_TITLE_MS,
  SYAFII_MUSAFIR_CHECKLIST,
  MUSAFIR_CONSULTATION_NOTE_MS,
  JAMAK_QASAR_GUIDE,
  JAMAK_QASAR_SOURCE_CITATION,
  calculateDistanceKm,
  findNearestJakimZone,
  buildMusafirGuidance,
} from '../src/lib/musafir-utils'

describe("Panduan Musafir (Mazhab Syafi'i) — Haversine, Nearest JAKIM Zone & Syafi'i Checklist", () => {
  test("uses JAKIM / Muzakarah MKI Ke-118 2 marhalah reference of 81 km and official Syafi'i title", () => {
    expect(MARHALAH_TWO_KM).toBe(81)
    expect(MARHALAH_MKI_REFERENCE).toBe('Muzakarah MKI Kali Ke-118')
    expect(MUSAFIR_GUIDE_TITLE_MS).toBe("Panduan Musafir (Mazhab Syafi'i)")
  })

  describe('calculateDistanceKm (Haversine)', () => {
    test('returns 0 for identical coordinates and non-finite inputs', () => {
      expect(calculateDistanceKm(3.139, 101.6869, 3.139, 101.6869)).toBe(0)
      expect(calculateDistanceKm(Number.NaN, 101.6869, 3.139, 101.6869)).toBe(0)
    })

    test('KL (WLY01) to Johor Bahru (JHR02) is > 280 km', () => {
      const kl = JAKIM_ZONE_COORDS.WLY01
      const jb = JAKIM_ZONE_COORDS.JHR02
      const dist = calculateDistanceKm(kl.lat, kl.lon, jb.lat, jb.lon)
      expect(dist).toBeGreaterThan(280)
      expect(dist).toBeLessThan(330)
    })

    test('KL (WLY01) to Kota Bharu (KTN01) is > 300 km', () => {
      const kl = JAKIM_ZONE_COORDS.WLY01
      const kb = JAKIM_ZONE_COORDS.KTN01
      const dist = calculateDistanceKm(kl.lat, kl.lon, kb.lat, kb.lon)
      expect(dist).toBeGreaterThan(300)
      expect(dist).toBeLessThan(380)
    })

    test('KL (WLY01) to Shah Alam is < 40 km', () => {
      const kl = JAKIM_ZONE_COORDS.WLY01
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
    test('detects KL (WLY01), JB (JHR02), Kota Kinabalu (SBH07), and Penang (PNG01)', () => {
      const kl = findNearestJakimZone(3.1579, 101.7116)
      expect(kl.zoneCode).toBe('WLY01')
      expect(kl.distanceKm).toBeLessThan(5)

      const jb = findNearestJakimZone(1.4626, 103.7647)
      expect(jb.zoneCode).toBe('JHR02')
      expect(jb.distanceKm).toBeLessThan(10)

      const kk = findNearestJakimZone(5.9825, 116.0725)
      expect(kk.zoneCode).toBe('SBH07')
      expect(kk.distanceKm).toBeLessThan(5)

      const penang = findNearestJakimZone(5.4141, 100.3288)
      expect(penang.zoneCode).toBe('PNG01')
      expect(penang.distanceKm).toBeLessThan(5)
    })

    test('covers all 69 active Malaysian JAKIM 2027 zones accurately (excludes dead codes)', () => {
      const allZones = Object.entries(JAKIM_ZONE_COORDS)
      expect(allZones.length).toBe(69)
      expect(JAKIM_ZONE_COORDS.SGR09).toBeDefined()
      expect(JAKIM_ZONE_COORDS.SWK12).toBeDefined()
      expect(JAKIM_ZONE_COORDS.PHG07).toBeDefined()
      expect(JAKIM_ZONE_COORDS.SGR10).toBeUndefined()
      expect(JAKIM_ZONE_COORDS.KTN03).toBeUndefined()
      expect(JAKIM_ZONE_COORDS.PNG02).toBeUndefined()

      for (const [code, coords] of allZones) {
        const result = findNearestJakimZone(coords.lat, coords.lon)
        expect(result.zoneCode).toBe(code)
        expect(result.distanceKm).toBe(0)
      }
    })
  })

  describe('buildMusafirGuidance (no automated hukum decision)', () => {
    test("returns straight-line distance estimate, 4 Syafi'i checklist items, and zero automated hukum verdict", () => {
      const kl = JAKIM_ZONE_COORDS.WLY01
      const jb = JAKIM_ZONE_COORDS.JHR02
      const kmPerDegLat = (Math.PI / 180) * 6371

      const belowLat = kl.lat + 80.5 / kmPerDegLat
      const below = buildMusafirGuidance('WLY01', belowLat, kl.lon)
      expect(below.titleMs).toBe("Panduan Musafir (Mazhab Syafi'i)")
      expect(below.thresholdKm).toBe(81)
      expect(below.straightLineDistanceKm).toBeGreaterThan(80)
      expect(below.straightLineDistanceKm).toBeLessThan(81)
      expect(below.exceedsStraightLineReference).toBe(false)
      expect('isEligibleJamakQasar' in below).toBe(false)
      expect(below.summaryMs).not.toMatch(/\b(layak|tidak layak)\b/i)

      const klToJb = buildMusafirGuidance('WLY01', jb.lat, jb.lon)
      expect(klToJb.homeZoneCode).toBe('WLY01')
      expect(klToJb.nearestZoneCode).toBe('JHR02')
      expect(klToJb.straightLineDistanceKm).toBeGreaterThan(280)
      expect(klToJb.exceedsStraightLineReference).toBe(true)
      expect(klToJb.summaryMs).not.toMatch(/\b(layak|tidak layak)\b/i)
      expect(klToJb.consultationNoteMs).toContain('ustaz')
      expect(klToJb.consultationNoteMs).toContain('Pejabat Mufti')
    })

    test("includes all 4 required Syafi'i verification checklist conditions", () => {
      expect(SYAFII_MUSAFIR_CHECKLIST.length).toBe(4)
      const ids = SYAFII_MUSAFIR_CHECKLIST.map((c) => c.id)
      expect(ids).toEqual([
        'sempadan-kariah',
        'jarak-darat-81km',
        'tempoh-3-hari',
        'niat-bukan-maksiat',
      ])
      for (const item of SYAFII_MUSAFIR_CHECKLIST) {
        expect(item.requiresSelfVerification).toBe(true)
      }
      expect(MUSAFIR_CONSULTATION_NOTE_MS).toContain('https://muftiwp.gov.my')
    })

    test('normalizes lowercase, resolves legacy aliases, and safely falls back for unknown home zone codes', () => {
      const jb = JAKIM_ZONE_COORDS.JHR02
      const lower = buildMusafirGuidance('wpkl01', jb.lat, jb.lon)
      expect(lower.homeZoneCode).toBe('WLY01')
      expect(lower.exceedsStraightLineReference).toBe(true)

      const unknown = buildMusafirGuidance('INVALID99', jb.lat, jb.lon)
      expect(unknown.homeZoneCode).toBe('WLY01')
      expect(unknown.exceedsStraightLineReference).toBe(true)
    })
  })

  describe('JAMAK_QASAR_GUIDE curation', () => {
    test('includes all 5 curated Malaysian musafir sections citing Pejabat Mufti WP', () => {
      expect(JAMAK_QASAR_GUIDE.length).toBe(5)
      expect(JAMAK_QASAR_SOURCE_CITATION.url).toBe('https://muftiwp.gov.my')
      for (const section of JAMAK_QASAR_GUIDE) {
        expect(section.pointsMs.length).toBeGreaterThanOrEqual(3)
        expect(section.referenceMs).toContain('Pejabat Mufti')
      }
    })
  })
})

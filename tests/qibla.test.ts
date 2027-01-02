import { describe, expect, test } from 'bun:test'
import {
  MAKKAH_COORDS,
  JAKIM_ZONE_COORDS,
  LEGACY_ZONE_ALIASES,
  calculateQiblaBearing,
  calculateQiblaBearingFromZone,
  getZoneCoordinates,
  resolveCanonicalZoneCode,
  getLocalDateKey,
} from '../src/components/quranpulse/tabs/ibadah/qibla-utils'
import { getStaticFallbackZones } from '../src/lib/jakim-service'

describe('Qibla Spherical Bearing Helper (Reconciled 69 Live JAKIM 2027 Zones)', () => {
  test('uses authentic Kaabah coordinates', () => {
    expect(MAKKAH_COORDS.lat).toBeCloseTo(21.422487, 5)
    expect(MAKKAH_COORDS.lon).toBeCloseTo(39.826206, 5)
  })

  test('Kuala Lumpur (WLY01 & legacy WPKL01 alias) points ~292.5° WNW', () => {
    const kl = getZoneCoordinates('WLY01')
    const bearing = calculateQiblaBearing(kl.lat, kl.lon)
    expect(bearing).toBeGreaterThan(291.5)
    expect(bearing).toBeLessThan(293.5)
    expect(getZoneCoordinates('WPKL01')).toEqual(kl)
    expect(resolveCanonicalZoneCode('wpkl01')).toBe('WLY01')
  })

  test('Kota Kinabalu (SBH07) differs from Kuala Lumpur (~290.6°) and Sandakan (SBH01) is East Sabah', () => {
    const klBearing = calculateQiblaBearingFromZone('WLY01')
    const kk = getZoneCoordinates('SBH07')
    const kkBearing = calculateQiblaBearing(kk.lat, kk.lon)
    expect(kkBearing).toBeGreaterThan(289.5)
    expect(kkBearing).toBeLessThan(291.5)
    expect(kkBearing).not.toBe(klBearing)

    const sandakan = getZoneCoordinates('SBH01')
    expect(sandakan.label).toContain('Sandakan')
    expect(sandakan.lon).toBeGreaterThan(117.5)
  })

  test('Johor Bahru (JHR02) points ~293.0° WNW and JHR01 is Pulau Aur', () => {
    const jb = getZoneCoordinates('JHR02')
    const bearing = calculateQiblaBearing(jb.lat, jb.lon)
    expect(bearing).toBeGreaterThan(292.0)
    expect(bearing).toBeLessThan(294.0)
    expect(getZoneCoordinates('JHR01').label).toContain('Pulau Aur')
  })

  test('Selangor 2027 (SGR01–SGR09) and Sarawak 2027 (SWK01–SWK12) match live JAKIM districts', () => {
    expect(JAKIM_ZONE_COORDS.SGR01.label).toBe('Hulu Selangor')
    expect(JAKIM_ZONE_COORDS.SGR02.label).toBe('Gombak')
    expect(JAKIM_ZONE_COORDS.SGR04.label).toBe('Hulu Langat')
    expect(JAKIM_ZONE_COORDS.SGR05.label).toBe('Sepang')
    expect(JAKIM_ZONE_COORDS.SGR09.label).toBe('Kuala Langat')
    expect(JAKIM_ZONE_COORDS.SWK01.label).toContain('Bario')
    expect(JAKIM_ZONE_COORDS.SWK10.label).toContain('Betong')
    expect(JAKIM_ZONE_COORDS.SWK11.label).toContain('Serian')
    expect(JAKIM_ZONE_COORDS.SWK12.label).toContain('Kuching')
    expect(JAKIM_ZONE_COORDS.SGR10).toBeUndefined()
    expect(JAKIM_ZONE_COORDS.KTN03).toBeUndefined()
    expect(JAKIM_ZONE_COORDS.PNG02).toBeUndefined()
  })

  test('Cairo (30.0444, 31.2357) points SE (~136°)', () => {
    const bearing = calculateQiblaBearing(30.0444, 31.2357)
    expect(bearing).toBeGreaterThan(134)
    expect(bearing).toBeLessThan(138)
  })

  test('covers all 69 active Malaysian JAKIM 2027 zones 1-to-1 with jakim-service.ts', () => {
    const qiblaZones = Object.keys(JAKIM_ZONE_COORDS).sort()
    const jakimZones = getStaticFallbackZones(new Date('2027-01-01T00:05:00+08:00'))
      .map((z) => z.code)
      .sort()
    expect(qiblaZones).toHaveLength(69)
    expect(qiblaZones).toEqual(jakimZones)

    for (const code of qiblaZones) {
      const coords = getZoneCoordinates(code)
      const b = calculateQiblaBearing(coords.lat, coords.lon)
      expect(b).toBeGreaterThanOrEqual(289)
      expect(b).toBeLessThan(295)
      expect(Number.isFinite(b)).toBe(true)
    }
  })

  test('legacy aliases resolve cleanly and unknown zone falls back to WLY01 safely', () => {
    expect(getZoneCoordinates('INVALID99')).toEqual(JAKIM_ZONE_COORDS.WLY01)
    expect(getZoneCoordinates('sgr01')).toEqual(JAKIM_ZONE_COORDS.SGR01)
    for (const [legacy, canonical] of Object.entries(LEGACY_ZONE_ALIASES)) {
      expect(getZoneCoordinates(legacy)).toEqual(JAKIM_ZONE_COORDS[canonical])
    }
  })

  test('getLocalDateKey formats YYYY-MM-DD in Asia/Kuala_Lumpur time', () => {
    const d = new Date('2026-01-04T17:30:00Z') // Jan 5, 2026 01:30 MYT
    expect(getLocalDateKey(d)).toBe('2026-01-05')
  })
})

import { describe, expect, test } from 'bun:test'
import {
  MAKKAH_COORDS,
  JAKIM_ZONE_COORDS,
  calculateQiblaBearing,
  getZoneCoordinates,
  getLocalDateKey,
} from '../src/components/quranpulse/tabs/ibadah/qibla-utils'

describe('Qibla Spherical Bearing Helper', () => {
  test('uses authentic Kaabah coordinates', () => {
    expect(MAKKAH_COORDS.lat).toBeCloseTo(21.422487, 5)
    expect(MAKKAH_COORDS.lon).toBeCloseTo(39.826206, 5)
  })

  test('Kuala Lumpur (WPKL01) points ~292.5° WNW', () => {
    const kl = getZoneCoordinates('WPKL01')
    const bearing = calculateQiblaBearing(kl.lat, kl.lon)
    expect(bearing).toBeGreaterThan(291.5)
    expect(bearing).toBeLessThan(293.5)
  })

  test('Kota Kinabalu (SBH01) differs from Kuala Lumpur (~290.5°)', () => {
    const klBearing = calculateQiblaBearing(3.139, 101.6869)
    const kk = getZoneCoordinates('SBH01')
    const kkBearing = calculateQiblaBearing(kk.lat, kk.lon)
    expect(kkBearing).toBeGreaterThan(289.5)
    expect(kkBearing).toBeLessThan(291.5)
    expect(kkBearing).not.toBe(klBearing)
  })

  test('Johor Bahru (JHR01) points ~292.9° WNW', () => {
    const jb = getZoneCoordinates('JHR01')
    const bearing = calculateQiblaBearing(jb.lat, jb.lon)
    expect(bearing).toBeGreaterThan(292.0)
    expect(bearing).toBeLessThan(294.0)
  })

  test('Cairo (30.0444, 31.2357) points SE (~136°)', () => {
    const bearing = calculateQiblaBearing(30.0444, 31.2357)
    expect(bearing).toBeGreaterThan(134)
    expect(bearing).toBeLessThan(138)
  })

  test('covers all 52 Malaysian JAKIM zones and normalizes bearings to [0, 360)', () => {
    const zones = Object.keys(JAKIM_ZONE_COORDS)
    expect(zones.length).toBe(52)

    for (const code of zones) {
      const coords = getZoneCoordinates(code)
      const b = calculateQiblaBearing(coords.lat, coords.lon)
      expect(b).toBeGreaterThanOrEqual(0)
      expect(b).toBeLessThan(360)
      expect(Number.isFinite(b)).toBe(true)
    }
  })

  test('unknown zone falls back to WPKL01 safely', () => {
    expect(getZoneCoordinates('INVALID99')).toEqual(JAKIM_ZONE_COORDS.WPKL01)
    expect(getZoneCoordinates('sgr01')).toEqual(JAKIM_ZONE_COORDS.SGR01)
  })

  test('getLocalDateKey formats YYYY-MM-DD in local time', () => {
    const d = new Date(2026, 0, 5, 1, 30, 0) // Jan 5, 2026 01:30 local
    expect(getLocalDateKey(d)).toBe('2026-01-05')
  })
})

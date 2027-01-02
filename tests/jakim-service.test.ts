import { afterEach, beforeEach, describe, expect, setSystemTime, test } from 'bun:test'
import { NextRequest } from 'next/server'
import {
  jakimService,
  JakimPrayerTimesError,
  OFFICIAL_STATIC_ZONES,
  SELANGOR_2027_ZONES,
  SARAWAK_2027_ZONES,
  PRAYER_TIMES_ERROR_MESSAGE_MS,
  OFFICIAL_HALAL_PORTAL_URL,
  ZONE_SPLIT_2027_BANNER_MESSAGE_MS,
  ZONES_CACHE_KEY,
  ZONES_CACHE_TTL_MS,
  getMalaysiaDateString,
  getStaticFallbackZones,
  getZoneSplit2027Notice,
  markZoneSplit2027Confirmed,
  readConfirmedZoneSplit2027,
  getOfficialHalalPortalLink,
  formatHijriDateMs,
  computeDhuhaTime,
} from '@/lib/jakim-service'
import { GET as getSolatRoute } from '@/app/api/jakim/solat/route'
import { GET as getZonesRoute } from '@/app/api/jakim/zones/route'

const originalFetch = globalThis.fetch
const originalLocalStorage = globalThis.localStorage

function createMemoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() {
      return map.size
    },
    clear() {
      map.clear()
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null
    },
    removeItem(key: string) {
      map.delete(key)
    },
    setItem(key: string, value: string) {
      map.set(key, String(value))
    },
  }
}

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    value: createMemoryStorage(),
    configurable: true,
    writable: true,
  })
  jakimService.clearCache()
  setSystemTime()
})

afterEach(() => {
  globalThis.fetch = originalFetch
  Object.defineProperty(globalThis, 'localStorage', {
    value: originalLocalStorage,
    configurable: true,
    writable: true,
  })
  jakimService.clearCache()
  setSystemTime()
})

describe('JAKIM Prayer Engine — Asia/Kuala_Lumpur Timezone, Dhuha, Hijri, Zones & Honest Errors', () => {
  test('converts 2026-12-28T17:00:00Z to 2026-12-29 MYT and returns official Dhuha + Malay Hijri', async () => {
    setSystemTime(new Date('2026-12-28T17:00:00Z')) // 2026-12-29 01:00 MYT
    expect(getMalaysiaDateString(new Date())).toBe('2026-12-29')

    let requestedUrl = ''
    globalThis.fetch = (async (input: string | URL | Request) => {
      requestedUrl = String(input)
      return new Response(
        JSON.stringify({
          zone: 'WLY01',
          year: 2026,
          month: 'DEC',
          month_number: 12,
          prayers: [
            {
              day: 28,
              hijri: '1448-07-18',
              imsak: 1798408500,
              fajr: 1798409100,
              syuruk: 1798413360,
              dhuha: 1798414860,
              dhuhr: 1798435080,
              asr: 1798447200,
              maghrib: 1798456500,
              isha: 1798461000,
            },
            {
              day: 29,
              hijri: '1448-07-19',
              imsak: 1798494900,
              fajr: 1798495500,    // 06:05 MYT
              syuruk: 1798499760,  // 07:16 MYT
              dhuha: 1798501260,   // 07:41 MYT
              dhuhr: 1798521480,   // 13:18 MYT
              asr: 1798533600,     // 16:40 MYT
              maghrib: 1798542900, // 19:15 MYT
              isha: 1798547400,    // 20:30 MYT
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }) as typeof fetch

    const times = await jakimService.getPrayerTimes('WLY01')

    expect(requestedUrl).toContain('/v2/solat/WLY01?year=2026&month=12')
    expect(times.date).toBe('2026-12-29')
    expect(times.hijriDate).toBe('19 Rejab 1448H')
    expect(times.hijriDate).not.toBe('1448-07-19')
    expect(times.hijriDate).not.toBe('1448-07-18')
    expect(times.fajr).toBe('06:05')
    expect(times.syuruk).toBe('07:16')
    expect(times.dhuha).toBe('07:41')
    expect(times.dhuhaIsEstimate).toBe(false)
    expect(times.dhuhr).toBe('13:18')
    expect(times.asr).toBe('16:40')
    expect(times.maghrib).toBe('19:15')
    expect(times.isha).toBe('20:30')
    expect(times.isFallback).toBe(false)
  })

  test('computes dhuha as syuruk + 28 min and marks dhuhaIsEstimate=true when upstream omits dhuha', async () => {
    const direct = computeDhuhaTime('07:41:00', '07:16')
    expect(direct).toEqual({ dhuha: '07:41', dhuhaIsEstimate: false })

    const estimated = computeDhuhaTime(undefined, '07:16')
    expect(estimated).toEqual({ dhuha: '07:44', dhuhaIsEstimate: true })

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          prayers: [
            {
              day: 29,
              hijri: '1448-07-19',
              fajr: '06:05:00',
              syuruk: '07:16:00',
              // dhuha intentionally omitted (legacy payload)
              dhuhr: '13:18:00',
              asr: '16:40:00',
              maghrib: '19:15:00',
              isha: '20:30:00',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch

    const times = await jakimService.getPrayerTimes('WLY01', '2026-12-29')
    expect(times.syuruk).toBe('07:16')
    expect(times.dhuha).toBe('07:44')
    expect(times.dhuhaIsEstimate).toBe(true)
  })

  test('formats Malay Hijri dates accurately and uses 622-07-19 epoch for fallback conversion', () => {
    expect(formatHijriDateMs('1448-07-19')).toBe('19 Rejab 1448H')
    expect(formatHijriDateMs('1448-07-18')).toBe('18 Rejab 1448H')
    expect(formatHijriDateMs('19-07-1448')).toBe('19 Rejab 1448H')
    expect(formatHijriDateMs('19 Rejab 1448')).toBe('19 Rejab 1448H')

    // 2026-12-28T17:00:00Z is 2026-12-29 01:00 MYT -> 19 Rejab 1448H with epoch 622-07-19
    const hijri = jakimService.gregorianToHijri(new Date('2026-12-28T17:00:00Z'))
    expect(hijri.year).toBe(1448)
    expect(hijri.month).toBe(7)
    expect(hijri.monthNameMs).toBe('Rejab')
    expect(hijri.day).toBe(19)
    expect(formatHijriDateMs(hijri)).toBe('19 Rejab 1448H')

    const roundTrip = jakimService.hijriToGregorian(hijri)
    const diffDays = Math.abs(
      (roundTrip.getTime() - new Date(2026, 11, 29).getTime()) / (1000 * 60 * 60 * 24)
    )
    expect(diffDays).toBeLessThanOrEqual(2)
  })

  test('uses official NGS01-NGS03 & PHG01-PHG07 static zones and supports 2027 9-zone Selangor split', () => {
    const codes = OFFICIAL_STATIC_ZONES.map((z) => z.code)

    // Negeri Sembilan official codes
    expect(codes).toContain('NGS01')
    expect(codes).toContain('NGS02')
    expect(codes).toContain('NGS03')

    // Pahang official codes
    for (const code of ['PHG01', 'PHG02', 'PHG03', 'PHG04', 'PHG05', 'PHG06', 'PHG07']) {
      expect(codes).toContain(code)
    }

    // Zero legacy typo codes
    expect(codes.some((c) => c.startsWith('NSN'))).toBe(false)
    expect(codes.some((c) => c.startsWith('PHS'))).toBe(false)

    // Selangor 2027 9-zone schema (live verified SGR01–SGR09 on e-solat.gov.my)
    expect(SELANGOR_2027_ZONES).toHaveLength(9)
    expect(SELANGOR_2027_ZONES.map((z) => z.code)).toEqual([
      'SGR01', 'SGR02', 'SGR03', 'SGR04', 'SGR05', 'SGR06', 'SGR07', 'SGR08', 'SGR09',
    ])
    expect(jakimService.isValidZoneCode('SGR01')).toBe(true)
    expect(jakimService.isValidZoneCode('SGR04')).toBe(true)
    expect(jakimService.isValidZoneCode('SGR09')).toBe(true)
    expect(jakimService.isValidZoneCode('SGR10')).toBe(false)
    expect(jakimService.isValidZoneCode('SGR12')).toBe(false)
    expect(jakimService.isValidZoneCode('KTN03')).toBe(false)
    expect(jakimService.isValidZoneCode('PNG02')).toBe(false)
    expect(jakimService.isValidZoneCode('NGS03')).toBe(true)
    expect(jakimService.isValidZoneCode('PHG07')).toBe(true)
    expect(jakimService.isValidZoneCode('WPKL01')).toBe(true) // Legacy WP alias retained

    const zones2027 = getStaticFallbackZones(new Date('2027-01-01T00:05:00+08:00'))
    const sgr2027 = zones2027.filter((z) => z.state === 'Selangor')
    expect(sgr2027).toHaveLength(9)
    expect(sgr2027.map((z) => z.code)).toContain('SGR01')
    expect(sgr2027.map((z) => z.code)).toContain('SGR04')
    expect(sgr2027.map((z) => z.code)).toContain('SGR09')
    expect(sgr2027.map((z) => z.code)).not.toContain('SGR12')
  })

  test('fetches dynamic remote zones from api.waktusolat.app/zones and caches with 24h TTL', async () => {
    let fetchCount = 0
    globalThis.fetch = (async (input: string | URL | Request) => {
      fetchCount++
      expect(String(input)).toBe('https://api.waktusolat.app/zones')
      return new Response(
        JSON.stringify([
          { jakimCode: 'WLY01', negeri: 'Wilayah Persekutuan', daerah: 'Kuala Lumpur, Putrajaya' },
          { jakimCode: 'NGS03', negeri: 'Negeri Sembilan', daerah: 'Port Dickson, Seremban' },
          { jakimCode: 'PHG02', negeri: 'Pahang', daerah: 'Kuantan, Pekan, Muadzam Shah' },
          { jakimCode: 'SGR04', negeri: 'Selangor', daerah: 'Gombak' },
          { jakimCode: 'SGR05', negeri: 'Selangor', daerah: 'Petaling' },
          { jakimCode: 'SGR06', negeri: 'Selangor', daerah: 'Sepang' },
          { jakimCode: 'SGR07', negeri: 'Selangor', daerah: 'Hulu Langat' },
          { jakimCode: 'SGR08', negeri: 'Selangor', daerah: 'Hulu Selangor' },
          { jakimCode: 'SGR09', negeri: 'Selangor', daerah: 'Klang' },
          { jakimCode: 'SGR10', negeri: 'Selangor', daerah: 'Kuala Langat' },
          { jakimCode: 'SGR11', negeri: 'Selangor', daerah: 'Kuala Selangor' },
          { jakimCode: 'SGR12', negeri: 'Selangor', daerah: 'Sabak Bernam' },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }) as typeof fetch

    const first = await jakimService.fetchZonesWithMeta()
    expect(first.source).toBe('waktusolat.app')
    expect(first.isStaticFallback).toBe(false)
    expect(first.zones.filter((z) => z.state === 'Selangor')).toHaveLength(9)
    expect(fetchCount).toBe(1)

    // Persisted to localStorage
    const rawStored = localStorage.getItem(ZONES_CACHE_KEY)
    expect(rawStored).toBeTruthy()

    // Second call uses cache (no duplicate network fetch within 24h TTL)
    const second = await jakimService.fetchZonesWithMeta()
    expect(second.source).toBe('local-cache')
    expect(fetchCount).toBe(1)

    // Sync getZones() reflects cached dynamic zones immediately
    expect(jakimService.getZones().some((z) => z.code === 'SGR12')).toBe(true)

    // After 24h TTL expires, refetches dynamically
    const futureNow = Date.now() + ZONES_CACHE_TTL_MS + 1000
    setSystemTime(new Date(futureNow))
    const third = await jakimService.fetchZonesWithMeta()
    expect(third.source).toBe('waktusolat.app')
    expect(fetchCount).toBe(2)
  })

  test('fails honestly without fabricated prayer times (05:45/13:15/19:20) when API fails', async () => {
    globalThis.fetch = (async () => {
      throw new Error('Network unreachable')
    }) as typeof fetch

    let caught: unknown = null
    try {
      await jakimService.getPrayerTimes('WLY01', '2026-12-29')
    } catch (err) {
      caught = err
    }

    expect(caught).toBeInstanceOf(JakimPrayerTimesError)
    const typedErr = caught as JakimPrayerTimesError
    expect(typedErr.code).toBe('UPSTREAM_UNAVAILABLE')
    expect(typedErr.userMessageMs).toBe(PRAYER_TIMES_ERROR_MESSAGE_MS)

    const result = await jakimService.getPrayerTimesResult('WLY01', '2026-12-29')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.unavailable).toBe(true)
      expect(result.data).toBeNull()
      expect(result.error).toBe('Gagal memuat waktu solat rasmi — sila semak sambungan')
    }

    // Verify /api/jakim/solat returns HTTP 503 with honest error and null data (no fake times)
    const req = new NextRequest('http://localhost:3000/api/jakim/solat?zone=WLY01&date=2026-12-29')
    const res = await getSolatRoute(req)
    expect(res.status).toBe(503)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.data).toBeNull()
    expect(body.unavailable).toBe(true)
    expect(body.error).toBe('Gagal memuat waktu solat rasmi — sila semak sambungan')
  })

  test('/api/jakim/zones returns dynamic zones and /api/jakim/solat accepts Selangor 2027 & NGS/PHG zones', async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = String(input)
      if (url.endsWith('/zones')) {
        return new Response(
          JSON.stringify([
            { jakimCode: 'NGS03', negeri: 'Negeri Sembilan', daerah: 'Port Dickson, Seremban' },
            { jakimCode: 'PHG02', negeri: 'Pahang', daerah: 'Kuantan, Pekan, Muadzam Shah' },
            { jakimCode: 'SGR04', negeri: 'Selangor', daerah: 'Gombak' },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      }
      return new Response(
        JSON.stringify({
          prayers: [
            {
              day: 29,
              hijri: '1448-07-19',
              fajr: '06:04:00',
              syuruk: '07:15:00',
              dhuha: '07:40:00',
              dhuhr: '13:17:00',
              asr: '16:39:00',
              maghrib: '19:14:00',
              isha: '20:29:00',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }) as typeof fetch

    const zonesRes = await getZonesRoute(new NextRequest('http://localhost:3000/api/jakim/zones'))
    expect(zonesRes.status).toBe(200)
    const zonesJson = await zonesRes.json()
    expect(zonesJson.success).toBe(true)
    expect(zonesJson.data.some((z: { code: string }) => z.code === 'SGR04')).toBe(true)

    const solatRes = await getSolatRoute(
      new NextRequest('http://localhost:3000/api/jakim/solat?zone=SGR04&date=2026-12-29')
    )
    expect(solatRes.status).toBe(200)
    const solatJson = await solatRes.json()
    expect(solatJson.success).toBe(true)
    expect(solatJson.data.dhuha).toBe('07:40')
    expect(solatJson.data.dhuhaIsEstimate).toBe(false)
    expect(solatJson.data.hijriDate).toBe('19 Rejab 1448H')
  })

  test('getKhutbah uses Asia/Kuala_Lumpur date between 00:00-08:00 MYT', async () => {
    setSystemTime(new Date('2026-12-28T17:30:00Z')) // 2026-12-29 01:30 MYT

    let capturedUrl = ''
    globalThis.fetch = (async (input: string | URL | Request) => {
      capturedUrl = String(input)
      return new Response(
        JSON.stringify([
          { id: 'k-1', tajuk: 'Khutbah Jumaat', date: '2026-12-29', type: 'friday' },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }) as typeof fetch

    const res = await jakimService.getKhutbah()
    expect(capturedUrl).toContain('date=2026-12-29')
    expect(res.entries[0]?.contentUrl).toBe('https://www.islam.gov.my/ms/e-khutbah')
  })

  test('supports Sarawak 12 zones 2027 (SWK01–SWK12) and 2027 zone split confirmation flow', () => {
    expect(SARAWAK_2027_ZONES).toHaveLength(12)
    for (const code of ['SWK01', 'SWK09', 'SWK10', 'SWK11', 'SWK12']) {
      expect(SARAWAK_2027_ZONES.some((z) => z.code === code)).toBe(true)
      expect(jakimService.isValidZoneCode(code)).toBe(true)
    }

    const zones2027 = getStaticFallbackZones(new Date('2027-01-01T00:05:00+08:00'))
    const swk2027 = zones2027.filter((z) => z.state === 'Sarawak')
    const sgr2027 = zones2027.filter((z) => z.state === 'Selangor')
    expect(swk2027).toHaveLength(12)
    expect(sgr2027).toHaveLength(9)
    expect(zones2027).toHaveLength(69)
    expect(swk2027.find((z) => z.code === 'SWK01')?.name).toContain('Bario')
    expect(swk2027.find((z) => z.code === 'SWK12')?.name).toContain('Kuching')

    // Legacy Selangor & Sarawak codes trigger confirmation banner
    const sgrNotice = getZoneSplit2027Notice('SGR01')
    expect(sgrNotice.affected).toBe(true)
    expect(sgrNotice.state).toBe('Selangor')
    expect(sgrNotice.messageMs).toBe(ZONE_SPLIT_2027_BANNER_MESSAGE_MS)
    expect(sgrNotice.candidateZones).toHaveLength(9)

    const swkNotice = getZoneSplit2027Notice('SWK04')
    expect(swkNotice.affected).toBe(true)
    expect(swkNotice.state).toBe('Sarawak')
    expect(swkNotice.candidateZones).toHaveLength(12)

    // Non-split zone does not trigger banner
    expect(getZoneSplit2027Notice('WLY01').affected).toBe(false)
    expect(getZoneSplit2027Notice('SWK10').affected).toBe(false)

    // Persisting confirmation clears the banner for that zone
    const confirmed = markZoneSplit2027Confirmed('SGR01')
    expect(confirmed).toContain('SGR01')
    expect(readConfirmedZoneSplit2027()).toContain('SGR01')
    expect(getZoneSplit2027Notice('SGR01', confirmed).affected).toBe(false)
  })

  test('uses official HTTPS JAKIM halal portal link without calling dead halal.gov.my API', async () => {
    let fetchCalled = false
    globalThis.fetch = (async () => {
      fetchCalled = true
      throw new Error('Should not call external halal API')
    }) as typeof fetch

    const portal = getOfficialHalalPortalLink('MS1500')
    expect(portal.url).toBe(OFFICIAL_HALAL_PORTAL_URL)
    expect(portal.url.startsWith('https://www.islam.gov.my')).toBe(true)

    const halalRes = await jakimService.checkHalal('MS1500')
    expect(fetchCalled).toBe(false)
    expect(halalRes.portalUrl).toBe(OFFICIAL_HALAL_PORTAL_URL)
    expect(halalRes.isFallback).toBe(true)
  })
})

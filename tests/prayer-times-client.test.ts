import { afterEach, beforeEach, describe, expect, setSystemTime, test } from 'bun:test'
import {
  SOLAT_OFFLINE_CACHE_PREFIX,
  clearSharedPrayerTimesCache,
  fetchSharedPrayerTimes,
  inspectOfflineSolatCache,
} from '@/lib/prayer-times-client'
import {
  PRAYER_TIMES_ERROR_MESSAGE_MS,
  PRAYER_TIMES_STALE_CACHE_MESSAGE_MS,
  type PrayerTimes,
} from '@/lib/jakim-service'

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
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null
    },
    key(i: number) {
      return Array.from(map.keys())[i] ?? null
    },
    removeItem(k: string) {
      map.delete(k)
    },
    setItem(k: string, v: string) {
      map.set(k, String(v))
    },
  }
}

function makeOfficialTimes(zone: string, date: string): PrayerTimes {
  return {
    zone,
    date,
    hijriDate: '19 Rejab 1448H',
    fajr: '06:05',
    syuruk: '07:16',
    dhuha: '07:41',
    dhuhaIsEstimate: false,
    dhuhr: '13:18',
    asr: '16:40',
    maghrib: '19:15',
    isha: '20:30',
    source: 'waktusolat.app (JAKIM e-Solat)',
    isFallback: false,
  }
}

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    value: createMemoryStorage(),
    configurable: true,
    writable: true,
  })
  clearSharedPrayerTimesCache()
  setSystemTime()
})

afterEach(() => {
  globalThis.fetch = originalFetch
  Object.defineProperty(globalThis, 'localStorage', {
    value: originalLocalStorage,
    configurable: true,
    writable: true,
  })
  clearSharedPrayerTimesCache()
  setSystemTime()
})

describe('Shared Client Prayer Times Store — Single-Fetch Dedupe & Anti-Stale Date Guard', () => {
  test('deduplicates 3 simultaneous callers (AzanNotifier + HomeTab + usePrayerTimes) into 1 network fetch', async () => {
    setSystemTime(new Date('2026-12-28T17:00:00Z')) // 2026-12-29 01:00 MYT

    let fetchCount = 0
    globalThis.fetch = (async () => {
      fetchCount++
      await new Promise((r) => setTimeout(r, 15))
      return new Response(
        JSON.stringify({
          success: true,
          data: makeOfficialTimes('WLY01', '2026-12-29'),
          source: 'waktusolat.app (JAKIM e-Solat)',
          isFallback: false,
          unavailable: false,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }) as typeof fetch

    const [a, b, c] = await Promise.all([
      fetchSharedPrayerTimes('WLY01'),
      fetchSharedPrayerTimes('WLY01'),
      fetchSharedPrayerTimes('WLY01'),
    ])

    expect(fetchCount).toBe(1)
    expect(a.data?.date).toBe('2026-12-29')
    expect(b.data?.dhuha).toBe('07:41')
    expect(c.data?.fajr).toBe('06:05')
    expect(a.error).toBeNull()

    // Subsequent call on the same MYT day hits cache (still 1 total network fetch)
    const d = await fetchSharedPrayerTimes('WLY01')
    expect(fetchCount).toBe(1)
    expect(d.data?.date).toBe('2026-12-29')
  })

  test('uses localStorage offline cache ONLY when cached.date matches today MYT', async () => {
    const todayRef = new Date('2026-12-28T17:30:00Z') // 2026-12-29 MYT
    setSystemTime(todayRef)

    localStorage.setItem(
      `${SOLAT_OFFLINE_CACHE_PREFIX}WLY01`,
      JSON.stringify({
        zone: 'WLY01',
        date: '2026-12-29',
        data: makeOfficialTimes('WLY01', '2026-12-29'),
        savedAt: Date.now(),
      })
    )

    let fetchCount = 0
    globalThis.fetch = (async () => {
      fetchCount++
      throw new Error('Offline')
    }) as typeof fetch

    const inspected = inspectOfflineSolatCache('WLY01', todayRef)
    expect(inspected.kind).toBe('fresh')

    const snap = await fetchSharedPrayerTimes('WLY01')
    expect(fetchCount).toBe(0)
    expect(snap.fromCache).toBe(true)
    expect(snap.data?.date).toBe('2026-12-29')
    expect(snap.error).toBeNull()
  })

  test('blocks stale cached prayer times (Anti-Stuck 31 Jan) and warns user clearly when offline', async () => {
    // Today is 2027-02-01 MYT, but cache holds stale 2027-01-31 data
    const feb1Myt = new Date('2027-01-31T17:00:00Z') // 2027-02-01 01:00 MYT
    setSystemTime(feb1Myt)

    localStorage.setItem(
      `${SOLAT_OFFLINE_CACHE_PREFIX}WLY01`,
      JSON.stringify({
        zone: 'WLY01',
        date: '2027-01-31',
        data: makeOfficialTimes('WLY01', '2027-01-31'),
        savedAt: Date.now() - 86_400_000,
      })
    )

    let fetchAttempted = false
    globalThis.fetch = (async () => {
      fetchAttempted = true
      throw new Error('Network offline')
    }) as typeof fetch

    const inspected = inspectOfflineSolatCache('WLY01', feb1Myt)
    expect(inspected.kind).toBe('stale')

    const snap = await fetchSharedPrayerTimes('WLY01')
    expect(fetchAttempted).toBe(true)
    expect(snap.data).toBeNull()
    expect(snap.staleCacheExpired).toBe(true)
    expect(snap.error).toBe(PRAYER_TIMES_STALE_CACHE_MESSAGE_MS)
  })

  test('shows standard connection error when no cache exists and network fails', async () => {
    setSystemTime(new Date('2026-12-29T04:00:00Z'))
    globalThis.fetch = (async () => {
      throw new Error('Network down')
    }) as typeof fetch

    const snap = await fetchSharedPrayerTimes('WLY01')
    expect(snap.data).toBeNull()
    expect(snap.staleCacheExpired).toBe(false)
    expect(snap.error).toBe(PRAYER_TIMES_ERROR_MESSAGE_MS)
  })
})

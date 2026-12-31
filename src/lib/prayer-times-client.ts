'use client'

// ─── Shared Client Prayer Times Store & Single-Fetch Deduplicator ───────────
// Ensures AzanNotifier, HomeTab, and usePrayerTimes issue ONLY ONE `/api/jakim/solat`
// network request per `${zone}:${malaysiaDate}` (Asia/Kuala_Lumpur MYT).
// Enforces Anti-Stale Offline Cache Date Guard: cached prayer times are NEVER displayed
// as today's times if `cached.date !== getMalaysiaDateString()`.

import { useState, useEffect, useCallback } from 'react'
import { apiUrl } from '@/lib/api-client'
import {
  getMalaysiaDateString,
  PRAYER_TIMES_ERROR_MESSAGE_MS,
  PRAYER_TIMES_STALE_CACHE_MESSAGE_MS,
  type PrayerTimes,
} from '@/lib/jakim-service'

export const SOLAT_OFFLINE_CACHE_PREFIX = 'quranpulse_solat_cache_v1:'

export interface PrayerTimesSnapshot {
  zone: string
  date: string
  data: PrayerTimes | null
  loading: boolean
  error: string | null
  staleCacheExpired: boolean
  source: string | null
  fromCache: boolean
}

interface StoredSolatCacheEntry {
  zone: string
  date: string // YYYY-MM-DD (MYT)
  data: PrayerTimes
  savedAt: number
}

type Subscriber = (snapshot: PrayerTimesSnapshot) => void

// In-memory store keyed by `${ZONE}:${YYYY-MM-DD}`
const memorySnapshots = new Map<string, PrayerTimesSnapshot>()
const inFlightRequests = new Map<string, Promise<PrayerTimesSnapshot>>()
const subscribers = new Map<string, Set<Subscriber>>()

function normalizeZone(zone: string): string {
  return zone.trim().toUpperCase() || 'WLY01'
}

export function getPrayerCacheKey(zone: string, dateStr: string = getMalaysiaDateString()): string {
  return `${normalizeZone(zone)}:${dateStr}`
}

function getStorageKey(zone: string): string {
  return `${SOLAT_OFFLINE_CACHE_PREFIX}${normalizeZone(zone)}`
}

function readStoredSolatCache(zone: string): StoredSolatCacheEntry | null {
  try {
    if (typeof localStorage === 'undefined') return null
    const raw = localStorage.getItem(getStorageKey(zone))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredSolatCacheEntry>
    if (
      !parsed ||
      typeof parsed.date !== 'string' ||
      !parsed.data ||
      typeof parsed.data.fajr !== 'string' ||
      typeof parsed.data.dhuhr !== 'string' ||
      typeof parsed.data.isha !== 'string' ||
      parsed.data.isFallback === true
    ) {
      return null
    }
    return {
      zone: normalizeZone(parsed.zone || zone),
      date: parsed.date,
      data: parsed.data,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
    }
  } catch {
    return null
  }
}

function writeStoredSolatCache(zone: string, data: PrayerTimes): void {
  if (!data || data.isFallback || !data.date) return
  try {
    if (typeof localStorage === 'undefined') return
    const entry: StoredSolatCacheEntry = {
      zone: normalizeZone(zone),
      date: data.date,
      data,
      savedAt: Date.now(),
    }
    localStorage.setItem(getStorageKey(zone), JSON.stringify(entry))
  } catch {
    // Ignore storage quota errors
  }
}

function notifySubscribers(zoneKey: string, snapshot: PrayerTimesSnapshot): void {
  const subs = subscribers.get(zoneKey)
  if (!subs) return
  for (const cb of subs) {
    cb(snapshot)
  }
}

/**
 * Checks offline cache for `zone` strictly against today's Asia/Kuala_Lumpur date.
 * - Returns `{ kind: 'fresh', data }` ONLY when `cached.date === todayMyt`.
 * - Returns `{ kind: 'stale', cachedDate }` when cached data is from yesterday / an older month
 *   (anti-stuck 31 Jan guard) so caller NEVER renders outdated prayer times as today's times.
 */
export function inspectOfflineSolatCache(
  zone: string,
  referenceDate: Date = new Date()
):
  | { kind: 'fresh'; data: PrayerTimes; todayMyt: string }
  | { kind: 'stale'; cachedDate: string; todayMyt: string }
  | { kind: 'miss'; todayMyt: string } {
  const todayMyt = getMalaysiaDateString(referenceDate)
  const stored = readStoredSolatCache(zone)
  if (!stored) return { kind: 'miss', todayMyt }

  const payloadDate = stored.data.date || stored.date
  if (payloadDate === todayMyt && !stored.data.isFallback) {
    return { kind: 'fresh', data: stored.data, todayMyt }
  }

  return { kind: 'stale', cachedDate: payloadDate, todayMyt }
}

/**
 * Fetches official prayer times for `(zone, todayMyt)` with strict in-flight deduplication
 * and MYT date-guarded offline caching. Multiple concurrent callers share ONE network fetch.
 */
export async function fetchSharedPrayerTimes(
  zone: string,
  options?: { forceRefresh?: boolean; referenceDate?: Date }
): Promise<PrayerTimesSnapshot> {
  const normZone = normalizeZone(zone)
  const refDate = options?.referenceDate ?? new Date()
  const todayMyt = getMalaysiaDateString(refDate)
  const cacheKey = getPrayerCacheKey(normZone, todayMyt)
  const forceRefresh = Boolean(options?.forceRefresh)

  // 1. In-memory fresh snapshot for today MYT
  if (!forceRefresh) {
    const existing = memorySnapshots.get(cacheKey)
    if (existing && existing.data && existing.date === todayMyt && !existing.error) {
      return existing
    }

    // 2. Deduplicate concurrent in-flight fetch for the exact same zone + MYT date
    const pending = inFlightRequests.get(cacheKey)
    if (pending) {
      return pending
    }

    // 3. Date-guarded localStorage offline cache (ONLY valid when cached.date === todayMyt)
    const cachedCheck = inspectOfflineSolatCache(normZone, refDate)
    if (cachedCheck.kind === 'fresh') {
      const snap: PrayerTimesSnapshot = {
        zone: normZone,
        date: todayMyt,
        data: cachedCheck.data,
        loading: false,
        error: null,
        staleCacheExpired: false,
        source: cachedCheck.data.source || 'JAKIM e-Solat',
        fromCache: true,
      }
      memorySnapshots.set(cacheKey, snap)
      notifySubscribers(normZone, snap)
      return snap
    }
  } else {
    const pending = inFlightRequests.get(cacheKey)
    if (pending) return pending
  }

  const staleCheck = inspectOfflineSolatCache(normZone, refDate)
  const hasStaleOfflineData = staleCheck.kind === 'stale'

  const loadingSnap: PrayerTimesSnapshot = {
    zone: normZone,
    date: todayMyt,
    data: null,
    loading: true,
    error: null,
    staleCacheExpired: false,
    source: null,
    fromCache: false,
  }
  notifySubscribers(normZone, loadingSnap)

  const requestPromise = (async (): Promise<PrayerTimesSnapshot> => {
    try {
      const res = await fetch(apiUrl(`/api/jakim/solat?zone=${encodeURIComponent(normZone)}`), {
        signal: AbortSignal.timeout(15_000),
      })
      const json = await res.json().catch(() => null)
      const payload = json?.data as PrayerTimes | null | undefined

      if (
        res.ok &&
        json?.success &&
        payload &&
        !json.isFallback &&
        !payload.isFallback &&
        payload.fajr &&
        payload.dhuhr &&
        payload.isha
      ) {
        // Verify returned payload date matches today MYT (anti-stale server/SW cache guard)
        if (payload.date && payload.date !== todayMyt) {
          const staleSnap: PrayerTimesSnapshot = {
            zone: normZone,
            date: todayMyt,
            data: null,
            loading: false,
            error: PRAYER_TIMES_STALE_CACHE_MESSAGE_MS,
            staleCacheExpired: true,
            source: null,
            fromCache: false,
          }
          memorySnapshots.set(cacheKey, staleSnap)
          notifySubscribers(normZone, staleSnap)
          return staleSnap
        }

        const normalizedPayload: PrayerTimes = {
          ...payload,
          date: payload.date || todayMyt,
        }
        writeStoredSolatCache(normZone, normalizedPayload)

        const okSnap: PrayerTimesSnapshot = {
          zone: normZone,
          date: todayMyt,
          data: normalizedPayload,
          loading: false,
          error: null,
          staleCacheExpired: false,
          source: normalizedPayload.source || json.source || 'JAKIM e-Solat',
          fromCache: false,
        }
        memorySnapshots.set(cacheKey, okSnap)
        notifySubscribers(normZone, okSnap)
        return okSnap
      }

      const failSnap: PrayerTimesSnapshot = {
        zone: normZone,
        date: todayMyt,
        data: null,
        loading: false,
        error: hasStaleOfflineData
          ? PRAYER_TIMES_STALE_CACHE_MESSAGE_MS
          : json?.error || PRAYER_TIMES_ERROR_MESSAGE_MS,
        staleCacheExpired: hasStaleOfflineData,
        source: null,
        fromCache: false,
      }
      memorySnapshots.set(cacheKey, failSnap)
      notifySubscribers(normZone, failSnap)
      return failSnap
    } catch {
      const failSnap: PrayerTimesSnapshot = {
        zone: normZone,
        date: todayMyt,
        data: null,
        loading: false,
        error: hasStaleOfflineData
          ? PRAYER_TIMES_STALE_CACHE_MESSAGE_MS
          : PRAYER_TIMES_ERROR_MESSAGE_MS,
        staleCacheExpired: hasStaleOfflineData,
        source: null,
        fromCache: false,
      }
      memorySnapshots.set(cacheKey, failSnap)
      notifySubscribers(normZone, failSnap)
      return failSnap
    } finally {
      inFlightRequests.delete(cacheKey)
    }
  })()

  inFlightRequests.set(cacheKey, requestPromise)
  return requestPromise
}

export function subscribeSharedPrayerTimes(zone: string, cb: Subscriber): () => void {
  const normZone = normalizeZone(zone)
  let set = subscribers.get(normZone)
  if (!set) {
    set = new Set()
    subscribers.set(normZone, set)
  }
  set.add(cb)
  return () => {
    set?.delete(cb)
    if (set && set.size === 0) {
      subscribers.delete(normZone)
    }
  }
}

// ─── Single shared midnight-MYT rollover watcher (TUGAS-11) ────────────────
// One interval for the whole app (not one per mounted component): when the
// Asia/Kuala_Lumpur calendar date changes, every active zone refetches so
// consumers never keep yesterday's times after midnight.
let midnightWatchTimer: ReturnType<typeof setInterval> | null = null
let midnightWatchLastDate: string | null = null
const midnightWatchZones = new Set<string>()

function startMidnightWatch(): void {
  if (midnightWatchTimer) return
  midnightWatchLastDate = getMalaysiaDateString()
  midnightWatchTimer = setInterval(() => {
    const today = getMalaysiaDateString()
    if (today === midnightWatchLastDate) return
    midnightWatchLastDate = today
    for (const zone of Array.from(midnightWatchZones)) {
      void fetchSharedPrayerTimes(zone).catch(() => {
        // Keep the last snapshot; the date guard elsewhere prevents stale renders.
      })
    }
  }, 30_000)
  if (midnightWatchTimer && typeof midnightWatchTimer === 'object' && 'unref' in midnightWatchTimer) {
    ;(midnightWatchTimer as { unref: () => void }).unref()
  }
}

function stopMidnightWatchIfIdle(): void {
  if (midnightWatchTimer && midnightWatchZones.size === 0) {
    clearInterval(midnightWatchTimer)
    midnightWatchTimer = null
    midnightWatchLastDate = null
  }
}

export function clearSharedPrayerTimesCache(): void {
  memorySnapshots.clear()
  inFlightRequests.clear()
  try {
    if (typeof localStorage !== 'undefined') {
      const keysToRemove: string[] = []
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key && key.startsWith(SOLAT_OFFLINE_CACHE_PREFIX)) {
          keysToRemove.push(key)
        }
      }
      for (const k of keysToRemove) {
        localStorage.removeItem(k)
      }
    }
  } catch {
    // Ignore storage errors
  }
}

function getSsrSafeInitialSnapshot(zone: string): PrayerTimesSnapshot {
  const normZone = normalizeZone(zone)
  return {
    zone: normZone,
    date: '',
    data: null,
    loading: true,
    error: null,
    staleCacheExpired: false,
    source: null,
    fromCache: false,
  }
}

/**
 * Shared React hook for AzanNotifier, HomeTab, and usePrayerTimes.
 * Guarantees a single `/api/jakim/solat` request per zone + MYT date across all mounted consumers,
 * while keeping initial render 100% SSR/client identical (zero React hydration error #418).
 */
export function useSharedPrayerTimes(zone: string) {
  const normZone = normalizeZone(zone)
  const [snapshot, setSnapshot] = useState<PrayerTimesSnapshot>(() =>
    getSsrSafeInitialSnapshot(normZone)
  )

  useEffect(() => {
    let active = true
    const unsubscribe = subscribeSharedPrayerTimes(normZone, (next) => {
      if (active) setSnapshot(next)
    })

    // Sync any fresh in-memory or MYT date-guarded localStorage cache after hydration,
    // or trigger the single deduplicated `/api/jakim/solat` request.
    void fetchSharedPrayerTimes(normZone).then((res) => {
      if (active) setSnapshot(res)
    })

    // Register this zone with the shared midnight-MYT rollover watcher (TUGAS-11).
    midnightWatchZones.add(normZone)
    startMidnightWatch()

    return () => {
      active = false
      unsubscribe()
      midnightWatchZones.delete(normZone)
      stopMidnightWatchIfIdle()
    }
  }, [normZone])

  const retry = useCallback(() => {
    void fetchSharedPrayerTimes(normZone, { forceRefresh: true }).then((res) => {
      setSnapshot(res)
    })
  }, [normZone])

  return {
    ...snapshot,
    retry,
  }
}


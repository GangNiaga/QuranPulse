'use client'

import { Capacitor, registerPlugin } from '@capacitor/core'

export const AZAN_PREFS_STORAGE_KEY = 'quranpulse_azan_engine_prefs_v1'
export const AZAN_SCHEDULE_STORAGE_KEY = 'quranpulse_azan_engine_schedule_30d_v1'
export const MALAYSIA_TZ = 'Asia/Kuala_Lumpur'
export const MAX_SCHEDULE_DAYS = 30
/** Trigger automatic download of next month's JAKIM e-Solat cache before day 25 */
export const AUTO_REFRESH_DAY_THRESHOLD = 24

export interface AzanDailySchedule {
  /** YYYY-MM-DD in Asia/Kuala_Lumpur */
  date: string
  fajr: string
  dhuhr: string
  asr: string
  maghrib: string
  isha: string
}

export interface AzanNativePreferences {
  enabled: boolean
  shortAzan: boolean
  respectSilentDnd: boolean
  zone: string
  lastRefreshYearMonth: string
  cachedMonths: string[]
  scheduledCount: number
  dhikrEnabled: boolean
  dhikrTime: string
  dhikrFrequency: string
}

export interface DhikrSettings {
  dhikrEnabled: boolean
  dhikrTime: string
  dhikrFrequency: string
}

export type DeviceRingerMode = 'normal' | 'vibrate' | 'silent' | 'unknown'

export interface AzanHealthStatus {
  isNative: boolean
  exactAlarmAllowed: boolean
  batteryOptimizationIgnored: boolean
  notificationAllowed: boolean
  nextScheduledAzan: string
  nextScheduledPrayer: string
  nextScheduledEpochMs: number
  scheduledCount: number
  shortAzan: boolean
  respectSilentDnd: boolean
  audioFocusProtected: boolean
  ringerMode: DeviceRingerMode
  dndActive: boolean
  widgetInstalledCount: number
  enabled: boolean
  zone: string
  lastRefreshYearMonth: string
  needsRefresh: boolean
}

export interface ScheduleMonthlyAzanPayload {
  zone: string
  enabled?: boolean
  shortAzan?: boolean
  respectSilentDnd?: boolean
  schedule: AzanDailySchedule[]
}

export interface ScheduleMonthlyAzanResult extends AzanHealthStatus {
  ok: boolean
  error?: string
}

export interface NextAzanInfo {
  prayer: string
  time: string
  date: string
  epochMs: number
  label: string
}

interface AzanNativePluginInterface {
  scheduleMonthlyAzan(options: ScheduleMonthlyAzanPayload): Promise<AzanHealthStatus>
  getAzanHealth(): Promise<AzanHealthStatus>
  requestExactAlarmPermission(): Promise<{ opened: boolean; exactAlarmAllowed: boolean }>
  requestBatteryOptimizationExemption(): Promise<{ opened: boolean; batteryOptimizationIgnored: boolean }>
  testAzan(options: { shortAzan?: boolean; prayerName?: string }): Promise<{ started: boolean; shortAzan: boolean }>
  stopAzan(): Promise<{ stopped: boolean }>
  refreshWidget(): Promise<{ updated: boolean; widgetCount: number }>
  setPreferences(
    options: Partial<Pick<AzanNativePreferences, 'enabled' | 'shortAzan' | 'respectSilentDnd' | 'zone'>>
  ): Promise<AzanNativePreferences>
  getPreferences(): Promise<AzanNativePreferences>
  setDhikrPreferences(options: {
    enabled?: boolean
    time?: string
    frequency?: string
  }): Promise<{ dhikrEnabled: boolean; dhikrTime: string; dhikrFrequency: string }>
  getDhikrPreferences(): Promise<{
    dhikrEnabled: boolean
    dhikrTime: string
    dhikrFrequency: string
  }>
}

const AzanNativePlugin = registerPlugin<AzanNativePluginInterface>('AzanNative')

const PRAYER_SLOTS: Array<{ key: keyof Omit<AzanDailySchedule, 'date'>; label: string }> = [
  { key: 'fajr', label: 'Subuh' },
  { key: 'dhuhr', label: 'Zohor' },
  { key: 'asr', label: 'Asar' },
  { key: 'maghrib', label: 'Maghrib' },
  { key: 'isha', label: 'Isyak' },
]

const DEFAULT_PREFS: AzanNativePreferences = {
  enabled: true,
  shortAzan: false,
  respectSilentDnd: true,
  zone: 'WLY01',
  lastRefreshYearMonth: '',
  cachedMonths: [],
  scheduledCount: 0,
  dhikrEnabled: false,
  dhikrTime: '',
  dhikrFrequency: 'daily',
}

let activeWebAudioCtx: AudioContext | null = null
let activeWebAudioTimer: ReturnType<typeof setTimeout> | null = null

export function isNativeAndroidPlatform(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
  } catch {
    return false
  }
}

export function getMalaysiaDateParts(date: Date = new Date()): {
  year: number
  month: number
  day: number
  dateStr: string
  yearMonth: string
} {
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone: MALAYSIA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)

  const [yStr, mStr, dStr] = formatted.split('-')
  const year = Number(yStr)
  const month = Number(mStr)
  const day = Number(dStr)

  return {
    year,
    month,
    day,
    dateStr: `${yStr}-${mStr}-${dStr}`,
    yearMonth: `${yStr}-${mStr}`,
  }
}

export function getNextYearMonth(year: number, month: number): {
  year: number
  month: number
  yearMonth: string
} {
  const nextMonth = month === 12 ? 1 : month + 1
  const nextYear = month === 12 ? year + 1 : year
  return {
    year: nextYear,
    month: nextMonth,
    yearMonth: `${String(nextYear).padStart(4, '0')}-${String(nextMonth).padStart(2, '0')}`,
  }
}

/**
 * Returns true if current month is missing from cache OR if Malaysia day-of-month >= 24
 * (before day 25) and next month's JAKIM e-Solat schedule is not cached yet.
 */
export function shouldAutoRefreshNextMonth(
  now: Date = new Date(),
  cachedMonths: string[] = []
): boolean {
  const { year, month, day, yearMonth } = getMalaysiaDateParts(now)
  const normalized = new Set(cachedMonths.map((m) => m.trim()))
  if (!normalized.has(yearMonth)) {
    return true
  }
  if (day >= AUTO_REFRESH_DAY_THRESHOLD) {
    const next = getNextYearMonth(year, month)
    return !normalized.has(next.yearMonth)
  }
  return false
}

/**
 * Converts a YYYY-MM-DD + HH:mm in Asia/Kuala_Lumpur (UTC+8) to UTC epoch ms.
 */
export function parseMalaysiaDateTimeToEpochMs(dateStr: string, hhmm: string): number | null {
  const dParts = dateStr.trim().split('-')
  const tParts = hhmm.trim().split(':')
  if (dParts.length !== 3 || tParts.length < 2) return null

  const year = Number(dParts[0])
  const month = Number(dParts[1])
  const day = Number(dParts[2])
  const hour = Number(tParts[0])
  const minute = Number(tParts[1])

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    !Number.isInteger(hour) ||
    !Number.isInteger(minute) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null
  }

  // Malaysia is fixed UTC+08:00 (no DST)
  return Date.UTC(year, month - 1, day, hour - 8, minute, 0, 0)
}

/**
 * Normalizes and caps a schedule list to the next 30 days starting from today (MYT).
 */
export function build30DayScheduleFromMonthlyPrayers(
  days: AzanDailySchedule[],
  now: Date = new Date()
): AzanDailySchedule[] {
  const { dateStr: todayStr } = getMalaysiaDateParts(now)
  const dedup = new Map<string, AzanDailySchedule>()

  for (const item of days) {
    if (!item || !item.date) continue
    const cleanDate = item.date.trim()
    if (cleanDate < todayStr) continue
    dedup.set(cleanDate, {
      date: cleanDate,
      fajr: (item.fajr || '').slice(0, 5),
      dhuhr: (item.dhuhr || '').slice(0, 5),
      asr: (item.asr || '').slice(0, 5),
      maghrib: (item.maghrib || '').slice(0, 5),
      isha: (item.isha || '').slice(0, 5),
    })
  }

  return Array.from(dedup.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, MAX_SCHEDULE_DAYS)
}

export function computeNextScheduledAzan(
  schedule: AzanDailySchedule[],
  now: Date = new Date()
): NextAzanInfo | null {
  const nowMs = now.getTime()
  let best: NextAzanInfo | null = null

  for (const day of schedule) {
    for (const slot of PRAYER_SLOTS) {
      const time = day[slot.key]
      if (!time) continue
      const epochMs = parseMalaysiaDateTimeToEpochMs(day.date, time)
      if (epochMs === null || epochMs <= nowMs) continue

      if (!best || epochMs < best.epochMs) {
        best = {
          prayer: slot.label,
          time,
          date: day.date,
          epochMs,
          label: `${slot.label} • ${time} (${day.date})`,
        }
      }
    }
  }

  return best
}

export function countUpcomingAzanSlots(
  schedule: AzanDailySchedule[],
  now: Date = new Date()
): number {
  const nowMs = now.getTime()
  let count = 0
  for (const day of schedule) {
    for (const slot of PRAYER_SLOTS) {
      const time = day[slot.key]
      if (!time) continue
      const epochMs = parseMalaysiaDateTimeToEpochMs(day.date, time)
      if (epochMs !== null && epochMs > nowMs) {
        count++
      }
    }
  }
  return count
}

export function loadPersistedAzanPreferences(): AzanNativePreferences {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_PREFS }
  }
  try {
    const raw = window.localStorage.getItem(AZAN_PREFS_STORAGE_KEY)
    if (!raw) return { ...DEFAULT_PREFS }
    const parsed = JSON.parse(raw) as Partial<AzanNativePreferences>
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_PREFS.enabled,
      shortAzan: typeof parsed.shortAzan === 'boolean' ? parsed.shortAzan : DEFAULT_PREFS.shortAzan,
      respectSilentDnd:
        typeof parsed.respectSilentDnd === 'boolean'
          ? parsed.respectSilentDnd
          : DEFAULT_PREFS.respectSilentDnd,
      zone: typeof parsed.zone === 'string' && parsed.zone.trim() ? parsed.zone.trim().toUpperCase() : DEFAULT_PREFS.zone,
      lastRefreshYearMonth: typeof parsed.lastRefreshYearMonth === 'string' ? parsed.lastRefreshYearMonth : '',
      cachedMonths: Array.isArray(parsed.cachedMonths)
        ? parsed.cachedMonths.filter((m): m is string => typeof m === 'string')
        : [],
      scheduledCount: typeof parsed.scheduledCount === 'number' && Number.isFinite(parsed.scheduledCount)
        ? parsed.scheduledCount
        : 0,
      dhikrEnabled: typeof parsed.dhikrEnabled === 'boolean' ? parsed.dhikrEnabled : DEFAULT_PREFS.dhikrEnabled,
      dhikrTime: typeof parsed.dhikrTime === 'string' ? parsed.dhikrTime : DEFAULT_PREFS.dhikrTime,
      dhikrFrequency:
        typeof parsed.dhikrFrequency === 'string' ? parsed.dhikrFrequency : DEFAULT_PREFS.dhikrFrequency,
    }
  } catch {
    return { ...DEFAULT_PREFS }
  }
}

export function savePersistedAzanPreferences(
  patch: Partial<AzanNativePreferences>
): AzanNativePreferences {
  const current = loadPersistedAzanPreferences()
  const merged: AzanNativePreferences = {
    ...current,
    ...patch,
    zone: (patch.zone ?? current.zone).trim().toUpperCase() || DEFAULT_PREFS.zone,
    cachedMonths: patch.cachedMonths ?? current.cachedMonths,
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(AZAN_PREFS_STORAGE_KEY, JSON.stringify(merged))
    } catch {
      // Storage quota or private mode
    }
  }
  return merged
}

export function loadPersistedAzanSchedule(): AzanDailySchedule[] {
  if (typeof window === 'undefined' || !window.localStorage) return []
  try {
    const raw = window.localStorage.getItem(AZAN_SCHEDULE_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as AzanDailySchedule[]) : []
  } catch {
    return []
  }
}

export function savePersistedAzanSchedule(schedule: AzanDailySchedule[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    window.localStorage.setItem(AZAN_SCHEDULE_STORAGE_KEY, JSON.stringify(schedule))
  } catch {
    // Ignore storage errors
  }
}

function getWebNotificationAllowed(): boolean {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return false
  }
  return Notification.permission === 'granted'
}

function playWebTestAzan(shortAzan: boolean): boolean {
  if (typeof window === 'undefined') return false
  stopWebTestAzan()

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return false

  try {
    const ctx = new AudioCtx()
    activeWebAudioCtx = ctx
    const notes = shortAzan
      ? [
          { freq: 369.99, start: 0.0, dur: 0.65 },
          { freq: 392.0, start: 0.55, dur: 0.55 },
          { freq: 293.66, start: 1.0, dur: 0.85 },
        ]
      : [
          { freq: 293.66, start: 0.0, dur: 0.9 },
          { freq: 311.13, start: 0.85, dur: 0.6 },
          { freq: 369.99, start: 1.4, dur: 1.1 },
          { freq: 392.0, start: 2.4, dur: 0.9 },
          { freq: 369.99, start: 3.2, dur: 0.8 },
          { freq: 293.66, start: 3.9, dur: 1.0 },
        ]

    const now = ctx.currentTime
    for (const n of notes) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(n.freq, now + n.start)
      gain.gain.setValueAtTime(0.0001, now + n.start)
      gain.gain.exponentialRampToValueAtTime(0.16, now + n.start + 0.05)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + n.start)
      osc.stop(now + n.start + n.dur + 0.05)
    }

    const totalMs = (shortAzan ? 2.1 : 5.2) * 1000
    activeWebAudioTimer = setTimeout(() => {
      stopWebTestAzan()
    }, totalMs)

    return true
  } catch {
    return false
  }
}

function stopWebTestAzan(): void {
  if (activeWebAudioTimer) {
    clearTimeout(activeWebAudioTimer)
    activeWebAudioTimer = null
  }
  if (activeWebAudioCtx) {
    activeWebAudioCtx.close().catch(() => {})
    activeWebAudioCtx = null
  }
}

export async function getAzanHealth(): Promise<AzanHealthStatus> {
  if (isNativeAndroidPlatform()) {
    try {
      const health = await AzanNativePlugin.getAzanHealth()
      savePersistedAzanPreferences({
        enabled: health.enabled,
        shortAzan: health.shortAzan,
        respectSilentDnd: health.respectSilentDnd ?? true,
        zone: health.zone,
        lastRefreshYearMonth: health.lastRefreshYearMonth,
        scheduledCount: health.scheduledCount,
      })
      return {
        ...health,
        respectSilentDnd: health.respectSilentDnd ?? true,
        audioFocusProtected: health.audioFocusProtected ?? true,
        ringerMode: health.ringerMode ?? 'unknown',
        dndActive: Boolean(health.dndActive),
        widgetInstalledCount: typeof health.widgetInstalledCount === 'number' ? health.widgetInstalledCount : 0,
      }
    } catch {
      // Fall through to local persisted state if plugin unavailable
    }
  }

  const prefs = loadPersistedAzanPreferences()
  const schedule = loadPersistedAzanSchedule()
  const next = prefs.enabled ? computeNextScheduledAzan(schedule) : null
  const upcomingCount = prefs.enabled ? countUpcomingAzanSlots(schedule) : 0

  return {
    isNative: false,
    exactAlarmAllowed: false,
    batteryOptimizationIgnored: false,
    notificationAllowed: getWebNotificationAllowed(),
    nextScheduledAzan: next?.label ?? '',
    nextScheduledPrayer: next?.prayer ?? '',
    nextScheduledEpochMs: next?.epochMs ?? 0,
    scheduledCount: upcomingCount,
    shortAzan: prefs.shortAzan,
    respectSilentDnd: prefs.respectSilentDnd,
    audioFocusProtected: false,
    ringerMode: 'unknown',
    dndActive: false,
    widgetInstalledCount: 0,
    enabled: prefs.enabled,
    zone: prefs.zone,
    lastRefreshYearMonth: prefs.lastRefreshYearMonth,
    needsRefresh: shouldAutoRefreshNextMonth(new Date(), prefs.cachedMonths),
  }
}

export async function scheduleMonthlyAzan(
  payload: ScheduleMonthlyAzanPayload
): Promise<ScheduleMonthlyAzanResult> {
  const normalized30d = build30DayScheduleFromMonthlyPrayers(payload.schedule)
  const months = Array.from(new Set(normalized30d.map((d) => d.date.slice(0, 7))))
  const { yearMonth } = getMalaysiaDateParts()
  const upcomingCount = payload.enabled === false ? 0 : countUpcomingAzanSlots(normalized30d)

  savePersistedAzanSchedule(normalized30d)
  savePersistedAzanPreferences({
    zone: payload.zone,
    enabled: payload.enabled,
    shortAzan: payload.shortAzan,
    respectSilentDnd: payload.respectSilentDnd,
    lastRefreshYearMonth: yearMonth,
    cachedMonths: months,
    scheduledCount: upcomingCount,
  })

  if (isNativeAndroidPlatform()) {
    try {
      const nativeRes = await AzanNativePlugin.scheduleMonthlyAzan({
        zone: payload.zone,
        enabled: payload.enabled,
        shortAzan: payload.shortAzan,
        respectSilentDnd: payload.respectSilentDnd,
        schedule: normalized30d,
      })
      return { ...nativeRes, ok: true }
    } catch (err) {
      const fallback = await getAzanHealth()
      return {
        ...fallback,
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal menjadualkan azan natif Android',
      }
    }
  }

  const health = await getAzanHealth()
  return { ...health, ok: true }
}

export async function requestExactAlarmPermission(): Promise<{
  opened: boolean
  exactAlarmAllowed: boolean
}> {
  if (isNativeAndroidPlatform()) {
    return AzanNativePlugin.requestExactAlarmPermission()
  }
  return { opened: false, exactAlarmAllowed: false }
}

export async function requestBatteryOptimizationExemption(): Promise<{
  opened: boolean
  batteryOptimizationIgnored: boolean
}> {
  if (isNativeAndroidPlatform()) {
    return AzanNativePlugin.requestBatteryOptimizationExemption()
  }
  return { opened: false, batteryOptimizationIgnored: false }
}

export async function testAzan(options?: {
  shortAzan?: boolean
  prayerName?: string
}): Promise<{ started: boolean; shortAzan: boolean }> {
  const prefs = loadPersistedAzanPreferences()
  const shortAzan = options?.shortAzan ?? prefs.shortAzan

  if (isNativeAndroidPlatform()) {
    return AzanNativePlugin.testAzan({
      shortAzan,
      prayerName: options?.prayerName ?? 'Ujian',
    })
  }

  const started = playWebTestAzan(shortAzan)
  return { started, shortAzan }
}

export async function stopAzan(): Promise<{ stopped: boolean }> {
  if (isNativeAndroidPlatform()) {
    return AzanNativePlugin.stopAzan()
  }
  stopWebTestAzan()
  return { stopped: true }
}

export async function refreshAzanWidget(): Promise<{ updated: boolean; widgetCount: number }> {
  if (isNativeAndroidPlatform()) {
    try {
      return await AzanNativePlugin.refreshWidget()
    } catch {
      return { updated: false, widgetCount: 0 }
    }
  }
  return { updated: false, widgetCount: 0 }
}

export async function setAzanNativePreferences(
  prefs: Partial<Pick<AzanNativePreferences, 'enabled' | 'shortAzan' | 'respectSilentDnd' | 'zone'>>
): Promise<AzanNativePreferences> {
  const saved = savePersistedAzanPreferences(prefs)
  if (isNativeAndroidPlatform()) {
    try {
      const nativePrefs = await AzanNativePlugin.setPreferences(prefs)
      return savePersistedAzanPreferences(nativePrefs)
    } catch {
      return saved
    }
  }
  return saved
}

export async function getAzanNativePreferences(): Promise<AzanNativePreferences> {
  if (isNativeAndroidPlatform()) {
    try {
      const nativePrefs = await AzanNativePlugin.getPreferences()
      return savePersistedAzanPreferences(nativePrefs)
    } catch {
      return loadPersistedAzanPreferences()
    }
  }
  return loadPersistedAzanPreferences()
}

export async function setDhikrNativePreferences(
  opts: Partial<Pick<DhikrSettings, 'dhikrEnabled' | 'dhikrTime' | 'dhikrFrequency'>>
): Promise<DhikrSettings> {
  const saved = savePersistedAzanPreferences(opts as Partial<AzanNativePreferences>)
  if (isNativeAndroidPlatform()) {
    try {
      const nativePrefs = await AzanNativePlugin.setDhikrPreferences({
        enabled: opts.dhikrEnabled,
        time: opts.dhikrTime,
        frequency: opts.dhikrFrequency,
      })
      return savePersistedAzanPreferences(nativePrefs as Partial<AzanNativePreferences>)
    } catch {
      return saved
    }
  }
  return saved
}

export async function getDhikrNativePreferences(): Promise<DhikrSettings> {
  if (isNativeAndroidPlatform()) {
    try {
      const nativePrefs = await AzanNativePlugin.getDhikrPreferences()
      return savePersistedAzanPreferences(nativePrefs as Partial<AzanNativePreferences>)
    } catch {
      return loadPersistedAzanPreferences()
    }
  }
  return loadPersistedAzanPreferences()
}

function epochOrStringToMalaysiaHHMM(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const ms = value > 1e12 ? value : value * 1000
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: MALAYSIA_TZ,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ms))
    return parts.slice(0, 5)
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (/^\d{1,2}:\d{2}/.test(trimmed)) {
      const [h, m] = trimmed.split(':')
      return `${h.padStart(2, '0')}:${m.slice(0, 2)}`
    }
  }
  return ''
}

interface WaktuSolatMonthlyItem {
  day?: number
  fajr?: number | string
  dhuhr?: number | string
  asr?: number | string
  maghrib?: number | string
  isha?: number | string
}

async function fetchMonthlyFromWaktuSolat(
  zone: string,
  year: number,
  month: number,
  fetchImpl: typeof fetch
): Promise<AzanDailySchedule[]> {
  const url = `https://api.waktusolat.app/v2/solat/${encodeURIComponent(zone)}?year=${year}&month=${month}`
  const res = await fetchImpl(url, {
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) return []

  const json = (await res.json()) as { prayers?: WaktuSolatMonthlyItem[] }
  if (!Array.isArray(json.prayers)) return []

  const results: AzanDailySchedule[] = []
  for (let i = 0; i < json.prayers.length; i++) {
    const p = json.prayers[i]
    const dayNum = typeof p.day === 'number' ? p.day : i + 1
    const date = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
    results.push({
      date,
      fajr: epochOrStringToMalaysiaHHMM(p.fajr),
      dhuhr: epochOrStringToMalaysiaHHMM(p.dhuhr),
      asr: epochOrStringToMalaysiaHHMM(p.asr),
      maghrib: epochOrStringToMalaysiaHHMM(p.maghrib),
      isha: epochOrStringToMalaysiaHHMM(p.isha),
    })
  }
  return results
}

/**
 * Downloads current + next month JAKIM e-Solat prayer times (30-day rolling cache)
 * and schedules all native alarms. Automatically includes next month ahead of day 25.
 */
export async function syncMonthlyAzanFromJakim(
  zone: string,
  fetchImpl: typeof fetch = fetch,
  now: Date = new Date()
): Promise<ScheduleMonthlyAzanResult> {
  const cleanZone = (zone || 'WLY01').trim().toUpperCase()
  const { year, month } = getMalaysiaDateParts(now)
  const next = getNextYearMonth(year, month)

  try {
    const [curMonthDays, nextMonthDays] = await Promise.all([
      fetchMonthlyFromWaktuSolat(cleanZone, year, month, fetchImpl),
      fetchMonthlyFromWaktuSolat(cleanZone, next.year, next.month, fetchImpl),
    ])

    const combined = build30DayScheduleFromMonthlyPrayers(
      [...curMonthDays, ...nextMonthDays],
      now
    )

    if (combined.length === 0) {
      const health = await getAzanHealth()
      return {
        ...health,
        ok: false,
        error: 'Gagal memuat waktu solat rasmi — sila semak sambungan',
      }
    }

    const prefs = loadPersistedAzanPreferences()
    return scheduleMonthlyAzan({
      zone: cleanZone,
      enabled: prefs.enabled,
      shortAzan: prefs.shortAzan,
      respectSilentDnd: prefs.respectSilentDnd,
      schedule: combined,
    })
  } catch {
    const health = await getAzanHealth()
    return {
      ...health,
      ok: false,
      error: 'Gagal memuat waktu solat rasmi — sila semak sambungan',
    }
  }
}

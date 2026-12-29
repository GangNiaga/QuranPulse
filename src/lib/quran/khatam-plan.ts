import { SURAH_LIST } from './data'

export const MYT_TIMEZONE = 'Asia/Kuala_Lumpur'
export const TOTAL_QURAN_AYAHS = 6236

export type KhatamPlanPresetId =
  | 'khatam-30'
  | 'khatam-120'
  | 'khatam-365'
  | 'juz-30'
  | 'last-20'

export interface KhatamPlanPreset {
  id: KhatamPlanPresetId
  titleMs: string
  subtitleMs: string
  defaultDays: number
  surahIds: number[]
  totalAyahs: number
}

export interface KhatamPlanConfig {
  presetId: KhatamPlanPresetId
  titleMs: string
  startDateKey: string // YYYY-MM-DD in Asia/Kuala_Lumpur
  targetDays: number
  surahIds: number[]
  totalAyahs: number
}

export type DailyReadingLog = Record<string, number>

export interface KhatamAutoAdjustSummary {
  totalAyahs: number
  totalRead: number
  remainingAyahs: number
  percentComplete: number
  elapsedDays: number
  daysLeftIncludingToday: number
  daysLeftAfterToday: number
  baselineDailyTarget: number
  todayTargetAyahs: number
  readToday: number
  todayDelta: number
  tomorrowTargetAyahs: number
  status: 'completed' | 'ahead' | 'on-track' | 'behind'
  isCompleted: boolean
}

export interface ReadingStreakSummary {
  currentStreak: number
  longestStreak: number
  streakActiveToday: boolean
  todayAyahs: number
  minAyahPerDay: 1
}

function sumSurahAyahs(surahIds: number[]): number {
  const idSet = new Set(surahIds)
  return SURAH_LIST.reduce((acc, s) => (idSet.has(s.id) ? acc + s.versesCount : acc), 0)
}

const ALL_SURAH_IDS = SURAH_LIST.map((s) => s.id)
const JUZ_30_SURAH_IDS = SURAH_LIST.filter((s) => s.id >= 78 && s.id <= 114).map((s) => s.id)
const LAST_20_SURAH_IDS = SURAH_LIST.filter((s) => s.id >= 95 && s.id <= 114).map((s) => s.id)

export const KHATAM_PLAN_PRESETS: KhatamPlanPreset[] = [
  {
    id: 'khatam-30',
    titleMs: 'Khatam 30 Hari',
    subtitleMs: '1 Juz sehari · 6,236 ayat (114 Surah)',
    defaultDays: 30,
    surahIds: ALL_SURAH_IDS,
    totalAyahs: sumSurahAyahs(ALL_SURAH_IDS),
  },
  {
    id: 'khatam-120',
    titleMs: 'Khatam 120 Hari',
    subtitleMs: '4 bulan santai · ~52 ayat sehari',
    defaultDays: 120,
    surahIds: ALL_SURAH_IDS,
    totalAyahs: sumSurahAyahs(ALL_SURAH_IDS),
  },
  {
    id: 'khatam-365',
    titleMs: 'Khatam 365 Hari',
    subtitleMs: 'Setahun istiqamah · ~18 ayat sehari',
    defaultDays: 365,
    surahIds: ALL_SURAH_IDS,
    totalAyahs: sumSurahAyahs(ALL_SURAH_IDS),
  },
  {
    id: 'juz-30',
    titleMs: 'Pelan Juz 30 (Juz Amma)',
    subtitleMs: 'Surah An-Naba hingga An-Nas (37 Surah)',
    defaultDays: 30,
    surahIds: JUZ_30_SURAH_IDS,
    totalAyahs: sumSurahAyahs(JUZ_30_SURAH_IDS),
  },
  {
    id: 'last-20',
    titleMs: '20 Surah Terakhir',
    subtitleMs: 'Surah At-Tin hingga An-Nas (20 Surah)',
    defaultDays: 14,
    surahIds: LAST_20_SURAH_IDS,
    totalAyahs: sumSurahAyahs(LAST_20_SURAH_IDS),
  },
]

export function getKhatamPreset(presetId: KhatamPlanPresetId): KhatamPlanPreset {
  return KHATAM_PLAN_PRESETS.find((p) => p.id === presetId) ?? KHATAM_PLAN_PRESETS[0]
}

/**
 * Formats a Date into YYYY-MM-DD in Asia/Kuala_Lumpur (MYT, UTC+8).
 */
export function getMytDateKey(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: MYT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const parts = formatter.formatToParts(date)
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026'
  const month = parts.find((p) => p.type === 'month')?.value ?? '01'
  const day = parts.find((p) => p.type === 'day')?.value ?? '01'
  return `${year}-${month}-${day}`
}

function parseDateKeyToUtcMs(dateKey: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim())
  if (!match) return 0
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const baseMs = parseDateKeyToUtcMs(dateKey)
  const shifted = new Date(baseMs + deltaDays * 86_400_000)
  const y = shifted.getUTCFullYear()
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0')
  const d = String(shifted.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function diffDaysBetweenDateKeys(startKey: string, endKey: string): number {
  const startMs = parseDateKeyToUtcMs(startKey)
  const endMs = parseDateKeyToUtcMs(endKey)
  return Math.round((endMs - startMs) / 86_400_000)
}

export function createKhatamPlan(
  presetId: KhatamPlanPresetId,
  startDateKey: string = getMytDateKey(),
  customDays?: number
): KhatamPlanConfig {
  const preset = getKhatamPreset(presetId)
  const targetDays =
    typeof customDays === 'number' && Number.isFinite(customDays) && customDays >= 1
      ? Math.min(730, Math.round(customDays))
      : preset.defaultDays

  return {
    presetId: preset.id,
    titleMs: preset.titleMs,
    startDateKey,
    targetDays,
    surahIds: [...preset.surahIds],
    totalAyahs: preset.totalAyahs,
  }
}

/**
 * Auto-adjusts daily reading target for today & tomorrow based on actual ayahs
 * logged since `plan.startDateKey` in MYT.
 * - Over-reading today reduces tomorrow's remaining daily target.
 * - Under-reading today increases tomorrow's remaining daily target.
 */
export function computeKhatamAutoAdjust(
  plan: KhatamPlanConfig,
  dailyLogs: DailyReadingLog,
  todayDateKey: string = getMytDateKey()
): KhatamAutoAdjustSummary {
  const safeTotal = Math.max(1, plan.totalAyahs)
  const safeDays = Math.max(1, plan.targetDays)

  let totalRead = 0
  let readToday = 0

  for (const [dateKey, rawCount] of Object.entries(dailyLogs)) {
    const count = Math.max(0, Math.floor(Number(rawCount) || 0))
    if (count === 0) continue
    if (dateKey >= plan.startDateKey && dateKey <= todayDateKey) {
      totalRead += count
    }
    if (dateKey === todayDateKey) {
      readToday = count
    }
  }

  const clampedTotalRead = Math.min(safeTotal, totalRead)
  const remainingAyahs = Math.max(0, safeTotal - clampedTotalRead)
  const isCompleted = remainingAyahs === 0
  const percentComplete = Math.min(100, Math.round((clampedTotalRead / safeTotal) * 100))

  const elapsedDays = Math.max(0, diffDaysBetweenDateKeys(plan.startDateKey, todayDateKey))
  const daysLeftIncludingToday = Math.max(1, safeDays - elapsedDays)
  const daysLeftAfterToday = Math.max(1, safeDays - elapsedDays - 1)

  const baselineDailyTarget = Math.ceil(safeTotal / safeDays)
  const readBeforeToday = Math.min(safeTotal, Math.max(0, totalRead - readToday))
  const remainingBeforeToday = Math.max(0, safeTotal - readBeforeToday)

  const todayTargetAyahs =
    remainingBeforeToday === 0 ? 0 : Math.ceil(remainingBeforeToday / daysLeftIncludingToday)

  const todayDelta = readToday - todayTargetAyahs
  const tomorrowTargetAyahs = isCompleted ? 0 : Math.ceil(remainingAyahs / daysLeftAfterToday)

  let status: KhatamAutoAdjustSummary['status'] = 'on-track'
  if (isCompleted) {
    status = 'completed'
  } else if (todayDelta > 0) {
    status = 'ahead'
  } else if (todayDelta < 0 && readToday < todayTargetAyahs) {
    status = 'behind'
  }

  return {
    totalAyahs: safeTotal,
    totalRead: clampedTotalRead,
    remainingAyahs,
    percentComplete,
    elapsedDays,
    daysLeftIncludingToday,
    daysLeftAfterToday,
    baselineDailyTarget,
    todayTargetAyahs,
    readToday,
    todayDelta,
    tomorrowTargetAyahs,
    status,
    isCompleted,
  }
}

/**
 * Computes reading streak in Asia/Kuala_Lumpur MYT.
 * Rule: Reading at least 1 ayat per day (>= 1) keeps the streak alive.
 */
export function computeReadingStreak(
  dailyLogs: DailyReadingLog,
  todayDateKey: string = getMytDateKey()
): ReadingStreakSummary {
  const activeDates = Object.entries(dailyLogs)
    .filter(([, count]) => Number(count) >= 1)
    .map(([dateKey]) => dateKey)
    .filter((dateKey) => /^\d{4}-\d{2}-\d{2}$/.test(dateKey))
    .sort()

  const activeSet = new Set(activeDates)
  const todayAyahs = Math.max(0, Math.floor(Number(dailyLogs[todayDateKey]) || 0))
  const streakActiveToday = todayAyahs >= 1

  let currentStreak = 0
  let cursor = streakActiveToday ? todayDateKey : addDaysToDateKey(todayDateKey, -1)
  while (activeSet.has(cursor)) {
    currentStreak += 1
    cursor = addDaysToDateKey(cursor, -1)
  }

  let longestStreak = 0
  let run = 0
  let prevDate: string | null = null
  for (const dateKey of activeDates) {
    if (prevDate && diffDaysBetweenDateKeys(prevDate, dateKey) === 1) {
      run += 1
    } else {
      run = 1
    }
    if (run > longestStreak) longestStreak = run
    prevDate = dateKey
  }

  return {
    currentStreak,
    longestStreak,
    streakActiveToday,
    todayAyahs,
    minAyahPerDay: 1,
  }
}

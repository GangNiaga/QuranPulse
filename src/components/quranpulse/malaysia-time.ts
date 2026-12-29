'use client'

import type { PrayerTimes } from '@/lib/jakim-service'

export const MYT_TIMEZONE = 'Asia/Kuala_Lumpur'

export interface MalaysiaDateParts {
  year: number
  month: number
  day: number
  hours: number
  minutes: number
  seconds: number
  /** 0 = Sunday, 5 = Friday */
  dayOfWeek: number
  /** YYYY-MM-DD in Asia/Kuala_Lumpur */
  dateKey: string
  /** Malay formatted Gregorian date in Asia/Kuala_Lumpur */
  gregorianLabel: string
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
}

export function getMalaysiaDateParts(date: Date = new Date()): MalaysiaDateParts {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: MYT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'short',
    hour12: false,
  })

  const parts = formatter.formatToParts(date)
  const getPart = (type: string) => parts.find((p) => p.type === type)?.value ?? '0'

  const year = parseInt(getPart('year'), 10)
  const month = parseInt(getPart('month'), 10)
  const day = parseInt(getPart('day'), 10)
  const rawHour = parseInt(getPart('hour'), 10)
  const hours = rawHour === 24 ? 0 : rawHour
  const minutes = parseInt(getPart('minute'), 10)
  const seconds = parseInt(getPart('second'), 10)
  const weekdayStr = getPart('weekday').slice(0, 3)
  const dayOfWeek = WEEKDAY_MAP[weekdayStr] ?? date.getDay()

  const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`

  const gregorianLabel = new Intl.DateTimeFormat('ms-MY', {
    timeZone: MYT_TIMEZONE,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date)

  return {
    year,
    month,
    day,
    hours,
    minutes,
    seconds,
    dayOfWeek,
    dateKey,
    gregorianLabel,
  }
}

/**
 * Constructs a Date whose local calendar fields (year/month/day/weekday) match
 * Asia/Kuala_Lumpur so helpers like getMalaysiaSeasonalContext evaluate MYT day.
 */
export function getMalaysiaWallDate(date: Date = new Date()): Date {
  const p = getMalaysiaDateParts(date)
  return new Date(p.year, p.month - 1, p.day, p.hours, p.minutes, p.seconds)
}

export function parseTimeToMinutes(hhmm?: string | null): number | null {
  if (!hhmm) return null
  const parts = hhmm.trim().split(':')
  if (parts.length < 2) return null
  const h = Number(parts[0])
  const m = Number(parts[1])
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return null
  return h * 60 + m
}

export function addMinutesToHHMM(hhmm: string, deltaMinutes: number): string | null {
  const total = parseTimeToMinutes(hhmm)
  if (total === null) return null
  const next = (total + deltaMinutes + 24 * 60) % (24 * 60)
  const h = Math.floor(next / 60)
  const m = next % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export type ExtendedPrayerData = PrayerTimes & {
  dhuha?: string
  dhuhaIsEstimate?: boolean
}

export function resolveDhuhaTime(prayers: ExtendedPrayerData | null): {
  time: string | null
  isEstimate: boolean
} {
  if (!prayers) return { time: null, isEstimate: false }
  if (prayers.dhuha && prayers.dhuha.trim()) {
    return {
      time: prayers.dhuha.trim(),
      isEstimate: Boolean(prayers.dhuhaIsEstimate),
    }
  }
  const computed = addMinutesToHHMM(prayers.syuruk, 28)
  return {
    time: computed,
    isEstimate: true,
  }
}

export function getArabicFontClass(
  arabicFontSize: 'small' | 'medium' | 'large' | 'x-large',
  elderlyMode = false
): string {
  if (elderlyMode) {
    if (arabicFontSize === 'x-large') return 'text-4xl leading-[2.4]'
    return 'text-3xl leading-[2.4]'
  }
  switch (arabicFontSize) {
    case 'small':
      return 'text-lg leading-[2.2]'
    case 'medium':
      return 'text-2xl leading-[2.35]'
    case 'large':
      return 'text-3xl leading-[2.4]'
    case 'x-large':
      return 'text-4xl leading-[2.45]'
    default:
      return 'text-2xl leading-[2.35]'
  }
}

export const PRAYER_FETCH_ERROR_MSG =
  'Gagal memuat waktu solat rasmi — sila semak sambungan'

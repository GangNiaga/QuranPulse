import { describe, expect, test } from 'bun:test'
import {
  KHATAM_PLAN_PRESETS,
  createKhatamPlan,
  computeKhatamAutoAdjust,
  computeReadingStreak,
  getMytDateKey,
  addDaysToDateKey,
  diffDaysBetweenDateKeys,
} from '@/lib/quran/khatam-plan'

describe('Khatam Auto-Adjust & Guided Plan (MYT)', () => {
  test('exposes all 5 required guided presets (30, 120, 365 days, Juz 30, 20 Last Surahs)', () => {
    const ids = KHATAM_PLAN_PRESETS.map((p) => p.id)
    expect(ids).toEqual(['khatam-30', 'khatam-120', 'khatam-365', 'juz-30', 'last-20'])

    const plan30 = createKhatamPlan('khatam-30', '2026-12-01')
    expect(plan30.totalAyahs).toBe(6236)
    expect(plan30.targetDays).toBe(30)

    const plan120 = createKhatamPlan('khatam-120', '2026-12-01')
    expect(plan120.totalAyahs).toBe(6236)
    expect(plan120.targetDays).toBe(120)

    const plan365 = createKhatamPlan('khatam-365', '2026-12-01')
    expect(plan365.totalAyahs).toBe(6236)
    expect(plan365.targetDays).toBe(365)

    const juz30 = createKhatamPlan('juz-30', '2026-12-01')
    expect(juz30.surahIds[0]).toBe(78)
    expect(juz30.surahIds[juz30.surahIds.length - 1]).toBe(114)
    expect(juz30.surahIds.length).toBe(37)
    expect(juz30.totalAyahs).toBe(564)

    const last20 = createKhatamPlan('last-20', '2026-12-01')
    expect(last20.surahIds[0]).toBe(95)
    expect(last20.surahIds[last20.surahIds.length - 1]).toBe(114)
    expect(last20.surahIds.length).toBe(20)
  })

  test('computes MYT (Asia/Kuala_Lumpur UTC+8) date key accurately across UTC midnight', () => {
    // 2026-12-28T16:30:00Z == 2026-12-29 00:30 MYT
    const lateUtc = new Date('2026-12-28T16:30:00Z')
    expect(getMytDateKey(lateUtc)).toBe('2026-12-29')

    // 2026-12-28T15:59:00Z == 2026-12-28 23:59 MYT
    const beforeMytMidnight = new Date('2026-12-28T15:59:00Z')
    expect(getMytDateKey(beforeMytMidnight)).toBe('2026-12-28')

    expect(addDaysToDateKey('2026-12-28', 4)).toBe('2027-01-01')
    expect(diffDaysBetweenDateKeys('2026-12-28', '2027-01-01')).toBe(4)
  })

  test('auto-recomputes tomorrow target LOWER when today is over-read', () => {
    // 20 Last Surahs = 152 ayahs over 10 days => baseline 16/day
    const plan = createKhatamPlan('last-20', '2026-12-01', 10)
    const summary = computeKhatamAutoAdjust(
      plan,
      { '2026-12-01': 62 }, // over-read by a lot on day 1
      '2026-12-01'
    )

    expect(summary.todayTargetAyahs).toBe(Math.ceil(plan.totalAyahs / 10))
    expect(summary.readToday).toBe(62)
    expect(summary.todayDelta).toBeGreaterThan(0)
    expect(summary.status).toBe('ahead')
    // Remaining = totalAyahs - 62, divided across 9 remaining days
    expect(summary.tomorrowTargetAyahs).toBe(Math.ceil((plan.totalAyahs - 62) / 9))
    expect(summary.tomorrowTargetAyahs).toBeLessThan(summary.todayTargetAyahs)
  })

  test('auto-recomputes tomorrow target HIGHER when today is under-read', () => {
    const plan = createKhatamPlan('khatam-30', '2026-12-01', 30)
    const summary = computeKhatamAutoAdjust(
      plan,
      { '2026-12-01': 10 }, // far below 208/day baseline
      '2026-12-01'
    )

    expect(summary.todayTargetAyahs).toBe(208)
    expect(summary.todayDelta).toBe(-198)
    expect(summary.status).toBe('behind')
    expect(summary.tomorrowTargetAyahs).toBe(Math.ceil((6236 - 10) / 29))
    expect(summary.tomorrowTargetAyahs).toBeGreaterThan(summary.todayTargetAyahs)
  })

  test('marks completed cleanly when total read meets or exceeds plan totalAyahs', () => {
    const plan = createKhatamPlan('last-20', '2026-12-01', 14)
    const summary = computeKhatamAutoAdjust(
      plan,
      { '2026-12-01': plan.totalAyahs + 10 },
      '2026-12-01'
    )
    expect(summary.isCompleted).toBe(true)
    expect(summary.remainingAyahs).toBe(0)
    expect(summary.tomorrowTargetAyahs).toBe(0)
    expect(summary.percentComplete).toBe(100)
    expect(summary.status).toBe('completed')
  })

  test('1 ayat/day keeps reading streak alive and tracks longest streak accurately', () => {
    const logs = {
      '2026-12-25': 1,
      '2026-12-26': 1,
      '2026-12-27': 1,
      '2026-12-28': 1,
    }
    const streak = computeReadingStreak(logs, '2026-12-28')
    expect(streak.currentStreak).toBe(4)
    expect(streak.longestStreak).toBe(4)
    expect(streak.streakActiveToday).toBe(true)
    expect(streak.minAyahPerDay).toBe(1)

    // Next morning before reading today: streak is still 4 from yesterday until missed
    const nextMorning = computeReadingStreak(logs, '2026-12-29')
    expect(nextMorning.currentStreak).toBe(4)
    expect(nextMorning.streakActiveToday).toBe(false)

    // Skipping 2026-12-29 completely resets current streak on 2026-12-30
    const afterMiss = computeReadingStreak(logs, '2026-12-30')
    expect(afterMiss.currentStreak).toBe(0)
    expect(afterMiss.longestStreak).toBe(4)
  })
})

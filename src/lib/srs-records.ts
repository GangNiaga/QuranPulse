/**
 * Shared SRS records helper — single persisted store (localStorage 'qp-srs-records').
 *
 * Every hafazan view reads SM-2 SRS records through this helper so there is
 * exactly ONE source of truth for the spaced-repetition store. The review panel
 * (SrsReviewPanel.tsx) remains the single writer; views are read-only consumers.
 */

export const SRS_STORAGE_KEY = 'qp-srs-records'

export interface SrsRecord {
  surahId: number
  verseNumber: number
  repetition: number
  interval: number
  easinessFactor: number
  nextReviewDate: string // ISO string
  lastReviewed: string | null
}

/** Read all SRS records from localStorage. Safe during SSR (returns []). */
export function loadSrsRecords(): SrsRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(SRS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/** Persist SRS records to localStorage. Ignores quota errors. */
export function saveSrsRecords(items: SrsRecord[]) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SRS_STORAGE_KEY, JSON.stringify(items))
  } catch {
    // ignore storage quota errors
  }
}

/** Whether a record is due for review now (nextReviewDate <= now). */
export function isDue(record: SrsRecord, nowMs = Date.now()): boolean {
  return new Date(record.nextReviewDate).getTime() <= nowMs
}

/** Count of records due for review right now. */
export function getDueCount(records: SrsRecord[], nowMs = Date.now()): number {
  return records.filter((r) => isDue(r, nowMs)).length
}

/** Whether an ISO timestamp falls on today's date (local time). */
export function isToday(ts: string | null): boolean {
  if (!ts) return false
  const d = new Date(ts)
  const now = new Date()
  return (
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear()
  )
}

/** Count of records reviewed at least once today. */
export function getReviewedTodayCount(records: SrsRecord[]): number {
  return records.filter((r) => isToday(r.lastReviewed)).length
}

/**
 * Current review streak: consecutive days (ending today) with at least one review.
 * Framed gently — a gap just means "setengok semula bila boleh", never a failure.
 */
export function getCurrentStreak(records: SrsRecord[]): number {
  const reviewedDays = new Set<string>()
  for (const r of records) {
    if (!r.lastReviewed) continue
    const d = new Date(r.lastReviewed)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    reviewedDays.add(key)
  }

  let streak = 0
  const d = new Date()
  while (
    reviewedDays.has(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    )
  ) {
    streak += 1
    d.setDate(d.getDate() - 1)
  }
  return streak
}

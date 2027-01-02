'use client'

import { create } from 'zustand'
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware'
import {
  ALL_IQRA_BOOK_PAGES,
  IQRA_BOOK_PAGE_MAP,
  PAGES_PER_BOOK,
  TOTAL_IQRA_BOOKS,
  computeBookProgressStats,
  createSanitizedProgressRecord,
  toggleStuckCellId,
  type IqraCell,
  type IqraPaperTheme,
  type IqraProgressRecord,
  type IqraProgressStatus,
} from '@/lib/iqra-book-data'

export const IQRA_PROGRESS_STORAGE_KEY = 'quranpulse_iqra_progress_v1'
export const DEFAULT_IQRA_PROFILE_ID = 'utama'

export interface IqraProfileProgress {
  completedPages: string[]
  stuckCells: string[]
  ebtaPassed: number[]
  currentBook: number
  currentPage: number
  records: IqraProgressRecord[]
}

export interface IqraStuckQueueEntry {
  cellId: string
  book: number
  page: number
  pageTitleMs: string
  cell: IqraCell
}

export interface IqraBookUnlockStatus {
  bookId: number
  unlocked: boolean
  ebtaReady: boolean
  ebtaPassed: boolean
  completedCount: number
  totalPages: number
  percent: number
  reasonMs: string
}

export interface IqraProgressSnapshot {
  activeProfileId: string
  paperTheme: IqraPaperTheme
  profiles: Record<string, IqraProfileProgress>
}

export interface IqraProgressStore extends IqraProgressSnapshot {
  setActiveProfileId: (profileId: string) => void
  setPaperTheme: (theme: IqraPaperTheme) => void
  setProfilePosition: (profileId: string, book: number, page: number) => void
  togglePageComplete: (profileId: string, book: number, page: number) => boolean
  markPageComplete: (profileId: string, book: number, page: number) => void
  toggleStuckCell: (profileId: string, cellId: string) => void
  clearStuckForPage: (profileId: string, book: number, page: number) => void
  clearAllStuckCells: (profileId: string) => void
  markEbtaPassed: (profileId: string, book: number, profileName?: string) => void
  addProgressRecord: (input: {
    profileId: string
    profileName: string
    book: number
    page: number
    status: IqraProgressStatus
    stuckCount?: number
    note?: string
    date?: string
  }) => IqraProgressRecord
  deleteProgressRecord: (profileId: string, recordId: string) => void
  resetProfileProgress: (profileId: string) => void
}

export function sanitizeProfileId(profileId: string | null | undefined): string {
  const cleaned = (profileId ?? '').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 64)
  return cleaned || DEFAULT_IQRA_PROFILE_ID
}

export function clampIqraBookNum(book: number): number {
  if (!Number.isFinite(book)) return 1
  return Math.max(1, Math.min(TOTAL_IQRA_BOOKS, Math.round(book)))
}

export function clampIqraPageNum(page: number): number {
  if (!Number.isFinite(page)) return 1
  return Math.max(1, Math.min(PAGES_PER_BOOK, Math.round(page)))
}

export function createEmptyProfileProgress(): IqraProfileProgress {
  return {
    completedPages: [],
    stuckCells: [],
    ebtaPassed: [],
    currentBook: 1,
    currentPage: 1,
    records: [],
  }
}

export function getProfileProgress(
  snapshot: Pick<IqraProgressSnapshot, 'profiles'>,
  profileId: string
): IqraProfileProgress {
  const key = sanitizeProfileId(profileId)
  return snapshot.profiles[key] ?? createEmptyProfileProgress()
}

export function parseIqraCellId(cellId: string): { book: number; page: number } | null {
  const match = /^([1-6])-(\d{1,2})-r\d+-?c\d+$/.exec(cellId)
  if (!match) return null
  const book = Number(match[1])
  const page = Number(match[2])
  if (page < 1 || page > PAGES_PER_BOOK) return null
  return { book, page }
}

/**
 * Resolves CBSA stuck-cell IDs across all 192 authentic Iqra' pages
 * into ordered review entries for the global review queue.
 */
export function buildStuckQueueEntries(stuckCells: string[]): IqraStuckQueueEntry[] {
  if (stuckCells.length === 0) return []
  const seen = new Set<string>()
  const entries: IqraStuckQueueEntry[] = []

  for (const rawId of stuckCells) {
    if (seen.has(rawId)) continue
    seen.add(rawId)
    const parsed = parseIqraCellId(rawId)
    if (!parsed) continue
    const pageData = IQRA_BOOK_PAGE_MAP[`${parsed.book}-${parsed.page}`]
    if (!pageData) continue

    let found: IqraCell | undefined
    for (const row of pageData.rows) {
      const match = row.find((cell) => cell.id === rawId)
      if (match) {
        found = match
        break
      }
    }
    if (!found) continue

    entries.push({
      cellId: rawId,
      book: parsed.book,
      page: parsed.page,
      pageTitleMs: pageData.titleMs,
      cell: found,
    })
  }

  return entries.sort((a, b) => a.book - b.book || a.page - b.page || a.cellId.localeCompare(b.cellId))
}

export function clearStuckCellsForPage(
  stuckCells: string[],
  book: number,
  page: number
): string[] {
  const prefix = `${clampIqraBookNum(book)}-${clampIqraPageNum(page)}-`
  return stuckCells.filter((id) => !id.startsWith(prefix))
}

/**
 * Computes EBTA readiness and progressive unlock status for a Jilid (1-6).
 * Jilid 1 is always unlocked. Jilid 2-6 unlock when the previous Jilid passes EBTA
 * OR reaches at least 50% pages completed (keeps self-learners moving while surfacing EBTA guidance).
 */
export function getBookUnlockStatus(
  bookId: number,
  completedPages: string[],
  ebtaPassedBooks: number[]
): IqraBookUnlockStatus {
  const cleanBook = clampIqraBookNum(bookId)
  const own = computeBookProgressStats(cleanBook, completedPages, ebtaPassedBooks)
  const ebtaReady = own.completedCount >= 24 || own.ebtaPassed

  if (cleanBook === 1) {
    return {
      bookId: cleanBook,
      unlocked: true,
      ebtaReady,
      ebtaPassed: own.ebtaPassed,
      completedCount: own.completedCount,
      totalPages: own.totalPages,
      percent: own.percent,
      reasonMs: own.ebtaPassed
        ? 'Lulus EBTA'
        : ebtaReady
          ? 'Sedia untuk semakan EBTA bersama guru'
          : 'Terbuka untuk semua pelajar',
    }
  }

  const prev = computeBookProgressStats(cleanBook - 1, completedPages, ebtaPassedBooks)
  const unlocked = prev.ebtaPassed || prev.percent >= 50
  const reasonMs = own.ebtaPassed
    ? 'Lulus EBTA'
    : unlocked
      ? prev.ebtaPassed
        ? `Dibuka (Lulus EBTA Iqra' ${cleanBook - 1})`
        : `Dibuka (${prev.percent}% Iqra' ${cleanBook - 1} selesai)`
      : `Selesaikan 50% atau lulus EBTA Iqra' ${cleanBook - 1}`

  return {
    bookId: cleanBook,
    unlocked,
    ebtaReady,
    ebtaPassed: own.ebtaPassed,
    completedCount: own.completedCount,
    totalPages: own.totalPages,
    percent: own.percent,
    reasonMs,
  }
}

export function getOverallIqraCompletion(completedPages: string[]): {
  completedCount: number
  totalPages: number
  percent: number
} {
  const validPageKeys = new Set(ALL_IQRA_BOOK_PAGES.map((p) => `${p.book}-${p.page}`))
  const uniqueCompleted = new Set(completedPages.filter((k) => validPageKeys.has(k)))
  const totalPages = ALL_IQRA_BOOK_PAGES.length
  return {
    completedCount: uniqueCompleted.size,
    totalPages,
    percent: Math.min(100, Math.round((uniqueCompleted.size / Math.max(1, totalPages)) * 100)),
  }
}

const noopStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
}

function getSafeStorage(): StateStorage {
  if (typeof window === 'undefined') return noopStorage
  try {
    return window.localStorage
  } catch {
    return noopStorage
  }
}

export const useIqraProgressStore = create<IqraProgressStore>()(
  persist(
    (set, get) => ({
      activeProfileId: DEFAULT_IQRA_PROFILE_ID,
      paperTheme: 'dark',
      profiles: {
        [DEFAULT_IQRA_PROFILE_ID]: createEmptyProfileProgress(),
      },

      setActiveProfileId: (profileId) => {
        const cleanId = sanitizeProfileId(profileId)
        set((state) => ({
          activeProfileId: cleanId,
          profiles: state.profiles[cleanId]
            ? state.profiles
            : { ...state.profiles, [cleanId]: createEmptyProfileProgress() },
        }))
      },

      setPaperTheme: (theme) => set({ paperTheme: theme }),

      setProfilePosition: (profileId, book, page) => {
        const key = sanitizeProfileId(profileId)
        const nextBook = clampIqraBookNum(book)
        const nextPage = clampIqraPageNum(page)
        set((state) => {
          const prev = state.profiles[key] ?? createEmptyProfileProgress()
          return {
            profiles: {
              ...state.profiles,
              [key]: { ...prev, currentBook: nextBook, currentPage: nextPage },
            },
          }
        })
      },

      togglePageComplete: (profileId, book, page) => {
        const key = sanitizeProfileId(profileId)
        const pageKey = `${clampIqraBookNum(book)}-${clampIqraPageNum(page)}`
        const prev = get().profiles[key] ?? createEmptyProfileProgress()
        const exists = prev.completedPages.includes(pageKey)
        const completedPages = exists
          ? prev.completedPages.filter((p) => p !== pageKey)
          : [...prev.completedPages, pageKey]

        set((state) => ({
          profiles: {
            ...state.profiles,
            [key]: { ...(state.profiles[key] ?? createEmptyProfileProgress()), completedPages },
          },
        }))
        return !exists
      },

      markPageComplete: (profileId, book, page) => {
        const key = sanitizeProfileId(profileId)
        const pageKey = `${clampIqraBookNum(book)}-${clampIqraPageNum(page)}`
        set((state) => {
          const prev = state.profiles[key] ?? createEmptyProfileProgress()
          if (prev.completedPages.includes(pageKey)) return state
          return {
            profiles: {
              ...state.profiles,
              [key]: { ...prev, completedPages: [...prev.completedPages, pageKey] },
            },
          }
        })
      },

      toggleStuckCell: (profileId, cellId) => {
        const key = sanitizeProfileId(profileId)
        set((state) => {
          const prev = state.profiles[key] ?? createEmptyProfileProgress()
          return {
            profiles: {
              ...state.profiles,
              [key]: { ...prev, stuckCells: toggleStuckCellId(prev.stuckCells, cellId) },
            },
          }
        })
      },

      clearStuckForPage: (profileId, book, page) => {
        const key = sanitizeProfileId(profileId)
        set((state) => {
          const prev = state.profiles[key] ?? createEmptyProfileProgress()
          return {
            profiles: {
              ...state.profiles,
              [key]: {
                ...prev,
                stuckCells: clearStuckCellsForPage(prev.stuckCells, book, page),
              },
            },
          }
        })
      },

      clearAllStuckCells: (profileId) => {
        const key = sanitizeProfileId(profileId)
        set((state) => {
          const prev = state.profiles[key] ?? createEmptyProfileProgress()
          return {
            profiles: {
              ...state.profiles,
              [key]: { ...prev, stuckCells: [] },
            },
          }
        })
      },

      markEbtaPassed: (profileId, book, profileName) => {
        const key = sanitizeProfileId(profileId)
        const cleanBook = clampIqraBookNum(book)
        const ebtaPage = cleanBook === 1 ? 31 : 32
        const pageKey = `${cleanBook}-${ebtaPage}`

        set((state) => {
          const prev = state.profiles[key] ?? createEmptyProfileProgress()
          const ebtaPassed = prev.ebtaPassed.includes(cleanBook)
            ? prev.ebtaPassed
            : [...prev.ebtaPassed, cleanBook].sort((a, b) => a - b)
          const completedPages = prev.completedPages.includes(pageKey)
            ? prev.completedPages
            : [...prev.completedPages, pageKey]
          const alreadyLogged = prev.records.some(
            (r) => r.book === cleanBook && r.status === 'lulus-ebta'
          )
          const records = alreadyLogged
            ? prev.records
            : [
                createSanitizedProgressRecord({
                  profileId: key,
                  profileName: profileName ?? (key === DEFAULT_IQRA_PROFILE_ID ? 'Profil Utama' : key),
                  book: cleanBook,
                  page: ebtaPage,
                  status: 'lulus-ebta',
                  stuckCount: 0,
                  note: `Lulus semakan Evaluasi (EBTA) Iqra' ${cleanBook}.`,
                }),
                ...prev.records,
              ].slice(0, 100)

          return {
            profiles: {
              ...state.profiles,
              [key]: { ...prev, ebtaPassed, completedPages, records },
            },
          }
        })
      },

      addProgressRecord: (input) => {
        const key = sanitizeProfileId(input.profileId)
        const rec = createSanitizedProgressRecord({ ...input, profileId: key })
        set((state) => {
          const prev = state.profiles[key] ?? createEmptyProfileProgress()
          const completedPages =
            rec.status === 'lancar' || rec.status === 'lulus-ebta'
              ? Array.from(new Set([...prev.completedPages, `${rec.book}-${rec.page}`]))
              : prev.completedPages
          const ebtaPassed =
            rec.status === 'lulus-ebta' && !prev.ebtaPassed.includes(rec.book)
              ? [...prev.ebtaPassed, rec.book].sort((a, b) => a - b)
              : prev.ebtaPassed
          return {
            profiles: {
              ...state.profiles,
              [key]: {
                ...prev,
                completedPages,
                ebtaPassed,
                currentBook: rec.book,
                currentPage: rec.page,
                records: [rec, ...prev.records].slice(0, 100),
              },
            },
          }
        })
        return rec
      },

      deleteProgressRecord: (profileId, recordId) => {
        const key = sanitizeProfileId(profileId)
        set((state) => {
          const prev = state.profiles[key] ?? createEmptyProfileProgress()
          return {
            profiles: {
              ...state.profiles,
              [key]: { ...prev, records: prev.records.filter((r) => r.id !== recordId) },
            },
          }
        })
      },

      resetProfileProgress: (profileId) => {
        const key = sanitizeProfileId(profileId)
        set((state) => ({
          profiles: {
            ...state.profiles,
            [key]: createEmptyProfileProgress(),
          },
        }))
      },
    }),
    {
      name: IQRA_PROGRESS_STORAGE_KEY,
      storage: createJSONStorage(getSafeStorage),
      version: 1,
    }
  )
)

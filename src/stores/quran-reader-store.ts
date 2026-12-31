'use client'

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import {
  createKhatamPlan,
  getMytDateKey,
  type DailyReadingLog,
  type KhatamPlanConfig,
  type KhatamPlanPresetId,
} from '@/lib/quran/khatam-plan'
import { clampSurahAndAyah } from '@/lib/quran/study-link'
import { logger } from '@/lib/logger'

export type AutoScrollSpeed = 'perlahan' | 'sederhana' | 'laju'
export type MuallimPauseMultiplier = 1 | 1.5

export interface AyahNote {
  surahId: number
  ayahNumber: number
  text: string
  updatedAt: number
}

export interface HafazanGoal {
  id: string
  title: string
  surahIds: number[]
  currentSurahId: number
  currentAyah: number
  completedAyahKeys: string[] // format "surahId:ayahNumber"
  updatedAt: number
}

export interface SurahQuizAttempt {
  surahId: number
  score: number
  total: number
  dateKey: string
  completedAt: number
}

export interface QuranReaderExportPayload {
  schema: 'quranpulse-reader-v1'
  exportedAt: string
  lastReadSurah: number
  lastReadAyah: number
  khatamPlan: KhatamPlanConfig | null
  dailyAyahLogs: DailyReadingLog
  ayahNotes: Record<string, AyahNote>
  hafazanGoals: HafazanGoal[]
  activeHafazanGoalId: string | null
  quizHistory: SurahQuizAttempt[]
  preferences: {
    autoScrollSpeed: AutoScrollSpeed
    muallimEnabled: boolean
    muallimPauseMultiplier: MuallimPauseMultiplier
    ayahRepeatCount: number
  }
}

export interface QuranReaderImportResult {
  imported: boolean
  notesCount: number
  goalsCount: number
}

export function makeAyahNoteKey(surahId: number, ayahNumber: number): string {
  return `${surahId}:${ayahNumber}`
}

interface QuranReaderState {
  // Exact last-read position
  lastReadSurah: number
  lastReadAyah: number
  lastReadUpdatedAt: number
  setLastReadPosition: (surahId: number, ayahNumber: number) => void

  // Khatam Auto-Adjust Plan & MYT daily logs (1 ayat/day keeps streak)
  khatamPlan: KhatamPlanConfig | null
  dailyAyahLogs: DailyReadingLog
  startKhatamPlan: (presetId: KhatamPlanPresetId, customDays?: number, startDateKey?: string) => void
  clearKhatamPlan: () => void
  logAyahsRead: (count?: number, dateKey?: string) => void

  // Local Notes / Tadabbur per ayah (100% local, zero login)
  ayahNotes: Record<string, AyahNote>
  saveAyahNote: (surahId: number, ayahNumber: number, text: string) => void
  deleteAyahNote: (surahId: number, ayahNumber: number) => void

  // Auto-Scroll, Mod Landskap, Mod Mu'allim & Revision Repeat (up to 20x)
  autoScrollEnabled: boolean
  autoScrollSpeed: AutoScrollSpeed
  setAutoScrollEnabled: (enabled: boolean) => void
  setAutoScrollSpeed: (speed: AutoScrollSpeed) => void

  landscapeFullscreen: boolean
  setLandscapeFullscreen: (enabled: boolean) => void

  muallimEnabled: boolean
  muallimPauseMultiplier: MuallimPauseMultiplier
  setMuallimEnabled: (enabled: boolean) => void
  setMuallimPauseMultiplier: (mult: MuallimPauseMultiplier) => void

  ayahRepeatCount: number // 1..20
  setAyahRepeatCount: (count: number) => void

  // Hafazan Susunan Bebas Goal + Resume Session
  hafazanGoals: HafazanGoal[]
  activeHafazanGoalId: string | null
  createHafazanGoal: (title: string, surahIds: number[]) => HafazanGoal | null
  setActiveHafazanGoal: (goalId: string | null) => void
  updateHafazanGoalProgress: (
    goalId: string,
    surahId: number,
    ayahNumber: number,
    markCompleted?: boolean
  ) => void
  deleteHafazanGoal: (goalId: string) => void

  // Kuiz Mini Surah attempts
  quizHistory: SurahQuizAttempt[]
  recordQuizAttempt: (surahId: number, score: number, total: number, dateKey?: string) => void

  // JSON Export/Import integration
  importReaderPayload: (payload: unknown) => QuranReaderImportResult
}

const VALID_SPEEDS = new Set<AutoScrollSpeed>(['perlahan', 'sederhana', 'laju'])

export const useQuranReaderStore = create<QuranReaderState>()(
  persist(
    (set) => ({
      lastReadSurah: 1,
      lastReadAyah: 1,
      lastReadUpdatedAt: 0,
      setLastReadPosition: (surahId, ayahNumber) => {
        const clamped = clampSurahAndAyah(surahId, ayahNumber)
        set({
          lastReadSurah: clamped.surah,
          lastReadAyah: clamped.ayah,
          lastReadUpdatedAt: Date.now(),
        })
      },

      khatamPlan: null,
      dailyAyahLogs: {},
      startKhatamPlan: (presetId, customDays, startDateKey) => {
        const plan = createKhatamPlan(presetId, startDateKey ?? getMytDateKey(), customDays)
        set({ khatamPlan: plan })
      },
      clearKhatamPlan: () => set({ khatamPlan: null }),
      logAyahsRead: (count = 1, dateKey) => {
        const inc = Math.max(1, Math.floor(Number(count) || 1))
        const key = dateKey ?? getMytDateKey()
        set((state) => ({
          dailyAyahLogs: {
            ...state.dailyAyahLogs,
            [key]: (state.dailyAyahLogs[key] ?? 0) + inc,
          },
        }))
      },

      ayahNotes: {},
      saveAyahNote: (surahId, ayahNumber, text) => {
        const trimmed = text.trim()
        const key = makeAyahNoteKey(surahId, ayahNumber)
        set((state) => {
          const next = { ...state.ayahNotes }
          if (!trimmed) {
            delete next[key]
          } else {
            next[key] = {
              surahId,
              ayahNumber,
              text: trimmed,
              updatedAt: Date.now(),
            }
          }
          return { ayahNotes: next }
        })
      },
      deleteAyahNote: (surahId, ayahNumber) => {
        const key = makeAyahNoteKey(surahId, ayahNumber)
        set((state) => {
          const next = { ...state.ayahNotes }
          delete next[key]
          return { ayahNotes: next }
        })
      },

      autoScrollEnabled: false,
      autoScrollSpeed: 'sederhana',
      setAutoScrollEnabled: (enabled) => set({ autoScrollEnabled: enabled }),
      setAutoScrollSpeed: (speed) => set({ autoScrollSpeed: speed }),

      landscapeFullscreen: false,
      setLandscapeFullscreen: (enabled) => set({ landscapeFullscreen: enabled }),

      muallimEnabled: false,
      muallimPauseMultiplier: 1,
      setMuallimEnabled: (enabled) => set({ muallimEnabled: enabled }),
      setMuallimPauseMultiplier: (mult) => set({ muallimPauseMultiplier: mult }),

      ayahRepeatCount: 1,
      setAyahRepeatCount: (count) => {
        const clamped = Math.max(1, Math.min(20, Math.floor(Number(count) || 1)))
        set({ ayahRepeatCount: clamped })
      },

      hafazanGoals: [],
      activeHafazanGoalId: null,
      createHafazanGoal: (title, surahIds) => {
        const cleanIds = Array.from(
          new Set(surahIds.filter((id) => Number.isInteger(id) && id >= 1 && id <= 114))
        )
        if (cleanIds.length === 0) return null
        const goal: HafazanGoal = {
          id: `hg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: title.trim() || `Matlamat Hafazan (${cleanIds.length} Surah)`,
          surahIds: cleanIds,
          currentSurahId: cleanIds[0],
          currentAyah: 1,
          completedAyahKeys: [],
          updatedAt: Date.now(),
        }
        set((state) => ({
          hafazanGoals: [goal, ...state.hafazanGoals].slice(0, 20),
          activeHafazanGoalId: goal.id,
        }))
        return goal
      },
      setActiveHafazanGoal: (goalId) => set({ activeHafazanGoalId: goalId }),
      updateHafazanGoalProgress: (goalId, surahId, ayahNumber, markCompleted = false) => {
        const clamped = clampSurahAndAyah(surahId, ayahNumber)
        const key = makeAyahNoteKey(clamped.surah, clamped.ayah)
        set((state) => ({
          hafazanGoals: state.hafazanGoals.map((g) => {
            if (g.id !== goalId) return g
            const completed =
              markCompleted && !g.completedAyahKeys.includes(key)
                ? [...g.completedAyahKeys, key]
                : g.completedAyahKeys
            return {
              ...g,
              currentSurahId: clamped.surah,
              currentAyah: clamped.ayah,
              completedAyahKeys: completed,
              updatedAt: Date.now(),
            }
          }),
        }))
      },
      deleteHafazanGoal: (goalId) =>
        set((state) => ({
          hafazanGoals: state.hafazanGoals.filter((g) => g.id !== goalId),
          activeHafazanGoalId:
            state.activeHafazanGoalId === goalId ? null : state.activeHafazanGoalId,
        })),

      quizHistory: [],
      recordQuizAttempt: (surahId, score, total, dateKey) => {
        const attempt: SurahQuizAttempt = {
          surahId,
          score: Math.max(0, score),
          total: Math.max(1, total),
          dateKey: dateKey ?? getMytDateKey(),
          completedAt: Date.now(),
        }
        set((state) => ({
          quizHistory: [attempt, ...state.quizHistory].slice(0, 50),
        }))
      },

      importReaderPayload: (raw) => {
        try {
          if (!raw || typeof raw !== 'object') {
            return { imported: false, notesCount: 0, goalsCount: 0 }
          }
          const obj = raw as Record<string, unknown>
          const src =
            obj.quranReader && typeof obj.quranReader === 'object'
              ? (obj.quranReader as Record<string, unknown>)
              : obj

          const nextNotes: Record<string, AyahNote> = {}
          if (src.ayahNotes && typeof src.ayahNotes === 'object') {
            for (const [k, v] of Object.entries(src.ayahNotes as Record<string, unknown>)) {
              if (v && typeof v === 'object') {
                const n = v as Partial<AyahNote>
                if (
                  typeof n.surahId === 'number' &&
                  typeof n.ayahNumber === 'number' &&
                  typeof n.text === 'string' &&
                  n.text.trim().length > 0
                ) {
                  nextNotes[k] = {
                    surahId: n.surahId,
                    ayahNumber: n.ayahNumber,
                    text: n.text.trim(),
                    updatedAt: typeof n.updatedAt === 'number' ? n.updatedAt : Date.now(),
                  }
                }
              }
            }
          }

          const nextGoals: HafazanGoal[] = Array.isArray(src.hafazanGoals)
            ? (src.hafazanGoals as HafazanGoal[]).filter(
                (g) =>
                  Boolean(g) &&
                  typeof g.id === 'string' &&
                  Array.isArray(g.surahIds) &&
                  g.surahIds.length > 0
              )
            : []

          const nextLogs: DailyReadingLog = {}
          if (src.dailyAyahLogs && typeof src.dailyAyahLogs === 'object') {
            for (const [dateKey, val] of Object.entries(src.dailyAyahLogs as Record<string, unknown>)) {
              if (/^\d{4}-\d{2}-\d{2}$/.test(dateKey) && typeof val === 'number' && val > 0) {
                nextLogs[dateKey] = Math.floor(val)
              }
            }
          }

          const prefs =
            src.preferences && typeof src.preferences === 'object'
              ? (src.preferences as Record<string, unknown>)
              : null

          set((state) => {
            const clampedPos =
              typeof src.lastReadSurah === 'number' && typeof src.lastReadAyah === 'number'
                ? clampSurahAndAyah(src.lastReadSurah, src.lastReadAyah)
                : { surah: state.lastReadSurah, ayah: state.lastReadAyah }

            return {
              lastReadSurah: clampedPos.surah,
              lastReadAyah: clampedPos.ayah,
              khatamPlan:
                src.khatamPlan && typeof src.khatamPlan === 'object'
                  ? (src.khatamPlan as KhatamPlanConfig)
                  : state.khatamPlan,
              dailyAyahLogs:
                Object.keys(nextLogs).length > 0
                  ? { ...state.dailyAyahLogs, ...nextLogs }
                  : state.dailyAyahLogs,
              ayahNotes:
                Object.keys(nextNotes).length > 0
                  ? { ...state.ayahNotes, ...nextNotes }
                  : state.ayahNotes,
              hafazanGoals: nextGoals.length > 0 ? nextGoals : state.hafazanGoals,
              activeHafazanGoalId:
                typeof src.activeHafazanGoalId === 'string'
                  ? src.activeHafazanGoalId
                  : state.activeHafazanGoalId,
              quizHistory: Array.isArray(src.quizHistory)
                ? (src.quizHistory as SurahQuizAttempt[]).slice(0, 50)
                : state.quizHistory,
              autoScrollSpeed:
                prefs && VALID_SPEEDS.has(prefs.autoScrollSpeed as AutoScrollSpeed)
                  ? (prefs.autoScrollSpeed as AutoScrollSpeed)
                  : state.autoScrollSpeed,
              muallimEnabled:
                prefs && typeof prefs.muallimEnabled === 'boolean'
                  ? prefs.muallimEnabled
                  : state.muallimEnabled,
              muallimPauseMultiplier:
                prefs && (prefs.muallimPauseMultiplier === 1 || prefs.muallimPauseMultiplier === 1.5)
                  ? prefs.muallimPauseMultiplier
                  : state.muallimPauseMultiplier,
              ayahRepeatCount:
                prefs && typeof prefs.ayahRepeatCount === 'number'
                  ? Math.max(1, Math.min(20, Math.floor(prefs.ayahRepeatCount)))
                  : state.ayahRepeatCount,
            }
          })

          return {
            imported: true,
            notesCount: Object.keys(nextNotes).length,
            goalsCount: nextGoals.length,
          }
        } catch (error) {
          logger.error('quran-reader-store: importReaderPayload gagal', error)
          return { imported: false, notesCount: 0, goalsCount: 0 }
        }
      },
    }),
    {
      name: 'quranpulse-reader-v1',
      storage: createJSONStorage(() => {
        if (typeof globalThis !== 'undefined' && typeof globalThis.localStorage !== 'undefined') {
          return {
            getItem: (k: string): string | null => {
              try {
                return globalThis.localStorage.getItem(k)
              } catch (error) {
                logger.error('quran-reader-store: localStorage getItem gagal', error)
                return null
              }
            },
            setItem: (k: string, v: string): void => {
              try {
                globalThis.localStorage.setItem(k, v)
              } catch (error) {
                logger.error('quran-reader-store: localStorage setItem gagal', error)
              }
            },
            removeItem: (k: string): void => {
              try {
                globalThis.localStorage.removeItem(k)
              } catch (error) {
                logger.error('quran-reader-store: localStorage removeItem gagal', error)
              }
            },
          }
        }
        const mem = new Map<string, string>()
        return {
          getItem: (k: string) => mem.get(k) ?? null,
          setItem: (k: string, v: string) => { mem.set(k, v) },
          removeItem: (k: string) => { mem.delete(k) },
        }
      }),
      partialize: (state) => ({
        lastReadSurah: state.lastReadSurah,
        lastReadAyah: state.lastReadAyah,
        lastReadUpdatedAt: state.lastReadUpdatedAt,
        khatamPlan: state.khatamPlan,
        dailyAyahLogs: state.dailyAyahLogs,
        ayahNotes: state.ayahNotes,
        autoScrollSpeed: state.autoScrollSpeed,
        muallimEnabled: state.muallimEnabled,
        muallimPauseMultiplier: state.muallimPauseMultiplier,
        ayahRepeatCount: state.ayahRepeatCount,
        hafazanGoals: state.hafazanGoals,
        activeHafazanGoalId: state.activeHafazanGoalId,
        quizHistory: state.quizHistory,
      }),
    }
  )
)

/**
 * Exports all local Quran reader data (notes, khatam plan, daily logs, hafazan goals,
 * quiz history, preferences) for inclusion in Tetapan JSON Backup.
 */
export function exportQuranReaderData(): QuranReaderExportPayload {
  const s = useQuranReaderStore.getState()
  return {
    schema: 'quranpulse-reader-v1',
    exportedAt: new Date().toISOString(),
    lastReadSurah: s.lastReadSurah,
    lastReadAyah: s.lastReadAyah,
    khatamPlan: s.khatamPlan,
    dailyAyahLogs: s.dailyAyahLogs,
    ayahNotes: s.ayahNotes,
    hafazanGoals: s.hafazanGoals,
    activeHafazanGoalId: s.activeHafazanGoalId,
    quizHistory: s.quizHistory,
    preferences: {
      autoScrollSpeed: s.autoScrollSpeed,
      muallimEnabled: s.muallimEnabled,
      muallimPauseMultiplier: s.muallimPauseMultiplier,
      ayahRepeatCount: s.ayahRepeatCount,
    },
  }
}

/**
 * Restores Quran reader data from either a standalone `QuranReaderExportPayload`
 * or a combined Tetapan backup object containing `quranReader`.
 */
export function importQuranReaderData(payload: unknown): QuranReaderImportResult {
  return useQuranReaderStore.getState().importReaderPayload(payload)
}


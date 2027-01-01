'use client'

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { SURAH_LIST } from '@/lib/quran-data'
import { logger } from '@/lib/logger'

export type TabId = 'home' | 'quran' | 'ibadah' | 'iqra' | 'tetapan' | 'ustaz-ai' | 'more'

export type IbadahTargetView =
  | 'prayer'
  | 'qibla'
  | 'tracker'
  | 'qadha'
  | 'tasbih'
  | 'tahlil'
  | 'doa'
  | 'hadith'
  | 'khutbah'
  | 'kalendar'
  | 'wakaf'

export interface QadhaPuasaEntry {
  id: string
  days: number
  /** 'owed' increases balance, 'completed' reduces balance */
  type: 'owed' | 'completed'
  reason?: string
  /** YYYY-MM-DD in Asia/Kuala_Lumpur (MYT) */
  date: string
  createdAt: number
}

export interface UzurModeState {
  active: boolean
  startedDate: string | null
  pausedStreakValue: number | null
  historyDates: string[]
}

export interface PenyokongProState {
  dailyAiQuotaLimit: number
  dailyAiUsedCount: number
  dailyAiUsageDate: string
  tier: 'percuma' | 'penyokong'
}

// Alias for compatibility
export type ActiveTab = TabId

interface BookmarkedVerse {
  surahId: number
  verseNumber: number
}

interface BookmarkedSurah {
  surahId: number
}

export type HafazanLevel = 'new' | 'learning' | 'review' | 'mastered'

export interface HafazanVerseProgress {
  surahId: number
  verseNumber: number
  level: HafazanLevel
  lastReviewed: number // timestamp
  correctCount: number
  incorrectCount: number
  nextReview: number // timestamp
}

export interface TasbihSession {
  id: string
  dhikr: string
  count: number
  target: number
  timestamp: number
  category: string
}

/**
 * Remote user data fetched from `/api/supabase/*` after login.
 * Merge policy is local-first: remote never deletes local bookmarks/progress,
 * and counter fields only move forward.
 */
export interface CloudHydrationPayload {
  profile?: {
    username?: string | null
    xp?: number | null
    level?: number | null
    streak?: number | null
    font_size?: string | null
  } | null
  verseBookmarks?: Array<{ surah_id: number; verse_number: number }>
  surahBookmarks?: Array<{ surah_id: number }>
  reading?: {
    surah_id: number
    verse_number: number
    surah_name: string
  } | null
  tasbihTotal?: number | null
  iqraProgress?: Array<{
    book_number: number
    page_number: number
    completed: boolean
    updated_at?: string | null
  }>
}

type TasbihVibrationPattern = 'short' | 'medium' | 'long'

export interface AzanSettings {
  enabled: boolean
  soundEnabled: boolean
  berbukaAlert: boolean
}

export interface IbadahRecord {
  date: string
  solat: {
    subuh: boolean
    zohor: boolean
    asar: boolean
    maghrib: boolean
    isyak: boolean
  }
  puasa: 'none' | 'sunat' | 'fardu'
}

interface QuranPulseState {
  // Navigation
  activeTab: TabId
  setActiveTab: (tab: TabId) => void
  ibadahTargetView: IbadahTargetView
  setIbadahTargetView: (view: IbadahTargetView) => void
  navigateToIbadah: (view: IbadahTargetView) => void

  // Contextual Ustaz AI Sheet (opened from Quran verse "Tanya tentang ayat ini")
  ustazModalOpen: boolean
  ustazContextPrompt: string | null
  openUstazWithPrompt: (prompt?: string | null) => void
  closeUstazModal: () => void

  // Accessibility, Language & First-Time Onboarding
  elderlyMode: boolean
  setElderlyMode: (v: boolean) => void
  toggleElderlyMode: () => void
  language: 'ms' | 'en'
  setLanguage: (lang: 'ms' | 'en') => void
  onboardingCompleted: boolean
  setOnboardingCompleted: (v: boolean) => void
  importBackupState: (payload: Partial<QuranPulseState>) => void

  // User profile
  userName: string
  setUserName: (name: string) => void
  xp: number
  level: number
  streak: number
  addXp: (amount: number) => void
  incrementStreak: () => void
  /** Merge data from Supabase after login without clobbering local progress. */
  hydrateFromCloud: (payload: CloudHydrationPayload) => void

  // Bookmarks
  bookmarkedVerses: BookmarkedVerse[]
  bookmarkedSurahs: BookmarkedSurah[]

  // Reading state
  lastReadSurah: number | null
  lastReadAyah: number
  lastReadSurahName: string
  fontSize: 'small' | 'medium' | 'large'

  // Tasbih
  tasbihCount: number
  tasbihTarget: number
  tasbihTotal: number
  incrementTasbih: () => void
  resetTasbih: () => void
  setTasbihTarget: (target: number) => void

  // Tasbih settings (was missing — caused runtime errors)
  tasbihVibration: boolean
  setTasbihVibration: (v: boolean) => void
  tasbihSound: boolean
  setTasbihSound: (v: boolean) => void
  tasbihVibrationPattern: TasbihVibrationPattern
  setTasbihVibrationPattern: (p: TasbihVibrationPattern) => void
  tasbihSessions: TasbihSession[]
  addTasbihSession: (session: TasbihSession) => void

  // Iqra
  iqraBook: number
  iqraPage: number
  setIqraBook: (book: number) => void
  setIqraPage: (page: number) => void

  // IQRA Progress (persisted)
  iqraCompletedPages: string[]
  markIqraPageComplete: (pageKey: string) => void
  isIqraPageComplete: (pageKey: string) => boolean

  // IQRA Tajwid Mastery (persisted)
  iqraTajwidMastered: string[]
  markTajwidRuleMastered: (ruleId: string) => void
  toggleTajwidRuleMastered: (ruleId: string) => void
  isTajwidRuleMastered: (ruleId: string) => boolean

  // IQRA Hafazan Progress (persisted)
  iqraHafazanProgress: Record<number, number>
  updateIqraHafazanProgress: (surahId: number, verses: number) => void

  // UI
  showTasbihModal: boolean
  setShowTasbihModal: (show: boolean) => void

  // Prayer zone (JAKIM)
  selectedZone: string
  setSelectedZone: (zone: string) => void

  // Hafazan progress (spaced repetition)
  hafazanProgress: HafazanVerseProgress[]
  updateHafazanVerse: (surahId: number, verseNumber: number, correct: boolean) => void
  getHafazanVerse: (surahId: number, verseNumber: number) => HafazanVerseProgress | undefined
  getWeakVerses: () => HafazanVerseProgress[]
  getDailyReviewVerses: () => HafazanVerseProgress[]

  // Actions — Bookmarks
  toggleVerseBookmark: (surahId: number, verseNumber: number) => void
  isVerseBookmarked: (surahId: number, verseNumber: number) => boolean
  toggleSurahBookmark: (surahId: number) => void
  isSurahBookmarked: (surahId: number) => boolean
  setLastRead: (surahId: number, verseNumber: number) => void
  setFontSize: (size: 'small' | 'medium' | 'large') => void

  // QuranTab 2026 features
  khatamPages: number[] // pages read (1-604)
  markPageRead: (page: number) => void
  isPageRead: (page: number) => boolean
  nightReadingMode: boolean
  setNightReadingMode: (v: boolean) => void
  arabicFontSize: 'small' | 'medium' | 'large' | 'x-large'
  setArabicFontSize: (size: 'small' | 'medium' | 'large' | 'x-large') => void
  recentSearches: string[]
  addRecentSearch: (query: string) => void
  clearRecentSearches: () => void
  audioSleepTimer: number // minutes, 0 = off
  setAudioSleepTimer: (minutes: number) => void

  // Ibadah Tracker
  ibadahRecords: Record<string, IbadahRecord>
  updateIbadahSolat: (date: string, waktu: keyof IbadahRecord['solat'], completed: boolean) => void
  updateIbadahPuasa: (date: string, type: IbadahRecord['puasa']) => void
  getIbadahRecord: (date: string) => IbadahRecord

  // Mod Uzur / Haid (Pause Prayer Streak — 100% local)
  uzurMode: UzurModeState
  toggleUzurMode: (todayDate?: string) => void
  setUzurModeActive: (active: boolean, todayDate?: string) => void

  // Penjejak Qadha Puasa (100% local)
  qadhaPuasaEntries: QadhaPuasaEntry[]
  addQadhaPuasaEntry: (entry: { days: number; type: 'owed' | 'completed'; reason?: string; date?: string }) => void
  deleteQadhaPuasaEntry: (id: string) => void
  getQadhaPuasaBalance: () => { totalOwed: number; totalCompleted: number; remaining: number }

  // Penyokong Pro Framework (daily free AI/ASR quota + opt-in cloud/heavy features)
  penyokongPro: PenyokongProState
  recordDailyAiUsage: () => { allowed: boolean; remaining: number; limit: number }
  setPenyokongTier: (tier: 'percuma' | 'penyokong') => void

  // 2027 Calm OLED & Real Progress State
  focusMode: boolean
  toggleFocusMode: () => void
  setFocusMode: (v: boolean) => void
  khatamMarkedVerses: string[]
  toggleKhatamVerse: (key: string) => void
  markKhatamVerses: (keys: string[]) => void
  pagesReadToday: number
  pagesReadDate: string
  incrementPagesRead: (n?: number) => void
  dailyClaimedIds: string[]
  claimDailyReward: (id: string, xp: number) => boolean
  prayerLogs: Record<string, Record<string, boolean>>
  logPrayer: (date: string, prayer: string, done: boolean) => void
  azanSettings: AzanSettings
  setAzanSettings: (partial: Partial<AzanSettings>) => void
}

// Spaced repetition intervals in milliseconds
const SR_INTERVALS: Record<HafazanLevel, number> = {
  new: 0,
  learning: 4 * 60 * 60 * 1000,      // 4 hours
  review: 24 * 60 * 60 * 1000,        // 1 day
  mastered: 7 * 24 * 60 * 60 * 1000,  // 7 days
}

function getNextLevel(current: HafazanLevel, correct: boolean): HafazanLevel {
  if (correct) {
    if (current === 'new') return 'learning'
    if (current === 'learning') return 'review'
    if (current === 'review') return 'mastered'
    return 'mastered'
  } else {
    if (current === 'mastered') return 'review'
    if (current === 'review') return 'learning'
    return 'learning'
  }
}

export const useQuranPulseStore = create<QuranPulseState>()(
  persist(
    (set, get) => ({
      // Navigation
      activeTab: 'home',
      setActiveTab: (tab) => set({ activeTab: tab === 'more' ? 'tetapan' : tab }),
      ibadahTargetView: 'prayer' as IbadahTargetView,
      setIbadahTargetView: (view) => set({ ibadahTargetView: view }),
      navigateToIbadah: (view) => set({ ibadahTargetView: view, activeTab: 'ibadah' }),

      // Contextual Ustaz AI Sheet
      ustazModalOpen: false,
      ustazContextPrompt: null,
      openUstazWithPrompt: (prompt = null) =>
        set({ ustazModalOpen: true, ustazContextPrompt: prompt ?? null }),
      closeUstazModal: () => set({ ustazModalOpen: false, ustazContextPrompt: null }),

      // Accessibility, Language & Onboarding
      elderlyMode: false,
      setElderlyMode: (v) => set({ elderlyMode: v }),
      toggleElderlyMode: () => set((state) => ({ elderlyMode: !state.elderlyMode })),
      language: 'ms' as 'ms' | 'en',
      setLanguage: (lang) => set({ language: lang }),
      onboardingCompleted: false,
      setOnboardingCompleted: (v) => set({ onboardingCompleted: v }),
      importBackupState: (payload) => {
        try {
          set((state) => ({
            ...state,
            userName: typeof payload.userName === 'string' ? payload.userName : state.userName,
            selectedZone: typeof payload.selectedZone === 'string' ? payload.selectedZone : state.selectedZone,
            arabicFontSize:
              payload.arabicFontSize && ['small', 'medium', 'large', 'x-large'].includes(payload.arabicFontSize)
                ? payload.arabicFontSize
                : state.arabicFontSize,
            elderlyMode: typeof payload.elderlyMode === 'boolean' ? payload.elderlyMode : state.elderlyMode,
            language: payload.language === 'en' || payload.language === 'ms' ? payload.language : state.language,
            lastReadSurah:
              typeof payload.lastReadSurah === 'number' || payload.lastReadSurah === null
                ? payload.lastReadSurah
                : state.lastReadSurah,
            lastReadAyah: typeof payload.lastReadAyah === 'number' ? payload.lastReadAyah : state.lastReadAyah,
            lastReadSurahName:
              typeof payload.lastReadSurahName === 'string' ? payload.lastReadSurahName : state.lastReadSurahName,
            bookmarkedVerses: Array.isArray(payload.bookmarkedVerses)
              ? payload.bookmarkedVerses
              : state.bookmarkedVerses,
            bookmarkedSurahs: Array.isArray(payload.bookmarkedSurahs)
              ? payload.bookmarkedSurahs
              : state.bookmarkedSurahs,
            khatamPages: Array.isArray(payload.khatamPages) ? payload.khatamPages : state.khatamPages,
            khatamMarkedVerses: Array.isArray(payload.khatamMarkedVerses)
              ? payload.khatamMarkedVerses
              : state.khatamMarkedVerses,
            iqraBook: typeof payload.iqraBook === 'number' ? payload.iqraBook : state.iqraBook,
            iqraPage: typeof payload.iqraPage === 'number' ? payload.iqraPage : state.iqraPage,
            iqraCompletedPages: Array.isArray(payload.iqraCompletedPages)
              ? payload.iqraCompletedPages
              : state.iqraCompletedPages,
            ibadahRecords:
              payload.ibadahRecords && typeof payload.ibadahRecords === 'object'
                ? payload.ibadahRecords
                : state.ibadahRecords,
            prayerLogs:
              payload.prayerLogs && typeof payload.prayerLogs === 'object'
                ? payload.prayerLogs
                : state.prayerLogs,
            azanSettings:
              payload.azanSettings && typeof payload.azanSettings === 'object'
                ? { ...state.azanSettings, ...payload.azanSettings }
                : state.azanSettings,
            uzurMode:
              payload.uzurMode && typeof payload.uzurMode === 'object'
                ? { ...state.uzurMode, ...payload.uzurMode }
                : state.uzurMode,
            qadhaPuasaEntries: Array.isArray(payload.qadhaPuasaEntries)
              ? payload.qadhaPuasaEntries
              : state.qadhaPuasaEntries,
            penyokongPro:
              payload.penyokongPro && typeof payload.penyokongPro === 'object'
                ? { ...state.penyokongPro, ...payload.penyokongPro }
                : state.penyokongPro,
          }))
        } catch (error) {
          logger.error('quranpulse-store: importBackupState gagal', error)
        }
      },

      // User profile (clean zeroed defaults for new users — no fake demo progress)
      userName: 'Pengguna',
      setUserName: (name) => set({ userName: name }),
      xp: 0,
      level: 1,
      streak: 0,
      addXp: (amount) =>
        set((state) => {
          const newXp = state.xp + amount
          const newLevel = Math.floor(newXp / 500) + 1
          return { xp: newXp, level: newLevel }
        }),
      incrementStreak: () => set((state) => ({ streak: state.streak + 1 })),

      hydrateFromCloud: (payload) =>
        set((state) => {
          const next: Partial<QuranPulseState> = {}

          if (payload.profile) {
            const p = payload.profile
            if (typeof p.username === 'string' && p.username.trim().length > 0) {
              next.userName = p.username.trim()
            }
            if (
              p.font_size === 'small' ||
              p.font_size === 'medium' ||
              p.font_size === 'large'
            ) {
              next.fontSize = p.font_size
            }
            if (typeof p.xp === 'number' && p.xp > state.xp) {
              next.xp = p.xp
              next.level = Math.floor(p.xp / 500) + 1
            }
            if (typeof p.level === 'number' && p.level > state.level) {
              next.level = p.level
            }
            if (typeof p.streak === 'number' && p.streak > state.streak) {
              next.streak = p.streak
            }
          }

          if (Array.isArray(payload.verseBookmarks)) {
            const merged = [...state.bookmarkedVerses]
            for (const v of payload.verseBookmarks) {
              if (
                Number.isInteger(v.surah_id) &&
                Number.isInteger(v.verse_number) &&
                !merged.some(
                  (b) => b.surahId === v.surah_id && b.verseNumber === v.verse_number
                )
              ) {
                merged.push({ surahId: v.surah_id, verseNumber: v.verse_number })
              }
            }
            next.bookmarkedVerses = merged
          }

          if (Array.isArray(payload.surahBookmarks)) {
            const merged = [...state.bookmarkedSurahs]
            for (const s of payload.surahBookmarks) {
              if (
                Number.isInteger(s.surah_id) &&
                !merged.some((b) => b.surahId === s.surah_id)
              ) {
                merged.push({ surahId: s.surah_id })
              }
            }
            next.bookmarkedSurahs = merged
          }

          // Local-first reading: only seed when this device has no saved position yet.
          if (state.lastReadSurah === null && payload.reading) {
            const r = payload.reading
            if (Number.isInteger(r.surah_id) && r.surah_id >= 1 && r.surah_id <= 114) {
              const surah = SURAH_LIST.find((s) => s.id === r.surah_id)
              next.lastReadSurah = r.surah_id
              next.lastReadAyah =
                Number.isInteger(r.verse_number) && r.verse_number >= 1 ? r.verse_number : 1
              next.lastReadSurahName =
                r.surah_name?.trim() || surah?.nameMs || state.lastReadSurahName
            }
          }

          if (typeof payload.tasbihTotal === 'number' && payload.tasbihTotal > state.tasbihTotal) {
            next.tasbihTotal = payload.tasbihTotal
          }

          if (Array.isArray(payload.iqraProgress)) {
            const merged = [...state.iqraCompletedPages]
            const completed = payload.iqraProgress.filter(
              (p) =>
                p.completed === true &&
                Number.isInteger(p.book_number) &&
                Number.isInteger(p.page_number)
            )
            for (const p of completed) {
              const key = `${p.book_number}-${p.page_number}`
              if (!merged.includes(key)) merged.push(key)
            }
            next.iqraCompletedPages = merged
            // Seed current page only when this device has no local Iqra progress.
            if (state.iqraCompletedPages.length === 0 && completed.length > 0) {
              const latest = [...completed].sort((a, b) =>
                (b.updated_at || '').localeCompare(a.updated_at || '')
              )[0]
              next.iqraBook = latest.book_number
              next.iqraPage = latest.page_number
            }
          }

          return next
        }),

      // Bookmarks
      bookmarkedVerses: [],
      bookmarkedSurahs: [],

      // Reading state
      lastReadSurah: null,
      lastReadAyah: 1,
      lastReadSurahName: 'Al-Fatihah',
      fontSize: 'medium',

      // Tasbih
      tasbihCount: 0,
      tasbihTarget: 33,
      tasbihTotal: 0,
      incrementTasbih: () =>
        set((state) => {
          const newCount = state.tasbihCount + 1
          const newTotal = state.tasbihTotal + 1
          if (newCount >= state.tasbihTarget) {
            return { tasbihCount: 0, tasbihTotal: newTotal }
          }
          return { tasbihCount: newCount, tasbihTotal: newTotal }
        }),
      resetTasbih: () => set({ tasbihCount: 0 }),
      setTasbihTarget: (target) => set({ tasbihTarget: target }),

      // Tasbih settings
      tasbihVibration: true,
      setTasbihVibration: (v) => set({ tasbihVibration: v }),
      tasbihSound: false,
      setTasbihSound: (v) => set({ tasbihSound: v }),
      tasbihVibrationPattern: 'medium' as TasbihVibrationPattern,
      setTasbihVibrationPattern: (p) => set({ tasbihVibrationPattern: p }),
      tasbihSessions: [] as TasbihSession[],
      addTasbihSession: (session) =>
        set((state) => ({ tasbihSessions: [...state.tasbihSessions, session] })),

      // Iqra
      iqraBook: 1,
      iqraPage: 1,
      setIqraBook: (book) => set({ iqraBook: book }),
      setIqraPage: (page) => set({ iqraPage: page }),

      // IQRA Progress
      iqraCompletedPages: [] as string[],
      markIqraPageComplete: (pageKey) => {
        const { iqraCompletedPages } = get()
        if (!iqraCompletedPages.includes(pageKey)) {
          set({ iqraCompletedPages: [...iqraCompletedPages, pageKey] })
        }
      },
      isIqraPageComplete: (pageKey) => {
        return get().iqraCompletedPages.includes(pageKey)
      },

      // IQRA Tajwid Mastery
      iqraTajwidMastered: [] as string[],
      markTajwidRuleMastered: (ruleId) => {
        const { iqraTajwidMastered } = get()
        if (!iqraTajwidMastered.includes(ruleId)) {
          set({ iqraTajwidMastered: [...iqraTajwidMastered, ruleId] })
        }
      },
      toggleTajwidRuleMastered: (ruleId) => {
        const { iqraTajwidMastered } = get()
        if (iqraTajwidMastered.includes(ruleId)) {
          set({ iqraTajwidMastered: iqraTajwidMastered.filter(id => id !== ruleId) })
        } else {
          set({ iqraTajwidMastered: [...iqraTajwidMastered, ruleId] })
        }
      },
      isTajwidRuleMastered: (ruleId) => {
        return get().iqraTajwidMastered.includes(ruleId)
      },

      // IQRA Hafazan Progress
      iqraHafazanProgress: {} as Record<number, number>,
      updateIqraHafazanProgress: (surahId, verses) => {
        set((state) => ({
          iqraHafazanProgress: { ...state.iqraHafazanProgress, [surahId]: verses },
        }))
      },

      // UI
      showTasbihModal: false,
      setShowTasbihModal: (show) => set({ showTasbihModal: show }),

      // Prayer zone (JAKIM)
      selectedZone: 'WPKL01',
      setSelectedZone: (zone) => set({ selectedZone: zone }),

      // Hafazan progress (spaced repetition)
      hafazanProgress: [],
      updateHafazanVerse: (surahId, verseNumber, correct) => {
        const { hafazanProgress } = get()
        const existing = hafazanProgress.find(
          (p) => p.surahId === surahId && p.verseNumber === verseNumber
        )
        const now = Date.now()
        const currentLevel = existing?.level || 'new'
        const newLevel = getNextLevel(currentLevel, correct)
        const nextReview = now + SR_INTERVALS[newLevel]

        const updated: HafazanVerseProgress = {
          surahId,
          verseNumber,
          level: newLevel,
          lastReviewed: now,
          correctCount: (existing?.correctCount || 0) + (correct ? 1 : 0),
          incorrectCount: (existing?.incorrectCount || 0) + (correct ? 0 : 1),
          nextReview,
        }

        if (existing) {
          set({
            hafazanProgress: hafazanProgress.map((p) =>
              p.surahId === surahId && p.verseNumber === verseNumber ? updated : p
            ),
          })
        } else {
          set({
            hafazanProgress: [...hafazanProgress, updated],
          })
        }
      },
      getHafazanVerse: (surahId, verseNumber) => {
        return get().hafazanProgress.find(
          (p) => p.surahId === surahId && p.verseNumber === verseNumber
        )
      },
      getWeakVerses: () => {
        const { hafazanProgress } = get()
        return hafazanProgress.filter(
          (p) => p.level === 'learning' || p.incorrectCount > p.correctCount
        )
      },
      getDailyReviewVerses: () => {
        const now = Date.now()
        const { hafazanProgress } = get()
        return hafazanProgress.filter(
          (p) => p.level !== 'mastered' && p.nextReview <= now
        )
      },

      // Actions — Bookmarks
      toggleVerseBookmark: (surahId, verseNumber) => {
        const { bookmarkedVerses } = get()
        const existing = bookmarkedVerses.find(
          (b) => b.surahId === surahId && b.verseNumber === verseNumber
        )
        if (existing) {
          set({
            bookmarkedVerses: bookmarkedVerses.filter(
              (b) => !(b.surahId === surahId && b.verseNumber === verseNumber)
            ),
          })
        } else {
          set({
            bookmarkedVerses: [...bookmarkedVerses, { surahId, verseNumber }],
          })
        }
      },

      isVerseBookmarked: (surahId, verseNumber) => {
        return get().bookmarkedVerses.some(
          (b) => b.surahId === surahId && b.verseNumber === verseNumber
        )
      },

      toggleSurahBookmark: (surahId) => {
        const { bookmarkedSurahs } = get()
        const existing = bookmarkedSurahs.find((b) => b.surahId === surahId)
        if (existing) {
          set({
            bookmarkedSurahs: bookmarkedSurahs.filter((b) => b.surahId !== surahId),
          })
        } else {
          set({
            bookmarkedSurahs: [...bookmarkedSurahs, { surahId }],
          })
        }
      },

      isSurahBookmarked: (surahId) => {
        return get().bookmarkedSurahs.some((b) => b.surahId === surahId)
      },

      setLastRead: (surahId, verseNumber) => {
        const surah = SURAH_LIST.find((s) => s.id === surahId)
        set({
          lastReadSurah: surahId,
          lastReadAyah: verseNumber,
          lastReadSurahName: surah?.nameMs || '',
        })
      },

      setFontSize: (size) => {
        set({ fontSize: size })
      },

      // QuranTab 2026 features
      khatamPages: [] as number[],
      markPageRead: (page) => {
        const { khatamPages } = get()
        if (!khatamPages.includes(page)) {
          set({ khatamPages: [...khatamPages, page] })
        }
      },
      isPageRead: (page) => {
        return get().khatamPages.includes(page)
      },
      nightReadingMode: false,
      setNightReadingMode: (v) => set({ nightReadingMode: v }),
      arabicFontSize: 'medium' as 'small' | 'medium' | 'large' | 'x-large',
      setArabicFontSize: (size) => set({ arabicFontSize: size }),
      recentSearches: [] as string[],
      addRecentSearch: (query) => {
        const { recentSearches } = get()
        const filtered = recentSearches.filter(s => s !== query).slice(0, 9)
        set({ recentSearches: [query, ...filtered] })
      },
      clearRecentSearches: () => set({ recentSearches: [] }),
      audioSleepTimer: 0,
      setAudioSleepTimer: (minutes) => set({ audioSleepTimer: minutes }),

      // Ibadah Tracker
      ibadahRecords: {},
      updateIbadahSolat: (date, waktu, completed) => {
        set((state) => {
          const record = state.ibadahRecords[date] || {
            date,
            solat: { subuh: false, zohor: false, asar: false, maghrib: false, isyak: false },
            puasa: 'none'
          }
          const existingDay = state.prayerLogs[date] || {}
          return {
            ibadahRecords: {
              ...state.ibadahRecords,
              [date]: {
                ...record,
                solat: { ...record.solat, [waktu]: completed }
              }
            },
            prayerLogs: {
              ...state.prayerLogs,
              [date]: {
                ...existingDay,
                [waktu]: completed,
              }
            }
          }
        })
      },
      updateIbadahPuasa: (date, type) => {
        set((state) => {
          const record = state.ibadahRecords[date] || {
            date,
            solat: { subuh: false, zohor: false, asar: false, maghrib: false, isyak: false },
            puasa: 'none'
          }
          return {
            ibadahRecords: {
              ...state.ibadahRecords,
              [date]: { ...record, puasa: type }
            }
          }
        })
      },
      getIbadahRecord: (date) => {
        return get().ibadahRecords[date] || {
          date,
          solat: { subuh: false, zohor: false, asar: false, maghrib: false, isyak: false },
          puasa: 'none'
        }
      },

      // Mod Uzur / Haid (Pause Prayer Streak — 100% local)
      uzurMode: {
        active: false,
        startedDate: null,
        pausedStreakValue: null,
        historyDates: [],
      },
      setUzurModeActive: (active, todayDate) =>
        set((state) => {
          const dateKey =
            todayDate ||
            new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur' }).format(new Date())
          if (active) {
            const history = state.uzurMode.historyDates.includes(dateKey)
              ? state.uzurMode.historyDates
              : [dateKey, ...state.uzurMode.historyDates].slice(0, 120)
            return {
              uzurMode: {
                active: true,
                startedDate: state.uzurMode.startedDate || dateKey,
                pausedStreakValue:
                  state.uzurMode.pausedStreakValue !== null
                    ? state.uzurMode.pausedStreakValue
                    : state.streak,
                historyDates: history,
              },
            }
          }
          // Resuming from Mod Uzur restores streak intact (never drops streak)
          const restoredStreak =
            state.uzurMode.pausedStreakValue !== null
              ? Math.max(state.streak, state.uzurMode.pausedStreakValue)
              : state.streak
          return {
            streak: restoredStreak,
            uzurMode: {
              ...state.uzurMode,
              active: false,
              startedDate: null,
              pausedStreakValue: null,
            },
          }
        }),
      toggleUzurMode: (todayDate) => {
        const current = get().uzurMode.active
        get().setUzurModeActive(!current, todayDate)
      },

      // Penjejak Qadha Puasa (100% local)
      qadhaPuasaEntries: [],
      addQadhaPuasaEntry: (entry) =>
        set((state) => {
          const days = Math.max(1, Math.min(365, Math.round(Number(entry.days) || 1)))
          const dateKey =
            entry.date?.trim() ||
            new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur' }).format(new Date())
          const nextItem: QadhaPuasaEntry = {
            id: `qadha-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            days,
            type: entry.type === 'completed' ? 'completed' : 'owed',
            reason: entry.reason?.trim() || undefined,
            date: dateKey,
            createdAt: Date.now(),
          }
          return {
            qadhaPuasaEntries: [nextItem, ...state.qadhaPuasaEntries].slice(0, 200),
          }
        }),
      deleteQadhaPuasaEntry: (id) =>
        set((state) => ({
          qadhaPuasaEntries: state.qadhaPuasaEntries.filter((item) => item.id !== id),
        })),
      getQadhaPuasaBalance: () => {
        const entries = get().qadhaPuasaEntries
        let totalOwed = 0
        let totalCompleted = 0
        for (const e of entries) {
          if (e.type === 'owed') totalOwed += e.days
          else totalCompleted += e.days
        }
        return {
          totalOwed,
          totalCompleted,
          remaining: Math.max(0, totalOwed - totalCompleted),
        }
      },

      // Penyokong Pro Framework (daily free AI/ASR quota + opt-in heavy/cloud features)
      penyokongPro: {
        dailyAiQuotaLimit: 10,
        dailyAiUsedCount: 0,
        dailyAiUsageDate: '',
        tier: 'percuma',
      },
      recordDailyAiUsage: () => {
        const today = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Kuala_Lumpur',
        }).format(new Date())
        const current = get().penyokongPro
        const usedToday = current.dailyAiUsageDate === today ? current.dailyAiUsedCount : 0
        if (current.tier === 'penyokong') {
          set({
            penyokongPro: {
              ...current,
              dailyAiUsedCount: usedToday + 1,
              dailyAiUsageDate: today,
            },
          })
          return { allowed: true, remaining: 999, limit: 999 }
        }
        if (usedToday >= current.dailyAiQuotaLimit) {
          return { allowed: false, remaining: 0, limit: current.dailyAiQuotaLimit }
        }
        const nextUsed = usedToday + 1
        set({
          penyokongPro: {
            ...current,
            dailyAiUsedCount: nextUsed,
            dailyAiUsageDate: today,
          },
        })
        return {
          allowed: true,
          remaining: Math.max(0, current.dailyAiQuotaLimit - nextUsed),
          limit: current.dailyAiQuotaLimit,
        }
      },
      setPenyokongTier: (tier) =>
        set((state) => ({
          penyokongPro: {
            ...state.penyokongPro,
            tier,
          },
        })),

      // 2027 Calm OLED & Real Progress State
      focusMode: false,
      toggleFocusMode: () => set((state) => ({ focusMode: !state.focusMode })),
      setFocusMode: (v) => set({ focusMode: v }),

      khatamMarkedVerses: [],
      toggleKhatamVerse: (key) =>
        set((state) => {
          const exists = state.khatamMarkedVerses.includes(key)
          return {
            khatamMarkedVerses: exists
              ? state.khatamMarkedVerses.filter((k) => k !== key)
              : [...state.khatamMarkedVerses, key],
          }
        }),
      markKhatamVerses: (keys) =>
        set((state) => {
          const merged = new Set([...state.khatamMarkedVerses, ...keys])
          return { khatamMarkedVerses: Array.from(merged) }
        }),

      pagesReadToday: 0,
      pagesReadDate: '',
      incrementPagesRead: (n = 1) =>
        set((state) => {
          const today = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Kuala_Lumpur',
          }).format(new Date())
          const current = state.pagesReadDate === today ? state.pagesReadToday : 0
          return {
            pagesReadToday: current + Math.max(0, n),
            pagesReadDate: today,
          }
        }),

      dailyClaimedIds: [],
      claimDailyReward: (id, xpAmount) => {
        const state = get()
        if (state.dailyClaimedIds.includes(id)) return false
        const safeXp = Number.isFinite(xpAmount) && xpAmount > 0 ? Math.floor(xpAmount) : 0
        const newXp = state.xp + safeXp
        const newLevel = Math.floor(newXp / 500) + 1
        set({
          dailyClaimedIds: [...state.dailyClaimedIds, id],
          xp: newXp,
          level: newLevel,
        })
        return true
      },

      prayerLogs: {},
      logPrayer: (date, prayer, done) =>
        set((state) => {
          const key = prayer.toLowerCase()
          const normalizedKey =
            key === 'fajr' ? 'subuh' :
            key === 'dhuhr' || key === 'zuhur' ? 'zohor' :
            key === 'asr' ? 'asar' :
            key === 'isha' ? 'isyak' : key
          const existingDay = state.prayerLogs[date] || {}
          const nextPrayerLogs = {
            ...state.prayerLogs,
            [date]: {
              ...existingDay,
              [normalizedKey]: done,
            },
          }
          const validSolatKeys: Array<keyof IbadahRecord['solat']> = ['subuh', 'zohor', 'asar', 'maghrib', 'isyak']
          if (validSolatKeys.includes(normalizedKey as keyof IbadahRecord['solat'])) {
            const k = normalizedKey as keyof IbadahRecord['solat']
            const record = state.ibadahRecords[date] || {
              date,
              solat: { subuh: false, zohor: false, asar: false, maghrib: false, isyak: false },
              puasa: 'none' as const,
            }
            return {
              prayerLogs: nextPrayerLogs,
              ibadahRecords: {
                ...state.ibadahRecords,
                [date]: {
                  ...record,
                  solat: { ...record.solat, [k]: done },
                },
              },
            }
          }
          return { prayerLogs: nextPrayerLogs }
        }),

      azanSettings: { enabled: true, soundEnabled: true, berbukaAlert: true },
      setAzanSettings: (partial) =>
        set((state) => ({
          azanSettings: { ...state.azanSettings, ...partial },
        })),
    }),
    {
      name: 'quranpulse-storage',
      version: 4,
      migrate: (persistedState: unknown, version: number) => {
        try {
          const state = (persistedState && typeof persistedState === 'object' ? { ...persistedState } : {}) as Record<string, unknown>
          if (version === 0 || !version) {
            if (state.prayerZone) {
              state.selectedZone = state.prayerZone
              delete state.prayerZone
            }
            if (state.lastReadVerse !== undefined) {
              state.lastReadAyah = state.lastReadVerse
              delete state.lastReadVerse
            }
            if (state.bookmarkedIds) {
              delete state.bookmarkedIds
            }
          }
          if (version < 2) {
            if (!Array.isArray(state.khatamMarkedVerses)) state.khatamMarkedVerses = []
            if (!Array.isArray(state.dailyClaimedIds)) state.dailyClaimedIds = []
            if (!state.prayerLogs || typeof state.prayerLogs !== 'object') state.prayerLogs = {}
            if (!state.azanSettings || typeof state.azanSettings === 'object' === false) {
              state.azanSettings = { enabled: true, soundEnabled: true, berbukaAlert: true }
            }
            if (typeof state.focusMode !== 'boolean') state.focusMode = false
            if (typeof state.pagesReadToday !== 'number') state.pagesReadToday = 0
            if (typeof state.pagesReadDate !== 'string') state.pagesReadDate = ''
          }
          if (version < 3) {
            if (typeof state.elderlyMode !== 'boolean') state.elderlyMode = false
            if (state.language !== 'ms' && state.language !== 'en') state.language = 'ms'
            if (typeof state.onboardingCompleted !== 'boolean') state.onboardingCompleted = false
          }
          if (version < 4) {
            if (!state.uzurMode || typeof state.uzurMode !== 'object') {
              state.uzurMode = { active: false, startedDate: null, pausedStreakValue: null, historyDates: [] }
            }
            if (!Array.isArray(state.qadhaPuasaEntries)) state.qadhaPuasaEntries = []
            if (!state.penyokongPro || typeof state.penyokongPro !== 'object') {
              state.penyokongPro = {
                dailyAiQuotaLimit: 10,
                dailyAiUsedCount: 0,
                dailyAiUsageDate: '',
                tier: 'percuma',
              }
            }
          }
          return state
        } catch (error) {
          logger.error('quranpulse-store: migration gagal', error)
          return {}
        }
      },
      storage: createJSONStorage(() => {
        // Use localStorage if available, otherwise in-memory fallback
        if (typeof window !== 'undefined') {
          return {
            getItem: (key: string): string | null => {
              try {
                return localStorage.getItem(key)
              } catch (error) {
                logger.error('quranpulse-store: localStorage getItem gagal', error)
                return null
              }
            },
            setItem: (key: string, value: string): void => {
              try {
                localStorage.setItem(key, value)
              } catch (error) {
                logger.error('quranpulse-store: localStorage setItem gagal', error)
              }
            },
            removeItem: (key: string): void => {
              try {
                localStorage.removeItem(key)
              } catch (error) {
                logger.error('quranpulse-store: localStorage removeItem gagal', error)
              }
            },
          }
        }
        return {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        }
      }),
      partialize: (state) => ({
        // Persist these fields to localStorage
        userName: state.userName,
        xp: state.xp,
        level: state.level,
        streak: state.streak,
        bookmarkedVerses: state.bookmarkedVerses,
        bookmarkedSurahs: state.bookmarkedSurahs,
        lastReadSurah: state.lastReadSurah,
        lastReadAyah: state.lastReadAyah,
        lastReadSurahName: state.lastReadSurahName,
        fontSize: state.fontSize,
        tasbihTotal: state.tasbihTotal,
        tasbihVibration: state.tasbihVibration,
        tasbihSound: state.tasbihSound,
        tasbihVibrationPattern: state.tasbihVibrationPattern,
        tasbihSessions: state.tasbihSessions,
        iqraBook: state.iqraBook,
        iqraPage: state.iqraPage,
        iqraCompletedPages: state.iqraCompletedPages,
        iqraTajwidMastered: state.iqraTajwidMastered,
        iqraHafazanProgress: state.iqraHafazanProgress,
        selectedZone: state.selectedZone,
        hafazanProgress: state.hafazanProgress,
        khatamPages: state.khatamPages,
        nightReadingMode: state.nightReadingMode,
        arabicFontSize: state.arabicFontSize,
        recentSearches: state.recentSearches,
        audioSleepTimer: state.audioSleepTimer,
        ibadahRecords: state.ibadahRecords,
        focusMode: state.focusMode,
        khatamMarkedVerses: state.khatamMarkedVerses,
        pagesReadToday: state.pagesReadToday,
        pagesReadDate: state.pagesReadDate,
        dailyClaimedIds: state.dailyClaimedIds,
        prayerLogs: state.prayerLogs,
        azanSettings: state.azanSettings,
        elderlyMode: state.elderlyMode,
        language: state.language,
        onboardingCompleted: state.onboardingCompleted,
        uzurMode: state.uzurMode,
        qadhaPuasaEntries: state.qadhaPuasaEntries,
        penyokongPro: state.penyokongPro,
      }),
    }
  )
)

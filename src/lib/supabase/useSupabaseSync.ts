'use client'

import { useEffect, useRef, useState } from 'react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { apiUrl } from '@/lib/api-client'

const MAX_XP_PER_CALL = 100

interface SyncResult<T = unknown> {
  ok: boolean
  status: number
  data?: T
  error?: string
}

/**
 * Returns the current browser session if Supabase is configured.
 * Used to make every sync helper a silent no-op for local-only / logged-out users
 * instead of spamming 401 responses at the API routes.
 */
async function hasActiveSession(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false
  try {
    const supabase = createClient()
    const { data } = await supabase.auth.getSession()
    return !!data.session
  } catch {
    return false
  }
}

/**
 * Clean async helpers for syncing individual domains to `/api/supabase/*`.
 * Return `{ ok, status, data, error }` cleanly without throwing or faking success.
 */
async function postJson<T = unknown>(
  url: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  body: Record<string, unknown>
): Promise<SyncResult<T>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, status: 503, error: 'Supabase not configured' }
  }
  if (!(await hasActiveSession())) {
    return { ok: false, status: 401, error: 'Not authenticated' }
  }
  try {
    const res = await fetch(apiUrl(url), {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const json = await res.json().catch(() => null)
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: json?.error || `HTTP ${res.status}`,
      }
    }
    return { ok: true, status: res.status, data: json as T }
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Network error',
    }
  }
}

async function getJson<T = unknown>(url: string): Promise<SyncResult<T>> {
  if (!isSupabaseConfigured()) {
    return { ok: false, status: 503, error: 'Supabase not configured' }
  }
  if (!(await hasActiveSession())) {
    return { ok: false, status: 401, error: 'Not authenticated' }
  }
  try {
    const res = await fetch(apiUrl(url))
    const json = await res.json().catch(() => null)
    if (!res.ok) {
      return { ok: false, status: res.status, error: json?.error || `HTTP ${res.status}` }
    }
    return { ok: true, status: res.status, data: json as T }
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Network error',
    }
  }
}

export function syncBookmarkToSupabase(
  action: 'add' | 'remove',
  type: 'verses' | 'surahs',
  surahId: number,
  verseNumber?: number
) {
  return postJson('/api/supabase/bookmarks', action === 'add' ? 'POST' : 'DELETE', {
    type,
    surah_id: surahId,
    ...(type === 'verses' ? { verse_number: verseNumber } : {}),
  })
}

export function syncChatMessageToSupabase(role: 'user' | 'assistant', content: string) {
  return postJson('/api/supabase/chat', 'POST', { role, content })
}

export function clearChatHistoryInSupabase() {
  return postJson('/api/supabase/chat', 'DELETE', {})
}

export interface RemoteChatMessage {
  id?: string
  role: 'user' | 'assistant'
  content: string
  created_at?: string
}

export async function fetchChatHistoryFromSupabase(
  limit = 50
): Promise<SyncResult<{ messages: RemoteChatMessage[] }>> {
  return getJson<{ messages: RemoteChatMessage[] }>(`/api/supabase/chat?limit=${limit}`)
}

export function syncIqraProgressToSupabase(bookNumber: number, pageNumber: number, completed: boolean) {
  return postJson('/api/supabase/iqra', 'POST', {
    book_number: bookNumber,
    page_number: pageNumber,
    completed,
  })
}

export function syncReadingProgressToSupabase(surahId: number, verseNumber: number, surahName: string) {
  return postJson('/api/supabase/reading', 'POST', {
    surah_id: surahId,
    verse_number: verseNumber,
    surah_name: surahName,
  })
}

export function syncTasbihToSupabase(count: number, target: number, total: number, dhikrText: string) {
  return postJson('/api/supabase/tasbih', 'POST', {
    count,
    target,
    total,
    dhikr_text: dhikrText,
  })
}

export async function addXpToSupabase(amount: number, source: string) {
  const res = await postJson('/api/supabase/xp', 'POST', { amount, source })

  // Fix 1: Retry once on HTTP 409 Conflict (Optimistic Concurrency Race).
  // If the retry also fails, we return the result cleanly without throwing.
  if (res.status === 409) {
    return postJson('/api/supabase/xp', 'POST', { amount, source })
  }

  return res
}

interface SyncSnapshot {
  userName: string
  fontSize: 'small' | 'medium' | 'large'
  bookmarkedVerses: Array<{ surahId: number; verseNumber: number }>
  bookmarkedSurahs: Array<{ surahId: number }>
  lastReadSurah: number | null
  lastReadAyah: number
  lastReadSurahName: string
  iqraCompletedPages: string[]
  xp: number
}

function buildSnapshot(): SyncSnapshot {
  const s = useQuranPulseStore.getState()
  return {
    userName: s.userName,
    fontSize: s.fontSize,
    bookmarkedVerses: s.bookmarkedVerses.map((b) => ({ ...b })),
    bookmarkedSurahs: s.bookmarkedSurahs.map((b) => ({ ...b })),
    lastReadSurah: s.lastReadSurah,
    lastReadAyah: s.lastReadAyah,
    lastReadSurahName: s.lastReadSurahName,
    iqraCompletedPages: [...s.iqraCompletedPages],
    xp: s.xp,
  }
}

function verseKey(v: { surahId: number; verseNumber: number }) {
  return `${v.surahId}:${v.verseNumber}`
}

function parseIqraPageKey(key: string): { book: number; page: number } | null {
  const match = /^(\d+)-(\d+)$/.exec(key)
  if (!match) return null
  const book = Number(match[1])
  const page = Number(match[2])
  if (!Number.isInteger(book) || book < 1 || book > 6) return null
  if (!Number.isInteger(page) || page < 1 || page > 50) return null
  return { book, page }
}

async function syncXpDelta(delta: number) {
  let remaining = delta
  while (remaining > 0) {
    const chunk = Math.min(remaining, MAX_XP_PER_CALL)
    await addXpToSupabase(chunk, 'app')
    remaining -= chunk
  }
}

/**
 * Hook that hydrates user data from Supabase after authentication and mirrors
 * Zustand mutations (bookmarks, reading progress, Iqra progress, XP) back to the
 * cloud. Local-first: every helper silently no-ops when Supabase is not
 * configured or the user is logged out, and hydration never deletes local data.
 */
export function useSupabaseSync() {
  const configured = typeof window !== 'undefined' && isSupabaseConfigured()
  const [userId, setUserId] = useState<string | null>(null)
  const [hydratedUserId, setHydratedUserId] = useState<string | null>(null)

  const snapshotRef = useRef<SyncSnapshot | null>(null)
  const profileTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const readingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Track auth session (login, logout, token refresh)
  useEffect(() => {
    if (!configured) return
    let cancelled = false
    const supabase = createClient()

    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!cancelled) setUserId(data.user?.id ?? null)
      })
      .catch(() => {
        if (!cancelled) setUserId(null)
      })

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id ?? null)
    })

    return () => {
      cancelled = true
      subscription.subscription.unsubscribe()
    }
  }, [configured])

  // Hydrate remote data when a user signs in; reset when they sign out
  useEffect(() => {
    if (!configured || !userId) {
      snapshotRef.current = null
      return
    }

    let cancelled = false

    async function hydrate() {
      const [profileRes, versesRes, surahsRes, readingRes, tasbihRes, iqraRes] =
        await Promise.all([
          getJson<{ profile?: Record<string, unknown> }>('/api/supabase/profile'),
          getJson<{ bookmarks?: Array<{ surah_id: number; verse_number: number }> }>(
            '/api/supabase/bookmarks?type=verses'
          ),
          getJson<{ bookmarks?: Array<{ surah_id: number }> }>(
            '/api/supabase/bookmarks?type=surahs'
          ),
          getJson<{ progress?: { surah_id: number; verse_number: number; surah_name: string } | null }>(
            '/api/supabase/reading'
          ),
          getJson<{ session?: { total?: number } | null }>('/api/supabase/tasbih'),
          getJson<{
            progress?: Array<{
              book_number: number
              page_number: number
              completed: boolean
              updated_at?: string | null
            }>
          }>('/api/supabase/iqra'),
        ])

      if (cancelled) return

      const profile = profileRes.ok ? profileRes.data?.profile : undefined
      const verseBookmarks =
        versesRes.ok && Array.isArray(versesRes.data?.bookmarks)
          ? versesRes.data!.bookmarks
          : undefined
      const surahBookmarks =
        surahsRes.ok && Array.isArray(surahsRes.data?.bookmarks)
          ? surahsRes.data!.bookmarks
          : undefined
      const reading = readingRes.ok ? readingRes.data?.progress ?? null : undefined
      const tasbihTotal =
        tasbihRes.ok && typeof tasbihRes.data?.session?.total === 'number'
          ? tasbihRes.data.session.total
          : undefined
      const iqraProgress =
        iqraRes.ok && Array.isArray(iqraRes.data?.progress)
          ? iqraRes.data!.progress
          : undefined

      useQuranPulseStore.getState().hydrateFromCloud({
        profile: profile
          ? {
              username: typeof profile.username === 'string' ? profile.username : null,
              xp: typeof profile.xp === 'number' ? profile.xp : null,
              level: typeof profile.level === 'number' ? profile.level : null,
              streak: typeof profile.streak === 'number' ? profile.streak : null,
              font_size: typeof profile.font_size === 'string' ? profile.font_size : null,
            }
          : null,
        verseBookmarks,
        surahBookmarks,
        reading,
        tasbihTotal,
        iqraProgress,
      })

      // Snapshot AFTER hydration so remote data is not echoed back as new local changes.
      snapshotRef.current = buildSnapshot()
      setHydratedUserId(userId)
    }

    hydrate()
    return () => {
      cancelled = true
    }
  }, [configured, userId])

  // Mirror local mutations to Supabase once hydrated
  useEffect(() => {
    if (!configured || !userId || hydratedUserId !== userId) return

    snapshotRef.current = buildSnapshot()

    const unsubscribe = useQuranPulseStore.subscribe((state) => {
      const previous = snapshotRef.current
      if (!previous) return
      const next: SyncSnapshot = {
        userName: state.userName,
        fontSize: state.fontSize,
        bookmarkedVerses: state.bookmarkedVerses,
        bookmarkedSurahs: state.bookmarkedSurahs,
        lastReadSurah: state.lastReadSurah,
        lastReadAyah: state.lastReadAyah,
        lastReadSurahName: state.lastReadSurahName,
        iqraCompletedPages: state.iqraCompletedPages,
        xp: state.xp,
      }
      snapshotRef.current = next

      // Profile preferences (debounced PATCH)
      if (previous.userName !== next.userName || previous.fontSize !== next.fontSize) {
        if (profileTimerRef.current) clearTimeout(profileTimerRef.current)
        profileTimerRef.current = setTimeout(() => {
          void postJson('/api/supabase/profile', 'PATCH', {
            username: next.userName,
            font_size: next.fontSize,
          })
        }, 1500)
      }

      // Bookmarks — verses
      if (!sameVerseList(previous.bookmarkedVerses, next.bookmarkedVerses)) {
        const prevSet = new Set(previous.bookmarkedVerses.map(verseKey))
        const nextSet = new Set(next.bookmarkedVerses.map(verseKey))
        for (const v of next.bookmarkedVerses) {
          if (!prevSet.has(verseKey(v))) {
            void syncBookmarkToSupabase('add', 'verses', v.surahId, v.verseNumber)
          }
        }
        for (const v of previous.bookmarkedVerses) {
          if (!nextSet.has(verseKey(v))) {
            void syncBookmarkToSupabase('remove', 'verses', v.surahId, v.verseNumber)
          }
        }
      }

      // Bookmarks — surahs
      if (!sameSurahList(previous.bookmarkedSurahs, next.bookmarkedSurahs)) {
        const prevSet = new Set(previous.bookmarkedSurahs.map((s) => s.surahId))
        const nextSet = new Set(next.bookmarkedSurahs.map((s) => s.surahId))
        for (const s of next.bookmarkedSurahs) {
          if (!prevSet.has(s.surahId)) {
            void syncBookmarkToSupabase('add', 'surahs', s.surahId)
          }
        }
        for (const s of previous.bookmarkedSurahs) {
          if (!nextSet.has(s.surahId)) {
            void syncBookmarkToSupabase('remove', 'surahs', s.surahId)
          }
        }
      }

      // Reading progress (debounced)
      if (
        next.lastReadSurah !== null &&
        (previous.lastReadSurah !== next.lastReadSurah ||
          previous.lastReadAyah !== next.lastReadAyah)
      ) {
        const surahId = next.lastReadSurah
        const verseNumber = next.lastReadAyah
        const surahName = next.lastReadSurahName.trim() || 'Al-Fatihah'
        if (readingTimerRef.current) clearTimeout(readingTimerRef.current)
        readingTimerRef.current = setTimeout(() => {
          void syncReadingProgressToSupabase(surahId, verseNumber, surahName)
        }, 1200)
      }

      // Iqra completed pages
      if (!sameStringList(previous.iqraCompletedPages, next.iqraCompletedPages)) {
        const prevSet = new Set(previous.iqraCompletedPages)
        for (const key of next.iqraCompletedPages) {
          if (prevSet.has(key)) continue
          const parsed = parseIqraPageKey(key)
          if (parsed) {
            void syncIqraProgressToSupabase(parsed.book, parsed.page, true)
          }
        }
      }

      // XP delta
      if (next.xp > previous.xp) {
        void syncXpDelta(next.xp - previous.xp)
      }
    })

    return () => {
      unsubscribe()
      if (profileTimerRef.current) {
        clearTimeout(profileTimerRef.current)
        profileTimerRef.current = null
      }
      if (readingTimerRef.current) {
        clearTimeout(readingTimerRef.current)
        readingTimerRef.current = null
      }
    }
  }, [configured, userId, hydratedUserId])

  return {
    configured,
    userId,
    hydrated: !!userId && hydratedUserId === userId,
    isCloudEnabled: configured && !!userId,
  }
}

function sameVerseList(
  a: Array<{ surahId: number; verseNumber: number }>,
  b: Array<{ surahId: number; verseNumber: number }>
) {
  // Reference equality first: Zustand preserves array identity when untouched.
  if (a === b) return true
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i].surahId !== b[i].surahId || a[i].verseNumber !== b[i].verseNumber) return false
  }
  return true
}

function sameSurahList(a: Array<{ surahId: number }>, b: Array<{ surahId: number }>) {
  if (a === b) return true
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i].surahId !== b[i].surahId) return false
  }
  return true
}

function sameStringList(a: string[], b: string[]) {
  if (a === b) return true
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false
  }
  return true
}

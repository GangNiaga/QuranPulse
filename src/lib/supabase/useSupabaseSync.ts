'use client'

import { useCallback, useEffect, useRef } from 'react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { apiUrl } from '@/lib/api-client'

/**
 * Clean async helpers for syncing individual domains to `/api/supabase/*`.
 * Return `{ ok, status, data, error }` cleanly without throwing or faking success.
 */
async function postJson<T = unknown>(
  url: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  body: Record<string, unknown>
): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, status: 503, error: 'Supabase not configured' }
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

/**
 * Hook to sync non-privileged Zustand profile preferences (`username`, `font_size`)
 * to Supabase for authenticated users.
 *
 * Waits for the initial GET load to complete before enabling debounced outbound
 * PATCH sync so mount defaults never overwrite server state.
 */
export function useSupabaseSync() {
  const userName = useQuranPulseStore((s) => s.userName)
  const fontSize = useQuranPulseStore((s) => s.fontSize)
  const setUserName = useQuranPulseStore((s) => s.setUserName)
  const addXp = useQuranPulseStore((s) => s.addXp)

  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastSyncRef = useRef<number>(0)
  const initialLoadDoneRef = useRef<boolean>(false)
  const configured = typeof window !== 'undefined' && isSupabaseConfigured()

  const syncToSupabase = useCallback(async () => {
    if (!configured || !initialLoadDoneRef.current) return

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const res = await fetch(apiUrl('/api/supabase/profile'), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: userName,
          font_size: fontSize,
        }),
      })

      if (!res.ok) {
        console.warn('[SupabaseSync] Failed to sync profile:', res.status)
      }

      lastSyncRef.current = Date.now()
    } catch (error) {
      console.warn('[SupabaseSync] Sync error:', error instanceof Error ? error.message : 'Unknown error')
    }
  }, [configured, userName, fontSize])

  // Load from Supabase first on mount before allowing outbound sync
  useEffect(() => {
    if (!configured) return
    let cancelled = false

    async function loadFromSupabase() {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user || cancelled) {
          initialLoadDoneRef.current = true
          return
        }

        const res = await fetch(apiUrl('/api/supabase/profile'))
        if (res.ok && !cancelled) {
          const { profile } = await res.json()
          if (profile) {
            if (profile.username) setUserName(profile.username)
            if (typeof profile.xp === 'number') {
              const localXp = useQuranPulseStore.getState().xp
              const diff = profile.xp - localXp
              if (diff > 0) addXp(diff)
            }
          }
        } else if (!cancelled) {
          console.warn('[SupabaseSync] Failed to load profile:', res.status)
        }
      } catch (error) {
        console.warn('[SupabaseSync] Load error:', error instanceof Error ? error.message : 'Unknown error')
      } finally {
        if (!cancelled) {
          initialLoadDoneRef.current = true
        }
      }
    }

    loadFromSupabase()
    return () => {
      cancelled = true
    }
  }, [configured, setUserName, addXp])

  // Debounced outbound sync only after initial load has finished
  useEffect(() => {
    if (!configured || !initialLoadDoneRef.current) return
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current)
    }
    syncTimeoutRef.current = setTimeout(syncToSupabase, 2000)
    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current)
      }
    }
  }, [configured, syncToSupabase, userName, fontSize])
}

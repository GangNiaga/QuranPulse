'use client'

import { useState, useMemo, useEffect, useCallback } from 'react'
import { getSurahVerses } from '@/lib/quran-data'
import {
  getOfflineSurah,
  hydrateOfflineQuranToIndexedDb,
} from '@/lib/quran/offline-store'
import { apiUrl } from '@/lib/api-client'
import type { VerseData } from './types'

interface ApiSurahAyah {
  numberInSurah: number
  text: string
  translationMs: string
  translationEn: string
}

export function useQuranSurahLoader(selectedSurah: number) {
  const [verseCache, setVerseCache] = useState<Record<number, VerseData[]>>({})
  const [isLoadingVerses, setIsLoadingVerses] = useState(false)
  const [verseError, setVerseError] = useState(false)

  const localVerses: VerseData[] = useMemo(() => {
    const raw = getSurahVerses(selectedSurah)
    return raw.map((v) => ({ ...v, translationEn: '' }))
  }, [selectedSurah])

  const verses: VerseData[] = useMemo(() => {
    const cached = verseCache[selectedSurah]
    if (cached && cached.length > 0) return cached
    return localVerses
  }, [verseCache, selectedSurah, localVerses])

  // Prime IndexedDB offline 114-surah corpus in background on mount
  useEffect(() => {
    void hydrateOfflineQuranToIndexedDb().catch(() => {})
  }, [])

  // Offline-first surah loader: checks bundled 114-surah offline store / IndexedDB first,
  // then falls back to apiUrl('/api/quran/surah')
  const fetchSurahFromApi = useCallback(async (surahId: number, signal?: AbortSignal) => {
    setIsLoadingVerses(true)
    setVerseError(false)
    try {
      const offline = await getOfflineSurah(surahId)
      if (offline && offline.ayahs.length > 0) {
        const mapped: VerseData[] = offline.ayahs.map((a) => ({
          verseNumber: a.numberInSurah,
          arabic: a.text,
          translation: a.translationMs || '',
          translationEn: a.translationEn || '',
        }))
        setVerseCache((prev) => ({ ...prev, [surahId]: mapped }))
        setVerseError(false)
        return
      }

      const res = await fetch(apiUrl(`/api/quran/surah?number=${surahId}`), { signal })
      const data = await res.json()
      if (data.success && Array.isArray(data.data?.ayahs) && data.data.ayahs.length > 0) {
        const mapped: VerseData[] = (data.data.ayahs as ApiSurahAyah[]).map((a) => ({
          verseNumber: a.numberInSurah,
          arabic: a.text,
          translation: a.translationMs || a.translationEn || '',
          translationEn: a.translationEn || '',
        }))
        setVerseCache((prev) => ({ ...prev, [surahId]: mapped }))
        setVerseError(false)
      } else {
        setVerseError(true)
      }
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        setVerseError(true)
      }
    } finally {
      setIsLoadingVerses(false)
    }
  }, [])

  useEffect(() => {
    if (verseCache[selectedSurah]?.length) return
    let cancelled = false
    const controller = new AbortController()
    const targetId = selectedSurah

    ;(async () => {
      try {
        const offline = await getOfflineSurah(targetId)
        if (!cancelled && offline && offline.ayahs.length > 0) {
          const mapped: VerseData[] = offline.ayahs.map((a) => ({
            verseNumber: a.numberInSurah,
            arabic: a.text,
            translation: a.translationMs || '',
            translationEn: a.translationEn || '',
          }))
          setVerseCache((prev) => ({ ...prev, [targetId]: mapped }))
          setVerseError(false)
          return
        }

        const res = await fetch(apiUrl(`/api/quran/surah?number=${targetId}`), {
          signal: controller.signal,
        })
        const data = await res.json()
        if (cancelled) return
        if (data.success && Array.isArray(data.data?.ayahs) && data.data.ayahs.length > 0) {
          const mapped: VerseData[] = (data.data.ayahs as ApiSurahAyah[]).map((a) => ({
            verseNumber: a.numberInSurah,
            arabic: a.text,
            translation: a.translationMs || a.translationEn || '',
            translationEn: a.translationEn || '',
          }))
          setVerseCache((prev) => ({ ...prev, [targetId]: mapped }))
          setVerseError(false)
        } else {
          setVerseError(true)
        }
      } catch (err) {
        if (!cancelled && (err as { name?: string })?.name !== 'AbortError') {
          setVerseError(true)
        }
      }
    })()

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [selectedSurah, verseCache])

  return {
    verses,
    isLoadingVerses: isLoadingVerses && verses.length === 0,
    verseError,
    fetchSurahFromApi,
  }
}

'use client'

import { useMemo, useCallback } from 'react'
import { SURAH_LIST } from '@/lib/quran-data'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import type { VerseData } from './types'

interface UseQuranBookmarksParams {
  selectedSurah: number
  verses: VerseData[]
}

export function useQuranBookmarks({ selectedSurah, verses }: UseQuranBookmarksParams) {
  // Narrow selectors (TUGAS-15): subscribe only to khatam data + actions so
  // unrelated store changes cannot recompute bookmark derivations.
  const khatamMarkedVersesRaw = useQuranPulseStore((s) => s.khatamMarkedVerses)
  const toggleKhatamVerse = useQuranPulseStore((s) => s.toggleKhatamVerse)
  const markKhatamVersesAction = useQuranPulseStore((s) => s.markKhatamVerses)
  const addXpAction = useQuranPulseStore((s) => s.addXp)

  const khatamMarkedVerses = useMemo(
    () => new Set<string>(khatamMarkedVersesRaw),
    [khatamMarkedVersesRaw]
  )

  const totalQuranVerses = 6236

  // Honest count of verses actually marked read (NOT surah index sum)
  const versesRead = khatamMarkedVerses.size

  const khatamProgress = useMemo(() => {
    return Math.min(Math.round((khatamMarkedVerses.size / totalQuranVerses) * 100), 100)
  }, [khatamMarkedVerses, totalQuranVerses])

  const toggleVerseRead = useCallback((surahId: number, verseNumber: number) => {
    toggleKhatamVerse(`${surahId}-${verseNumber}`)
  }, [toggleKhatamVerse])

  const isVerseRead = useCallback((surahId: number, verseNumber: number) => {
    return khatamMarkedVerses.has(`${surahId}-${verseNumber}`)
  }, [khatamMarkedVerses])

  const markCurrentViewAsRead = useCallback(() => {
    if (verses.length === 0) return
    const newKeys = verses
      .map(v => `${selectedSurah}-${v.verseNumber}`)
      .filter(k => !khatamMarkedVerses.has(k))
    if (newKeys.length === 0) return
    markKhatamVersesAction(newKeys)
    addXpAction(newKeys.length * 2)
  }, [verses, selectedSurah, khatamMarkedVerses, markKhatamVersesAction, addXpAction])

  // Completed juz where all verses in every surah mapped to the juz are marked read
  const khatamJuzCompleted = useMemo(() => {
    const countsBySurah = new Map<number, number>()
    for (const key of khatamMarkedVerses) {
      const [sStr] = key.split('-')
      const sId = parseInt(sStr, 10)
      if (!Number.isNaN(sId)) {
        countsBySurah.set(sId, (countsBySurah.get(sId) || 0) + 1)
      }
    }
    const juzDone = new Set<number>()
    for (let juz = 1; juz <= 30; juz++) {
      const surahsInJuz = SURAH_LIST.filter(s => s.juz.includes(juz))
      if (surahsInJuz.length === 0) continue
      const allSurahsRead = surahsInJuz.every(s => (countsBySurah.get(s.id) || 0) >= s.versesCount)
      if (allSurahsRead) juzDone.add(juz)
    }
    return juzDone
  }, [khatamMarkedVerses])

  const khatamJuzCount = khatamJuzCompleted.size

  // Juz progress computed from marked-read verses
  const getJuzProgress = useCallback((juz: number) => {
    const surahs = SURAH_LIST.filter(s => s.juz.includes(juz))
    const totalVerses = surahs.reduce((a, s) => a + s.versesCount, 0)
    if (totalVerses === 0) return 0
    const surahIds = new Set(surahs.map(s => s.id))
    let readInJuz = 0
    for (const key of khatamMarkedVerses) {
      const [sStr] = key.split('-')
      const sId = parseInt(sStr, 10)
      if (surahIds.has(sId)) readInJuz++
    }
    return Math.min(Math.round((readInJuz / totalVerses) * 100), 100)
  }, [khatamMarkedVerses])

  return {
    khatamMarkedVerses,
    khatamProgress,
    markCurrentViewAsRead,
    toggleVerseRead,
    isVerseRead,
    khatamJuzCount,
    getJuzProgress,
    totalQuranVerses,
    versesRead,
  }
}


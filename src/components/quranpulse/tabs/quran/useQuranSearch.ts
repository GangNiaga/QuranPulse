'use client'

import { useState, useMemo, useEffect, useCallback } from 'react'
import { SURAH_LIST } from '@/lib/quran-data'
import { apiUrl } from '@/lib/api-client'
import {
  matchSurahsTolerant,
  searchQuranSideBySide,
} from '@/lib/quran/quran-search'
import {
  containsArabic,
  getSurahFromAbsoluteAyah,
  type FilterType,
  type SearchResult,
} from './types'

interface ApiAyahMatch {
  number?: number
  numberInSurah?: number
  text?: string
  translationMs?: string
  translationEn?: string
}

export function useQuranSearch() {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [filter, setFilter] = useState<FilterType>('all')

  // Offline-first side-by-side Arabic + BM search with Latin-tolerant surah matching
  const handleSearch = useCallback(async (query: string) => {
    const trimmed = query.trim()
    if (trimmed.length < 2) return
    setIsSearching(true)
    setSearchError(null)

    try {
      const localMatches = await searchQuranSideBySide(trimmed, 40)
      if (localMatches.length > 0) {
        setSearchResults(localMatches)
        return
      }

      // Network fallback only when offline corpus yields no hits
      const language = containsArabic(trimmed) ? 'ar' : 'ms'
      const res = await fetch(
        apiUrl(`/api/quran/search?q=${encodeURIComponent(trimmed)}&language=${language}`)
      )
      const json = await res.json()
      if (!res.ok || !json.success) {
        setSearchResults([])
        setSearchError(json.error || 'Carian gagal. Sila cuba lagi.')
        return
      }

      const surahMatches: SearchResult[] = matchSurahsTolerant(trimmed).map((s) => ({
        type: 'surah',
        surahId: s.id,
        surahName: s.name,
        surahNameMs: s.nameMs,
        text: `${s.nameEn} · ${s.versesCount} ayat`,
        matchedIn: 'surah',
      }))

      let verseMatches: SearchResult[] = []
      if (Array.isArray(json.data)) {
        verseMatches = (json.data as ApiAyahMatch[]).map((m) => {
          const absNum = typeof m.number === 'number' ? m.number : 1
          const loc = getSurahFromAbsoluteAyah(absNum)
          const surah = SURAH_LIST.find((s) => s.id === loc.surahId)
          return {
            type: 'verse',
            surahId: loc.surahId,
            surahName: surah?.name || '',
            surahNameMs: surah?.nameMs || `Surah ${loc.surahId}`,
            verseNumber: typeof m.numberInSurah === 'number' ? m.numberInSurah : loc.verseNumber,
            arabic: m.text || '',
            translationMs: m.translationMs || m.translationEn || '',
            text: m.translationMs || m.text || m.translationEn || '',
            matchedIn: containsArabic(trimmed) ? 'arabic' : 'translation',
          }
        })
      }

      setSearchResults([...surahMatches, ...verseMatches])
    } catch {
      const fallbackSurahs: SearchResult[] = matchSurahsTolerant(trimmed).map((s) => ({
        type: 'surah',
        surahId: s.id,
        surahName: s.name,
        surahNameMs: s.nameMs,
        text: `${s.nameEn} · ${s.versesCount} ayat`,
        matchedIn: 'surah',
      }))
      setSearchResults(fallbackSurahs)
      if (fallbackSurahs.length === 0) {
        setSearchError('Tiada padanan luar talian ditemui dan sambungan carian gagal.')
      }
    } finally {
      setIsSearching(false)
    }
  }, [])

  useEffect(() => {
    if (showSearch && searchQuery.trim().length >= 2) {
      const timer = setTimeout(() => {
        void handleSearch(searchQuery)
      }, 320)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [showSearch, searchQuery, handleSearch])

  const filteredSurahs = useMemo(() => {
    let list = SURAH_LIST
    if (filter === 'meccan') list = list.filter((s) => s.revelationType === 'Meccan')
    if (filter === 'medinan') list = list.filter((s) => s.revelationType === 'Medinan')
    if (searchQuery.trim() && !showSearch) {
      const matchedIds = new Set(matchSurahsTolerant(searchQuery).map((s) => s.id))
      list = list.filter((s) => matchedIds.has(s.id))
    }
    return list
  }, [filter, searchQuery, showSearch])

  return {
    searchQuery,
    setSearchQuery,
    searchResults,
    isSearching,
    searchError,
    showSearch,
    setShowSearch,
    filter,
    setFilter,
    filteredSurahs,
  }
}

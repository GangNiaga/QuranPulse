'use client'

import { useState, useMemo, useEffect, useCallback } from 'react'
import { SURAH_LIST } from '@/lib/quran-data'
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

  // Search handler with API shape compatibility (data.data vs legacy data.results)
  const handleSearch = useCallback(async (query: string) => {
    const trimmed = query.trim()
    if (trimmed.length < 2) return
    setIsSearching(true)
    setSearchError(null)
    try {
      const language = containsArabic(trimmed) ? 'ar' : 'ms'
      const res = await fetch(`/api/quran/search?q=${encodeURIComponent(trimmed)}&language=${language}`)
      const json = await res.json()
      if (!res.ok || !json.success) {
        setSearchResults([])
        setSearchError(json.error || 'Carian gagal. Sila cuba lagi.')
        return
      }

      // First match local surah names so users can always find a surah directly
      const qLower = trimmed.toLowerCase()
      const surahMatches: SearchResult[] = SURAH_LIST.filter(s =>
        s.name.includes(trimmed) ||
        s.nameEn.toLowerCase().includes(qLower) ||
        s.nameMs.toLowerCase().includes(qLower) ||
        String(s.id) === trimmed
      ).map(s => ({
        type: 'surah' as const,
        surahId: s.id,
        surahName: s.name,
        surahNameMs: s.nameMs,
        text: `${s.nameEn} · ${s.versesCount} ayat`,
      }))

      // Map API ayah matches (new contract: json.data)
      let verseMatches: SearchResult[] = []
      if (Array.isArray(json.data)) {
        verseMatches = (json.data as ApiAyahMatch[]).map(m => {
          const absNum = typeof m.number === 'number' ? m.number : 1
          const loc = getSurahFromAbsoluteAyah(absNum)
          const surah = SURAH_LIST.find(s => s.id === loc.surahId)
          return {
            type: 'verse' as const,
            surahId: loc.surahId,
            surahName: surah?.name || '',
            surahNameMs: surah?.nameMs || `Surah ${loc.surahId}`,
            verseNumber: typeof m.numberInSurah === 'number' ? m.numberInSurah : loc.verseNumber,
            text: m.text || m.translationMs || m.translationEn || '',
          }
        })
      } else if (Array.isArray(json.results)) {
        verseMatches = json.results as SearchResult[]
      }

      setSearchResults([...surahMatches, ...verseMatches])
    } catch {
      setSearchResults([])
      setSearchError('Gagal menyambung ke perkhidmatan carian.')
    } finally {
      setIsSearching(false)
    }
  }, [])

  // Debounced search effect
  useEffect(() => {
    if (showSearch && searchQuery.trim().length >= 2) {
      const timer = setTimeout(() => {
        void handleSearch(searchQuery)
      }, 450)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [showSearch, searchQuery, handleSearch])

  // Filtered surahs for list view
  const filteredSurahs = useMemo(() => {
    let list = SURAH_LIST
    if (filter === 'meccan') list = list.filter(s => s.revelationType === 'Meccan')
    if (filter === 'medinan') list = list.filter(s => s.revelationType === 'Medinan')
    if (searchQuery && !showSearch) {
      const q = searchQuery.toLowerCase()
      list = list.filter(s =>
        s.name.includes(searchQuery) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.nameMs.toLowerCase().includes(q) ||
        s.id.toString() === q
      )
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

'use client'

import { motion } from 'framer-motion'
import { X, Loader2, AlertCircle, BookOpen } from 'lucide-react'
import type { SearchResult } from './types'

interface QuranSearchResultsProps {
  showSearch: boolean
  setShowSearch: (v: boolean) => void
  searchResults: SearchResult[]
  isSearching: boolean
  searchError?: string | null
  openSurah: (id: number, verseNumber?: number) => void
  setSearchQuery: (q: string) => void
}

export function QuranSearchResults({
  showSearch,
  setShowSearch,
  searchResults,
  isSearching,
  searchError,
  openSurah,
  setSearchQuery,
}: QuranSearchResultsProps) {
  if (!showSearch) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="mb-3 rounded-2xl overflow-hidden"
      style={{
        background: 'var(--qp-card-bg, #0a0a0a)',
        border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
      }}
    >
      <div
        className="flex items-center justify-between px-3 py-2"
        style={{ borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}
      >
        <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
          {isSearching
            ? 'Mencari Arab & Terjemahan BM...'
            : searchError
              ? 'Ralat Carian'
              : `${searchResults.length} keputusan (Arab + BM)`}
        </span>
        <button
          type="button"
          onClick={() => setShowSearch(false)}
          className="flex h-11 w-11 items-center justify-center rounded-xl cursor-pointer"
          style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
          aria-label="Tutup carian"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="max-h-[60vh] overflow-y-auto qp-scroll">
        {isSearching ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          </div>
        ) : searchError ? (
          <div className="flex items-center gap-2 px-4 py-5 text-xs text-red-500">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{searchError}</span>
          </div>
        ) : searchResults.length === 0 ? (
          <div className="text-center py-6 px-4">
            <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              Tiada keputusan ditemui. Cuba nama surah (cth: Maryam, Yasin, Al-Kahfi) atau perkataan Arab/BM.
            </p>
          </div>
        ) : (
          searchResults.map((result, i) => (
            <button
              key={`${result.type}-${result.surahId}-${result.verseNumber ?? 0}-${i}`}
              type="button"
              className="w-full min-h-[48px] text-left px-3 py-3 flex flex-col gap-2 transition-colors cursor-pointer"
              style={{ borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.08))' }}
              onClick={() => {
                openSurah(result.surahId, result.verseNumber)
                setShowSearch(false)
                setSearchQuery('')
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="flex-shrink-0 h-7 min-w-7 px-1.5 rounded-lg flex items-center justify-center text-xs font-bold"
                    style={{ background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)', color: 'var(--qp-gold, #d4af37)' }}
                  >
                    {result.type === 'surah' ? result.surahId : result.verseNumber}
                  </div>
                  <div className="truncate text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                    {result.surahNameMs}
                    {result.type === 'verse' && result.verseNumber ? ` : ${result.verseNumber}` : ''}
                  </div>
                </div>
                <span
                  className="shrink-0 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs"
                  style={{
                    background: 'var(--qp-bg-medium, #0e0e11)',
                    border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
                    color: 'var(--qp-text-secondary, #a1a1aa)',
                  }}
                >
                  <BookOpen className="h-3 w-3" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                  {result.type === 'surah' ? 'Surah' : 'Ayat'}
                </span>
              </div>

              {result.type === 'verse' && (result.arabic || result.translationMs) ? (
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-xl p-2.5"
                  style={{
                    background: 'var(--qp-bg-medium, #0e0e11)',
                    border: '1px solid var(--qp-border, rgba(255,255,255,0.08))',
                  }}
                >
                  <div className="text-xs leading-relaxed line-clamp-3" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                    {result.translationMs || result.text || '—'}
                  </div>
                  <div
                    className="font-arabic text-base text-right leading-[2] line-clamp-2"
                    style={{ color: 'var(--qp-text, #f4f4f5)' }}
                    dir="rtl"
                  >
                    {result.arabic || ''}
                  </div>
                </div>
              ) : (
                result.text && (
                  <div className="flex items-center justify-between gap-2 pl-9">
                    <p className="text-xs truncate" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                      {result.text}
                    </p>
                    <span className="font-arabic text-base shrink-0" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                      {result.surahName}
                    </span>
                  </div>
                )
              )}
            </button>
          ))
        )}
      </div>
    </motion.div>
  )
}

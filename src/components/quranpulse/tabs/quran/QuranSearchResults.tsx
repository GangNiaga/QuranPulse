'use client'

import { motion } from 'framer-motion'
import { X, Loader2, AlertCircle } from 'lucide-react'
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
      className="mb-3 rounded-xl overflow-hidden bg-[#0a0a0a] border border-zinc-800"
    >
      <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800">
        <span className="text-xs font-medium text-amber-400">
          {isSearching ? 'Mencari...' : searchError ? 'Ralat Carian' : `${searchResults.length} keputusan`}
        </span>
        <button type="button" onClick={() => setShowSearch(false)} aria-label="Tutup carian">
          <X className="h-3.5 w-3.5 text-zinc-400 hover:text-zinc-200" />
        </button>
      </div>
      <div className="max-h-[60vh] overflow-y-auto qp-scroll">
        {isSearching ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
          </div>
        ) : searchError ? (
          <div className="flex items-center gap-2 px-4 py-5 text-xs text-red-400">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{searchError}</span>
          </div>
        ) : searchResults.length === 0 ? (
          <div className="text-center py-6">
            <p className="text-xs text-zinc-500">Tiada keputusan ditemui</p>
          </div>
        ) : (
          searchResults.map((result, i) => (
            <button
              key={`${result.type}-${result.surahId}-${result.verseNumber ?? 0}-${i}`}
              type="button"
              className="w-full text-left px-3 py-2.5 flex items-start gap-2.5 border-b border-zinc-900 hover:bg-zinc-900/70 transition-colors"
              onClick={() => {
                openSurah(result.surahId, result.verseNumber)
                setShowSearch(false)
                setSearchQuery('')
              }}
            >
              <div className="flex-shrink-0 h-6 min-w-6 px-1 rounded flex items-center justify-center text-[10px] font-bold mt-0.5 bg-amber-500/15 text-amber-400">
                {result.type === 'surah' ? result.surahId : result.verseNumber}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium text-white">
                  {result.surahNameMs}
                  {result.type === 'verse' && result.verseNumber ? ` : ${result.verseNumber}` : ''}
                </div>
                {result.text && (
                  <p className="text-[11px] line-clamp-2 mt-0.5 text-zinc-400">{result.text}</p>
                )}
              </div>
            </button>
          ))
        )}
      </div>
    </motion.div>
  )
}

'use client'

import React from 'react'
import {
  Search, BookOpen, Bookmark, Mic, X,
  Grid3X3, Brain, FileText, Sparkles, Download,
} from 'lucide-react'
import type { ReadingMode, FilterType } from './types'

interface QuranHeaderProps {
  readingMode: ReadingMode
  setReadingMode: (mode: ReadingMode) => void
  setView: (view: 'list' | 'reader') => void
  searchQuery: string
  setSearchQuery: (q: string) => void
  showSearch: boolean
  setShowSearch: (v: boolean) => void
  filter: FilterType
  setFilter: (f: FilterType) => void
  showStatsBar: boolean
  onOpenVoiceSearch: () => void
  onOpenUstazAI?: () => void
  onOpenOfflineAudio?: () => void
}

const PRIMARY_MODES: { key: ReadingMode; label: string; icon: React.ReactNode }[] = [
  { key: 'surah', label: 'Surah', icon: <BookOpen className="h-4 w-4" /> },
  { key: 'mushaf', label: 'Mushaf', icon: <FileText className="h-4 w-4" /> },
  { key: 'juz', label: 'Juz', icon: <Grid3X3 className="h-4 w-4" /> },
]

const SECONDARY_MODES: { key: ReadingMode; label: string; icon: React.ReactNode }[] = [
  { key: 'bookmarks', label: 'Tanda & Nota', icon: <Bookmark className="h-4 w-4" /> },
  { key: 'hafazan', label: 'Hafazan', icon: <Brain className="h-4 w-4" /> },
  { key: 'recite', label: 'Baca', icon: <Mic className="h-4 w-4" /> },
]

export function QuranHeader({
  readingMode,
  setReadingMode,
  setView,
  searchQuery,
  setSearchQuery,
  setShowSearch,
  filter,
  setFilter,
  showStatsBar,
  onOpenVoiceSearch,
  onOpenUstazAI,
  onOpenOfflineAudio,
}: QuranHeaderProps) {
  return (
    <div className="space-y-2.5 mb-3">
      {/* Primary 3 Reading Modes: Surah · Mushaf · Juz */}
      <div
        role="tablist"
        aria-label="Mod Bacaan Al-Quran"
        className="grid grid-cols-3 gap-1.5 rounded-2xl border border-white/10 bg-[#0a0a0a] p-1"
      >
        {PRIMARY_MODES.map((tab) => {
          const active = readingMode === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'border border-[#d4af37]/50 bg-[#d4af37]/15 text-[#d4af37]'
                  : 'border border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
              onClick={() => {
                setReadingMode(tab.key)
                setView('list')
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Compact Secondary Tools + Contextual Ustaz AI (>=44px touch targets, >=12px text) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'none' }}>
        {SECONDARY_MODES.map((tab) => {
          const active = readingMode === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-[#d4af37]/45 bg-[#d4af37]/15 text-[#d4af37]'
                  : 'border-white/10 bg-[#0a0a0a] text-zinc-400 hover:text-zinc-200'
              }`}
              onClick={() => {
                setReadingMode(tab.key)
                setView('list')
              }}
            >
              {tab.icon} {tab.label}
            </button>
          )
        })}
        {onOpenOfflineAudio && (
          <button
            type="button"
            onClick={onOpenOfflineAudio}
            className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
            aria-label="Pengurus Audio & Teks Luar Talian"
          >
            <Download className="h-4 w-4" /> Offline
          </button>
        )}
        {onOpenUstazAI && (
          <button
            type="button"
            onClick={onOpenUstazAI}
            className="ml-auto flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/10 px-3 text-xs font-semibold text-[#d4af37] hover:bg-[#d4af37]/20 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" /> Tanya Ayat
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="relative">
        <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
          <Search className="h-4 w-4 text-zinc-500" />
        </div>
        <input
          type="text"
          placeholder="Cari surah (Maryam, Yasin) atau Arab/BM..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value)
            if (e.target.value.trim().length >= 2) setShowSearch(true)
          }}
          onFocus={() => {
            if (searchQuery.trim().length >= 2) setShowSearch(true)
          }}
          className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-[#0a0a0a] py-2 pl-10 pr-24 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-[#d4af37]/45"
        />
        <div className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center gap-1">
          <button
            type="button"
            onClick={onOpenVoiceSearch}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#d4af37]/25 bg-[#d4af37]/10 text-[#d4af37] hover:bg-[#d4af37]/20 cursor-pointer"
            title="Carian Suara Al-Quran"
            aria-label="Buka carian suara Al-Quran"
          >
            <Mic className="h-4 w-4" />
          </button>
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setShowSearch(false)
              }}
              className="flex h-11 w-11 items-center justify-center rounded-lg bg-zinc-900 text-zinc-400 hover:bg-red-500/20 hover:text-red-400 cursor-pointer"
              aria-label="Padam carian"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Compact Filter Pills */}
      {showStatsBar && (
        <div className="flex gap-1.5">
          {(['all', 'meccan', 'medinan'] as FilterType[]).map((f) => (
            <button
              key={f}
              type="button"
              className={`min-h-[44px] rounded-xl border px-3 text-xs font-medium transition-colors cursor-pointer ${
                filter === f
                  ? 'border-[#d4af37]/45 bg-[#d4af37]/15 text-[#d4af37]'
                  : 'border-zinc-800 bg-[#0a0a0a] text-zinc-400 hover:text-zinc-200'
              }`}
              onClick={() => setFilter(f)}
            >
              {f === 'all' ? 'Semua (114)' : f === 'meccan' ? 'Makkiyah' : 'Madaniyyah'}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

'use client'

import React from 'react'
import { motion } from 'framer-motion'
import {
  Search, BookOpen, Bookmark, Mic, X,
  Clock, Star, Trophy, Target, Grid3X3, Brain, FileText,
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
  dailyGoal: 5 | 10 | 20 | 30
  setDailyGoal: (g: 5 | 10 | 20 | 30) => void
  dailyGoalProgress: number
  pagesReadToday: number
  versesRead: number
  totalQuranVerses: number
  khatamJuzCount: number
  streak: number
  showStatsBar: boolean
  onOpenVoiceSearch: () => void
}

const MODE_TABS: { key: ReadingMode; label: string; icon: React.ReactNode }[] = [
  { key: 'surah', label: 'Surah', icon: <BookOpen className="h-3.5 w-3.5 text-amber-400" /> },
  { key: 'mushaf', label: 'Mushaf', icon: <FileText className="h-3.5 w-3.5 text-amber-400" /> },
  { key: 'juz', label: 'Juz', icon: <Grid3X3 className="h-3.5 w-3.5 text-amber-400" /> },
  { key: 'bookmarks', label: 'Tanda', icon: <Bookmark className="h-3.5 w-3.5 text-amber-400" /> },
  { key: 'hafazan', label: 'Hafazan', icon: <Brain className="h-3.5 w-3.5 text-amber-400" /> },
  { key: 'recite', label: 'Baca', icon: <Mic className="h-3.5 w-3.5 text-amber-400" /> },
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
  dailyGoal,
  setDailyGoal,
  dailyGoalProgress,
  pagesReadToday,
  versesRead,
  totalQuranVerses,
  khatamJuzCount,
  streak,
  showStatsBar,
  onOpenVoiceSearch,
}: QuranHeaderProps) {
  const khatamPct = totalQuranVerses > 0 ? Math.min(100, Math.round((versesRead / totalQuranVerses) * 100)) : 0

  return (
    <>
      {/* Mode Tabs */}
      <div className="flex gap-1.5 mb-3 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
        {MODE_TABS.map(tab => {
          const active = readingMode === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all border ${
                active
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:border-zinc-700 hover:text-zinc-200'
              }`}
              onClick={() => { setReadingMode(tab.key); setView('list') }}
            >
              {tab.icon} {tab.label}
            </button>
          )
        })}
      </div>

      {/* Search Bar */}
      <div className="relative mb-3">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
          <Search className="h-4 w-4 text-zinc-500" />
        </div>
        <input
          type="text"
          placeholder="Cari ayat, surah, terjemahan..."
          value={searchQuery}
          onChange={e => {
            setSearchQuery(e.target.value)
            if (e.target.value.trim().length >= 2) setShowSearch(true)
          }}
          onFocus={() => {
            if (searchQuery.trim().length >= 2) setShowSearch(true)
          }}
          className="w-full rounded-xl pl-10 pr-20 py-2.5 text-sm outline-none bg-[#0a0a0a] border border-zinc-800 focus:border-amber-500/40 text-zinc-100 placeholder:text-zinc-500"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenVoiceSearch}
            className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/25 hover:bg-amber-500/20 text-amber-400 transition-colors"
            title="Carian Suara Al-Quran"
            aria-label="Buka carian suara Al-Quran"
          >
            <Mic className="h-4 w-4" />
          </button>
          {searchQuery && (
            <button
              type="button"
              onClick={() => { setSearchQuery(''); setShowSearch(false) }}
              className="p-1.5 rounded-lg bg-zinc-900 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 transition-colors"
              aria-label="Padam carian"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Stats Bar */}
      {showStatsBar && (
        <div className="space-y-2 mb-3">
          {/* Daily Reading Goal */}
          <div className="rounded-xl p-3 bg-[#0a0a0a] border border-zinc-800">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <Target className="h-3.5 w-3.5 text-amber-400" />
                <span className="text-[11px] font-bold text-amber-400">Sasaran Harian</span>
              </div>
              <div className="flex items-center gap-1">
                {([5, 10, 20, 30] as const).map(g => (
                  <button
                    key={g}
                    type="button"
                    className={`px-1.5 py-0.5 rounded text-[9px] font-medium transition-all border ${
                      dailyGoal === g
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-zinc-900 text-zinc-500 border-transparent hover:text-zinc-300'
                    }`}
                    onClick={() => setDailyGoal(g)}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-2 rounded-full overflow-hidden bg-zinc-900">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-amber-600 to-amber-400"
                animate={{ width: `${Math.min((dailyGoalProgress / dailyGoal) * 100, 100)}%` }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
              />
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-[10px] text-zinc-400">{dailyGoalProgress}/{dailyGoal} muka hari ini</span>
              <span className={`text-[10px] font-medium ${dailyGoalProgress >= dailyGoal ? 'text-emerald-400' : 'text-amber-400'}`}>
                {dailyGoalProgress >= dailyGoal ? 'Tercapai' : `${Math.round((dailyGoalProgress / dailyGoal) * 100)}%`}
              </span>
            </div>
          </div>

          {/* Stats Row */}
          <div className="flex gap-2">
            <div className="flex-1 rounded-xl p-2.5 bg-[#0a0a0a] border border-zinc-800">
              <div className="flex items-center gap-1.5 mb-1.5">
                <Trophy className="h-3 w-3 text-amber-400" />
                <span className="text-[10px] font-bold tracking-wide text-amber-400">Khatam</span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden bg-zinc-900">
                <div
                  className="h-full rounded-full transition-all bg-gradient-to-r from-amber-600 to-amber-400"
                  style={{ width: `${khatamPct}%` }}
                />
              </div>
              <div className="text-[10px] mt-1 text-zinc-400">
                {versesRead} ayat · {khatamJuzCount}/30 Juz
              </div>
            </div>
            <div className="flex-1 rounded-xl p-2.5 bg-[#0a0a0a] border border-zinc-800">
              <div className="flex items-center gap-1.5 mb-1.5">
                <Star className="h-3 w-3 text-amber-400" />
                <span className="text-[10px] font-bold tracking-wide text-zinc-300">Hari Ini</span>
              </div>
              <div className="text-sm font-bold text-white">{pagesReadToday}</div>
              <div className="text-[10px] text-zinc-500">muka dibaca</div>
            </div>
            <div className="flex-1 rounded-xl p-2.5 bg-[#0a0a0a] border border-zinc-800">
              <div className="flex items-center gap-1.5 mb-1.5">
                <Clock className="h-3 w-3 text-amber-400" />
                <span className="text-[10px] font-bold tracking-wide text-zinc-300">Streak</span>
              </div>
              <div className="text-sm font-bold text-white">{streak}</div>
              <div className="text-[10px] text-zinc-500">hari berturut</div>
            </div>
          </div>
        </div>
      )}

      {/* Filter buttons */}
      {showStatsBar && (
        <div className="flex gap-2 mb-3">
          {(['all', 'meccan', 'medinan'] as FilterType[]).map(f => (
            <button
              key={f}
              type="button"
              className={`px-3 py-1 rounded-lg text-xs border transition-colors ${
                filter === f
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  : 'bg-[#0a0a0a] text-zinc-400 border-zinc-800 hover:text-zinc-200'
              }`}
              onClick={() => setFilter(f)}
            >
              {f === 'all' ? 'Semua' : f === 'meccan' ? 'Makkiyah' : 'Madaniyyah'}
            </button>
          ))}
        </div>
      )}
    </>
  )
}

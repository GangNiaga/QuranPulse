'use client'

import React from 'react'
import {
  Search, BookOpen, Bookmark, Mic, X, Command,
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
  onOpenQuickJump?: () => void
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
  onOpenQuickJump,
  onOpenUstazAI,
  onOpenOfflineAudio,
}: QuranHeaderProps) {
  return (
    <div className="space-y-2.5 mb-3">
      {/* Primary 3 Reading Modes: Surah · Mushaf · Juz */}
      <div
        role="tablist"
        aria-label="Mod Bacaan Al-Quran"
        className="glass-v7 grid grid-cols-3 gap-1.5 rounded-2xl p-1"
        style={{
          background: 'var(--qp-card-bg, #0a0a0a)',
          border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
        }}
      >
        {PRIMARY_MODES.map((tab) => {
          const active = readingMode === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              className="qp-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-all cursor-pointer"
              style={
                active
                  ? {
                      border: '1px solid rgba(212, 175, 55, 0.5)',
                      background: 'rgba(212, 175, 55, 0.16)',
                      color: 'var(--qp-gold, #d4af37)',
                    }
                  : {
                      border: '1px solid transparent',
                      color: 'var(--qp-text-secondary, #a1a1aa)',
                    }
              }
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

      {/* Compact Secondary Tools + Quick-Jump + Offline + Ustaz AI */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'none' }}>
        {onOpenQuickJump && (
          <button
            type="button"
            onClick={onOpenQuickJump}
            className="qp-press flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold cursor-pointer"
            style={{
              background: 'rgba(212, 175, 55, 0.14)',
              border: '1px solid rgba(212, 175, 55, 0.4)',
              color: 'var(--qp-gold, #d4af37)',
            }}
            aria-label="Lompat Pantas (Ctrl+K)"
          >
            <Command className="h-3.5 w-3.5" />
            <span>Lompat Pantas</span>
            <kbd
              className="hidden sm:inline-block rounded px-1.5 py-0.5 text-[11px] font-mono"
              style={{
                background: 'var(--qp-bg-medium, #0a0a0a)',
                border: '1px solid var(--qp-border, rgba(255,255,255,0.12))',
              }}
            >
              Ctrl+K
            </kbd>
          </button>
        )}

        {SECONDARY_MODES.map((tab) => {
          const active = readingMode === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              className="qp-press flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-colors cursor-pointer"
              style={
                active
                  ? {
                      border: '1px solid rgba(212, 175, 55, 0.45)',
                      background: 'rgba(212, 175, 55, 0.16)',
                      color: 'var(--qp-gold, #d4af37)',
                    }
                  : {
                      border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
                      background: 'var(--qp-card-bg, #0a0a0a)',
                      color: 'var(--qp-text-secondary, #a1a1aa)',
                    }
              }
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
            className="qp-press flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold cursor-pointer"
            style={{
              border: '1px solid rgba(27, 107, 90, 0.35)',
              background: 'rgba(27, 107, 90, 0.14)',
              color: 'var(--qp-accent, #10b981)',
            }}
            aria-label="Pengurus Audio & Teks Luar Talian"
          >
            <Download className="h-4 w-4" /> Offline
          </button>
        )}

        {onOpenUstazAI && (
          <button
            type="button"
            onClick={onOpenUstazAI}
            className="qp-press ml-auto flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold cursor-pointer"
            style={{
              border: '1px solid rgba(212, 175, 55, 0.35)',
              background: 'rgba(212, 175, 55, 0.12)',
              color: 'var(--qp-gold, #d4af37)',
            }}
          >
            <Sparkles className="h-4 w-4" /> Tanya Ayat
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="relative">
        <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
          <Search className="h-4 w-4" style={{ color: 'var(--qp-text-muted, #71717a)' }} />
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
          className="min-h-[44px] w-full rounded-xl py-2 pl-10 pr-24 text-sm outline-none placeholder:opacity-60"
          style={{
            background: 'var(--qp-card-bg, #0a0a0a)',
            border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
            color: 'var(--qp-text, #f4f4f5)',
          }}
        />
        <div className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center gap-1">
          <button
            type="button"
            onClick={onOpenVoiceSearch}
            className="qp-press flex h-11 w-11 items-center justify-center rounded-lg cursor-pointer"
            style={{
              border: '1px solid rgba(212, 175, 55, 0.3)',
              background: 'rgba(212, 175, 55, 0.12)',
              color: 'var(--qp-gold, #d4af37)',
            }}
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
              className="qp-press flex h-11 w-11 items-center justify-center rounded-lg cursor-pointer"
              style={{
                background: 'var(--qp-bg-light, #141417)',
                color: 'var(--qp-text-secondary, #a1a1aa)',
              }}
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
          {(['all', 'meccan', 'medinan'] as FilterType[]).map((f) => {
            const active = filter === f
            return (
              <button
                key={f}
                type="button"
                className="qp-press min-h-[44px] rounded-xl px-3 text-xs font-medium transition-colors cursor-pointer"
                style={
                  active
                    ? {
                        border: '1px solid rgba(212, 175, 55, 0.45)',
                        background: 'rgba(212, 175, 55, 0.16)',
                        color: 'var(--qp-gold, #d4af37)',
                      }
                    : {
                        border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
                        background: 'var(--qp-card-bg, #0a0a0a)',
                        color: 'var(--qp-text-secondary, #a1a1aa)',
                      }
                }
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? 'Semua (114)' : f === 'meccan' ? 'Makkiyah' : 'Madaniyyah'}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

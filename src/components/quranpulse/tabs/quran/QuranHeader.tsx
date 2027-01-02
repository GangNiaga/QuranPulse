'use client'

import React, { useState } from 'react'
import {
  Search, BookOpen, Mic, X, Command, Grid3X3, FileText, SlidersHorizontal,
} from 'lucide-react'
import type { ReadingMode, FilterType } from './types'
import { QuranToolsSheet } from './QuranToolsSheet'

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
  { key: 'surah', label: 'Surah', icon: <BookOpen className="h-3.5 w-3.5" /> },
  { key: 'mushaf', label: 'Mushaf', icon: <FileText className="h-3.5 w-3.5" /> },
  { key: 'juz', label: 'Juz', icon: <Grid3X3 className="h-3.5 w-3.5" /> },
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
  const [toolsOpen, setToolsOpen] = useState(false)

  const isSecondaryActive =
    readingMode === 'bookmarks' || readingMode === 'hafazan' || readingMode === 'recite'

  return (
    <div className="space-y-2 mb-2.5">
      {/* Baris 1: 1 Smart Search Bar with built-in Mic + Ctrl+K Quick-Jump */}
      <div
        className="flex min-h-[44px] w-full items-center gap-1.5 rounded-2xl px-2 py-1"
        style={{
          background: 'var(--qp-card-bg, #0a0a0a)',
          border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
        }}
      >
        <Search
          className="ml-1 h-4 w-4 shrink-0"
          style={{ color: 'var(--qp-text-muted, #71717a)' }}
          aria-hidden="true"
        />
        <input
          type="text"
          placeholder="Cari surah, 2:255 atau suara"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value)
            if (e.target.value.trim().length >= 2) setShowSearch(true)
          }}
          onFocus={() => {
            if (searchQuery.trim().length >= 2) setShowSearch(true)
          }}
          className="min-h-[38px] min-w-0 flex-1 bg-transparent pr-2 text-sm outline-none placeholder:opacity-60"
          style={{ color: 'var(--qp-text, #f4f4f5)' }}
        />
        <div className="flex shrink-0 items-center gap-1">
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setShowSearch(false)
              }}
              className="qp-press flex h-10 w-10 items-center justify-center rounded-xl cursor-pointer"
              style={{ background: 'var(--qp-bg-light, #141417)', color: 'var(--qp-text-secondary, #a1a1aa)' }}
              aria-label="Padam carian"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onOpenVoiceSearch}
            className="qp-press flex h-10 w-10 items-center justify-center rounded-xl cursor-pointer"
            style={{ color: 'var(--qp-gold, #d4af37)', background: 'color-mix(in srgb, var(--qp-gold) 10%, transparent)' }}
            title="Carian Suara Al-Quran"
            aria-label="Buka carian suara Al-Quran"
          >
            <Mic className="h-4 w-4" />
          </button>
          {onOpenQuickJump && (
            <button
              type="button"
              onClick={onOpenQuickJump}
              className="qp-press flex min-h-[40px] min-w-[40px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-semibold cursor-pointer"
              style={{
                background: 'color-mix(in srgb, var(--qp-gold) 14%, transparent)',
                border: '1px solid color-mix(in srgb, var(--qp-gold) 35%, transparent)',
                color: 'var(--qp-gold, #d4af37)',
              }}
              title="Lompat Pantas (Ctrl+K)"
              aria-label="Lompat Pantas (Ctrl+K)"
            >
              <Command className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden min-[420px]:inline font-mono text-xs">Ctrl+K</span>
            </button>
          )}
        </div>
      </div>

      {/* Baris 2: 3 Clean Segments (Surah · Mushaf · Juz) + 1 Compact Alatan Button */}
      <div className="flex items-center gap-1.5">
        <div
          role="tablist"
          aria-label="Mod Bacaan Al-Quran"
          className="glass-v7 grid flex-1 grid-cols-3 gap-1 rounded-2xl p-1"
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
                className="qp-press flex min-h-[40px] items-center justify-center gap-1 rounded-xl px-1.5 text-xs font-semibold transition-all cursor-pointer"
                style={
                  active
                    ? {
                        border: '1px solid color-mix(in srgb, var(--qp-gold) 50%, transparent)',
                        background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)',
                        color: 'var(--qp-gold, #d4af37)',
                      }
                    : { border: '1px solid transparent', color: 'var(--qp-text-secondary, #a1a1aa)' }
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

        <button
          type="button"
          onClick={() => setToolsOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={toolsOpen}
          className="qp-press flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-2xl px-3 text-xs font-semibold cursor-pointer"
          style={
            isSecondaryActive
              ? {
                  border: '1px solid color-mix(in srgb, var(--qp-gold) 50%, transparent)',
                  background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)',
                  color: 'var(--qp-gold, #d4af37)',
                }
              : {
                  border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
                  background: 'var(--qp-card-bg, #0a0a0a)',
                  color: 'var(--qp-text, #f4f4f5)',
                }
          }
        >
          <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          <span>Alatan</span>
        </button>
      </div>

      <QuranToolsSheet
        open={toolsOpen}
        onClose={() => setToolsOpen(false)}
        readingMode={readingMode}
        setReadingMode={setReadingMode}
        setView={setView}
        filter={filter}
        setFilter={setFilter}
        showStatsBar={showStatsBar}
        onOpenOfflineAudio={onOpenOfflineAudio}
        onOpenUstazAI={onOpenUstazAI}
      />
    </div>
  )
}

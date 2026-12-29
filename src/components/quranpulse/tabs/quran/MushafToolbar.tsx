'use client'

import {
  ChevronLeft, ChevronRight, Eye, EyeOff, Maximize2, Minimize2, List, Sparkles,
} from 'lucide-react'
import { TAJWID_RULE_LIST } from './tajweed-utils'

interface MushafToolbarProps {
  mushafPage: number
  totalPages: number
  setMushafPage: (page: number) => void
  primarySurahId: number
  currentJuz?: number
  sourceLabel: 'offline-bundled' | 'api-page' | 'surah-fallback'
  isFocusMode: boolean
  toggleFocus: () => void
  hideMode: boolean
  onToggleHideMode: () => void
  onRevealAll: () => void
  onBlurAll: () => void
  showTajwid: boolean
  setShowTajwid: (v: boolean) => void
  onSwitchToAyatView: (surahId: number) => void
  onResetRevealed: () => void
}

export function MushafToolbar({
  mushafPage,
  totalPages,
  setMushafPage,
  primarySurahId,
  currentJuz,
  sourceLabel,
  isFocusMode,
  toggleFocus,
  hideMode,
  onToggleHideMode,
  onRevealAll,
  onBlurAll,
  showTajwid,
  setShowTajwid,
  onSwitchToAyatView,
  onResetRevealed,
}: MushafToolbarProps) {
  return (
    <>
      {!isFocusMode && (
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => onSwitchToAyatView(primarySurahId)}
              className="min-h-[44px] flex items-center gap-1.5 px-3 rounded-xl text-xs font-medium border border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-[#d4af37]/40 transition-colors cursor-pointer"
            >
              <List className="h-4 w-4 text-[#d4af37]" />
              Ayat / Kata BM
            </button>
            <button
              type="button"
              onClick={onToggleHideMode}
              className={`min-h-[44px] flex items-center gap-1.5 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                hideMode
                  ? 'bg-[#d4af37]/15 border-[#d4af37]/40 text-[#d4af37]'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-300'
              }`}
            >
              {hideMode ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              {hideMode ? 'Tutup Aktif' : 'Uji Hafazan'}
            </button>
            <button
              type="button"
              onClick={() => setShowTajwid(!showTajwid)}
              className={`min-h-[44px] flex items-center gap-1.5 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                showTajwid
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-300'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              Tajwid
            </button>
          </div>

          <button
            type="button"
            onClick={toggleFocus}
            className="min-h-[44px] flex items-center gap-1.5 px-3 rounded-xl text-xs font-medium border border-zinc-800 bg-zinc-900 text-zinc-300 cursor-pointer"
          >
            <Maximize2 className="h-4 w-4" />
            Fokus
          </button>
        </div>
      )}

      {isFocusMode && (
        <div className="flex items-center justify-between px-1">
          <span className="text-xs text-zinc-400">
            Muka {mushafPage}/{totalPages} {currentJuz ? `· Juz ${currentJuz}` : ''}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleHideMode}
              className="min-h-[44px] flex items-center gap-1 px-3 rounded-xl text-xs border border-zinc-800 bg-zinc-900 text-zinc-300 cursor-pointer"
            >
              {hideMode ? <Eye className="h-4 w-4 text-[#d4af37]" /> : <EyeOff className="h-4 w-4" />}
              {hideMode ? 'Tutup' : 'Kabur'}
            </button>
            <button
              type="button"
              onClick={toggleFocus}
              className="min-h-[44px] flex items-center gap-1 px-3 rounded-xl text-xs border border-[#d4af37]/40 bg-[#d4af37]/10 text-[#d4af37] cursor-pointer"
            >
              <Minimize2 className="h-4 w-4" /> Keluar Fokus
            </button>
          </div>
        </div>
      )}

      {/* Page Navigation Bar */}
      <div
        className="glass-v7 flex items-center justify-between rounded-xl px-3 py-2"
        style={{
          background: 'var(--qp-card-bg, #0a0a0a)',
          border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
        }}
      >
        <button
          type="button"
          onClick={() => { setMushafPage(Math.max(1, mushafPage - 1)); onResetRevealed() }}
          disabled={mushafPage <= 1}
          className="qp-press flex h-11 w-11 items-center justify-center rounded-xl disabled:opacity-30 cursor-pointer"
          style={{
            background: 'var(--qp-bg-light, #141417)',
            border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
            color: 'var(--qp-text, #f4f4f5)',
          }}
          aria-label="Muka surat sebelumnya"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="text-center px-2">
          <div className="qp-tabular text-sm font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            Muka {mushafPage}{' '}
            <span className="font-normal" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>/ {totalPages}</span>
          </div>
          <div className="text-xs" style={{ color: 'var(--qp-gold, #d4af37)' }}>
            {currentJuz ? `Juz ${currentJuz} · ` : ''}
            {sourceLabel === 'offline-bundled'
              ? 'Rasm Uthmani luar talian'
              : sourceLabel === 'api-page'
                ? 'Rasm Uthmani (API)'
                : 'Sandaran surah semasa'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => { setMushafPage(Math.min(totalPages, mushafPage + 1)); onResetRevealed() }}
          disabled={mushafPage >= totalPages}
          className="qp-press flex h-11 w-11 items-center justify-center rounded-xl disabled:opacity-30 cursor-pointer"
          style={{
            background: 'var(--qp-bg-light, #141417)',
            border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
            color: 'var(--qp-text, #f4f4f5)',
          }}
          aria-label="Muka surat seterusnya"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {showTajwid && !isFocusMode && (
        <div className="flex flex-wrap gap-2 px-3 py-2 rounded-xl border border-zinc-800 bg-zinc-950">
          {TAJWID_RULE_LIST.map((rule) => (
            <div key={rule.key} className="flex items-center gap-1.5" title={rule.description}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: rule.color }} />
              <span className="text-xs text-zinc-300">{rule.label}</span>
            </div>
          ))}
        </div>
      )}

      {hideMode && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/5 text-xs text-[#d4af37]">
          <span>Ketik ayat kabur untuk dedahkan</span>
          <div className="flex gap-3">
            <button type="button" onClick={onRevealAll} className="underline cursor-pointer">
              Dedah Semua
            </button>
            <button type="button" onClick={onBlurAll} className="underline cursor-pointer">
              Kabur Semua
            </button>
          </div>
        </div>
      )}
    </>
  )
}

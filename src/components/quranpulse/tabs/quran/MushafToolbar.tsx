'use client'

import { useState } from 'react'
import {
  ChevronLeft, ChevronRight, Eye, EyeOff, Maximize2, Minimize2, List, Sparkles, SlidersHorizontal,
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
  onBackToList?: () => void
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
  onBackToList,
  onResetRevealed,
}: MushafToolbarProps) {
  const [toolsOpen, setToolsOpen] = useState(false)
  const activeToolCount = (hideMode ? 1 : 0) + (showTajwid ? 1 : 0)

  const chipStyle = {
    background: 'var(--qp-bg-light, #141417)',
    border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
    color: 'var(--qp-text, #f4f4f5)',
  }

  return (
    <>
      {/* Slim Sticky Single-Row Mushaf Top Bar (direct child of Mushaf column) */}
      <div
        className="sticky top-0 z-20 flex items-center justify-between gap-1 rounded-2xl px-2 py-1 backdrop-blur-md"
        style={{
          background: 'color-mix(in srgb, var(--qp-bg-deep, #050505) 92%, transparent)',
          border: '1px solid var(--qp-border, rgba(255,255,255,0.08))',
        }}
      >
        {isFocusMode ? (
          <>
            <span className="qp-tabular text-xs font-medium" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              Muka {mushafPage}/{totalPages} {currentJuz ? `· Juz ${currentJuz}` : ''}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleHideMode}
                className="qp-press min-h-[44px] flex items-center gap-1 px-3 rounded-xl text-xs cursor-pointer"
                style={
                  hideMode
                    ? { background: 'color-mix(in srgb, var(--qp-gold) 15%, transparent)', border: '1px solid color-mix(in srgb, var(--qp-gold) 45%, transparent)', color: 'var(--qp-gold, #d4af37)' }
                    : chipStyle
                }
              >
                {hideMode ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                {hideMode ? 'Tutup' : 'Kabur'}
              </button>
              <button
                type="button"
                onClick={toggleFocus}
                className="qp-press min-h-[44px] flex items-center gap-1 px-3 rounded-xl text-xs font-semibold cursor-pointer"
                style={{
                  background: 'color-mix(in srgb, var(--qp-gold) 14%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--qp-gold) 45%, transparent)',
                  color: 'var(--qp-gold, #d4af37)',
                }}
              >
                <Minimize2 className="h-4 w-4" /> Keluar
              </button>
            </div>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onBackToList ?? (() => onSwitchToAyatView(primarySurahId))}
              className="qp-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl cursor-pointer"
              style={{
                background: 'var(--qp-bg-light, #141417)',
                border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
                color: 'var(--qp-gold, #d4af37)',
              }}
              title="Kembali ke Senarai Surah"
              aria-label="Kembali ke senarai surah"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                onClick={() => { setMushafPage(Math.max(1, mushafPage - 1)); onResetRevealed() }}
                disabled={mushafPage <= 1}
                className="qp-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl disabled:opacity-30 cursor-pointer"
                style={chipStyle}
                aria-label="Muka surat sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="text-center px-1 min-w-0">
                <div className="qp-tabular text-xs font-semibold whitespace-nowrap" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                  Muka {mushafPage}
                  <span className="font-normal" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>/{totalPages}</span>
                </div>
                <div className="truncate text-xs" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                  {currentJuz ? `Juz ${currentJuz}` : sourceLabel === 'offline-bundled' ? 'Luar talian' : 'Mushaf'}
                </div>
              </div>

              <button
                type="button"
                onClick={() => { setMushafPage(Math.min(totalPages, mushafPage + 1)); onResetRevealed() }}
                disabled={mushafPage >= totalPages}
                className="qp-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl disabled:opacity-30 cursor-pointer"
                style={chipStyle}
                aria-label="Muka surat seterusnya"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setToolsOpen((v) => !v)}
              className="qp-press flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold cursor-pointer"
              style={
                toolsOpen || activeToolCount > 0
                  ? { background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)', border: '1px solid color-mix(in srgb, var(--qp-gold) 45%, transparent)', color: 'var(--qp-gold, #d4af37)' }
                  : chipStyle
              }
              aria-expanded={toolsOpen}
              aria-label="Alatan Mushaf"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Alat{activeToolCount > 0 ? ` (${activeToolCount})` : ''}</span>
            </button>
          </>
        )}
      </div>

      {/* Collapsible Compact Mushaf Tools Panel */}
      {!isFocusMode && toolsOpen && (
        <div
          className="grid grid-cols-2 gap-1.5 rounded-2xl p-2"
          style={{
            background: 'var(--qp-card-bg, #0a0a0a)',
            border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
          }}
        >
          <button
            type="button"
            onClick={() => onSwitchToAyatView(primarySurahId)}
            className="qp-press min-h-[44px] flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-medium cursor-pointer"
            style={chipStyle}
          >
            <List className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
            Mod Ayat / BM
          </button>

          <button
            type="button"
            onClick={onToggleHideMode}
            className="qp-press min-h-[44px] flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-medium cursor-pointer"
            style={
              hideMode
                ? { background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)', border: '1px solid color-mix(in srgb, var(--qp-gold) 45%, transparent)', color: 'var(--qp-gold, #d4af37)' }
                : chipStyle
            }
          >
            {hideMode ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            {hideMode ? 'Tutup Aktif' : 'Uji Hafazan'}
          </button>

          <button
            type="button"
            onClick={() => setShowTajwid(!showTajwid)}
            className="qp-press min-h-[44px] flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-medium cursor-pointer"
            style={
              showTajwid
                ? { background: 'rgba(27,107,90,0.18)', border: '1px solid rgba(27,107,90,0.45)', color: 'var(--qp-accent, #10b981)' }
                : chipStyle
            }
          >
            <Sparkles className="h-4 w-4" />
            Tajwid
          </button>

          <button
            type="button"
            onClick={() => { setToolsOpen(false); toggleFocus() }}
            className="qp-press min-h-[44px] flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-medium cursor-pointer"
            style={chipStyle}
          >
            <Maximize2 className="h-4 w-4" />
            Mod Fokus
          </button>
        </div>
      )}

      {showTajwid && !isFocusMode && (
        <div
          className="flex flex-wrap gap-2 px-3 py-2 rounded-xl"
          style={{
            background: 'var(--qp-card-bg, #0a0a0a)',
            border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
          }}
        >
          {TAJWID_RULE_LIST.map((rule) => (
            <div key={rule.key} className="flex items-center gap-1.5" title={rule.description}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: rule.color }} />
              <span className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>{rule.label}</span>
            </div>
          ))}
        </div>
      )}

      {hideMode && (
        <div
          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs"
          style={{
            border: '1px solid color-mix(in srgb, var(--qp-gold) 35%, transparent)',
            background: 'color-mix(in srgb, var(--qp-gold) 8%, transparent)',
            color: 'var(--qp-gold, #d4af37)',
          }}
        >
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

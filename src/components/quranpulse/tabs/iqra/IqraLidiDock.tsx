'use client'

import React from 'react'
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Flag,
  RotateCcw,
  Volume2,
} from 'lucide-react'
import type { IqraBookTheme, IqraCell } from '@/lib/iqra-book-data'
import { AudioPulseRing, AudioWaveform } from '@/components/quranpulse/AudioWaveform'

interface IqraLidiDockProps {
  theme: IqraBookTheme
  page: number
  pageKey: string
  totalCells: number
  pointerIdx: number
  currentCell: IqraCell | undefined
  currentCellStuck: boolean
  stuckOnPage: IqraCell[]
  markStuckMode: boolean
  playingAudio: string | null
  cellIndexMap: Map<string, number>
  onToggleMarkStuckMode: () => void
  onStepPointer: (delta: 1 | -1) => void
  onPlayAudio: (text: string, id: string, speed?: number) => void
  onToggleStuck: (cellId: string) => void
  onClearStuckPage: () => void
  onJumpToCell: (idx: number, cell: IqraCell) => void
  onSelectPage: (page: number) => void
  onOpenProgressCard: (stuckCount: number) => void
}

export function IqraLidiDock({
  theme,
  page,
  pageKey,
  totalCells,
  pointerIdx,
  currentCell,
  currentCellStuck,
  stuckOnPage,
  markStuckMode,
  playingAudio,
  cellIndexMap,
  onToggleMarkStuckMode,
  onStepPointer,
  onPlayAudio,
  onToggleStuck,
  onClearStuckPage,
  onJumpToCell,
  onSelectPage,
  onOpenProgressCard,
}: IqraLidiDockProps) {
  const isPointerPlaying = Boolean(
    currentCell &&
      (playingAudio === `ptr-${currentCell.id}` || playingAudio === `cell-${currentCell.id}`)
  )

  return (
    <div
      className="sticky bottom-2 z-20 rounded-2xl p-3 space-y-2.5 shadow-lg backdrop-blur-md"
      style={{
        background: 'var(--qp-card-bg)',
        border: '1px solid var(--qp-accent-border)',
      }}
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-bold whitespace-nowrap" style={{ color: 'var(--qp-text)' }}>
            Penunjuk Lidi
          </span>
          <span className="text-xs tabular-nums shrink-0" style={{ color: 'var(--qp-text-muted)' }}>
            {pointerIdx + 1}/{Math.max(1, totalCells)}
          </span>
          {currentCell && (
            <span
              dir="rtl"
              lang="ar"
              className="font-arabic text-base font-bold px-2 py-0.5 rounded-lg truncate"
              style={{ background: 'var(--qp-accent-soft)', color: 'var(--qp-gold)' }}
            >
              {currentCell.arabic}
            </span>
          )}
          <AudioWaveform
            active={Boolean(playingAudio)}
            bars={6}
            size="xs"
            color="var(--qp-gold)"
            mutedColor="var(--qp-border)"
            seed={`lidi-${pageKey}-${currentCell?.id ?? pointerIdx}`}
            className="hidden sm:inline-flex shrink-0"
          />
        </div>

        <button
          type="button"
          onClick={onToggleMarkStuckMode}
          aria-pressed={markStuckMode}
          className="inline-flex items-center gap-1 px-2.5 min-h-[40px] rounded-xl text-xs leading-tight font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            background: markStuckMode ? 'var(--qp-warn-bg)' : 'var(--qp-bg-medium)',
            color: markStuckMode ? 'var(--qp-warn-text)' : 'var(--qp-text-secondary)',
            border: `1px solid ${markStuckMode ? 'var(--qp-warn-border)' : 'var(--qp-border)'}`,
          }}
        >
          <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {markStuckMode ? 'Tanda: Aktif' : 'Mod Tanda'}
        </button>
      </div>

      {/* RTL Pointer Controls: Maju (kiri) · Dengar · Sangkut · Undur (kanan) */}
      <div className="grid grid-cols-4 gap-1.5">
        <button
          type="button"
          onClick={() => onStepPointer(1)}
          aria-label="Lidi ke petak seterusnya"
          className="min-h-[44px] rounded-xl text-xs font-bold flex items-center justify-center gap-1 text-white cursor-pointer"
          style={{ background: theme.coverHex }}
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Maju</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (currentCell) onPlayAudio(currentCell.audioText, `ptr-${currentCell.id}`, 0.8)
          }}
          aria-pressed={isPointerPlaying}
          className="relative min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
          style={{
            background: isPointerPlaying ? 'var(--qp-accent-soft)' : 'var(--qp-bg-medium)',
            color: isPointerPlaying ? 'var(--qp-gold)' : 'var(--qp-text)',
            border: `1px solid ${isPointerPlaying ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
          }}
        >
          <AudioPulseRing active={isPointerPlaying} color="var(--qp-gold)" rounded="xl" subtle />
          {isPointerPlaying ? (
            <AudioWaveform active bars={4} size="xs" color="var(--qp-gold)" seed={`ptr-${currentCell?.id ?? 'c'}`} />
          ) : (
            <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span className="relative z-10">{isPointerPlaying ? 'Bunyi' : 'Dengar'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (currentCell) onToggleStuck(currentCell.id)
          }}
          aria-pressed={currentCellStuck}
          className="min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
          style={{
            background: currentCellStuck ? 'var(--qp-warn-bg)' : 'var(--qp-bg-medium)',
            color: currentCellStuck ? 'var(--qp-warn-text)' : 'var(--qp-text)',
            border: `1px solid ${currentCellStuck ? 'var(--qp-warn-border)' : 'var(--qp-border)'}`,
          }}
        >
          <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{currentCellStuck ? 'Batal' : 'Sangkut'}</span>
        </button>

        <button
          type="button"
          onClick={() => onStepPointer(-1)}
          aria-label="Lidi ke petak sebelumnya"
          className="min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
          style={{
            background: 'var(--qp-bg-medium)',
            color: 'var(--qp-text)',
            border: '1px solid var(--qp-border)',
          }}
        >
          <span>Undur</span>
          <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </div>

      {/* Page-level CBSA stuck-cell review strip */}
      {stuckOnPage.length > 0 && (
        <div
          className="rounded-xl p-2.5 space-y-2"
          style={{ background: 'var(--qp-warn-bg)', border: '1px solid var(--qp-warn-border)' }}
        >
          <div className="flex items-center justify-between gap-2 text-xs leading-tight">
            <span className="font-semibold" style={{ color: 'var(--qp-warn-text)' }}>
              Ulangan Petak Tersangkut ({stuckOnPage.length})
            </span>
            <button
              type="button"
              onClick={onClearStuckPage}
              className="inline-flex items-center gap-1 min-h-[32px] px-2 rounded-lg text-xs leading-tight font-medium cursor-pointer"
              style={{ color: 'var(--qp-text-secondary)' }}
            >
              <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
              Kosongkan
            </button>
          </div>
          <div dir="rtl" lang="ar" className="flex flex-wrap gap-1.5">
            {stuckOnPage.map((cell) => (
              <button
                key={cell.id}
                type="button"
                onClick={() => onJumpToCell(cellIndexMap.get(cell.id) ?? 0, cell)}
                className="font-arabic text-lg min-h-[40px] min-w-[40px] px-2.5 py-1 rounded-lg font-semibold cursor-pointer"
                style={{
                  background: 'var(--qp-card-bg)',
                  color: 'var(--qp-gold)',
                  border: '1px solid var(--qp-accent-border)',
                }}
              >
                {cell.arabic}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Page navigation & Kad Rekod */}
      <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t" style={{ borderColor: 'var(--qp-border)' }}>
        <button
          type="button"
          disabled={page >= theme.pages}
          onClick={() => onSelectPage(Math.min(theme.pages, page + 1))}
          className="min-h-[44px] px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer"
          style={{
            background: 'var(--qp-accent-soft)',
            color: 'var(--qp-gold)',
            border: '1px solid var(--qp-accent-border)',
          }}
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">Ms {Math.min(theme.pages, page + 1)}</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenProgressCard(stuckOnPage.length)}
          className="min-h-[44px] px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          style={{ background: 'var(--qp-gold-bright)', color: '#141417' }}
        >
          <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">Kad Rekod</span>
        </button>

        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onSelectPage(Math.max(1, page - 1))}
          className="min-h-[44px] px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer"
          style={{
            background: 'var(--qp-bg-medium)',
            color: 'var(--qp-text)',
            border: '1px solid var(--qp-border)',
          }}
        >
          <span className="truncate">Ms {Math.max(1, page - 1)}</span>
          <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

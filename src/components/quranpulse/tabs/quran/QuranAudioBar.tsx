'use client'

import { ChevronLeft, Loader2, Pause, Repeat, SkipForward, Volume2 } from 'lucide-react'
import type { RepeatMode } from './types'

interface QuranAudioBarProps {
  isPlaying: boolean
  isAudioLoading: boolean
  currentPlayingAyah: number | null
  versesCount?: number
  ayahRepeatCount: number
  currentAyahRepetition: number
  isMuallimWaiting: boolean
  muallimRemainingSec: number
  audioError: string | null
  repeatMode: RepeatMode
  prevAyah: () => void
  nextAyah: () => void
  togglePlay: () => void
  onOpenSettings: () => void
}

export function QuranAudioBar({
  isPlaying,
  isAudioLoading,
  currentPlayingAyah,
  versesCount,
  ayahRepeatCount,
  currentAyahRepetition,
  isMuallimWaiting,
  muallimRemainingSec,
  audioError,
  repeatMode,
  prevAyah,
  nextAyah,
  togglePlay,
  onOpenSettings,
}: QuranAudioBarProps) {
  if (!isPlaying) return null

  return (
    <div
      className="fixed bottom-[5.25rem] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md flex items-center justify-between gap-2 rounded-2xl px-3 py-2 shadow-2xl backdrop-blur-md"
      style={{
        background: 'color-mix(in srgb, var(--qp-card-bg, #0a0a0a) 94%, transparent)',
        border: '1px solid color-mix(in srgb, var(--qp-gold) 45%, transparent)',
      }}
    >
      <button
        type="button"
        className="qp-press flex h-11 w-11 items-center justify-center rounded-xl cursor-pointer"
        style={{ color: 'var(--qp-gold, #d4af37)' }}
        onClick={prevAyah}
        aria-label="Ayat sebelumnya"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <button
        type="button"
        className="qp-press flex h-11 w-11 items-center justify-center rounded-full cursor-pointer"
        style={{ background: 'color-mix(in srgb, var(--qp-gold) 20%, transparent)', color: 'var(--qp-gold, #d4af37)' }}
        onClick={togglePlay}
        aria-label="Jeda atau main audio"
      >
        {isAudioLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Pause className="h-5 w-5" />}
      </button>

      <button
        type="button"
        className="qp-press flex h-11 w-11 items-center justify-center rounded-xl cursor-pointer"
        style={{ color: 'var(--qp-gold, #d4af37)' }}
        onClick={nextAyah}
        aria-label="Ayat seterusnya"
      >
        <SkipForward className="h-5 w-5" />
      </button>

      <div className="flex flex-col items-center min-w-0">
        <span className="qp-tabular text-xs font-mono font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
          {currentPlayingAyah}/{versesCount || '?'}
          {ayahRepeatCount > 1 ? ` · ${currentAyahRepetition}/${ayahRepeatCount}x` : ''}
        </span>
        {isMuallimWaiting && (
          <span className="text-xs" style={{ color: 'var(--qp-accent, #10b981)' }}>
            Ulang sekarang ({muallimRemainingSec}s)
          </span>
        )}
        {audioError && <span className="text-xs text-red-500">{audioError}</span>}
      </div>

      <button
        type="button"
        className="qp-press flex h-11 w-11 items-center justify-center rounded-xl cursor-pointer"
        style={{
          background: 'var(--qp-bg-light, #141417)',
          border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
          color: repeatMode !== 'none' ? 'var(--qp-gold, #d4af37)' : 'var(--qp-text-secondary, #a1a1aa)',
        }}
        onClick={onOpenSettings}
        aria-label="Tetapan audio"
      >
        {repeatMode !== 'none' ? (
          <Repeat className="h-4 w-4" />
        ) : (
          <Volume2 className="h-4 w-4" />
        )}
      </button>
    </div>
  )
}

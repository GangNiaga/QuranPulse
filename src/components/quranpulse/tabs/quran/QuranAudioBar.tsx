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
    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl mt-3 bg-zinc-950 border border-[#d4af37]/35">
      <button
        type="button"
        className="flex h-11 w-11 items-center justify-center text-[#d4af37] cursor-pointer"
        onClick={prevAyah}
        aria-label="Ayat sebelumnya"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <button
        type="button"
        className="flex h-11 w-11 items-center justify-center rounded-full bg-[#d4af37]/20 text-[#d4af37] cursor-pointer"
        onClick={togglePlay}
        aria-label="Jeda atau main audio"
      >
        {isAudioLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Pause className="h-5 w-5" />}
      </button>

      <button
        type="button"
        className="flex h-11 w-11 items-center justify-center text-[#d4af37] cursor-pointer"
        onClick={nextAyah}
        aria-label="Ayat seterusnya"
      >
        <SkipForward className="h-5 w-5" />
      </button>

      <div className="flex flex-col items-center min-w-0">
        <span className="text-xs font-mono text-zinc-100">
          {currentPlayingAyah}/{versesCount || '?'}
          {ayahRepeatCount > 1 ? ` · ${currentAyahRepetition}/${ayahRepeatCount}x` : ''}
        </span>
        {isMuallimWaiting && (
          <span className="text-xs text-emerald-300">Ulang sekarang ({muallimRemainingSec}s)</span>
        )}
        {audioError && <span className="text-xs text-red-400">{audioError}</span>}
      </div>

      <button
        type="button"
        className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-900 text-zinc-300 cursor-pointer"
        onClick={onOpenSettings}
        aria-label="Tetapan audio"
      >
        {repeatMode !== 'none' ? (
          <Repeat className="h-4 w-4 text-[#d4af37]" />
        ) : (
          <Volume2 className="h-4 w-4" />
        )}
      </button>
    </div>
  )
}

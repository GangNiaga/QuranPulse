'use client'

import { Download, Loader2, Trash2 } from 'lucide-react'
import { SURAH_LIST, type SurahInfo } from '@/lib/quran/data'
import {
  JUZ_BOUNDARIES,
  estimateSurahSizeBytes,
  estimateJuzSizeBytes,
  formatBytesCompact,
  type AudioDownloadProgress,
} from '@/lib/quran/audio-download-manager'

export interface DownloadEntryStatus {
  complete: boolean
  bytes: number
  count: number
  total: number
}

interface OfflineAudioListProps {
  mode: 'surah' | 'juz'
  compact: boolean
  filteredSurahs: SurahInfo[]
  downloadedSurahMap: Map<number, DownloadEntryStatus>
  downloadedJuzMap: Map<number, DownloadEntryStatus>
  activeProgress: AudioDownloadProgress | null
  onSelectSurah?: (surahNumber: number) => void
  onDownloadSurah: (surahNumber: number) => void
  onDeleteSurah: (surahNumber: number) => void
  onDownloadJuz: (juzNumber: number) => void
  onDeleteJuz: (juzNumber: number) => void
}

export function OfflineAudioList({
  mode,
  compact,
  filteredSurahs,
  downloadedSurahMap,
  downloadedJuzMap,
  activeProgress,
  onSelectSurah,
  onDownloadSurah,
  onDeleteSurah,
  onDownloadJuz,
  onDeleteJuz,
}: OfflineAudioListProps) {
  return (
    <div className={`space-y-1.5 overflow-y-auto pr-0.5 ${compact ? 'max-h-[300px]' : 'max-h-[420px]'}`}>
      {mode === 'surah'
        ? filteredSurahs.map((surah) => {
            const status = downloadedSurahMap.get(surah.id)
            const isDownloadingThis =
              activeProgress?.kind === 'surah' && activeProgress.targetNumber === surah.id
            const estLabel = formatBytesCompact(status?.bytes || estimateSurahSizeBytes(surah.id))

            return (
              <div
                key={surah.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/50 px-3 py-2"
              >
                <button
                  type="button"
                  onClick={() => onSelectSurah?.(surah.id)}
                  className="min-h-[44px] min-w-0 flex-1 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-zinc-800 text-xs font-mono text-zinc-300">
                      {surah.id}
                    </span>
                    <span className="text-xs font-medium text-zinc-100 truncate">
                      {surah.nameMs}
                    </span>
                  </div>
                  <div className="mt-0.5 pl-8 text-xs text-zinc-400">
                    {surah.versesCount} ayat ·{' '}
                    {status?.complete ? `Tersimpan (${estLabel})` : `Anggaran ${estLabel}`}
                  </div>
                </button>

                {status?.complete ? (
                  <button
                    type="button"
                    onClick={() => onDeleteSurah(surah.id)}
                    disabled={Boolean(activeProgress)}
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 text-xs font-medium text-emerald-300 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300 transition-colors cursor-pointer"
                    aria-label={`Padam audio Surah ${surah.nameMs}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Padam</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onDownloadSurah(surah.id)}
                    disabled={Boolean(activeProgress)}
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800/90 px-2.5 text-xs font-medium text-zinc-100 hover:border-[#d4af37]/50 hover:bg-[#d4af37]/10 hover:text-[#d4af37] transition-colors disabled:opacity-50 cursor-pointer"
                    aria-label={`Muat turun audio Surah ${surah.nameMs}`}
                  >
                    {isDownloadingThis ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    <span>{isDownloadingThis ? `${activeProgress.percent}%` : 'Muat Turun'}</span>
                  </button>
                )}
              </div>
            )
          })
        : JUZ_BOUNDARIES.map((juz) => {
            const status = downloadedJuzMap.get(juz.number)
            const isDownloadingThis =
              activeProgress?.kind === 'juz' && activeProgress.targetNumber === juz.number
            const startSurah = SURAH_LIST.find((s) => s.id === juz.startSurah)?.nameMs || `Surah ${juz.startSurah}`
            const endSurah = SURAH_LIST.find((s) => s.id === juz.endSurah)?.nameMs || `Surah ${juz.endSurah}`
            const estLabel = formatBytesCompact(status?.bytes || estimateJuzSizeBytes(juz.number))

            return (
              <div
                key={juz.number}
                className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/50 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 px-1.5 shrink-0 items-center justify-center rounded-md bg-zinc-800 text-xs font-mono text-zinc-300">
                      J{juz.number}
                    </span>
                    <span className="text-xs font-medium text-zinc-100 truncate">
                      Juzuk {juz.number}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-400 truncate">
                    {startSurah} {juz.startAyah} – {endSurah} {juz.endAyah} ·{' '}
                    {status?.complete ? `Tersimpan (${estLabel})` : `Anggaran ${estLabel}`}
                  </div>
                </div>

                {status?.complete ? (
                  <button
                    type="button"
                    onClick={() => onDeleteJuz(juz.number)}
                    disabled={Boolean(activeProgress)}
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 text-xs font-medium text-emerald-300 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300 transition-colors cursor-pointer"
                    aria-label={`Padam audio Juzuk ${juz.number}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Padam</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onDownloadJuz(juz.number)}
                    disabled={Boolean(activeProgress)}
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800/90 px-2.5 text-xs font-medium text-zinc-100 hover:border-[#d4af37]/50 hover:bg-[#d4af37]/10 hover:text-[#d4af37] transition-colors disabled:opacity-50 cursor-pointer"
                    aria-label={`Muat turun audio Juzuk ${juz.number}`}
                  >
                    {isDownloadingThis ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    <span>{isDownloadingThis ? `${activeProgress.percent}%` : 'Muat Turun'}</span>
                  </button>
                )}
              </div>
            )
          })}
    </div>
  )
}

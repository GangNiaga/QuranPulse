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

const ROW_STYLE = {
  background: 'var(--qp-bg-medium, #0e0e11)',
  border: '1px solid var(--qp-border, rgba(255,255,255,0.08))',
}

const BADGE_STYLE = {
  background: 'var(--qp-bg-light, #141417)',
  color: 'var(--qp-text-secondary, #a1a1aa)',
}

const DL_BTN_STYLE = {
  background: 'var(--qp-bg-light, #141417)',
  border: '1px solid var(--qp-border, rgba(255,255,255,0.12))',
  color: 'var(--qp-text, #f4f4f5)',
}

const DEL_BTN_STYLE = {
  background: 'rgba(27, 107, 90, 0.14)',
  border: '1px solid rgba(27, 107, 90, 0.35)',
  color: 'var(--qp-accent, #10b981)',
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
                className="flex items-center justify-between gap-2 rounded-lg px-3 py-2"
                style={ROW_STYLE}
              >
                <button
                  type="button"
                  onClick={() => onSelectSurah?.(surah.id)}
                  className="min-h-[44px] min-w-0 flex-1 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-mono"
                      style={BADGE_STYLE}
                    >
                      {surah.id}
                    </span>
                    <span className="text-xs font-medium truncate" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                      {surah.nameMs}
                    </span>
                  </div>
                  <div className="mt-0.5 pl-8 text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                    {surah.versesCount} ayat ·{' '}
                    {status?.complete ? `Tersimpan (${estLabel})` : `Anggaran ${estLabel}`}
                  </div>
                </button>

                {status?.complete ? (
                  <button
                    type="button"
                    onClick={() => onDeleteSurah(surah.id)}
                    disabled={Boolean(activeProgress)}
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors cursor-pointer"
                    style={DEL_BTN_STYLE}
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
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
                    style={DL_BTN_STYLE}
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
                className="flex items-center justify-between gap-2 rounded-lg px-3 py-2"
                style={ROW_STYLE}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-flex h-6 px-1.5 shrink-0 items-center justify-center rounded-md text-xs font-mono"
                      style={BADGE_STYLE}
                    >
                      J{juz.number}
                    </span>
                    <span className="text-xs font-medium truncate" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                      Juzuk {juz.number}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs truncate" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                    {startSurah} {juz.startAyah} – {endSurah} {juz.endAyah} ·{' '}
                    {status?.complete ? `Tersimpan (${estLabel})` : `Anggaran ${estLabel}`}
                  </div>
                </div>

                {status?.complete ? (
                  <button
                    type="button"
                    onClick={() => onDeleteJuz(juz.number)}
                    disabled={Boolean(activeProgress)}
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors cursor-pointer"
                    style={DEL_BTN_STYLE}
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
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
                    style={DL_BTN_STYLE}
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

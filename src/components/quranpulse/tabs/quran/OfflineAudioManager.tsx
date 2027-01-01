'use client'

import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import {
  HardDrive, Search, Trash2, Volume2, X, AlertCircle,
} from 'lucide-react'
import { SURAH_LIST } from '@/lib/quran/data'
import { matchSurahsTolerant } from '@/lib/quran/quran-search'
import {
  getOfflineQuranStatus,
  hydrateOfflineQuranToIndexedDb,
  type OfflineQuranStatus,
} from '@/lib/quran/offline-store'
import {
  DEFAULT_RECITER_ID,
  downloadSurahAudio,
  downloadJuzAudio,
  deleteSurahAudio,
  deleteJuzAudio,
  clearAllDownloadedAudio,
  getAudioStorageSummary,
  formatBytesCompact,
  type AudioDownloadProgress,
  type AudioStorageSummary,
} from '@/lib/quran/audio-download-manager'
import { OfflineAudioList, type DownloadEntryStatus } from './OfflineAudioList'
import { OfflineCorpusCard } from './OfflineCorpusCard'

const AUDIO_RECITERS: Array<{ id: string; label: string }> = [
  { id: 'ar.alafasy', label: 'Mishary Rashid Alafasy' },
  { id: 'ar.husary', label: 'Mahmoud Khalil Al-Husary' },
  { id: 'ar.minshawi', label: 'Mohamed Siddiq Al-Minshawi' },
  { id: 'ar.hudhaify', label: 'Ali Al-Hudhaify' },
  { id: 'ar.mahermuaiqly', label: 'Maher Al-Muaiqly' },
]

const CARD_STYLE = { background: 'var(--qp-card-bg, #0a0a0a)', border: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }
const PANEL_STYLE = { background: 'var(--qp-bg-medium, #0e0e11)', border: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }
const INPUT_STYLE = { background: 'var(--qp-bg-light, #141417)', border: '1px solid var(--qp-border, rgba(255,255,255,0.1))', color: 'var(--qp-text, #f4f4f5)' }
const TAB_ACTIVE = { background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)', border: '1px solid color-mix(in srgb, var(--qp-gold) 40%, transparent)', color: 'var(--qp-gold, #d4af37)' }
const TAB_IDLE = { border: '1px solid transparent', color: 'var(--qp-text-secondary, #a1a1aa)' }

export interface OfflineAudioManagerProps {
  reciter?: string
  onReciterChange?: (reciterId: string) => void
  onSelectSurah?: (surahNumber: number) => void
  compact?: boolean
}

export function OfflineAudioManager({
  reciter: controlledReciter,
  onReciterChange,
  onSelectSurah,
  compact = false,
}: OfflineAudioManagerProps) {
  const [internalReciter, setInternalReciter] = useState(controlledReciter || DEFAULT_RECITER_ID)
  const activeReciter = controlledReciter || internalReciter

  const [mode, setMode] = useState<'surah' | 'juz'>('surah')
  const [searchQuery, setSearchQuery] = useState('')
  const [corpusStatus, setCorpusStatus] = useState<OfflineQuranStatus | null>(null)
  const [isHydratingCorpus, setIsHydratingCorpus] = useState(false)
  const [summary, setSummary] = useState<AudioStorageSummary | null>(null)
  const [activeProgress, setActiveProgress] = useState<AudioDownloadProgress | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const abortControllerRef = useRef<AbortController | null>(null)

  const refreshSummary = useCallback(async (reciterId: string) => {
    const next = await getAudioStorageSummary(reciterId)
    setSummary(next)
  }, [])

  useEffect(() => {
    let cancelled = false
    async function init() {
      const [status, audioSummary] = await Promise.all([
        getOfflineQuranStatus(),
        getAudioStorageSummary(activeReciter),
      ])
      if (cancelled) return
      setCorpusStatus(status)
      setSummary(audioSummary)
    }
    void init()
    return () => { cancelled = true }
  }, [activeReciter])

  useEffect(() => () => { abortControllerRef.current?.abort() }, [])

  const handleReciterChange = (nextReciter: string) => {
    setInternalReciter(nextReciter)
    onReciterChange?.(nextReciter)
  }

  const handleHydrateCorpus = async () => {
    setIsHydratingCorpus(true)
    setErrorMessage(null)
    try {
      const next = await hydrateOfflineQuranToIndexedDb()
      setCorpusStatus(next)
    } catch {
      setErrorMessage('Gagal menyimpan indeks Al-Quran ke storan peranti.')
    } finally {
      setIsHydratingCorpus(false)
    }
  }

  const handleCancelDownload = () => {
    abortControllerRef.current?.abort()
    abortControllerRef.current = null
    setActiveProgress(null)
  }

  const handleDownloadSurah = async (surahNumber: number) => {
    if (activeProgress) return
    setErrorMessage(null)
    const controller = new AbortController()
    abortControllerRef.current = controller
    try {
      const rec = await downloadSurahAudio(surahNumber, {
        reciter: activeReciter,
        signal: controller.signal,
        onProgress: (p) => setActiveProgress(p),
      })
      if (!rec.complete) {
        setErrorMessage(
          `Sebahagian audio Surah ${surahNumber} gagal dimuat turun (${rec.downloadedAyahs}/${rec.totalAyahs} ayat).`
        )
      }
      await refreshSummary(activeReciter)
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        setErrorMessage('Gagal memuat turun audio. Sila semak sambungan internet anda.')
      }
    } finally {
      abortControllerRef.current = null
      setActiveProgress(null)
    }
  }

  const handleDownloadJuz = async (juzNumber: number) => {
    if (activeProgress) return
    setErrorMessage(null)
    const controller = new AbortController()
    abortControllerRef.current = controller
    try {
      const rec = await downloadJuzAudio(juzNumber, {
        reciter: activeReciter,
        signal: controller.signal,
        onProgress: (p) => setActiveProgress(p),
      })
      if (!rec.complete) {
        setErrorMessage(
          `Sebahagian audio Juzuk ${juzNumber} gagal dimuat turun (${rec.downloadedAyahs}/${rec.totalAyahs} ayat).`
        )
      }
      await refreshSummary(activeReciter)
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        setErrorMessage('Gagal memuat turun audio Juzuk. Sila semak sambungan internet anda.')
      }
    } finally {
      abortControllerRef.current = null
      setActiveProgress(null)
    }
  }

  const handleDeleteSurah = async (surahNumber: number) => {
    setErrorMessage(null)
    await deleteSurahAudio(surahNumber, activeReciter)
    await refreshSummary(activeReciter)
  }

  const handleDeleteJuz = async (juzNumber: number) => {
    setErrorMessage(null)
    await deleteJuzAudio(juzNumber, activeReciter)
    await refreshSummary(activeReciter)
  }

  const handleClearAll = async () => {
    setErrorMessage(null)
    await clearAllDownloadedAudio(activeReciter)
    await refreshSummary(activeReciter)
  }

  const downloadedSurahMap = useMemo(() => {
    const map = new Map<number, DownloadEntryStatus>()
    for (const r of summary?.records || []) {
      if (r.kind === 'surah') {
        map.set(r.targetNumber, {
          complete: r.complete,
          bytes: r.bytesDownloaded,
          count: r.downloadedAyahs,
          total: r.totalAyahs,
        })
      }
    }
    return map
  }, [summary])

  const downloadedJuzMap = useMemo(() => {
    const map = new Map<number, DownloadEntryStatus>()
    for (const r of summary?.records || []) {
      if (r.kind === 'juz') {
        map.set(r.targetNumber, {
          complete: r.complete,
          bytes: r.bytesDownloaded,
          count: r.downloadedAyahs,
          total: r.totalAyahs,
        })
      }
    }
    return map
  }, [summary])

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim()
    if (!q) return SURAH_LIST
    return matchSurahsTolerant(q)
  }, [searchQuery])

  return (
    <div className="space-y-3 w-full max-w-full overflow-x-hidden">
      <OfflineCorpusCard
        corpusStatus={corpusStatus}
        isHydratingCorpus={isHydratingCorpus}
        onHydrateCorpus={() => void handleHydrateCorpus()}
      />

      {/* Audio Download Manager */}
      <div className="rounded-xl p-3.5 space-y-3" style={CARD_STYLE}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Volume2 className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
            <h3 className="text-sm font-semibold truncate" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              Pengurus Audio Luar Talian
            </h3>
          </div>
          {summary && summary.totalBytes > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              disabled={Boolean(activeProgress)}
              className="min-h-[44px] inline-flex items-center gap-1 rounded-lg border border-red-500/35 bg-red-500/10 px-2.5 text-xs font-medium text-red-500 hover:bg-red-500/20 disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Padam Semua</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Pilih Qari</span>
            <select
              aria-label="Pilih Qari Audio Luar Talian"
              value={activeReciter}
              onChange={(e) => handleReciterChange(e.target.value)}
              disabled={Boolean(activeProgress)}
              className="w-full min-h-[44px] rounded-lg px-3 text-xs focus:outline-none"
              style={INPUT_STYLE}
            >
              {AUDIO_RECITERS.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
          </label>

          <div className="rounded-lg px-3 py-2 flex items-center justify-between" style={PANEL_STYLE}>
            <div>
              <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Storan Audio Dimuat Turun</div>
              <div className="text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                {formatBytesCompact(summary?.totalBytes || 0)} · {summary?.downloadedSurahCount || 0} Surah ·{' '}
                {summary?.downloadedJuzCount || 0} Juzuk
              </div>
            </div>
            <HardDrive className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-text-muted, #71717a)' }} />
          </div>
        </div>

        {activeProgress && (
          <div className="rounded-lg p-3 space-y-2" style={{ background: 'color-mix(in srgb, var(--qp-gold) 12%, transparent)', border: '1px solid color-mix(in srgb, var(--qp-gold) 40%, transparent)' }}>
            <div className="flex items-center justify-between gap-2 text-xs" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              <span className="font-medium truncate">
                Memuat turun {activeProgress.kind === 'surah' ? 'Surah' : 'Juzuk'}{' '}
                {activeProgress.targetNumber} ({activeProgress.completed}/{activeProgress.total} ayat ·{' '}
                {activeProgress.percent}%)
              </span>
              <button
                type="button"
                onClick={handleCancelDownload}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-md cursor-pointer"
                style={INPUT_STYLE}
                aria-label="Batal muat turun"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--qp-surface-subtle, rgba(255,255,255,0.08))' }}>
              <div className="h-full bg-[var(--qp-gold)] transition-all duration-200" style={{ width: `${activeProgress.percent}%` }} />
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="rounded-lg border border-red-500/35 bg-red-500/10 p-2.5 text-xs text-red-500 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5 rounded-lg p-1" style={PANEL_STYLE}>
          <button
            type="button"
            onClick={() => setMode('surah')}
            className="min-h-[44px] rounded-md text-xs font-medium transition-colors cursor-pointer"
            style={mode === 'surah' ? TAB_ACTIVE : TAB_IDLE}
          >
            Mengikut Surah (114)
          </button>
          <button
            type="button"
            onClick={() => setMode('juz')}
            className="min-h-[44px] rounded-md text-xs font-medium transition-colors cursor-pointer"
            style={mode === 'juz' ? TAB_ACTIVE : TAB_IDLE}
          >
            Mengikut Juzuk (30)
          </button>
        </div>

        {mode === 'surah' && (
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--qp-text-muted, #71717a)' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari surah (cth: Yasin, Maryam, Al-Kahfi, 18)..."
              className="w-full min-h-[44px] rounded-lg pl-9 pr-3 text-xs focus:outline-none"
              style={INPUT_STYLE}
            />
          </div>
        )}

        <OfflineAudioList
          mode={mode}
          compact={compact}
          filteredSurahs={filteredSurahs}
          downloadedSurahMap={downloadedSurahMap}
          downloadedJuzMap={downloadedJuzMap}
          activeProgress={activeProgress}
          onSelectSurah={onSelectSurah}
          onDownloadSurah={(id) => void handleDownloadSurah(id)}
          onDeleteSurah={(id) => void handleDeleteSurah(id)}
          onDownloadJuz={(id) => void handleDownloadJuz(id)}
          onDeleteJuz={(id) => void handleDeleteJuz(id)}
        />
      </div>
    </div>
  )
}

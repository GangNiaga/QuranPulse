'use client'

import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { motion } from 'framer-motion'
import { GraduationCap, Volume2, Square, CheckCircle, AlertTriangle, Brain } from 'lucide-react'
import { SURAH_LIST } from '@/lib/quran-data'
import { HAFAZAN_SURAHS } from '../types'
import { loadSrsRecords, getDueCount } from '@/lib/srs-records'

interface IqraHafazanViewProps {
  hafazanProgress: Record<number, number>
  updateIqraHafazanProgress: (surahId: number, progress: number) => void
  hafazanVersesDone: number
  totalHafazanVerses: number
  playAudio?: (text: string, id: string, speed?: number) => void
  addXp: (amount: number) => void
}

function getGlobalAyahNumber(surahId: number, ayahInSurah: number): number {
  let offset = 0
  for (const s of SURAH_LIST) {
    if (s.id < surahId) offset += s.versesCount
    else break
  }
  return offset + ayahInSurah
}

export function IqraHafazanView({
  hafazanProgress,
  updateIqraHafazanProgress,
  hafazanVersesDone,
  totalHafazanVerses,
  addXp,
}: IqraHafazanViewProps) {
  const [playingSurahId, setPlayingSurahId] = useState<number | null>(null)
  const [audioError, setAudioError] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const dueSrsCount = useMemo(() => {
    const all = loadSrsRecords()
    const hafazanSurahIds = new Set(HAFAZAN_SURAHS.map(s => s.id))
    const relevant = all.filter(r => hafazanSurahIds.has(r.surahId))
    return getDueCount(relevant)
  }, [])

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current = null
    }
    setPlayingSurahId(null)
  }, [])

  useEffect(() => {
    return () => stopAudio()
  }, [stopAudio])

  const playAyahAudio = useCallback((surahId: number, ayahNum: number) => {
    setAudioError(null)
    if (playingSurahId === surahId) {
      stopAudio()
      return
    }
    stopAudio()

    const globalAyah = getGlobalAyahNumber(surahId, ayahNum)
    const url = `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${globalAyah}.mp3`
    const audio = new Audio(url)
    audioRef.current = audio
    setPlayingSurahId(surahId)

    audio.onended = () => {
      setPlayingSurahId(null)
      audioRef.current = null
    }
    audio.onerror = () => {
      setPlayingSurahId(null)
      audioRef.current = null
      setAudioError('Gagal memuat audio bacaan daripada cdn.islamic.network. Semak sambungan internet anda.')
    }
    audio.play().catch(() => {
      setPlayingSurahId(null)
      audioRef.current = null
      setAudioError('Pelayar menyekat main balik audio atau audio tidak tersedia.')
    })
  }, [playingSurahId, stopAudio])

  return (
    <div className="space-y-3 pb-10">
      <div className="flex items-center gap-1.5 flex-wrap">
        <div className="flex items-center gap-1.5">
          <GraduationCap className="h-3.5 w-3.5 text-[var(--qp-gold)]" />
          <span className="text-xs font-semibold text-[var(--qp-text)]">Hafazan Surah</span>
        </div>
        {dueSrsCount > 0 && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30">
            <Brain className="h-3 w-3" />
            setengok semula: {dueSrsCount} ayat
          </span>
        )}
        <span className="text-xs ml-auto text-[var(--qp-text-secondary)] tabular-nums">
          {hafazanVersesDone}/{totalHafazanVerses} ayat (lapor kendiri)
        </span>
      </div>

      {audioError && (
        <div className="rounded-xl p-2.5 bg-[var(--qp-warn-bg)] border border-[var(--qp-warn-border)] flex items-center gap-2 text-xs text-[var(--qp-warn-text)]">
          <AlertTriangle className="h-3.5 w-3.5 text-[var(--qp-warn-text)] shrink-0" />
          <span>{audioError}</span>
        </div>
      )}

      <div className="space-y-2">
        {HAFAZAN_SURAHS.map(surah => {
          const progress = hafazanProgress[surah.id] || 0
          const isComplete = progress >= surah.verses
          const nextAyah = Math.min(surah.verses, progress + 1)
          const isPlaying = playingSurahId === surah.id

          return (
            <motion.div
              key={surah.id}
              className="rounded-xl p-3"
              style={{
                background: isComplete ? 'var(--qp-emerald-soft)' : 'var(--qp-card-bg)',
                border: `1px solid ${isComplete ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
              }}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span
                    className="text-lg font-arabic"
                    style={{ color: isComplete ? 'var(--qp-emerald-text)' : 'var(--qp-text)' }}
                  >
                    {surah.name}
                  </span>
                  <span className="text-xs text-[var(--qp-text-secondary)]">
                    {surah.nameMs}
                  </span>
                </div>
                {isComplete && <CheckCircle className="h-3.5 w-3.5 text-[var(--qp-emerald-text)]" />}
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full overflow-hidden bg-[var(--qp-surface-subtle)]">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: isComplete ? 'var(--qp-emerald-text)' : 'var(--qp-gold)' }}
                    animate={{ width: `${(progress / surah.verses) * 100}%` }}
                  />
                </div>
                <span
                  className="text-xs tabular-nums"
                  style={{ color: isComplete ? 'var(--qp-emerald-text)' : 'var(--qp-text-secondary)' }}
                >
                  {progress}/{surah.verses}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-2.5">
                <button
                  type="button"
                  className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 bg-[var(--qp-bg-medium)] text-[var(--qp-text)] border border-[var(--qp-border)] hover:border-[var(--qp-accent-border)] cursor-pointer"
                  onClick={() => playAyahAudio(surah.id, nextAyah)}
                >
                  {isPlaying ? <Square className="h-3 w-3 text-rose-500" /> : <Volume2 className="h-3.5 w-3.5 text-[var(--qp-gold)]" />}
                  {isPlaying ? 'Henti' : `Dengar Ayat ${nextAyah}`}
                </button>
                <button
                  type="button"
                  className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium disabled:opacity-40 bg-[var(--qp-accent-soft)] text-[var(--qp-gold)] border border-[var(--qp-accent-border)] cursor-pointer"
                  disabled={isComplete}
                  onClick={() => {
                    if (progress >= surah.verses) return
                    updateIqraHafazanProgress(surah.id, progress + 1)
                    addXp(15)
                  }}
                >
                  {isComplete ? 'Lengkap' : 'Tanda Hafal +1 (Lapor Kendiri)'}
                </button>
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

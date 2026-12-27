'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { GraduationCap, Volume2, Square, CheckCircle, AlertTriangle } from 'lucide-react'
import { SURAH_LIST } from '@/lib/quran-data'
import { HAFAZAN_SURAHS } from '../types'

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
    <div className="space-y-3">
      <div className="flex items-center gap-1.5">
        <GraduationCap className="h-3.5 w-3.5 text-[#d4af37]" />
        <span className="text-[11px] font-semibold text-white">Hafazan Surah</span>
        <span className="text-[9px] ml-auto text-zinc-400 tabular-nums">
          {hafazanVersesDone}/{totalHafazanVerses} ayat (lapor kendiri)
        </span>
      </div>

      {audioError && (
        <div className="rounded-xl p-2.5 bg-amber-950/40 border border-amber-500/30 flex items-center gap-2 text-[10px] text-amber-200">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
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
                background: isComplete ? 'rgba(34,197,94,0.06)' : 'rgba(17,17,24,0.85)',
                border: `1px solid ${isComplete ? 'rgba(34,197,94,0.2)' : 'rgba(255,255,255,0.08)'}`,
              }}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-arabic" style={{ color: isComplete ? '#22c55e' : '#ffffff' }}>
                    {surah.name}
                  </span>
                  <span className="text-[10px] text-zinc-400">
                    {surah.nameMs}
                  </span>
                </div>
                {isComplete && <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />}
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full overflow-hidden bg-white/10">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: isComplete ? '#22c55e' : '#d4af37' }}
                    animate={{ width: `${(progress / surah.verses) * 100}%` }}
                  />
                </div>
                <span className="text-[9px] tabular-nums" style={{ color: isComplete ? '#22c55e' : '#a1a1aa' }}>
                  {progress}/{surah.verses}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <button
                  className="px-2.5 py-1 rounded-lg text-[9px] inline-flex items-center gap-1 bg-zinc-900 text-zinc-200 border border-white/10 hover:border-[#d4af37]/40"
                  onClick={() => playAyahAudio(surah.id, nextAyah)}
                >
                  {isPlaying ? <Square className="h-2.5 w-2.5 text-rose-400" /> : <Volume2 className="h-3 w-3 text-[#d4af37]" />}
                  {isPlaying ? 'Henti' : `Dengar Ayat ${nextAyah}`}
                </button>
                <button
                  className="px-2.5 py-1 rounded-lg text-[9px] disabled:opacity-40 bg-[#d4af37]/10 text-[#d4af37] border border-[#d4af37]/25"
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

'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { SURAH_LIST } from '@/lib/quran-data'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useQuranReaderStore } from '@/stores/quran-reader-store'
import { useMediaSession } from '@/hooks/useMediaSession'
import {
  RECITERS,
  getAbsoluteAyahNumber,
  type Reciter,
  type RepeatMode,
  type VerseData,
} from './types'
import { useQuranVoiceFollow } from './useQuranVoiceFollow'

interface UseQuranAudioParams {
  selectedSurah: number
  setSelectedSurah: (id: number) => void
  verses: VerseData[]
  ayahRefs: React.RefObject<Record<number, HTMLDivElement | null>>
}

export function useQuranAudio({
  selectedSurah,
  setSelectedSurah,
  verses,
  ayahRefs,
}: UseQuranAudioParams) {
  // Narrow selector + stable action refs (TUGAS-10): no full-store subscription,
  // so audio playback never re-renders from unrelated store changes.
  const setLastRead = useQuranPulseStore((s) => s.setLastRead)
  const addXp = useQuranPulseStore((s) => s.addXp)
  const muallimEnabled = useQuranReaderStore((s) => s.muallimEnabled)
  const muallimPauseMultiplier = useQuranReaderStore((s) => s.muallimPauseMultiplier)
  const ayahRepeatCount = useQuranReaderStore((s) => s.ayahRepeatCount)

  const [isPlaying, setIsPlaying] = useState(false)
  const [currentPlayingAyah, setCurrentPlayingAyah] = useState<number | null>(null)
  const [reciter, setReciter] = useState<Reciter>('ar.alafasy')
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0)
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('none')
  const [showAudioSettings, setShowAudioSettings] = useState(false)
  const [isAudioLoading, setIsAudioLoading] = useState(false)
  const [audioError, setAudioError] = useState<string | null>(null)
  const [abRepeatStart, setAbRepeatStart] = useState<number | null>(null)
  const [abRepeatEnd, setAbRepeatEnd] = useState<number | null>(null)
  const [currentWordIndex, setCurrentWordIndex] = useState<number | null>(null)
  const [isMuallimWaiting, setIsMuallimWaiting] = useState(false)
  const [muallimRemainingSec, setMuallimRemainingSec] = useState(0)
  const [currentAyahRepetition, setCurrentAyahRepetition] = useState(1)

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const muallimTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const muallimIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const repetitionRef = useRef(1)
  const versesRef = useRef<VerseData[]>(verses)
  const reciterRef = useRef<Reciter>(reciter)
  const playbackSpeedRef = useRef(playbackSpeed)
  const repeatModeRef = useRef<RepeatMode>(repeatMode)
  const abRepeatStartRef = useRef<number | null>(abRepeatStart)
  const abRepeatEndRef = useRef<number | null>(abRepeatEnd)
  const muallimEnabledRef = useRef(muallimEnabled)
  const muallimMultRef = useRef(muallimPauseMultiplier)
  const ayahRepeatCountRef = useRef(ayahRepeatCount)

  useEffect(() => { versesRef.current = verses }, [verses])
  useEffect(() => { reciterRef.current = reciter }, [reciter])
  useEffect(() => {
    playbackSpeedRef.current = playbackSpeed
    if (audioRef.current) audioRef.current.playbackRate = playbackSpeed
  }, [playbackSpeed])
  useEffect(() => { repeatModeRef.current = repeatMode }, [repeatMode])
  useEffect(() => {
    abRepeatStartRef.current = abRepeatStart
    abRepeatEndRef.current = abRepeatEnd
  }, [abRepeatStart, abRepeatEnd])
  useEffect(() => { muallimEnabledRef.current = muallimEnabled }, [muallimEnabled])
  useEffect(() => { muallimMultRef.current = muallimPauseMultiplier }, [muallimPauseMultiplier])
  useEffect(() => { ayahRepeatCountRef.current = ayahRepeatCount }, [ayahRepeatCount])

  const clearMuallimTimerRefs = useCallback(() => {
    if (muallimTimerRef.current) {
      clearTimeout(muallimTimerRef.current)
      muallimTimerRef.current = null
    }
    if (muallimIntervalRef.current) {
      clearInterval(muallimIntervalRef.current)
      muallimIntervalRef.current = null
    }
  }, [])

  const stopAudioElementOnly = useCallback(() => {
    clearMuallimTimerRefs()
    if (audioRef.current) {
      audioRef.current.onended = null
      audioRef.current.onerror = null
      audioRef.current.ontimeupdate = null
      audioRef.current.oncanplaythrough = null
      audioRef.current.pause()
      audioRef.current.removeAttribute('src')
      audioRef.current.load()
      audioRef.current = null
    }
  }, [clearMuallimTimerRefs])

  const startAyahAudio = useCallback(
    (surahId: number, ayahNum: number) => {
      stopAudioElementOnly()
      repetitionRef.current = 1

      const absoluteAyah = getAbsoluteAyahNumber(surahId, ayahNum)
      const url = `https://cdn.islamic.network/quran/audio/128/${reciterRef.current}/${absoluteAyah}.mp3`
      const audio = new Audio(url)
      audio.playbackRate = playbackSpeedRef.current
      audioRef.current = audio

      audio.ontimeupdate = () => {
        if (!audio.duration || audio.duration <= 0) return
        const verse = versesRef.current.find((v) => v.verseNumber === ayahNum)
        if (!verse) return
        const words = verse.arabic.split(/\s+/).filter(Boolean)
        if (words.length > 0) {
          setCurrentWordIndex(Math.min(Math.floor((audio.currentTime / audio.duration) * words.length), words.length - 1))
        }
      }

      audio.oncanplaythrough = () => {
        setIsAudioLoading(false)
        setIsMuallimWaiting(false)
        setMuallimRemainingSec(0)
        setCurrentAyahRepetition(1)
        audio.play().catch(() => {
          setAudioError('Gagal memainkan audio. Ketik butang main semula.')
          setIsPlaying(false)
          setCurrentPlayingAyah(null)
          setCurrentWordIndex(null)
          setIsAudioLoading(false)
        })
      }

      const advanceAfterAyah = () => {
        const surah = SURAH_LIST.find((s) => s.id === surahId)
        if (!surah) return

        // Revision repeat up to 20x per ayah
        const targetReps = Math.max(1, Math.min(20, ayahRepeatCountRef.current))
        if (repetitionRef.current < targetReps) {
          repetitionRef.current += 1
          setCurrentAyahRepetition(repetitionRef.current)
          audio.currentTime = 0
          audio.play().catch(() => {
            setIsPlaying(false)
            setCurrentPlayingAyah(null)
            setCurrentWordIndex(null)
          })
          return
        }

        const mode = repeatModeRef.current
        const startRaw = abRepeatStartRef.current
        const endRaw = abRepeatEndRef.current

        if (mode === 'single') {
          repetitionRef.current = 1
          setCurrentAyahRepetition(1)
          audio.currentTime = 0
          audio.play().catch(() => {
            setIsPlaying(false)
            setCurrentPlayingAyah(null)
            setCurrentWordIndex(null)
          })
        } else if (mode === 'ab-repeat' && startRaw !== null && endRaw !== null) {
          const loopStart = Math.min(startRaw, endRaw)
          const loopEnd = Math.max(startRaw, endRaw)
          setCurrentPlayingAyah(ayahNum >= loopEnd || ayahNum < loopStart ? loopStart : ayahNum + 1)
        } else if (ayahNum < surah.versesCount) {
          setCurrentPlayingAyah(ayahNum + 1)
        } else if (mode === 'surah') {
          setCurrentPlayingAyah(1)
        } else if (mode === 'continuous' && surahId < 114) {
          setSelectedSurah(surahId + 1)
          setLastRead(surahId + 1, 1)
          setCurrentPlayingAyah(1)
        } else {
          setIsPlaying(false)
          setCurrentPlayingAyah(null)
          setCurrentWordIndex(null)
        }
      }

      audio.onended = () => {
        // Mod Mu'allim: auto-pause 1x or 1.5x ayah duration for user to repeat
        if (muallimEnabledRef.current) {
          const baseDurationSec = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 4
          const pauseMs = Math.max(
            1500,
            Math.round((baseDurationSec / Math.max(0.5, playbackSpeedRef.current)) * muallimMultRef.current * 1000)
          )
          const endTime = Date.now() + pauseMs
          setIsMuallimWaiting(true)
          setMuallimRemainingSec(Math.ceil(pauseMs / 1000))
          setCurrentWordIndex(null)

          muallimIntervalRef.current = setInterval(() => {
            setMuallimRemainingSec(Math.max(0, Math.ceil((endTime - Date.now()) / 1000)))
          }, 250)

          muallimTimerRef.current = setTimeout(() => {
            clearMuallimTimerRefs()
            setIsMuallimWaiting(false)
            setMuallimRemainingSec(0)
            advanceAfterAyah()
          }, pauseMs)
          return
        }
        advanceAfterAyah()
      }

      audio.onerror = () => {
        setAudioError('Gagal memuatkan audio daripada pelayan CDN.')
        setIsAudioLoading(false)
        setIsPlaying(false)
        setCurrentPlayingAyah(null)
        setCurrentWordIndex(null)
      }

      audio.load()
    },
    [clearMuallimTimerRefs, setSelectedSurah, stopAudioElementOnly, setLastRead]
  )

  const togglePlay = useCallback(
    (ayah?: number) => {
      if (isPlaying && (ayah === undefined || ayah === currentPlayingAyah)) {
        stopAudioElementOnly()
        setIsPlaying(false)
        setIsMuallimWaiting(false)
        setMuallimRemainingSec(0)
        setCurrentPlayingAyah(null)
        setCurrentWordIndex(null)
        setIsAudioLoading(false)
        setAudioError(null)
      } else {
        const startAyah = ayah ?? currentPlayingAyah ?? 1
        setAudioError(null)
        setIsAudioLoading(true)
        setIsPlaying(true)
        setCurrentPlayingAyah(startAyah)
        addXp(2)
      }
    },
    [isPlaying, currentPlayingAyah, stopAudioElementOnly, addXp]
  )

  const prevAyah = useCallback(() => {
    if (!currentPlayingAyah) return
    const surah = SURAH_LIST.find((s) => s.id === selectedSurah)
    if (!surah) return
    clearMuallimTimerRefs()
    setIsMuallimWaiting(false)
    setAudioError(null)
    setIsAudioLoading(true)
    if (repeatModeRef.current === 'ab-repeat' && abRepeatStartRef.current !== null && abRepeatEndRef.current !== null) {
      const loopStart = Math.min(abRepeatStartRef.current, abRepeatEndRef.current)
      const loopEnd = Math.max(abRepeatStartRef.current, abRepeatEndRef.current)
      setCurrentPlayingAyah(currentPlayingAyah <= loopStart ? loopEnd : currentPlayingAyah - 1)
      return
    }
    if (currentPlayingAyah > 1) setCurrentPlayingAyah(currentPlayingAyah - 1)
    else if (repeatModeRef.current === 'surah' || repeatModeRef.current === 'continuous') setCurrentPlayingAyah(surah.versesCount)
    else startAyahAudio(selectedSurah, 1)
  }, [clearMuallimTimerRefs, currentPlayingAyah, selectedSurah, startAyahAudio])

  const nextAyah = useCallback(() => {
    if (!currentPlayingAyah) return
    const surah = SURAH_LIST.find((s) => s.id === selectedSurah)
    if (!surah) return
    clearMuallimTimerRefs()
    setIsMuallimWaiting(false)
    setAudioError(null)
    if (repeatModeRef.current === 'ab-repeat' && abRepeatStartRef.current !== null && abRepeatEndRef.current !== null) {
      const loopStart = Math.min(abRepeatStartRef.current, abRepeatEndRef.current)
      const loopEnd = Math.max(abRepeatStartRef.current, abRepeatEndRef.current)
      setIsAudioLoading(true)
      setCurrentPlayingAyah(currentPlayingAyah >= loopEnd || currentPlayingAyah < loopStart ? loopStart : currentPlayingAyah + 1)
      return
    }
    if (currentPlayingAyah < surah.versesCount) {
      setIsAudioLoading(true)
      setCurrentPlayingAyah(currentPlayingAyah + 1)
    } else if (repeatModeRef.current === 'surah' || repeatModeRef.current === 'continuous') {
      setIsAudioLoading(true)
      setCurrentPlayingAyah(1)
    } else {
      stopAudioElementOnly()
      setIsPlaying(false)
      setCurrentPlayingAyah(null)
      setCurrentWordIndex(null)
    }
  }, [clearMuallimTimerRefs, currentPlayingAyah, selectedSurah, stopAudioElementOnly])

  const setAbRepeatRange = useCallback((start: number | null, end: number | null) => {
    setAbRepeatStart(start)
    setAbRepeatEnd(end)
    if (start !== null && end !== null) setRepeatMode('ab-repeat')
  }, [])

  const clearAbRepeat = useCallback(() => {
    setAbRepeatStart(null)
    setAbRepeatEnd(null)
    if (repeatModeRef.current === 'ab-repeat') setRepeatMode('none')
  }, [])

  const resetAudio = useCallback(() => {
    stopAudioElementOnly()
    setIsPlaying(false)
    setIsMuallimWaiting(false)
    setMuallimRemainingSec(0)
    setCurrentPlayingAyah(null)
    setCurrentWordIndex(null)
    setIsAudioLoading(false)
    setAudioError(null)
  }, [stopAudioElementOnly])

  useEffect(() => {
    if (currentPlayingAyah && ayahRefs.current[currentPlayingAyah]) {
      ayahRefs.current[currentPlayingAyah]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [currentPlayingAyah, ayahRefs])

  useEffect(() => {
    if (isPlaying && currentPlayingAyah) {
      startAyahAudio(selectedSurah, currentPlayingAyah)
    }
  }, [isPlaying, currentPlayingAyah, selectedSurah, reciter, startAyahAudio])

  useEffect(() => () => stopAudioElementOnly(), [stopAudioElementOnly])

  const voiceFollow = useQuranVoiceFollow({
    versesRef,
    onMatchAyah: setCurrentPlayingAyah,
    onResetWordIndex: () => setCurrentWordIndex(null),
  })

  const pauseFromMediaSession = useCallback(() => {
    stopAudioElementOnly()
    setIsPlaying(false)
    setIsMuallimWaiting(false)
    setIsAudioLoading(false)
    setCurrentWordIndex(null)
  }, [stopAudioElementOnly])

  const activeSurahMeta = SURAH_LIST.find((s) => s.id === selectedSurah)
  const activeReciterMeta = RECITERS.find((r) => r.id === reciter)

  useMediaSession(
    currentPlayingAyah !== null
      ? {
          title: `${activeSurahMeta?.nameMs || `Surah ${selectedSurah}`} · Ayat ${currentPlayingAyah}`,
          artist: activeReciterMeta?.name || reciter,
          album: 'QuranPulse Malaysia',
          artworkUrl: '/icons/icon-192x192.png',
          isPlaying,
          onPlay: () => { if (!isPlaying) togglePlay(currentPlayingAyah) },
          onPause: () => { if (isPlaying) pauseFromMediaSession() },
          onPrevious: prevAyah,
          onNext: nextAyah,
        }
      : null
  )

  return {
    isPlaying, currentPlayingAyah, reciter, setReciter, playbackSpeed, setPlaybackSpeed,
    repeatMode, setRepeatMode, showAudioSettings, setShowAudioSettings, isAudioLoading,
    audioError, abRepeatStart, setAbRepeatStart, abRepeatEnd, setAbRepeatEnd,
    setAbRepeatRange, clearAbRepeat, currentWordIndex, isMuallimWaiting,
    muallimRemainingSec, currentAyahRepetition, togglePlay, prevAyah, nextAyah,
    resetAudio, ...voiceFollow,
  }
}


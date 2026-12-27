'use client'

import { logger } from '@/lib/logger'
import { useState, useRef, useEffect, useCallback } from 'react'
import { SURAH_LIST } from '@/lib/quran-data'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useMediaSession } from '@/hooks/useMediaSession'
import { RECITERS, getAbsoluteAyahNumber, type Reciter, type RepeatMode, type VerseData } from './types'
import { normalizeArabicText } from './recitation-utils'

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
  const store = useQuranPulseStore()

  // Audio state
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentPlayingAyah, setCurrentPlayingAyah] = useState<number | null>(null)
  const [reciter, setReciter] = useState<Reciter>('ar.alafasy')
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0)
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('none')
  const [showAudioSettings, setShowAudioSettings] = useState(false)
  const [isAudioLoading, setIsAudioLoading] = useState(false)
  const [audioError, setAudioError] = useState<string | null>(null)

  // A-B Repeat
  const [abRepeatStart, setAbRepeatStart] = useState<number | null>(null)
  const [abRepeatEnd, setAbRepeatEnd] = useState<number | null>(null)

  // Voice following
  const [isVoiceFollowing, setIsVoiceFollowing] = useState(false)
  const [voiceFollowAyah, setVoiceFollowAyah] = useState<number | null>(null)
  const [voiceFollowError, setVoiceFollowError] = useState<string | null>(null)

  // Word-by-word highlighting
  const [currentWordIndex, setCurrentWordIndex] = useState<number | null>(null)

  // AI Tajweed feedback
  const [aiTajweedFeedback, setAiTajweedFeedback] = useState<string | null>(null)
  const [isFetchingFeedback, setIsFetchingFeedback] = useState(false)

  // Refs (prevent stale closures inside async callbacks & audio events)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const voiceFollowRecorderRef = useRef<MediaRecorder | null>(null)
  const voiceFollowStreamRef = useRef<MediaStream | null>(null)
  const voiceFollowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isVoiceFollowingRef = useRef(false)
  const versesRef = useRef<VerseData[]>(verses)
  const reciterRef = useRef<Reciter>(reciter)
  const playbackSpeedRef = useRef(playbackSpeed)
  const repeatModeRef = useRef<RepeatMode>(repeatMode)
  const abRepeatStartRef = useRef<number | null>(abRepeatStart)
  const abRepeatEndRef = useRef<number | null>(abRepeatEnd)

  useEffect(() => {
    versesRef.current = verses
  }, [verses])

  useEffect(() => {
    reciterRef.current = reciter
  }, [reciter])

  useEffect(() => {
    playbackSpeedRef.current = playbackSpeed
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed
    }
  }, [playbackSpeed])

  useEffect(() => {
    repeatModeRef.current = repeatMode
  }, [repeatMode])

  useEffect(() => {
    abRepeatStartRef.current = abRepeatStart
    abRepeatEndRef.current = abRepeatEnd
  }, [abRepeatStart, abRepeatEnd])

  // ─── Internal stop helper ───────────────────────────────────
  const stopAudioElement = useCallback(() => {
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
  }, [])

  // ─── Real Audio Playback ────────────────────────────────────
  const playAyahAudio = useCallback((surahId: number, ayahNum: number) => {
    stopAudioElement()

    const absoluteAyah = getAbsoluteAyahNumber(surahId, ayahNum)
    const url = `https://cdn.islamic.network/quran/audio/128/${reciterRef.current}/${absoluteAyah}.mp3`

    const audio = new Audio(url)
    audio.playbackRate = playbackSpeedRef.current
    audioRef.current = audio

    audio.ontimeupdate = () => {
      if (audio.duration && audio.duration > 0) {
        const verse = versesRef.current.find(v => v.verseNumber === ayahNum)
        if (verse) {
          const words = verse.arabic.split(/\s+/).filter(Boolean)
          if (words.length > 0) {
            const progress = audio.currentTime / audio.duration
            const currentIdx = Math.min(
              Math.floor(progress * words.length),
              words.length - 1
            )
            setCurrentWordIndex(currentIdx)
          }
        }
      }
    }

    audio.oncanplaythrough = () => {
      setIsAudioLoading(false)
      audio.play().catch(() => {
        setAudioError('Gagal memainkan audio. Ketik butang main semula.')
        setIsPlaying(false)
        setCurrentPlayingAyah(null)
        setCurrentWordIndex(null)
        setIsAudioLoading(false)
      })
    }

    audio.onended = () => {
      const surah = SURAH_LIST.find(s => s.id === surahId)
      if (!surah) return

      const mode = repeatModeRef.current
      const startRaw = abRepeatStartRef.current
      const endRaw = abRepeatEndRef.current

      if (mode === 'single') {
        audio.currentTime = 0
        audio.play().catch(() => {
          setIsPlaying(false)
          setCurrentPlayingAyah(null)
          setCurrentWordIndex(null)
        })
      } else if (mode === 'ab-repeat' && startRaw !== null && endRaw !== null) {
        const loopStart = Math.min(startRaw, endRaw)
        const loopEnd = Math.max(startRaw, endRaw)
        if (ayahNum >= loopEnd || ayahNum < loopStart) {
          setCurrentPlayingAyah(loopStart)
        } else {
          setCurrentPlayingAyah(ayahNum + 1)
        }
      } else if (ayahNum < surah.versesCount) {
        setCurrentPlayingAyah(ayahNum + 1)
      } else if (mode === 'surah') {
        setCurrentPlayingAyah(1)
      } else if (mode === 'continuous') {
        if (surahId < 114) {
          setSelectedSurah(surahId + 1)
          store.setLastRead(surahId + 1, 1)
          setCurrentPlayingAyah(1)
        } else {
          setIsPlaying(false)
          setCurrentPlayingAyah(null)
          setCurrentWordIndex(null)
        }
      } else {
        setIsPlaying(false)
        setCurrentPlayingAyah(null)
        setCurrentWordIndex(null)
      }
    }

    audio.onerror = () => {
      setAudioError('Gagal memuatkan audio daripada pelayan CDN.')
      setIsAudioLoading(false)
      setIsPlaying(false)
      setCurrentPlayingAyah(null)
      setCurrentWordIndex(null)
    }

    audio.load()
  }, [setSelectedSurah, stopAudioElement, store])

  const togglePlay = useCallback((ayah?: number) => {
    if (isPlaying && (ayah === undefined || ayah === currentPlayingAyah)) {
      stopAudioElement()
      setIsPlaying(false)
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
      store.addXp(2)
    }
  }, [isPlaying, currentPlayingAyah, stopAudioElement, store])

  const prevAyah = useCallback(() => {
    if (!currentPlayingAyah) return
    const surah = SURAH_LIST.find(s => s.id === selectedSurah)
    if (!surah) return
    setAudioError(null)
    setIsAudioLoading(true)
    if (repeatModeRef.current === 'ab-repeat' && abRepeatStartRef.current !== null && abRepeatEndRef.current !== null) {
      const loopStart = Math.min(abRepeatStartRef.current, abRepeatEndRef.current)
      const loopEnd = Math.max(abRepeatStartRef.current, abRepeatEndRef.current)
      if (currentPlayingAyah <= loopStart) {
        setCurrentPlayingAyah(loopEnd)
      } else {
        setCurrentPlayingAyah(currentPlayingAyah - 1)
      }
      return
    }
    if (currentPlayingAyah > 1) {
      setCurrentPlayingAyah(currentPlayingAyah - 1)
    } else if (repeatModeRef.current === 'surah' || repeatModeRef.current === 'continuous') {
      setCurrentPlayingAyah(surah.versesCount)
    } else {
      // Restart first ayah
      playAyahAudio(selectedSurah, 1)
    }
  }, [currentPlayingAyah, selectedSurah, playAyahAudio])

  const nextAyah = useCallback(() => {
    if (!currentPlayingAyah) return
    const surah = SURAH_LIST.find(s => s.id === selectedSurah)
    if (!surah) return
    setAudioError(null)
    if (repeatModeRef.current === 'ab-repeat' && abRepeatStartRef.current !== null && abRepeatEndRef.current !== null) {
      const loopStart = Math.min(abRepeatStartRef.current, abRepeatEndRef.current)
      const loopEnd = Math.max(abRepeatStartRef.current, abRepeatEndRef.current)
      setIsAudioLoading(true)
      if (currentPlayingAyah >= loopEnd || currentPlayingAyah < loopStart) {
        setCurrentPlayingAyah(loopStart)
      } else {
        setCurrentPlayingAyah(currentPlayingAyah + 1)
      }
      return
    }
    if (currentPlayingAyah < surah.versesCount) {
      setIsAudioLoading(true)
      setCurrentPlayingAyah(currentPlayingAyah + 1)
    } else if (repeatModeRef.current === 'surah' || repeatModeRef.current === 'continuous') {
      setIsAudioLoading(true)
      setCurrentPlayingAyah(1)
    } else {
      stopAudioElement()
      setIsPlaying(false)
      setCurrentPlayingAyah(null)
      setCurrentWordIndex(null)
    }
  }, [currentPlayingAyah, selectedSurah, stopAudioElement])

  const setAbRepeatRange = useCallback((start: number | null, end: number | null) => {
    setAbRepeatStart(start)
    setAbRepeatEnd(end)
    if (start !== null && end !== null) {
      setRepeatMode('ab-repeat')
    }
  }, [])

  const clearAbRepeat = useCallback(() => {
    setAbRepeatStart(null)
    setAbRepeatEnd(null)
    if (repeatModeRef.current === 'ab-repeat') {
      setRepeatMode('none')
    }
  }, [])

  const resetAudio = useCallback(() => {
    stopAudioElement()
    setIsPlaying(false)
    setCurrentPlayingAyah(null)
    setCurrentWordIndex(null)
    setIsAudioLoading(false)
    setAudioError(null)
  }, [stopAudioElement])

  // Auto-scroll to playing ayah
  useEffect(() => {
    if (currentPlayingAyah && ayahRefs.current[currentPlayingAyah]) {
      ayahRefs.current[currentPlayingAyah]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    }
  }, [currentPlayingAyah, ayahRefs])

  // Play audio when currentPlayingAyah / isPlaying / reciter changes
  useEffect(() => {
    if (isPlaying && currentPlayingAyah) {
      playAyahAudio(selectedSurah, currentPlayingAyah)
    }
  }, [isPlaying, currentPlayingAyah, selectedSurah, reciter, playAyahAudio])

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      stopAudioElement()
    }
  }, [stopAudioElement])

  // ─── Voice-Following Recitation (ref-safe, no stale closure) ─
  const stopVoiceFollowing = useCallback(() => {
    isVoiceFollowingRef.current = false
    setIsVoiceFollowing(false)
    setVoiceFollowAyah(null)
    if (voiceFollowTimerRef.current) {
      clearTimeout(voiceFollowTimerRef.current)
      voiceFollowTimerRef.current = null
    }
    if (voiceFollowRecorderRef.current && voiceFollowRecorderRef.current.state === 'recording') {
      try {
        voiceFollowRecorderRef.current.stop()
      } catch {
        // ignore stop error
      }
    }
    voiceFollowRecorderRef.current = null
    if (voiceFollowStreamRef.current) {
      voiceFollowStreamRef.current.getTracks().forEach(t => t.stop())
      voiceFollowStreamRef.current = null
    }
  }, [])

  const startVoiceFollowing = useCallback(async () => {
    setVoiceFollowError(null)
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setVoiceFollowError('Mikrofon atau MediaRecorder tidak disokong pada pelayar ini.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      voiceFollowStreamRef.current = stream
      isVoiceFollowingRef.current = true
      setIsVoiceFollowing(true)
      setVoiceFollowAyah(versesRef.current[0]?.verseNumber ?? 1)
      setCurrentWordIndex(null)

      const processChunk = () => {
        if (!isVoiceFollowingRef.current || !voiceFollowStreamRef.current) return
        let recorder: MediaRecorder
        try {
          recorder = new MediaRecorder(voiceFollowStreamRef.current)
        } catch {
          setVoiceFollowError('Gagal memulakan rakaman suara.')
          stopVoiceFollowing()
          return
        }
        voiceFollowRecorderRef.current = recorder
        const chunks: BlobPart[] = []
        recorder.ondataavailable = e => {
          if (e.data.size > 0) chunks.push(e.data)
        }
        recorder.onstop = async () => {
          if (!isVoiceFollowingRef.current) return
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })
          const reader = new FileReader()
          reader.onloadend = async () => {
            if (!isVoiceFollowingRef.current) return
            const resultStr = typeof reader.result === 'string' ? reader.result : ''
            const base64 = resultStr.split(',')[1] || ''
            if (base64) {
              try {
                const res = await fetch('/api/asr', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ audioBase64: base64 }),
                })
                if (res.status === 503) {
                  setVoiceFollowError('Perkhidmatan ASR belum dikonfigurasi (GROQ_API_KEY tiada).')
                  stopVoiceFollowing()
                  return
                }
                const data = await res.json()
                const transcribedRaw = data.transcribedText || data.text || ''
                if (data.success && transcribedRaw) {
                  const transcribedNorm = normalizeArabicText(transcribedRaw)
                  const spokenTokens = new Set(transcribedNorm.split(/\s+/).filter(Boolean))
                  const currentVerses = versesRef.current
                  for (let i = 0; i < currentVerses.length; i++) {
                    const verseNormWords = normalizeArabicText(currentVerses[i].arabic).split(/\s+/).filter(Boolean)
                    if (verseNormWords.length === 0) continue
                    const matchCount = verseNormWords.filter(w => spokenTokens.has(w) || transcribedNorm.includes(w)).length
                    if (matchCount >= Math.max(1, Math.ceil(verseNormWords.length * 0.35))) {
                      setVoiceFollowAyah(currentVerses[i].verseNumber)
                      setCurrentPlayingAyah(currentVerses[i].verseNumber)
                      break
                    }
                  }
                }
              } catch (error) {
                logger.error(error instanceof Error ? error.message : String(error))
              }
            }
            if (isVoiceFollowingRef.current && voiceFollowStreamRef.current) {
              voiceFollowTimerRef.current = setTimeout(processChunk, 300)
            }
          }
          reader.readAsDataURL(blob)
        }
        recorder.start()
        voiceFollowTimerRef.current = setTimeout(() => {
          if (recorder.state === 'recording') {
            recorder.stop()
          }
        }, 4000)
      }
      processChunk()
    } catch {
      setVoiceFollowError('Kebenaran mikrofon ditolak atau tidak tersedia.')
      isVoiceFollowingRef.current = false
      setIsVoiceFollowing(false)
    }
  }, [stopVoiceFollowing])

  // Cleanup voice following on unmount
  useEffect(() => {
    return () => {
      isVoiceFollowingRef.current = false
      if (voiceFollowTimerRef.current) clearTimeout(voiceFollowTimerRef.current)
      if (voiceFollowRecorderRef.current && voiceFollowRecorderRef.current.state === 'recording') {
        try {
          voiceFollowRecorderRef.current.stop()
        } catch {
          // ignore
        }
      }
      if (voiceFollowStreamRef.current) {
        voiceFollowStreamRef.current.getTracks().forEach(t => t.stop())
      }
    }
  }, [])

  // ─── AI Tajweed Feedback ────────────────────────────────────
  const fetchAiTajweedFeedback = useCallback(async (transcription: string, expectedText: string) => {
    setIsFetchingFeedback(true)
    setAiTajweedFeedback(null)
    try {
      const res = await fetch('/api/ustaz-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Sila analisis tajwid bacaan saya.\n\nAyat sebenar: ${expectedText}\nTranskripsi saya: ${transcription}\n\nBerikan analisis tajwid terperinci dalam Bahasa Melayu. Nyatakan kesilapan tajwid, sebutan yang perlu diperbaiki, dan cadangan penambahbaikan. Hadkan kepada 3-4 ayat.`,
          persona: 'ustaz-azhar',
        }),
      })
      const data = await res.json()
      if (res.status === 503) {
        setAiTajweedFeedback('Ustaz AI belum dikonfigurasi pada pelayan (kunci API AI tiada).')
      } else if (data.success && (data.response || data.message)) {
        setAiTajweedFeedback(data.response || data.message)
      } else {
        setAiTajweedFeedback(data.error || 'Analisis tajwid tidak tersedia buat masa ini. Sila cuba lagi.')
      }
    } catch {
      setAiTajweedFeedback('Gagal menyambung ke Ustaz AI. Sila cuba lagi.')
    } finally {
      setIsFetchingFeedback(false)
    }
  }, [])

  const pauseFromMediaSession = useCallback(() => {
    stopAudioElement()
    setIsPlaying(false)
    setIsAudioLoading(false)
    setCurrentWordIndex(null)
  }, [stopAudioElement])

  const activeSurahMeta = SURAH_LIST.find(s => s.id === selectedSurah)
  const activeReciterMeta = RECITERS.find(r => r.id === reciter)

  // Lock-screen & headset audio controls (Android/iOS Media Session API)
  useMediaSession(
    currentPlayingAyah !== null
      ? {
          title: `${activeSurahMeta?.nameMs || `Surah ${selectedSurah}`} · Ayat ${currentPlayingAyah}`,
          artist: activeReciterMeta?.name || reciter,
          album: 'QuranPulse',
          artworkUrl: '/icons/icon-192x192.png',
          isPlaying,
          onPlay: () => {
            if (!isPlaying) {
              togglePlay(currentPlayingAyah)
            }
          },
          onPause: () => {
            if (isPlaying) {
              pauseFromMediaSession()
            }
          },
          onPrevious: prevAyah,
          onNext: nextAyah,
        }
      : null
  )

  return {
    // State
    isPlaying,
    currentPlayingAyah,
    reciter,
    setReciter,
    playbackSpeed,
    setPlaybackSpeed,
    repeatMode,
    setRepeatMode,
    showAudioSettings,
    setShowAudioSettings,
    isAudioLoading,
    audioError,
    abRepeatStart,
    setAbRepeatStart,
    abRepeatEnd,
    setAbRepeatEnd,
    setAbRepeatRange,
    clearAbRepeat,
    isVoiceFollowing,
    voiceFollowAyah,
    voiceFollowError,
    currentWordIndex,
    aiTajweedFeedback,
    isFetchingFeedback,

    // Actions
    togglePlay,
    prevAyah,
    nextAyah,
    resetAudio,
    startVoiceFollowing,
    stopVoiceFollowing,
    fetchAiTajweedFeedback,
  }
}

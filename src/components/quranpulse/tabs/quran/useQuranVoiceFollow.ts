'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { logger } from '@/lib/logger'
import { apiUrl } from '@/lib/api-client'
import { normalizeArabicText } from './recitation-utils'
import type { VerseData } from './types'

interface UseQuranVoiceFollowParams {
  versesRef: React.RefObject<VerseData[]>
  onMatchAyah: (verseNumber: number) => void
  onResetWordIndex: () => void
}

export function useQuranVoiceFollow({
  versesRef,
  onMatchAyah,
  onResetWordIndex,
}: UseQuranVoiceFollowParams) {
  const [isVoiceFollowing, setIsVoiceFollowing] = useState(false)
  const [voiceFollowAyah, setVoiceFollowAyah] = useState<number | null>(null)
  const [voiceFollowError, setVoiceFollowError] = useState<string | null>(null)

  const [aiTajweedFeedback, setAiTajweedFeedback] = useState<string | null>(null)
  const [isFetchingFeedback, setIsFetchingFeedback] = useState(false)

  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const activeRef = useRef(false)

  const stopVoiceFollowing = useCallback(() => {
    activeRef.current = false
    setIsVoiceFollowing(false)
    setVoiceFollowAyah(null)
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      try {
        recorderRef.current.stop()
      } catch {
        // ignore stop error
      }
    }
    recorderRef.current = null
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }, [])

  const startVoiceFollowing = useCallback(async () => {
    setVoiceFollowError(null)
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setVoiceFollowError('Mikrofon atau MediaRecorder tidak disokong pada pelayar ini.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      activeRef.current = true
      setIsVoiceFollowing(true)
      setVoiceFollowAyah(versesRef.current[0]?.verseNumber ?? 1)
      onResetWordIndex()

      const processChunk = () => {
        if (!activeRef.current || !streamRef.current) return
        let recorder: MediaRecorder
        try {
          recorder = new MediaRecorder(streamRef.current)
        } catch {
          setVoiceFollowError('Gagal memulakan rakaman suara.')
          stopVoiceFollowing()
          return
        }
        recorderRef.current = recorder
        const chunks: BlobPart[] = []
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data)
        }
        recorder.onstop = () => {
          if (!activeRef.current) return
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })
          const reader = new FileReader()
          reader.onloadend = async () => {
            if (!activeRef.current) return
            const resultStr = typeof reader.result === 'string' ? reader.result : ''
            const base64 = resultStr.split(',')[1] || ''
            if (base64) {
              try {
                const res = await fetch(apiUrl('/api/asr'), {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ audioBase64: base64 }),
                })
                if (res.status === 503) {
                  setVoiceFollowError(
                    'Perkhidmatan padanan teks suara buat sementara waktu tidak tersedia.'
                  )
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
                    const verseNormWords = normalizeArabicText(currentVerses[i].arabic)
                      .split(/\s+/)
                      .filter(Boolean)
                    if (verseNormWords.length === 0) continue
                    const matchCount = verseNormWords.filter(
                      (w) => spokenTokens.has(w) || transcribedNorm.includes(w)
                    ).length
                    if (matchCount >= Math.max(1, Math.ceil(verseNormWords.length * 0.35))) {
                      setVoiceFollowAyah(currentVerses[i].verseNumber)
                      onMatchAyah(currentVerses[i].verseNumber)
                      break
                    }
                  }
                }
              } catch (error) {
                logger.error(error instanceof Error ? error.message : String(error))
              }
            }
            if (activeRef.current && streamRef.current) {
              timerRef.current = setTimeout(processChunk, 300)
            }
          }
          reader.readAsDataURL(blob)
        }
        recorder.start()
        timerRef.current = setTimeout(() => {
          if (recorder.state === 'recording') {
            recorder.stop()
          }
        }, 4000)
      }
      processChunk()
    } catch {
      setVoiceFollowError('Kebenaran mikrofon ditolak atau tidak tersedia.')
      activeRef.current = false
      setIsVoiceFollowing(false)
    }
  }, [onMatchAyah, onResetWordIndex, stopVoiceFollowing, versesRef])

  useEffect(() => {
    return () => {
      activeRef.current = false
      if (timerRef.current) clearTimeout(timerRef.current)
      if (recorderRef.current && recorderRef.current.state === 'recording') {
        try {
          recorderRef.current.stop()
        } catch {
          // ignore
        }
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
      }
    }
  }, [])

  const fetchAiTajweedFeedback = useCallback(async (transcription: string, expectedText: string) => {
    setIsFetchingFeedback(true)
    setAiTajweedFeedback(null)
    try {
      const res = await fetch(apiUrl('/api/ustaz-ai'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Sila bantu semak padanan teks bacaan saya (bukan penilaian tajwid akustik).\n\nAyat sebenar: ${expectedText}\nTranskripsi saya: ${transcription}\n\nBerikan cadangan ringkas dalam Bahasa Melayu (3-4 ayat) dan ingatkan untuk talaqqi bersama guru bertauliah.`,
          persona: 'ustaz-azhar',
        }),
      })
      const data = await res.json()
      if (res.status === 503) {
        setAiTajweedFeedback('Ustaz AI belum dikonfigurasi pada pelayan (kunci API AI tiada).')
      } else if (data.success && (data.response || data.message)) {
        setAiTajweedFeedback(data.response || data.message)
      } else {
        setAiTajweedFeedback(
          data.error || 'Maklum balas tidak tersedia buat masa ini. Sila cuba lagi.'
        )
      }
    } catch {
      setAiTajweedFeedback('Gagal menyambung ke Ustaz AI. Sila cuba lagi.')
    } finally {
      setIsFetchingFeedback(false)
    }
  }, [])

  return {
    isVoiceFollowing,
    voiceFollowAyah,
    voiceFollowError,
    startVoiceFollowing,
    stopVoiceFollowing,
    aiTajweedFeedback,
    isFetchingFeedback,
    fetchAiTajweedFeedback,
  }
}

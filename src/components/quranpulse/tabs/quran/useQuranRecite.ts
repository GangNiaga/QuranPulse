'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { apiUrl } from '@/lib/api-client'
import { compareArabicRecitation, appendReciteHistory } from './recitation-utils'
import type { ReciteResult, VerseData } from './types'

export function useQuranRecite(selectedSurah: number, verses: VerseData[]) {
  const addXp = useQuranPulseStore((s) => s.addXp)
  const updateHafazanVerse = useQuranPulseStore((s) => s.updateHafazanVerse)
  const [isRecording, setIsRecording] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [reciteError, setReciteError] = useState<string | null>(null)
  const [reciteVerseIdx, setReciteVerseIdx] = useState(0)
  const [reciteResult, setReciteResult] = useState<ReciteResult | null>(null)
  const [reciteTranscription, setReciteTranscription] = useState('')

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const reciteStreamRef = useRef<MediaStream | null>(null)
  const reciteTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const resetReciteFeedback = useCallback(() => {
    setReciteResult(null)
    setReciteError(null)
    setReciteTranscription('')
  }, [])

  const compareRecitation = useCallback(
    (transcribed: string) => {
      if (verses.length === 0) return
      const verse = verses[reciteVerseIdx]
      if (!verse) return

      const cmp = compareArabicRecitation(verse.arabic, transcribed)
      const xpEarned = Math.floor(cmp.accuracy / 10) * 5
      if (xpEarned > 0) addXp(xpEarned)
      updateHafazanVerse(selectedSurah, verse.verseNumber, cmp.accuracy >= 70)

      appendReciteHistory({
        surahId: selectedSurah,
        verseNumber: verse.verseNumber,
        accuracy: cmp.accuracy,
        correctCount: cmp.correctCount,
        partialCount: cmp.partialCount,
        wrongCount: cmp.wrongCount,
        skippedCount: cmp.skippedCount,
        totalWords: cmp.expectedWords.length,
        source: 'recite',
      })

      setReciteResult({
        accuracy: cmp.accuracy,
        expectedWords: cmp.expectedWords,
        transcribedWords: cmp.transcribedWords,
        matchedWords: cmp.matchedWords,
        wordStatuses: cmp.words,
        correctCount: cmp.correctCount,
        partialCount: cmp.partialCount,
        wrongCount: cmp.wrongCount,
        skippedCount: cmp.skippedCount,
        xpEarned,
      })
    },
    [verses, reciteVerseIdx, selectedSurah, addXp, updateHafazanVerse]
  )

  const stopRecording = useCallback(() => {
    if (reciteTimeoutRef.current) {
      clearTimeout(reciteTimeoutRef.current)
      reciteTimeoutRef.current = null
    }
    setIsRecording(false)
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try { mediaRecorderRef.current.stop() } catch { /* ignore */ }
    }
  }, [])

  const startRecording = useCallback(async () => {
    resetReciteFeedback()
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setReciteError('Mikrofon atau MediaRecorder tidak disokong pada pelayar ini.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      reciteStreamRef.current = stream
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      const chunks: BlobPart[] = []

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data)
      }

      mediaRecorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        reciteStreamRef.current = null
        setIsRecording(false)
        if (chunks.length === 0) return

        const blob = new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' })
        const reader = new FileReader()
        reader.onloadend = async () => {
          const base64 = (typeof reader.result === 'string' ? reader.result : '').split(',')[1] || ''
          if (!base64) return
          setIsTranscribing(true)
          try {
            const targetVerse = verses[reciteVerseIdx]
            const res = await fetch(apiUrl('/api/asr'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ audioBase64: base64, expectedText: targetVerse?.arabic }),
            })
            const data = await res.json().catch(() => ({}))
            if (res.status === 503) {
              setReciteError(
                'Perkhidmatan transkripsi suara buat sementara waktu tidak tersedia. Anda boleh cuba tab "Semak Langsung".'
              )
              return
            }
            if (!res.ok || !data.success) {
              setReciteError(data.error || 'Transkripsi audio gagal.')
              return
            }
            const transcribedText = (data.transcribedText || data.text || '').trim()
            if (!transcribedText) {
              setReciteError('Tiada sebutan Arab dapat dikenal pasti daripada rakaman.')
              return
            }
            setReciteTranscription(transcribedText)
            compareRecitation(transcribedText)
          } catch {
            setReciteError('Gagal menghubungi perkhidmatan transkripsi (/api/asr).')
          } finally {
            setIsTranscribing(false)
          }
        }
        reader.readAsDataURL(blob)
      }

      mediaRecorder.start()
      setIsRecording(true)
      reciteTimeoutRef.current = setTimeout(() => {
        if (mediaRecorder.state === 'recording') mediaRecorder.stop()
      }, 20000)
    } catch {
      setIsRecording(false)
      setReciteError('Kebenaran mikrofon ditolak atau peranti mikrofon tidak ditemui.')
    }
  }, [verses, reciteVerseIdx, compareRecitation, resetReciteFeedback])

  useEffect(() => {
    return () => {
      if (reciteTimeoutRef.current) clearTimeout(reciteTimeoutRef.current)
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        try { mediaRecorderRef.current.stop() } catch { /* ignore */ }
      }
      if (reciteStreamRef.current) {
        reciteStreamRef.current.getTracks().forEach((t) => t.stop())
      }
    }
  }, [])

  return {
    isRecording,
    isTranscribing,
    reciteError,
    reciteVerseIdx,
    setReciteVerseIdx,
    reciteResult,
    reciteTranscription,
    startRecording,
    stopRecording,
    resetReciteFeedback,
  }
}


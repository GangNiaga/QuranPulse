'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Mic, Square, Search, X, Loader2, AlertCircle, Send } from 'lucide-react'
import { SURAH_LIST } from '@/lib/quran-data'
import { containsArabic, getSurahFromAbsoluteAyah } from './tabs/quran/types'
import { apiUrl } from '@/lib/api-client'
import {
  getSupportedAudioMimeType,
  createSafeAudioBlob,
  isMediaRecorderSupported,
} from '@/lib/media-recorder-utils'

const MAX_RECORD_MS = 30_000
const MAX_AUDIO_BYTES = Math.floor(3.5 * 1024 * 1024)

function isAbortError(err: unknown): boolean {
  return (
    (err instanceof Error && err.name === 'AbortError') ||
    (typeof DOMException !== 'undefined' && err instanceof DOMException && err.name === 'AbortError')
  )
}

interface VoiceSearchMatch {
  surahId: number
  surahNameMs: string
  verseNumber: number
  arabic: string
  translation: string
}

interface QuranVoiceSearchProps {
  onSelectResult?: (surahId: number, verseNumber?: number) => void
  onClose?: () => void
}

interface SpeechRecognitionAlternativeLike {
  transcript: string
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike
  length: number
}

interface SpeechRecognitionEventLike {
  resultIndex: number
  results: ArrayLike<SpeechRecognitionResultLike>
}

interface SpeechRecognitionLike {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null
  onerror: ((ev: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

export default function QuranVoiceSearch({ onSelectResult, onClose }: QuranVoiceSearchProps) {
  const [isRecording, setIsRecording] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [mode, setMode] = useState<'asr' | 'speech-api'>('asr')
  const [transcript, setTranscript] = useState('')
  const [manualQuery, setManualQuery] = useState('')
  const [results, setResults] = useState<VoiceSearchMatch[]>([])
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [hasSearched, setHasSearched] = useState(false)
  const [bars, setBars] = useState<number[]>(() => Array(16).fill(10))

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const recordLimitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const transcriptRef = useRef('')

  const clearRecordLimitTimer = useCallback(() => {
    if (recordLimitTimerRef.current) {
      clearTimeout(recordLimitTimerRef.current)
      recordLimitTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    transcriptRef.current = transcript
  }, [transcript])

  // Real search against /api/quran/search
  const performQuranSearch = useCallback(async (queryText: string, externalSignal?: AbortSignal) => {
    const cleaned = queryText.trim()
    if (cleaned.length < 2) {
      setError('Masukkan atau sebut sekurang-kurangnya 2 aksara untuk mencari.')
      return
    }

    let localController: AbortController | null = null
    let signal = externalSignal
    if (!signal) {
      abortRef.current?.abort()
      localController = new AbortController()
      abortRef.current = localController
      signal = localController.signal
    }

    setIsProcessing(true)
    setError(null)
    setHasSearched(true)
    try {
      const language = containsArabic(cleaned) ? 'ar' : 'ms'
      const res = await fetch(
        apiUrl(`/api/quran/search?q=${encodeURIComponent(cleaned)}&language=${language}`),
        { signal }
      )
      if (signal.aborted) return
      const json = await res.json()
      if (signal.aborted) return
      if (!res.ok || !json.success) {
        setResults([])
        setError(json.error || 'Carian Al-Quran gagal.')
        return
      }
      const list = Array.isArray(json.data) ? json.data : []
      const mapped: VoiceSearchMatch[] = list.slice(0, 12).map((m: {
        number?: number
        numberInSurah?: number
        text?: string
        translationMs?: string
        translationEn?: string
      }) => {
        const abs = typeof m.number === 'number' ? m.number : 1
        const loc = getSurahFromAbsoluteAyah(abs)
        const surah = SURAH_LIST.find(s => s.id === loc.surahId)
        return {
          surahId: loc.surahId,
          surahNameMs: surah?.nameMs || `Surah ${loc.surahId}`,
          verseNumber: typeof m.numberInSurah === 'number' ? m.numberInSurah : loc.verseNumber,
          arabic: m.text || '',
          translation: m.translationMs || m.translationEn || '',
        }
      })
      setResults(mapped)
    } catch (err) {
      if (isAbortError(err) || signal?.aborted) return
      setResults([])
      setError('Gagal menyambung ke /api/quran/search.')
    } finally {
      if (!signal?.aborted) {
        setIsProcessing(false)
      }
      if (localController && abortRef.current === localController) {
        abortRef.current = null
      }
    }
  }, [])

  // Visualizer interval while recording (clean, no recursive setState-in-effect warnings)
  useEffect(() => {
    if (!isRecording) {
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
      return
    }
    timerRef.current = setInterval(() => {
      setBars(prev => prev.map((_, i) => 10 + ((Date.now() / 60 + i * 17) % 34)))
    }, 120)
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
    }
  }, [isRecording])

  // Cleanup media streams / recognition / timers / in-flight requests on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      clearRecordLimitTimer()
      abortRef.current?.abort()
      abortRef.current = null
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.onstop = null
        if (mediaRecorderRef.current.state === 'recording') {
          try { mediaRecorderRef.current.stop() } catch { /* ignore */ }
        }
        mediaRecorderRef.current = null
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop())
        streamRef.current = null
      }
      if (recognitionRef.current) {
        recognitionRef.current.onend = null
        try { recognitionRef.current.stop() } catch { /* ignore */ }
        recognitionRef.current = null
      }
    }
  }, [clearRecordLimitTimer])

  const stopRecording = useCallback(() => {
    clearRecordLimitTimer()
    setIsRecording(false)
    setBars(Array(16).fill(10))
    if (mode === 'speech-api' && recognitionRef.current) {
      try { recognitionRef.current.stop() } catch { /* ignore */ }
      return
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try { mediaRecorderRef.current.stop() } catch { /* ignore */ }
    }
  }, [mode, clearRecordLimitTimer])

  const startSpeechApiFallback = useCallback(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike
      webkitSpeechRecognition?: new () => SpeechRecognitionLike
    }
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition
    if (!SpeechRec) {
      setError('Pelayar ini tidak menyokong Web Speech API. Sila gunakan carian teks di bawah.')
      return
    }
    setError(null)
    setNotice('Menggunakan Web Speech API pelayar (sandaran tempatan ar-SA).')
    setMode('speech-api')
    const rec = new SpeechRec()
    rec.continuous = false
    rec.interimResults = true
    rec.lang = 'ar-SA'
    rec.onresult = (event) => {
      let text = ''
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript + ' '
      }
      setTranscript(text.trim())
    }
    rec.onerror = (ev) => {
      setError(`Ralat Web Speech API: ${ev.error}`)
      setIsRecording(false)
      setBars(Array(16).fill(10))
    }
    rec.onend = () => {
      setIsRecording(false)
      setBars(Array(16).fill(10))
      const finalText = transcriptRef.current.trim()
      if (finalText.length >= 2) {
        void performQuranSearch(finalText)
      }
    }
    recognitionRef.current = rec
    setResults([])
    setTranscript('')
    setHasSearched(false)
    setIsRecording(true)
    try {
      rec.start()
    } catch {
      setError('Gagal memulakan Web Speech API.')
      setIsRecording(false)
    }
  }, [performQuranSearch])

  const startAsrRecording = useCallback(async () => {
    setError(null)
    setNotice(null)
    setResults([])
    setTranscript('')
    setHasSearched(false)
    setMode('asr')

    if (!isMediaRecorderSupported()) {
      setError('Rakaman mikrofon tidak disokong pada pelayar ini. Cuba carian teks di bawah.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const selectedMime = getSupportedAudioMimeType()
      const recorder = selectedMime
        ? new MediaRecorder(stream, { mimeType: selectedMime })
        : new MediaRecorder(stream)
      mediaRecorderRef.current = recorder
      const chunks: BlobPart[] = []

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data)
      }

      recorder.onstop = async () => {
        clearRecordLimitTimer()
        stream.getTracks().forEach(t => t.stop())
        streamRef.current = null
        setIsRecording(false)
        setBars(Array(16).fill(10))
        if (chunks.length === 0) return

        const { blob: audioBlob, extension } = createSafeAudioBlob(
          chunks,
          recorder.mimeType || selectedMime
        )
        if (audioBlob.size === 0) return
        if (audioBlob.size > MAX_AUDIO_BYTES) {
          setError('Rakaman terlalu panjang (maksimum 30 saat / 3.5 MB). Sila rakam semula dengan lebih ringkas.')
          return
        }

        abortRef.current?.abort()
        const controller = new AbortController()
        abortRef.current = controller
        setIsProcessing(true)

        try {
          const formData = new FormData()
          formData.append('file', audioBlob, `voice-search.${extension}`)
          const res = await fetch(apiUrl('/api/asr'), {
            method: 'POST',
            body: formData,
            signal: controller.signal,
          })
          if (controller.signal.aborted) return
          const json = await res.json().catch(() => ({}))
          if (controller.signal.aborted) return

          if (res.status === 413) {
            setError('Rakaman terlalu panjang (maksimum 30 saat / 3.5 MB). Sila rakam ayat yang lebih pendek.')
            setIsProcessing(false)
            return
          }
          if (res.status === 503) {
            setError('Carian suara ASR buat sementara waktu tidak tersedia. Gunakan Web Speech API pelayar atau carian teks di bawah.')
            setIsProcessing(false)
            return
          }
          if (!res.ok || !json.success) {
            setError(json.error || 'Transkripsi audio gagal.')
            setIsProcessing(false)
            return
          }
          const text = (json.transcribedText || json.text || '').trim()
          if (!text) {
            setError('Tiada suara atau teks Arab dapat dikenal pasti.')
            setIsProcessing(false)
            return
          }
          setTranscript(text)
          setManualQuery(text)
          await performQuranSearch(text, controller.signal)
        } catch (err) {
          if (isAbortError(err) || controller.signal.aborted) return
          setError('Gagal menghubungi pelayan transkripsi (/api/asr).')
          setIsProcessing(false)
        } finally {
          if (abortRef.current === controller) {
            abortRef.current = null
          }
        }
      }

      recorder.start()
      setIsRecording(true)
      clearRecordLimitTimer()
      recordLimitTimerRef.current = setTimeout(() => {
        if (mediaRecorderRef.current === recorder && recorder.state === 'recording') {
          setNotice('Had rakaman maksimum 30 saat dicapai — memproses audio...')
          setIsRecording(false)
          try {
            recorder.stop()
          } catch {
            // ignore
          }
        }
      }, MAX_RECORD_MS)
    } catch {
      clearRecordLimitTimer()
      setError('Kebenaran mikrofon ditolak atau tidak tersedia.')
      setIsRecording(false)
    }
  }, [performQuranSearch, clearRecordLimitTimer])

  const clearAll = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsProcessing(false)
    setTranscript('')
    setManualQuery('')
    setResults([])
    setError(null)
    setNotice(null)
    setHasSearched(false)
  }

  return (
    <div
      className="w-full max-w-md mx-auto border rounded-2xl overflow-hidden shadow-2xl flex flex-col p-5 font-sans glass-v7"
      style={{
        background: 'var(--qp-bg-medium, #0a0a0a)',
        borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
        color: 'var(--qp-text, #f4f4f5)',
      }}
    >
      {/* Header */}
      <div className="w-full flex justify-between items-center mb-4">
        <h2 className="text-base font-semibold flex items-center gap-2" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
          <Search className="w-4 h-4" style={{ color: 'var(--qp-accent, #d4af37)' }} />
          Carian Suara &amp; Teks Al-Quran
        </h2>
        <div className="flex items-center gap-1">
          {(transcript || results.length > 0 || error) && (
            <button
              type="button"
              onClick={clearAll}
              className="min-h-[40px] text-[11px] px-2.5 py-1 rounded-lg qp-press cursor-pointer"
              style={{
                color: 'var(--qp-text-secondary, #a1a1aa)',
                background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
              }}
            >
              Reset
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-lg qp-press cursor-pointer"
              style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
              aria-label="Tutup carian suara"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Visualizer & Mic Button */}
      <div className="flex flex-col items-center justify-center py-4 w-full">
        <div className="flex items-center gap-1 h-12 mb-5">
          {bars.map((height, i) => (
            <div
              key={i}
              className="w-1.5 rounded-full transition-all duration-100"
              style={{
                height: `${height}px`,
                background: isRecording ? 'var(--qp-gold-bright, #d4af37)' : 'var(--qp-border, rgba(255,255,255,0.12))',
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={isRecording ? stopRecording : () => void startAsrRecording()}
          disabled={isProcessing}
          className="relative flex items-center justify-center w-16 h-16 rounded-full transition-all border qp-press disabled:opacity-50 cursor-pointer"
          style={
            isRecording
              ? {
                  background: 'rgba(244, 63, 94, 0.15)',
                  color: '#f43f5e',
                  borderColor: 'rgba(244, 63, 94, 0.45)',
                }
              : {
                  background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 15%, transparent))',
                  color: 'var(--qp-accent, #d4af37)',
                  borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 35%, transparent))',
                }
          }
          aria-label={isRecording ? 'Hentikan rakaman' : 'Mulakan rakaman suara'}
        >
          {isProcessing ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : isRecording ? (
            <Square className="w-6 h-6 fill-current" />
          ) : (
            <Mic className="w-6 h-6" />
          )}
        </button>

        <p className="mt-3 text-xs font-medium" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
          {isProcessing
            ? 'Memproses audio & mencari ayat...'
            : isRecording
              ? 'Merakam... ketik untuk henti & cari'
              : 'Ketik mikrofon untuk baca ayat (Groq ASR)'}
        </p>

        {/* Browser Speech API fallback button */}
        <button
          type="button"
          onClick={startSpeechApiFallback}
          disabled={isRecording || isProcessing}
          className="mt-1 min-h-[40px] px-2 text-[11px] underline disabled:opacity-40 cursor-pointer"
          style={{ color: 'var(--qp-text-muted, #71717a)' }}
        >
          Guna Web Speech API pelayar (sandaran ar-SA)
        </button>
      </div>

      {/* Honest Text Search Fallback Input */}
      <form
        className="flex gap-2 mt-2"
        onSubmit={(e) => {
          e.preventDefault()
          void performQuranSearch(manualQuery)
        }}
      >
        <input
          type="text"
          value={manualQuery}
          onChange={e => setManualQuery(e.target.value)}
          placeholder="Atau taip kata kunci Arab / Melayu..."
          className="min-h-[44px] flex-1 rounded-xl border px-3 py-2 text-xs outline-none"
          style={{
            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
            color: 'var(--qp-text, #f4f4f5)',
          }}
        />
        <button
          type="submit"
          disabled={isProcessing || manualQuery.trim().length < 2}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border qp-press disabled:opacity-40 cursor-pointer"
          style={{
            background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 15%, transparent))',
            borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 35%, transparent))',
            color: 'var(--qp-accent, #d4af37)',
          }}
          aria-label="Cari teks"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>

      {/* Notice / Error / Transcript */}
      {notice && (
        <p
          className="mt-3 text-[11px] border rounded-lg px-3 py-2"
          style={{
            color: 'var(--qp-warn-text, #fde68a)',
            background: 'var(--qp-warn-bg, rgba(245,158,11,0.12))',
            borderColor: 'var(--qp-warn-border, rgba(245,158,11,0.3))',
          }}
        >
          {notice}
        </p>
      )}
      {error && (
        <div className="mt-3 flex items-start gap-2 text-xs text-rose-500 dark:text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {transcript && (
        <div
          className="mt-3 rounded-xl border p-3"
          style={{
            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
          }}
        >
          <div className="text-[10px] mb-1" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
            Transkripsi ({mode === 'asr' ? 'Groq ASR' : 'Web Speech API'}):
          </div>
          <p className="text-lg font-arabic text-right leading-relaxed" style={{ color: 'var(--qp-text, #f4f4f5)' }} dir="rtl">
            {transcript}
          </p>
        </div>
      )}

      {/* Real Search Results */}
      {hasSearched && !isProcessing && (
        <div className="mt-4 max-h-60 overflow-y-auto space-y-2 pr-1 qp-scroll">
          {results.length === 0 ? (
            <p className="text-xs text-center py-4" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
              Tiada padanan ayat ditemui di /api/quran/search.
            </p>
          ) : (
            results.map((r, i) => (
              <button
                key={`${r.surahId}-${r.verseNumber}-${i}`}
                type="button"
                onClick={() => onSelectResult?.(r.surahId, r.verseNumber)}
                className="w-full text-left border rounded-xl p-3 qp-press cursor-pointer"
                style={{
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                }}
              >
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-accent, #d4af37)' }}>
                    {r.surahNameMs} : {r.verseNumber}
                  </span>
                  <span className="text-[10px]" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
                    Buka ayat →
                  </span>
                </div>
                {r.arabic && (
                  <p className="text-lg font-arabic text-right leading-loose" style={{ color: 'var(--qp-text, #f4f4f5)' }} dir="rtl">
                    {r.arabic}
                  </p>
                )}
                {r.translation && (
                  <p className="text-xs mt-1 line-clamp-2" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                    {r.translation}
                  </p>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}

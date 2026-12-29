'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Mic, Square, Search, X, Loader2, AlertCircle, Send } from 'lucide-react'
import { SURAH_LIST } from '@/lib/quran-data'
import { containsArabic, getSurahFromAbsoluteAyah } from './tabs/quran/types'
import { apiUrl } from '@/lib/api-client'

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
  const transcriptRef = useRef('')

  useEffect(() => {
    transcriptRef.current = transcript
  }, [transcript])

  // Real search against /api/quran/search
  const performQuranSearch = useCallback(async (queryText: string) => {
    const cleaned = queryText.trim()
    if (cleaned.length < 2) {
      setError('Masukkan atau sebut sekurang-kurangnya 2 aksara untuk mencari.')
      return
    }
    setIsProcessing(true)
    setError(null)
    setHasSearched(true)
    try {
      const language = containsArabic(cleaned) ? 'ar' : 'ms'
      const res = await fetch(apiUrl(`/api/quran/search?q=${encodeURIComponent(cleaned)}&language=${language}`))
      const json = await res.json()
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
    } catch {
      setResults([])
      setError('Gagal menyambung ke /api/quran/search.')
    } finally {
      setIsProcessing(false)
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

  // Cleanup media streams / recognition on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        try { mediaRecorderRef.current.stop() } catch { /* ignore */ }
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop())
      }
      if (recognitionRef.current) {
        try { recognitionRef.current.stop() } catch { /* ignore */ }
      }
    }
  }, [])

  const stopRecording = useCallback(() => {
    setIsRecording(false)
    setBars(Array(16).fill(10))
    if (mode === 'speech-api' && recognitionRef.current) {
      try { recognitionRef.current.stop() } catch { /* ignore */ }
      return
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try { mediaRecorderRef.current.stop() } catch { /* ignore */ }
    }
  }, [mode])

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

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Rakaman mikrofon tidak disokong pada pelayar ini. Cuba carian teks di bawah.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const recorder = new MediaRecorder(stream)
      mediaRecorderRef.current = recorder
      const chunks: BlobPart[] = []

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data)
      }

      recorder.onstop = () => {
        stream.getTracks().forEach(t => t.stop())
        streamRef.current = null
        setBars(Array(16).fill(10))
        if (chunks.length === 0) return

        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })
        const reader = new FileReader()
        reader.onloadend = async () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : ''
          const base64 = dataUrl.split(',')[1] || ''
          if (!base64) return
          setIsProcessing(true)
          try {
            const res = await fetch(apiUrl('/api/asr'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ audioBase64: base64 }),
            })
            const json = await res.json().catch(() => ({}))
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
            await performQuranSearch(text)
          } catch {
            setError('Gagal menghubungi pelayan transkripsi (/api/asr).')
            setIsProcessing(false)
          }
        }
        reader.readAsDataURL(blob)
      }

      recorder.start()
      setIsRecording(true)
    } catch {
      setError('Kebenaran mikrofon ditolak atau tidak tersedia.')
      setIsRecording(false)
    }
  }, [performQuranSearch])

  const clearAll = () => {
    setTranscript('')
    setManualQuery('')
    setResults([])
    setError(null)
    setNotice(null)
    setHasSearched(false)
  }

  return (
    <div className="w-full max-w-md mx-auto bg-black border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col p-5 text-zinc-100 font-sans">
      {/* Header */}
      <div className="w-full flex justify-between items-center mb-4">
        <h2 className="text-base font-semibold text-white flex items-center gap-2">
          <Search className="w-4 h-4 text-amber-400" />
          Carian Suara &amp; Teks Al-Quran
        </h2>
        <div className="flex items-center gap-1">
          {(transcript || results.length > 0 || error) && (
            <button
              type="button"
              onClick={clearAll}
              className="text-[11px] px-2 py-1 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
            >
              Reset
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-zinc-900 text-zinc-400 hover:text-white"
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
              className={`w-1.5 rounded-full transition-all duration-100 ${isRecording ? 'bg-amber-400' : 'bg-zinc-800'}`}
              style={{ height: `${height}px` }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={isRecording ? stopRecording : () => void startAsrRecording()}
          disabled={isProcessing}
          className={`relative flex items-center justify-center w-16 h-16 rounded-full transition-all border ${
            isRecording
              ? 'bg-red-500/15 text-red-400 border-red-500/40'
              : 'bg-amber-500/15 text-amber-400 border-amber-500/30 hover:bg-amber-500/25'
          } disabled:opacity-50`}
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

        <p className="mt-3 text-xs font-medium text-zinc-400">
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
          className="mt-2 text-[11px] text-zinc-500 hover:text-amber-300 underline disabled:opacity-40"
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
          className="flex-1 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-amber-500/40"
        />
        <button
          type="submit"
          disabled={isProcessing || manualQuery.trim().length < 2}
          className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 disabled:opacity-40"
          aria-label="Cari teks"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>

      {/* Notice / Error / Transcript */}
      {notice && (
        <p className="mt-3 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
          {notice}
        </p>
      )}
      {error && (
        <div className="mt-3 flex items-start gap-2 text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {transcript && (
        <div className="mt-3 rounded-xl bg-zinc-950 border border-zinc-800 p-3">
          <div className="text-[10px] text-zinc-500 mb-1">Transkripsi ({mode === 'asr' ? 'Groq ASR' : 'Web Speech API'}):</div>
          <p className="text-lg font-arabic text-right text-white leading-relaxed" dir="rtl">{transcript}</p>
        </div>
      )}

      {/* Real Search Results */}
      {hasSearched && !isProcessing && (
        <div className="mt-4 max-h-60 overflow-y-auto space-y-2 pr-1">
          {results.length === 0 ? (
            <p className="text-xs text-zinc-500 text-center py-4">
              Tiada padanan ayat ditemui di /api/quran/search.
            </p>
          ) : (
            results.map((r, i) => (
              <button
                key={`${r.surahId}-${r.verseNumber}-${i}`}
                type="button"
                onClick={() => onSelectResult?.(r.surahId, r.verseNumber)}
                className="w-full text-left bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-amber-500/40 rounded-xl p-3 transition-colors"
              >
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-[10px] font-semibold text-amber-400">
                    {r.surahNameMs} : {r.verseNumber}
                  </span>
                  <span className="text-[10px] text-zinc-500">Buka ayat →</span>
                </div>
                {r.arabic && (
                  <p className="text-lg text-white font-arabic text-right leading-loose" dir="rtl">
                    {r.arabic}
                  </p>
                )}
                {r.translation && (
                  <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{r.translation}</p>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}

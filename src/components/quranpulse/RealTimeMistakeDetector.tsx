'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Mic, MicOff, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { SURAH_LIST, getSurahVerses } from '@/lib/quran-data'
import { apiUrl } from '@/lib/api-client'
import {
  compareArabicRecitation,
  appendReciteHistory,
  type RecitationComparisonResult,
} from './tabs/quran/recitation-utils'

interface SpeechRecognitionAlternativeLike {
  transcript: string
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike
  length: number
}

interface SpeechRecognitionEventLike {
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

interface RealTimeMistakeDetectorProps {
  targetText?: string
  surahId?: number
  verseNumber?: number
  onResult?: (result: RecitationComparisonResult) => void
}

export default function RealTimeMistakeDetector({
  targetText: propTargetText,
  surahId: propSurahId,
  verseNumber: propVerseNumber,
  onResult,
}: RealTimeMistakeDetectorProps) {
  const [selectedSurahId, setSelectedSurahId] = useState(propSurahId ?? 112)
  const [selectedAyahNum, setSelectedAyahNum] = useState(propVerseNumber ?? 1)
  const [fetchedAyahsBySurah, setFetchedAyahsBySurah] = useState<Record<number, { verseNumber: number; arabic: string }[]>>({})
  const [loadingSurahId, setLoadingSurahId] = useState<number | null>(null)
  const [loadErrorBySurah, setLoadErrorBySurah] = useState<Record<number, string>>({})

  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [comparison, setComparison] = useState<RecitationComparisonResult | null>(null)
  const [speechError, setSpeechError] = useState<string | null>(null)

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const isListeningRef = useRef(false)
  const activeTargetRef = useRef('')

  const localAyahs = React.useMemo(
    () => getSurahVerses(selectedSurahId).map(v => ({ verseNumber: v.verseNumber, arabic: v.arabic })),
    [selectedSurahId]
  )
  const loadedAyahs = localAyahs.length > 0 ? localAyahs : (fetchedAyahsBySurah[selectedSurahId] ?? [])
  const isLoadingSurah = loadingSurahId === selectedSurahId && loadedAyahs.length === 0
  const loadError = loadErrorBySurah[selectedSurahId] ?? null

  const activeTargetText =
    propTargetText ||
    loadedAyahs.find(a => a.verseNumber === selectedAyahNum)?.arabic ||
    loadedAyahs[0]?.arabic ||
    ''

  useEffect(() => {
    activeTargetRef.current = activeTargetText
  }, [activeTargetText])

  // Fetch real Surah text from API only when not bundled locally (setState strictly inside async callbacks)
  useEffect(() => {
    if (propTargetText || localAyahs.length > 0 || fetchedAyahsBySurah[selectedSurahId]?.length) return
    const controller = new AbortController()
    const targetId = selectedSurahId
    fetch(apiUrl(`/api/quran/surah?number=${targetId}`), { signal: controller.signal })
      .then(res => res.json())
      .then(json => {
        if (json.success && Array.isArray(json.data?.ayahs) && json.data.ayahs.length > 0) {
          const mapped = json.data.ayahs.map((a: { numberInSurah: number; text: string }) => ({
            verseNumber: a.numberInSurah,
            arabic: a.text,
          }))
          setFetchedAyahsBySurah(prev => ({ ...prev, [targetId]: mapped }))
          setLoadErrorBySurah(prev => {
            const next = { ...prev }
            delete next[targetId]
            return next
          })
        } else {
          setLoadErrorBySurah(prev => ({ ...prev, [targetId]: 'Gagal memuatkan ayat surah yang dipilih.' }))
        }
      })
      .catch(err => {
        if ((err as { name?: string })?.name !== 'AbortError') {
          setLoadErrorBySurah(prev => ({ ...prev, [targetId]: 'Tidak dapat menghubungi /api/quran/surah.' }))
        }
      })
      .finally(() => {
        setLoadingSurahId(prev => (prev === targetId ? null : prev))
      })
    return () => controller.abort()
  }, [selectedSurahId, propTargetText, localAyahs.length, fetchedAyahsBySurah])

  const stopListening = useCallback(() => {
    isListeningRef.current = false
    setIsListening(false)
    if (recognitionRef.current) {
      try { recognitionRef.current.stop() } catch { /* ignore */ }
    }
  }, [])

  const startListening = useCallback(() => {
    setSpeechError(null)
    if (!activeTargetRef.current.trim()) {
      setSpeechError('Sila pilih ayat rujukan yang sah terlebih dahulu.')
      return
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike
      webkitSpeechRecognition?: new () => SpeechRecognitionLike
    }
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition
    if (!SpeechRec) {
      setSpeechError('Web Speech API tidak disokong pada pelayar ini. Gunakan Mod Baca (Groq ASR).')
      return
    }

    const rec = new SpeechRec()
    rec.continuous = true
    rec.interimResults = true
    rec.lang = 'ar-SA'

    rec.onresult = (event) => {
      let combined = ''
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript + ' '
      }
      const clean = combined.trim()
      setTranscript(clean)
      const cmp = compareArabicRecitation(activeTargetRef.current, clean)
      setComparison(cmp)
      onResult?.(cmp)
    }

    rec.onerror = (event) => {
      setSpeechError(`Ralat pengecaman suara: ${event.error}`)
      if (event.error !== 'no-speech') {
        isListeningRef.current = false
        setIsListening(false)
      }
    }

    rec.onend = () => {
      if (isListeningRef.current) {
        try { rec.start() } catch { isListeningRef.current = false; setIsListening(false) }
      }
    }

    recognitionRef.current = rec
    setTranscript('')
    setComparison(null)
    isListeningRef.current = true
    setIsListening(true)
    try {
      rec.start()
    } catch {
      setSpeechError('Gagal memulakan mikrofon.')
      isListeningRef.current = false
      setIsListening(false)
    }
  }, [onResult])

  const handleToggle = () => {
    if (isListening) {
      stopListening()
      if (comparison && activeTargetText) {
        appendReciteHistory({
          surahId: propSurahId ?? selectedSurahId,
          verseNumber: propVerseNumber ?? selectedAyahNum,
          accuracy: comparison.accuracy,
          correctCount: comparison.correctCount,
          partialCount: comparison.partialCount,
          wrongCount: comparison.wrongCount,
          skippedCount: comparison.skippedCount,
          totalWords: comparison.expectedWords.length,
          source: 'detector',
        })
      }
    } else {
      startListening()
    }
  }

  useEffect(() => {
    return () => {
      isListeningRef.current = false
      if (recognitionRef.current) {
        try { recognitionRef.current.stop() } catch { /* ignore */ }
      }
    }
  }, [])

  const selectedSurahMeta = SURAH_LIST.find(s => s.id === selectedSurahId)
  const expectedWords = activeTargetText.trim().split(/\s+/).filter(Boolean)

  return (
    <div className="flex flex-col w-full bg-black text-zinc-300 p-4 rounded-2xl border border-zinc-800 font-sans space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center gap-2 flex-wrap border-b border-zinc-800 pb-3">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Mic className="w-4 h-4 text-amber-400" />
            Semakan Padanan Teks Bacaan
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Semakan Padanan Teks Bacaan (Bukan Penilaian Tajwid Akustik) · Web Speech API (ar-SA)
          </p>
        </div>
        <button
          type="button"
          onClick={handleToggle}
          disabled={!activeTargetText || isLoadingSurah}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all border ${
            isListening
              ? 'bg-red-500/15 text-red-400 border-red-500/40'
              : 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25'
          } disabled:opacity-40`}
        >
          {isListening ? (
            <>
              <MicOff className="w-3.5 h-3.5 animate-pulse" /> Hentikan
            </>
          ) : (
            <>
              <Mic className="w-3.5 h-3.5" /> Mula Semak
            </>
          )}
        </button>
      </div>

      {/* Honest ASR / Talaqqi Guidance Banner */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-200 leading-relaxed">
        <strong className="text-amber-300">Nota Ketelusan:</strong> Semakan Padanan Teks Bacaan (Bukan Penilaian Tajwid Akustik) ini hanya membandingkan teks transkripsi perkataan. Untuk pengesahan makhraj, sifat huruf, mad, dan hukum tajwid yang tepat, sila bertalaqqi bersama guru bertauliah.
      </div>

      {/* Surah/Ayah Selector (when no propTargetText passed) */}
      {!propTargetText && (
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={selectedSurahId}
            onChange={e => {
              stopListening()
              setSelectedSurahId(parseInt(e.target.value, 10))
              setSelectedAyahNum(1)
              setComparison(null)
              setTranscript('')
            }}
            className="flex-1 min-w-[150px] rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-amber-500/40"
            aria-label="Pilih surah"
          >
            {SURAH_LIST.map(s => (
              <option key={s.id} value={s.id}>
                {s.id}. {s.nameMs} ({s.versesCount} ayat)
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            max={selectedSurahMeta?.versesCount || 1}
            value={selectedAyahNum}
            onChange={e => {
              stopListening()
              setSelectedAyahNum(Math.max(1, Math.min(parseInt(e.target.value, 10) || 1, selectedSurahMeta?.versesCount || 1)))
              setComparison(null)
              setTranscript('')
            }}
            className="w-20 rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-center text-zinc-200 outline-none focus:border-amber-500/40"
            aria-label="Nombor ayat"
          />
        </div>
      )}

      {loadError && (
        <div className="flex items-center gap-2 text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {speechError && (
        <div className="flex items-center gap-2 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{speechError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Expected Text */}
        <div className="bg-[#0a0a0a] border border-zinc-800 rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">
              Teks Rujukan {!propTargetText ? `(${selectedSurahMeta?.nameMs || selectedSurahId} : ${selectedAyahNum})` : ''}
            </h3>
            {comparison && (
              <span className={`text-xs font-bold ${
                comparison.accuracy >= 80 ? 'text-emerald-400' : comparison.accuracy >= 50 ? 'text-amber-300' : 'text-red-400'
              }`}>
                {comparison.accuracy}%
              </span>
            )}
          </div>

          {isLoadingSurah ? (
            <div className="py-8 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
            </div>
          ) : (
            <div dir="rtl" className="min-h-[80px]">
              <p className="text-2xl leading-[2.4] font-arabic text-zinc-300">
                {expectedWords.map((word, index) => {
                  const status = comparison?.words[index]?.status
                  const styleClass =
                    status === 'correct'
                      ? 'bg-emerald-500/15 text-emerald-300 border-b-2 border-emerald-500'
                      : status === 'partial'
                        ? 'bg-amber-500/15 text-amber-300 border-b-2 border-amber-400'
                        : status === 'wrong'
                          ? 'bg-red-500/15 text-red-400 border-b-2 border-red-500'
                          : status === 'skipped'
                            ? 'bg-zinc-800/80 text-zinc-400 border-b-2 border-zinc-600'
                            : 'text-zinc-200'

                  return (
                    <span key={index} className={`inline-block mx-0.5 px-1 rounded ${styleClass}`}>
                      {word}
                    </span>
                  )
                })}
              </p>
            </div>
          )}

          {/* Status Summary */}
          <div className="flex items-center justify-between flex-wrap gap-2 border-t border-zinc-900 pt-2.5 text-[10px] font-mono">
            {comparison ? (
              <>
                <span className="text-emerald-400">Betul: {comparison.correctCount}</span>
                <span className="text-amber-300">Separa: {comparison.partialCount}</span>
                <span className="text-red-400">Salah: {comparison.wrongCount}</span>
                <span className="text-zinc-400">Tertinggal: {comparison.skippedCount}</span>
              </>
            ) : (
              <span className="text-zinc-500 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Sedia menyemak bacaan
              </span>
            )}
          </div>
        </div>

        {/* Live Transcript */}
        <div className="bg-[#0a0a0a] border border-zinc-800 rounded-xl p-4 flex flex-col">
          <h3 className="text-[10px] font-semibold text-zinc-500 mb-3 uppercase tracking-widest">
            Transkripsi Langsung
          </h3>
          <div className="flex-1 min-h-[80px] bg-black rounded-lg p-3 border border-zinc-900" dir="rtl">
            {transcript ? (
              <p className="text-xl leading-relaxed text-zinc-200 font-arabic">{transcript}</p>
            ) : (
              <div className="h-full flex items-center justify-center text-zinc-600 font-mono text-xs" dir="ltr">
                {isListening ? 'Menunggu suara anda...' : 'Tekan "Mula Semak" untuk bermula.'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

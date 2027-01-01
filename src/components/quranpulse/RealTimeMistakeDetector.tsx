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

  // Fetch real Surah text from API only when not bundled locally
  useEffect(() => {
    if (propTargetText || localAyahs.length > 0 || fetchedAyahsBySurah[selectedSurahId]?.length) return
    const controller = new AbortController()
    const targetId = selectedSurahId

    // eslint-disable-next-line react-hooks/set-state-in-effect -- mark loading before fetch (TUGAS-20g)
    setLoadingSurahId(targetId)

    fetch(apiUrl(`/api/quran/surah?number=${targetId}`), { signal: controller.signal })
      .then(res => res.json())
      .then(json => {
        if (controller.signal.aborted) return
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
        if (!controller.signal.aborted && (err as { name?: string })?.name !== 'AbortError') {
          setLoadErrorBySurah(prev => ({ ...prev, [targetId]: 'Tidak dapat menghubungi /api/quran/surah.' }))
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingSurahId(prev => (prev === targetId ? null : prev))
        }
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
    <div
      className="flex flex-col w-full p-4 rounded-2xl border font-sans space-y-4 glass-v7"
      style={{
        background: 'var(--qp-card-bg, #0a0a0a)',
        borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
        color: 'var(--qp-text, #f4f4f5)',
      }}
    >
      {/* Header */}
      <div
        className="flex justify-between items-center gap-2 flex-wrap pb-3"
        style={{ borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}
      >
        <div>
          <h2 className="text-base font-bold flex items-center gap-2" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            <Mic className="w-4 h-4" style={{ color: 'var(--qp-accent, #d4af37)' }} />
            Semakan Padanan Teks Bacaan
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Semakan Padanan Teks Bacaan (Bukan Penilaian Tajwid Akustik) · Web Speech API (ar-SA)
          </p>
        </div>
        <button
          type="button"
          onClick={handleToggle}
          disabled={!activeTargetText || isLoadingSurah}
          className="flex min-h-[42px] items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium qp-press border disabled:opacity-40 cursor-pointer"
          style={
            isListening
              ? {
                  background: 'rgba(244, 63, 94, 0.15)',
                  color: '#f43f5e',
                  borderColor: 'rgba(244, 63, 94, 0.4)',
                }
              : {
                  background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 15%, transparent))',
                  color: 'var(--qp-accent, #d4af37)',
                  borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 35%, transparent))',
                }
          }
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
      <div
        className="rounded-xl border px-3 py-2.5 text-xs leading-relaxed"
        style={{
          borderColor: 'var(--qp-warn-border, rgba(245,158,11,0.3))',
          background: 'var(--qp-warn-bg, rgba(245,158,11,0.1))',
          color: 'var(--qp-warn-text, #fde68a)',
        }}
      >
        <strong style={{ color: 'var(--qp-gold, #d4af37)' }}>Nota Ketelusan:</strong> Semakan Padanan Teks Bacaan (Bukan Penilaian Tajwid Akustik) ini hanya membandingkan teks transkripsi perkataan. Untuk pengesahan makhraj, sifat huruf, mad, dan hukum tajwid yang tepat, sila bertalaqqi bersama guru bertauliah.
      </div>

      {/* Surah/Ayah Selector (when no propTargetText passed) */}
      {!propTargetText && (
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={selectedSurahId}
            onChange={e => {
              const nextId = parseInt(e.target.value, 10)
              stopListening()
              setSelectedSurahId(nextId)
              setSelectedAyahNum(1)
              setComparison(null)
              setTranscript('')
              if (!propTargetText && getSurahVerses(nextId).length === 0 && !fetchedAyahsBySurah[nextId]?.length) {
                setLoadingSurahId(nextId)
              } else {
                setLoadingSurahId(null)
              }
            }}
            className="min-h-[44px] flex-1 min-w-[150px] rounded-lg border px-2.5 py-1.5 text-xs outline-none"
            style={{
              borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
              background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
              color: 'var(--qp-text, #f4f4f5)',
            }}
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
            className="min-h-[44px] w-20 rounded-lg border px-2 py-1.5 text-xs text-center outline-none"
            style={{
              borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
              background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
              color: 'var(--qp-text, #f4f4f5)',
            }}
            aria-label="Nombor ayat"
          />
        </div>
      )}

      {loadError && (
        <div className="flex items-center gap-2 text-xs text-rose-500 dark:text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {speechError && (
        <div
          className="flex items-center gap-2 text-xs border rounded-lg px-3 py-2"
          style={{
            color: 'var(--qp-warn-text, #fde68a)',
            background: 'var(--qp-warn-bg, rgba(245,158,11,0.1))',
            borderColor: 'var(--qp-warn-border, rgba(245,158,11,0.3))',
          }}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{speechError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Expected Text */}
        <div
          className="border rounded-xl p-4 flex flex-col gap-3"
          style={{
            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
          }}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
              Teks Rujukan {!propTargetText ? `(${selectedSurahMeta?.nameMs || selectedSurahId} : ${selectedAyahNum})` : ''}
            </h3>
            {comparison && (
              <span
                className="text-xs font-bold"
                style={{
                  color:
                    comparison.accuracy >= 80
                      ? 'var(--qp-emerald-text, #34d399)'
                      : comparison.accuracy >= 50
                        ? 'var(--qp-gold, #d4af37)'
                        : '#f43f5e',
                }}
              >
                {comparison.accuracy}%
              </span>
            )}
          </div>

          {isLoadingSurah ? (
            <div className="py-8 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin" style={{ color: 'var(--qp-accent, #d4af37)' }} />
            </div>
          ) : (
            <div dir="rtl" className="min-h-[80px]">
              <p className="text-2xl leading-[2.4] font-arabic" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                {expectedWords.map((word, index) => {
                  const status = comparison?.words[index]?.status
                  const styleClass =
                    status === 'correct'
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-b-2 border-emerald-500'
                      : status === 'partial'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-b-2 border-amber-400'
                        : status === 'wrong'
                          ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-b-2 border-rose-500'
                          : status === 'skipped'
                            ? 'opacity-55 border-b-2 border-current'
                            : ''

                  return (
                    <span key={index} className={`inline px-0.5 rounded ${styleClass}`}>
                      {word}{' '}
                    </span>
                  )
                })}
              </p>
            </div>
          )}

          {/* Status Summary */}
          <div
            className="flex items-center justify-between flex-wrap gap-2 pt-2.5 text-[10px] font-mono"
            style={{ borderTop: '1px solid var(--qp-border, rgba(255,255,255,0.08))' }}
          >
            {comparison ? (
              <>
                <span style={{ color: 'var(--qp-emerald-text, #34d399)' }}>Betul: {comparison.correctCount}</span>
                <span style={{ color: 'var(--qp-gold, #d4af37)' }}>Separa: {comparison.partialCount}</span>
                <span className="text-rose-500">Salah: {comparison.wrongCount}</span>
                <span style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Tertinggal: {comparison.skippedCount}</span>
              </>
            ) : (
              <span className="flex items-center gap-1" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
                <CheckCircle2 className="w-3 h-3" /> Sedia menyemak bacaan
              </span>
            )}
          </div>
        </div>

        {/* Live Transcript */}
        <div
          className="border rounded-xl p-4 flex flex-col"
          style={{
            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
          }}
        >
          <h3 className="text-[10px] font-semibold mb-3 uppercase tracking-widest" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
            Transkripsi Langsung
          </h3>
          <div
            className="flex-1 min-h-[80px] rounded-lg p-3 border"
            style={{
              background: 'var(--qp-bg-medium, #0a0a0a)',
              borderColor: 'var(--qp-border, rgba(255,255,255,0.08))',
            }}
            dir="rtl"
          >
            {transcript ? (
              <p className="text-xl leading-relaxed font-arabic" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                {transcript}
              </p>
            ) : (
              <div
                className="h-full flex items-center justify-center font-mono text-xs"
                style={{ color: 'var(--qp-text-muted, #71717a)' }}
                dir="ltr"
              >
                {isListening ? 'Menunggu suara anda...' : 'Tekan "Mula Semak" untuk bermula.'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

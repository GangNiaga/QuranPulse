'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, BookOpen, Loader2, Mic, MicOff, Search, Sparkles, Volume2 } from 'lucide-react'
import { OFFLINE_QURAN_CORPUS_PATH, type OfflineQuranCorpusFile } from '@/lib/quran/offline-store'
import {
  buildMatcherCorpusFromCompact,
  matchArabicSnippetToVerses,
  type MatcherVerseRecord,
  type VerseMatchResult,
} from '@/lib/ai-edge/quran-text-matcher'

interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((e: { results: ArrayLike<{ [i: number]: { transcript: string } }> }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike

function getSpeechCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export interface ShazamQuranCardProps {
  onOpenVerse: (surahId: number, ayahNumber: number) => void
  /** Optional native LiteRT-LM Audio Scribe hook for offline acoustic transcription. */
  onNativeAudioTranscribe?: () => Promise<string | null>
}

const SAMPLE_CHIPS = ['إياك نعبد', 'قل هو الله أحد', 'الله لا إله إلا هو'] as const
const HONEST_DISCLAIMER =
  'Semakan Padanan Teks Bacaan sahaja — bukan penilaian tajwid atau makhraj akustik. Rujuk guru talaqqi bertauliah.'

let cachedCorpus: MatcherVerseRecord[] | null = null
let pendingLoad: Promise<MatcherVerseRecord[]> | null = null

async function loadMatcherCorpusOnce(): Promise<MatcherVerseRecord[]> {
  if (cachedCorpus) return cachedCorpus
  if (pendingLoad) return pendingLoad
  pendingLoad = (async () => {
    const res = await fetch(OFFLINE_QURAN_CORPUS_PATH, { cache: 'force-cache' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const built = buildMatcherCorpusFromCompact((await res.json()) as OfflineQuranCorpusFile)
    cachedCorpus = built
    return built
  })()
  try {
    return await pendingLoad
  } finally {
    pendingLoad = null
  }
}

export default function ShazamQuranCard({
  onOpenVerse,
  onNativeAudioTranscribe,
}: ShazamQuranCardProps) {
  const [query, setQuery] = useState('')
  const [matches, setMatches] = useState<VerseMatchResult[]>([])
  const [isLoadingCorpus, setIsLoadingCorpus] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [hasSearched, setHasSearched] = useState(false)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)

  useEffect(() => () => recognitionRef.current?.stop(), [])

  const runMatch = useCallback(async (inputText: string) => {
    const trimmed = inputText.trim()
    setErrorMessage(null)
    if (!trimmed) {
      setMatches([])
      setHasSearched(false)
      setStatusMessage(null)
      return
    }
    try {
      setIsLoadingCorpus(true)
      const corpus = await loadMatcherCorpusOnce()
      const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now()
      const found = matchArabicSnippetToVerses(trimmed, corpus, 6)
      const elapsed = Math.max(
        1,
        Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startMs)
      )
      setMatches(found)
      setHasSearched(true)
      setStatusMessage(
        found.length > 0
          ? `${found.length} padanan ditemui secara tempatan (${elapsed} ms).`
          : 'Tiada padanan kukuh ditemui. Cuba tambah beberapa perkataan Arab.'
      )
    } catch {
      setMatches([])
      setHasSearched(true)
      setErrorMessage('Gagal memuatkan korpus Al-Quran luar talian.')
    } finally {
      setIsLoadingCorpus(false)
    }
  }, [])

  const handleVoiceToggle = useCallback(async () => {
    setErrorMessage(null)
    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
      return
    }
    if (onNativeAudioTranscribe) {
      try {
        setIsListening(true)
        setStatusMessage('Mendengar melalui LiteRT-LM Audio Scribe...')
        const text = await onNativeAudioTranscribe()
        if (text && text.trim()) {
          setQuery(text)
          await runMatch(text)
        } else {
          setStatusMessage('Tiada teks bacaan dikesan. Sila cuba lagi.')
        }
      } catch {
        setErrorMessage('Transkripsi natif gagal dijalankan. Gunakan input teks Arab.')
      } finally {
        setIsListening(false)
      }
      return
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setErrorMessage(
        'Input suara pelayar memerlukan sambungan. Di luar talian, tampal teks Arab atau gunakan cip contoh.'
      )
      return
    }
    const Ctor = getSpeechCtor()
    if (!Ctor) {
      setErrorMessage(
        'Web Speech API (ar-SA) tidak disokong pada pelayar ini. Sila taip atau tampal teks Arab.'
      )
      return
    }
    try {
      const recognition = new Ctor()
      recognition.lang = 'ar-SA'
      recognition.interimResults = false
      recognition.maxAlternatives = 1
      recognition.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript?.trim() ?? ''
        if (transcript) {
          setQuery(transcript)
          void runMatch(transcript)
        }
      }
      recognition.onerror = () => {
        setIsListening(false)
        setErrorMessage('Input suara tergendala. Sila cuba semula atau taip teks Arab.')
      }
      recognition.onend = () => setIsListening(false)
      recognitionRef.current = recognition
      setIsListening(true)
      setStatusMessage('Mendengar bacaan Arab (ar-SA)...')
      recognition.start()
    } catch {
      setIsListening(false)
      setErrorMessage('Tidak dapat memulakan mikrofon. Semak kebenaran mikrofon pelayar.')
    }
  }, [isListening, onNativeAudioTranscribe, runMatch])

  const cardSurface = {
    backgroundColor: 'var(--qp-bg)',
    borderColor: 'var(--qp-border)',
    color: 'var(--qp-text)',
  }

  return (
    <section
      aria-label="Audio Scribe Luar Talian"
      className="rounded-2xl border p-4 pb-4 space-y-3"
      style={{
        backgroundColor: 'var(--qp-surface)',
        borderColor: 'var(--qp-border)',
        color: 'var(--qp-text)',
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
          style={{ ...cardSurface, color: 'var(--qp-accent)' }}
        >
          <Volume2 className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold leading-tight" style={{ color: 'var(--qp-text)' }}>
            Audio Scribe Luar Talian
          </h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--qp-text-muted)' }}>
            Padanan teks bacaan Arab (atau maksud BM) terus pada peranti.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          dir="auto"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void runMatch(query)
          }}
          placeholder="Tampal teks Arab atau maksud BM..."
          aria-label="Potongan teks bacaan Arab atau maksud Melayu"
          className="min-h-[44px] flex-1 min-w-0 rounded-xl border px-3 text-sm outline-none"
          style={cardSurface}
        />
        <button
          type="button"
          onClick={() => void handleVoiceToggle()}
          aria-label={isListening ? 'Henti mendengar' : 'Mula input suara Arab'}
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border active:opacity-80"
          style={{
            backgroundColor: isListening ? 'var(--qp-accent)' : 'var(--qp-bg)',
            borderColor: 'var(--qp-border)',
            color: isListening ? '#000000' : 'var(--qp-accent)',
          }}
        >
          {isListening ? (
            <MicOff className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Mic className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          onClick={() => void runMatch(query)}
          disabled={isLoadingCorpus}
          aria-label="Cari padanan ayat"
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border px-3 text-xs font-semibold disabled:opacity-60"
          style={{
            backgroundColor: 'var(--qp-accent)',
            borderColor: 'var(--qp-accent)',
            color: '#000000',
          }}
        >
          {isLoadingCorpus ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {SAMPLE_CHIPS.map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => {
              setQuery(sample)
              void runMatch(sample)
            }}
            dir="rtl"
            className="min-h-[44px] rounded-xl border px-3 py-1.5 text-sm active:opacity-80"
            style={cardSurface}
          >
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
              <span>{sample}</span>
            </span>
          </button>
        ))}
      </div>

      {errorMessage && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border p-3 text-xs" style={cardSurface}>
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {statusMessage && !errorMessage && (
        <p className="text-xs" style={{ color: 'var(--qp-text-muted)' }}>
          {statusMessage}
        </p>
      )}

      {hasSearched && matches.length > 0 && (
        <ul className="space-y-2" aria-label="Hasil padanan ayat">
          {matches.map((match) => (
            <li key={`${match.surahId}:${match.ayahNumber}`}>
              <button
                type="button"
                onClick={() => onOpenVerse(match.surahId, match.ayahNumber)}
                className="w-full min-h-[44px] rounded-xl border p-3 text-left active:opacity-80 space-y-1.5"
                style={cardSurface}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--qp-accent)' }}>
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    Surah {match.surahId}:{match.ayahNumber}
                  </span>
                  <span style={{ color: 'var(--qp-text-muted)' }}>
                    {Math.round(match.score * 100)}% • {match.matchedBy === 'arabic' ? 'Teks Arab' : 'Maksud BM'}
                  </span>
                </div>
                <p dir="rtl" className="text-base leading-loose text-right" style={{ color: 'var(--qp-text)' }}>
                  {match.arabic}
                </p>
                <p className="text-xs line-clamp-2" style={{ color: 'var(--qp-text-muted)' }}>
                  {match.ms}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div
        className="flex items-start gap-2 rounded-xl border p-3 text-[11px] leading-relaxed"
        style={{ ...cardSurface, color: 'var(--qp-text-muted)' }}
      >
        <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
        <p>{HONEST_DISCLAIMER}</p>
      </div>
    </section>
  )
}

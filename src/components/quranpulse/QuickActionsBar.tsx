'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  Compass,
  CornerDownLeft,
  Mic,
  Palette,
  Search,
  Sparkles,
  Type,
  X,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { applyTheme } from '@/components/quranpulse/ThemeSwitcherModal'
import {
  executeQuickAction,
  parseQuickAction,
  type ParsedQuickAction,
} from '@/lib/ai-edge/quick-actions'

interface QuickActionsBarProps {
  isOpen: boolean
  onClose: () => void
}

const SUGGESTION_CHIPS = [
  'Buka surah Al-Kahfi ayat 10',
  'Surah Yasin',
  'Kiblat',
  'Tasbih',
  'Kira qadha puasa 4 hari',
  'Pasang mod Raudhah',
  'Mod gelap OLED',
  'Mod warga emas',
]

type SpeechRecognitionCtor = new () => {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

function renderActionIcon(action: ParsedQuickAction | null) {
  switch (action?.kind) {
    case 'open-surah':
      return <BookOpen className="h-5 w-5" />
    case 'set-theme':
      return <Palette className="h-5 w-5" />
    case 'navigate-ibadah':
      return <Compass className="h-5 w-5" />
    case 'accessibility':
      return <Type className="h-5 w-5" />
    case 'open-ustaz':
      return <Sparkles className="h-5 w-5" />
    case 'navigate-tab':
    default:
      return <Search className="h-5 w-5" />
  }
}

export function QuickActionsBar({ isOpen, onClose }: QuickActionsBarProps) {
  const [query, setQuery] = useState('')
  const [listening, setListening] = useState(false)
  const [speechSupported, setSpeechSupported] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const setActiveTab = useQuranPulseStore((s) => s.setActiveTab)
  const navigateToIbadah = useQuranPulseStore((s) => s.navigateToIbadah)
  const setLastRead = useQuranPulseStore((s) => s.setLastRead)
  const openUstazWithPrompt = useQuranPulseStore((s) => s.openUstazWithPrompt)
  const setElderlyMode = useQuranPulseStore((s) => s.setElderlyMode)
  const toggleElderlyMode = useQuranPulseStore((s) => s.toggleElderlyMode)
  const setFocusMode = useQuranPulseStore((s) => s.setFocusMode)
  const toggleFocusMode = useQuranPulseStore((s) => s.toggleFocusMode)
  const setArabicFontSize = useQuranPulseStore((s) => s.setArabicFontSize)
  const arabicFontSize = useQuranPulseStore((s) => s.arabicFontSize)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const timer = window.setTimeout(() => {
      const w = window as unknown as {
        SpeechRecognition?: SpeechRecognitionCtor
        webkitSpeechRecognition?: SpeechRecognitionCtor
      }
      setSpeechSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition))
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!isOpen) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60)
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen, onClose])

  const parsed = useMemo(() => parseQuickAction(query), [query])

  if (!isOpen) return null

  const runAction = (action: ParsedQuickAction | null) => {
    if (!action) return
    executeQuickAction(action, {
      setActiveTab,
      navigateToIbadah,
      setLastRead,
      applyTheme,
      openUstazWithPrompt,
      setElderlyMode,
      toggleElderlyMode,
      setFocusMode,
      toggleFocusMode,
      setArabicFontSize,
      arabicFontSize,
    })
    setQuery('')
    onClose()
  }

  const handleMic = () => {
    if (!speechSupported || listening || typeof window === 'undefined') return
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor
      webkitSpeechRecognition?: SpeechRecognitionCtor
    }
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!Ctor) return
    try {
      const recognition = new Ctor()
      recognition.lang = 'ms-MY'
      recognition.interimResults = false
      recognition.maxAlternatives = 1
      setListening(true)
      recognition.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript ?? ''
        if (transcript) setQuery(transcript)
      }
      recognition.onerror = () => setListening(false)
      recognition.onend = () => setListening(false)
      recognition.start()
    } catch {
      setListening(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-start sm:pt-20 px-3 pb-3 sm:px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Aksi Pantas Bahasa Tabii"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup Aksi Pantas"
        className="fixed inset-0 bg-[var(--qp-overlay,rgba(0,0,0,0.55))] backdrop-blur-sm"
      />

      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-surface)] text-[var(--qp-text)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--qp-border)] px-4 py-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--qp-accent)]" />
            <h2 className="text-sm font-semibold tracking-tight text-[var(--qp-text)]">
              Aksi Pantas
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[var(--qp-text-muted)] transition-colors hover:bg-[var(--qp-surface-elevated)] hover:text-[var(--qp-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Input Row */}
        <div className="flex items-center gap-2 border-b border-[var(--qp-border)] px-4 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-[var(--qp-text-muted)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && parsed) {
                e.preventDefault()
                runAction(parsed)
              }
            }}
            placeholder="Contoh: buka surah al-kahfi ayat 10, kiblat, mod gelap..."
            className="h-11 min-w-0 flex-1 bg-transparent text-sm text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] focus:outline-none"
          />
          {speechSupported && (
            <button
              type="button"
              onClick={handleMic}
              aria-label="Input suara"
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--qp-border)] transition-colors ${
                listening
                  ? 'bg-[var(--qp-accent)] text-[var(--qp-surface)]'
                  : 'bg-[var(--qp-surface-elevated)] text-[var(--qp-text-muted)] hover:text-[var(--qp-text)]'
              }`}
            >
              <Mic className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Live Intent Preview */}
        <div className="p-4 space-y-3">
          {parsed ? (
            <div className="rounded-xl border border-[var(--qp-accent)]/40 bg-[var(--qp-surface-elevated)] p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--qp-accent)]/15 text-[var(--qp-accent)]">
                    {renderActionIcon(parsed)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--qp-text)]">
                      {parsed.label}
                    </p>
                    <p className="text-xs text-[var(--qp-text-muted)]">
                      Tekan Enter atau Jalankan untuk terus buka
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => runAction(parsed)}
                  className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[var(--qp-accent)] px-4 text-xs font-semibold text-[var(--qp-surface)] transition-opacity hover:opacity-90"
                >
                  <span>Jalankan</span>
                  <CornerDownLeft className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : query.trim().length > 0 ? (
            <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-surface-elevated)] p-3 text-xs text-[var(--qp-text-muted)]">
              Arahan tidak dikenali. Cuba nama surah, nombor seperti <span className="font-mono">2:255</span>, modul ibadah, atau tema.
            </div>
          ) : null}

          {/* Suggestion Chips */}
          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[var(--qp-text-muted)]">
              Cadangan Pantas
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTION_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setQuery(chip)}
                  className="min-h-[44px] rounded-xl border border-[var(--qp-border)] bg-[var(--qp-surface-elevated)] px-3 text-xs font-medium text-[var(--qp-text)] transition-colors hover:border-[var(--qp-accent)]"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-[var(--qp-border)] bg-[var(--qp-surface-elevated)] px-4 py-2.5 text-[11px] text-[var(--qp-text-muted)]">
          Mod Luar Talian · Pemetaan Tempatan (sedia FunctionGemma 270M)
        </div>
      </div>
    </div>
  )
}

'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import {
  Mic,
  MicOff,
  Copy,
  Check,
  BookMarked,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ArrowRight,
  RotateCcw,
} from 'lucide-react'
import {
  polishMalayDictation,
  loadPersonalDictionary,
  savePersonalDictionary,
  type PolishStyle,
} from '@/lib/ai-edge/eloquent-polish'

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean
  readonly 0: { readonly transcript: string }
}

interface SpeechRecognitionEventLike {
  readonly resultIndex: number
  readonly results: {
    readonly length: number
    [index: number]: SpeechRecognitionResultLike
  }
}

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null
}

const STYLE_OPTIONS: Array<{ id: PolishStyle; label: string; desc: string }> = [
  { id: 'ringkas', label: 'Ringkas', desc: 'Satu perenggan kemas' },
  { id: 'formal', label: 'Formal', desc: 'Bahasa sopan & doa' },
  { id: 'poin', label: 'Poin', desc: 'Senarai tersusun' },
]

export interface EloquentDictatePanelProps {
  onUseText?: (polished: string) => void
  initialText?: string
  placeholder?: string
}

export function EloquentDictatePanel({
  onUseText,
  initialText = '',
  placeholder = 'Sebut atau taip contoh: "err umm allahyarham hj dol bin bin ali, hajah aminah binti musa"',
}: EloquentDictatePanelProps) {
  const [rawText, setRawText] = useState(initialText)
  const [style, setStyle] = useState<PolishStyle>('ringkas')
  const [isListening, setIsListening] = useState(false)
  const [speechSupported, setSpeechSupported] = useState(false)
  const [copied, setCopied] = useState(false)
  const [dictOpen, setDictOpen] = useState(false)
  const [personalDict, setPersonalDict] = useState<Record<string, string>>({})
  const [newKey, setNewKey] = useState('')
  const [newVal, setNewVal] = useState('')
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSpeechSupported(getSpeechRecognitionCtor() !== null)
      setPersonalDict(loadPersonalDictionary())
    }, 0)
    return () => {
      window.clearTimeout(t)
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch {
          // ignore
        }
      }
    }
  }, [])

  const polished = useMemo(
    () => polishMalayDictation(rawText, style, personalDict),
    [rawText, style, personalDict],
  )

  const handleToggleMic = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop()
      } catch {
        // ignore
      }
      setIsListening(false)
      return
    }

    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor) return

    try {
      const rec = new Ctor()
      rec.lang = 'ms-MY'
      rec.continuous = true
      rec.interimResults = true
      rec.onresult = (event) => {
        let finalChunk = ''
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const item = event.results[i]
          if (item?.isFinal && item[0]?.transcript) {
            finalChunk += `${item[0].transcript} `
          }
        }
        if (finalChunk) {
          setRawText((prev) => `${prev ? `${prev.trim()} ` : ''}${finalChunk.trim()}`)
        }
      }
      rec.onerror = () => {
        setIsListening(false)
      }
      rec.onend = () => {
        setIsListening(false)
      }
      recognitionRef.current = rec
      rec.start()
      setIsListening(true)
    } catch {
      setIsListening(false)
    }
  }

  const handleCopy = async () => {
    if (!polished) return
    try {
      await navigator.clipboard.writeText(polished)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore clipboard errors
    }
  }

  const handleAddDictEntry = () => {
    const k = newKey.trim()
    const v = newVal.trim()
    if (!k || !v) return
    const next = { ...personalDict, [k]: v }
    setPersonalDict(next)
    savePersonalDictionary(next)
    setNewKey('')
    setNewVal('')
  }

  const handleDeleteDictEntry = (key: string) => {
    const next = { ...personalDict }
    delete next[key]
    setPersonalDict(next)
    savePersonalDictionary(next)
  }

  const dictEntries = Object.entries(personalDict)

  return (
    <div className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-surface-card)] p-3.5 space-y-3">
      {/* Header & Dictate Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--qp-gold)] shrink-0" />
          <span className="text-xs font-semibold text-[var(--qp-text)]">
            Dikte &amp; Kemas Nota / Nama Arwah
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {speechSupported && (
            <button
              type="button"
              onClick={handleToggleMic}
              className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all cursor-pointer ${
                isListening
                  ? 'border-[var(--qp-danger-border,var(--qp-warn-border))] bg-[var(--qp-warn-bg)] text-[var(--qp-warn-text)]'
                  : 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
              }`}
              aria-pressed={isListening}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              <span>{isListening ? 'Henti' : 'Dikte BM'}</span>
            </button>
          )}
          {rawText && (
            <button
              type="button"
              onClick={() => setRawText('')}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)] cursor-pointer"
              aria-label="Kosongkan teks"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {!speechSupported && (
        <p className="text-[11px] text-[var(--qp-text-secondary)]">
          Dikte suara pelayar tidak tersedia di peranti ini — anda masih boleh menaip atau menampal teks terus di bawah.
        </p>
      )}

      {/* Raw Input */}
      <textarea
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
        rows={3}
        placeholder={placeholder}
        className="w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 py-2.5 text-sm text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] focus:border-[var(--qp-accent-border)] focus:outline-none"
      />

      {/* Style Chips */}
      <div className="grid grid-cols-3 gap-1.5">
        {STYLE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setStyle(opt.id)}
            className={`min-h-[44px] rounded-xl border px-2 py-1.5 text-center transition-all cursor-pointer ${
              style === opt.id
                ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                : 'border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
            }`}
          >
            <div className="text-xs font-semibold">{opt.label}</div>
            <div className="text-[10px] opacity-80 truncate">{opt.desc}</div>
          </button>
        ))}
      </div>

      {/* Before / After Comparison */}
      {rawText.trim() && (
        <div className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3 sm:grid-cols-2">
          <div className="space-y-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--qp-text-secondary)]">
              Asal
            </div>
            <p className="text-xs text-[var(--qp-text-secondary)] whitespace-pre-wrap break-words">
              {rawText.trim()}
            </p>
          </div>
          <div className="space-y-1 border-t border-[var(--qp-border)] pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-3">
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--qp-gold)]">
              <ArrowRight className="h-3 w-3" />
              <span>Hasil Kemas</span>
            </div>
            <p className="text-xs font-medium text-[var(--qp-text)] whitespace-pre-wrap break-words">
              {polished}
            </p>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleCopy}
          disabled={!polished}
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--qp-emerald-border)] bg-[var(--qp-emerald-soft)] px-3.5 text-xs font-semibold text-[var(--qp-emerald-text)] disabled:opacity-40 cursor-pointer"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          <span>{copied ? 'Disalin' : 'Salin'}</span>
        </button>

        {onUseText && (
          <button
            type="button"
            onClick={() => polished && onUseText(polished)}
            disabled={!polished}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-3.5 text-xs font-semibold text-[var(--qp-gold)] disabled:opacity-40 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            <span>Guna Teks</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setDictOpen((prev) => !prev)}
          className="min-h-[44px] ml-auto inline-flex items-center gap-1.5 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-3 text-xs font-medium text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)] cursor-pointer"
        >
          <BookMarked className="h-4 w-4" />
          <span>Kamus Peribadi ({dictEntries.length})</span>
          {dictOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Collapsible Personal Dictionary Editor */}
      {dictOpen && (
        <div className="space-y-2 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3">
          <p className="text-[11px] text-[var(--qp-text-secondary)]">
            Tambah ejaan nama keluarga atau panggilan khas (disimpan tempatan sahaja).
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input
              type="text"
              value={newKey}
              onChange={(e) => setNewKey(e.target.value)}
              placeholder='Contoh: hj dol'
              className="min-h-[44px] rounded-xl border border-[var(--qp-border)] bg-[var(--qp-surface-card)] px-3 text-xs text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] focus:border-[var(--qp-accent-border)] focus:outline-none"
            />
            <input
              type="text"
              value={newVal}
              onChange={(e) => setNewVal(e.target.value)}
              placeholder='Ganti: Haji Abdul'
              className="min-h-[44px] rounded-xl border border-[var(--qp-border)] bg-[var(--qp-surface-card)] px-3 text-xs text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] focus:border-[var(--qp-accent-border)] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddDictEntry}
              disabled={!newKey.trim() || !newVal.trim()}
              className="min-h-[44px] inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-3 text-xs font-semibold text-[var(--qp-gold)] disabled:opacity-40 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah</span>
            </button>
          </div>
          {dictEntries.length > 0 && (
            <div className="space-y-1.5 pt-1">
              {dictEntries.map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--qp-border)] bg-[var(--qp-surface-card)] px-2.5 py-1.5 text-xs"
                >
                  <div className="truncate text-[var(--qp-text)]">
                    <span className="text-[var(--qp-text-secondary)]">{k}</span>
                    <ArrowRight className="mx-1.5 inline h-3 w-3 text-[var(--qp-gold)]" />
                    <span className="font-medium">{v}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteDictEntry(k)}
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[var(--qp-text-secondary)] hover:text-[var(--qp-warn-text)] cursor-pointer"
                    aria-label={`Padam ${k}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Honest Local Processing Note */}
      <p className="text-[10px] text-[var(--qp-text-secondary)]">
        Pemprosesan 100% tempatan · Privasi warga emas terjaga · Sedia Gemma 4 E2B
      </p>
    </div>
  )
}

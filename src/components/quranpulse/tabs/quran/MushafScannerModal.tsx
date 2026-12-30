'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Camera,
  Languages,
  ShieldCheck,
  X,
} from 'lucide-react'
import {
  buildArabicVocabCards,
  lookupMushafPage,
  parseMushafScanInput,
} from '@/lib/ai-edge/mushaf-scanner'

export interface MushafScannerModalProps {
  isOpen: boolean
  onClose: () => void
  onOpenMushafPage: (page: number) => void
  onOpenVerse: (surahId: number, ayahNumber: number) => void
  pagesIndex?: [number, number][]
  initialArabicText?: string
  initialTranslationMs?: string
}

type ModalTab = 'scan' | 'vocab'

export function MushafScannerModal({
  isOpen,
  onClose,
  onOpenMushafPage,
  onOpenVerse,
  pagesIndex,
  initialArabicText = '',
  initialTranslationMs = '',
}: MushafScannerModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('scan')
  const [jumpInput, setJumpInput] = useState('')
  const [feedback, setFeedback] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [arabicInput, setArabicInput] = useState(initialArabicText)
  const [translationInput, setTranslationInput] = useState(initialTranslationMs)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const vocabCards = useMemo(
    () => buildArabicVocabCards(arabicInput, translationInput, 12),
    [arabicInput, translationInput]
  )

  if (!isOpen) return null

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(URL.createObjectURL(file))
    setFeedback(
      'Imej dipratonton secara tempatan sahaja (tiada muat naik luar). Model penglihatan pada peranti Gemma 4 E2B Multimodal adalah pilihan dan belum dipasang.'
    )
  }

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = parseMushafScanInput(jumpInput)

    if (parsed.kind === 'page') {
      const lookup = lookupMushafPage(parsed.page, pagesIndex)
      if (!lookup.ok && !lookup.indexMissing) {
        setFeedback(lookup.errorMs)
        return
      }
      setFeedback(
        lookup.ok
          ? `Membuka muka surat ${lookup.page} (${lookup.surahNameMs} ${lookup.surahId}:${lookup.ayahNumber}).`
          : `Membuka muka surat ${parsed.page}.`
      )
      onOpenMushafPage(parsed.page)
      onClose()
      return
    }

    if (parsed.kind === 'verse') {
      onOpenVerse(parsed.surahId, parsed.ayahNumber)
      onClose()
      return
    }

    if (parsed.kind === 'arabic') {
      setArabicInput(parsed.arabicText)
      setActiveTab('vocab')
      setFeedback('Teks Arab dikesan dan dialihkan ke tab Kosa Kata Arab.')
      return
    }

    setFeedback(
      'Format tidak dikenali. Contoh sah: "muka 293", "293", "18:10", atau "Al-Kahfi 10".'
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Imbas Muka Mushaf dan Kosa Kata Arab"
    >
      <div className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-[var(--qp-border)] bg-[var(--qp-surface)] text-[var(--qp-text)] sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-[var(--qp-border)] px-4 py-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[var(--qp-accent)]" />
            <h2 className="text-base font-semibold">Imbas Mushaf &amp; Kosa Kata</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--qp-border)] text-[var(--qp-text-muted)] hover:text-[var(--qp-text)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 border-b border-[var(--qp-border)] p-3">
          <button
            type="button"
            onClick={() => setActiveTab('scan')}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors ${
              activeTab === 'scan'
                ? 'border-[var(--qp-accent)] bg-[var(--qp-accent)]/15 text-[var(--qp-accent)]'
                : 'border-[var(--qp-border)] text-[var(--qp-text-muted)]'
            }`}
          >
            <Camera className="h-4 w-4" />
            Imbas Mushaf
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('vocab')}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors ${
              activeTab === 'vocab'
                ? 'border-[var(--qp-accent)] bg-[var(--qp-accent)]/15 text-[var(--qp-accent)]'
                : 'border-[var(--qp-border)] text-[var(--qp-text-muted)]'
            }`}
          >
            <Languages className="h-4 w-4" />
            Kosa Kata Arab
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
          {activeTab === 'scan' ? (
            <>
              <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg)] p-3 text-xs leading-relaxed text-[var(--qp-text-muted)]">
                <div className="mb-1 flex items-center gap-1.5 font-medium text-[var(--qp-text)]">
                  <ShieldCheck className="h-4 w-4 text-[var(--qp-accent)]" />
                  Privasi Tempatan &amp; Status Model
                </div>
                Imej hanya dipratonton pada peranti anda dan tidak pernah dimuat naik keluar.
                Model Vision pada peranti <strong>Gemma 4 E2B Multimodal</strong> adalah pilihan
                (opt-in) dan belum dipasang sehingga dimuat turun ke cache.
              </div>

              <div className="space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleImageChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--qp-accent)] bg-[var(--qp-accent)]/10 px-4 text-sm font-medium text-[var(--qp-accent)]"
                >
                  <Camera className="h-4 w-4" />
                  Pilih atau Ambil Foto Muka Mushaf
                </button>
                {previewUrl && (
                  <div className="overflow-hidden rounded-xl border border-[var(--qp-border)]">
                    <img
                      src={previewUrl}
                      alt="Pratonton tempatan muka Mushaf"
                      className="max-h-56 w-full object-contain bg-black/40"
                    />
                  </div>
                )}
              </div>

              <form onSubmit={handleJumpSubmit} className="space-y-2">
                <label
                  htmlFor="mushaf-jump-input"
                  className="block text-sm font-medium"
                >
                  Lompat Pantas (Muka 1–604 atau Surah:Ayat)
                </label>
                <div className="flex gap-2">
                  <input
                    id="mushaf-jump-input"
                    type="text"
                    value={jumpInput}
                    onChange={(e) => setJumpInput(e.target.value)}
                    placeholder="cth: muka 293, 18:10, Al-Kahfi 10"
                    className="min-h-[44px] flex-1 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg)] px-3 text-sm text-[var(--qp-text)] outline-none focus:border-[var(--qp-accent)]"
                  />
                  <button
                    type="button"
                    onClick={(e) => handleJumpSubmit(e)}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-[var(--qp-accent)] px-4 text-sm font-semibold text-black"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <label
                  htmlFor="vocab-arabic-input"
                  className="block text-sm font-medium"
                >
                  Teks Arab (Rasm Uthmani — tanpa transliterasi Rumi)
                </label>
                <textarea
                  id="vocab-arabic-input"
                  dir="rtl"
                  rows={3}
                  value={arabicInput}
                  onChange={(e) => setArabicInput(e.target.value)}
                  placeholder="Tampal ayat Arab di sini untuk membina kad kosa kata..."
                  className="w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg)] p-3 text-right font-arabic text-lg leading-loose text-[var(--qp-text)] outline-none focus:border-[var(--qp-accent)]"
                />
                <input
                  type="text"
                  value={translationInput}
                  onChange={(e) => setTranslationInput(e.target.value)}
                  placeholder="Terjemahan Bahasa Melayu (pilihan untuk konteks)"
                  className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg)] px-3 text-sm text-[var(--qp-text)] outline-none focus:border-[var(--qp-accent)]"
                />
              </div>

              <div className="space-y-2">
                {vocabCards.length === 0 ? (
                  <p className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg)] p-3 text-sm text-[var(--qp-text-muted)]">
                    Masukkan teks Arab sekurang-kurangnya satu perkataan (3 huruf asas) untuk menjana kad kosa kata Arab↔BM.
                  </p>
                ) : (
                  vocabCards.map((card) => (
                    <div
                      key={card.arabicWord}
                      className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg)] p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="text-sm font-medium text-[var(--qp-text)]">
                            {card.meaningMs}
                          </div>
                          <div className="text-xs text-[var(--qp-text-muted)]">
                            {card.note}
                          </div>
                        </div>
                        <span
                          dir="rtl"
                          className="shrink-0 font-arabic text-2xl leading-none text-[var(--qp-accent)]"
                        >
                          {card.arabicWord}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {feedback && (
            <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg)] p-3 text-xs text-[var(--qp-text-muted)]">
              {feedback}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

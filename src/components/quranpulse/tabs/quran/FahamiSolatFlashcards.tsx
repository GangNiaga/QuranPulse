'use client'

import { CheckCircle2, Volume2 } from 'lucide-react'
import type { QuranVocabWord } from '@/lib/quran-vocab'

interface FahamiSolatFlashcardsProps {
  words: readonly QuranVocabWord[]
  masteredVocabIds: string[]
  showRumi: boolean
  playingId: string | null
  onSpeakArabic: (word: QuranVocabWord) => void
  onMarkMastered: (id: string) => void
}

export function FahamiSolatFlashcards({
  words,
  masteredVocabIds,
  showRumi,
  playingId,
  onSpeakArabic,
  onMarkMastered,
}: FahamiSolatFlashcardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {words.map((word) => {
        const mastered = masteredVocabIds.includes(word.id)
        return (
          <div
            key={word.id}
            className="rounded-2xl border p-3.5 flex flex-col justify-between transition-colors"
            style={{
              borderColor: mastered
                ? 'var(--qp-emerald-border, rgba(16,185,129,0.35))'
                : 'var(--qp-border, rgba(255,255,255,0.1))',
              background: mastered
                ? 'var(--qp-emerald-soft, rgba(16,185,129,0.08))'
                : 'var(--qp-card-bg, #0a0a0a)',
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div
                  className="text-[11px] font-medium tabular-nums"
                  style={{ color: 'var(--qp-text-muted, #71717a)' }}
                >
                  {word.frequency}x · {word.exampleRef}
                </div>
                <div
                  className="text-sm font-bold mt-1"
                  style={{ color: 'var(--qp-text, #f4f4f5)' }}
                >
                  {word.meaningMs}
                </div>
                {showRumi && word.transliteration && (
                  <div
                    className="text-xs font-medium mt-0.5 italic"
                    style={{ color: 'var(--qp-gold, #d4af37)' }}
                  >
                    {word.transliteration}
                  </div>
                )}
              </div>
              <div className="text-right shrink-0">
                <div
                  className="font-arabic text-2xl leading-snug"
                  style={{ color: 'var(--qp-text, #f4f4f5)' }}
                  lang="ar"
                  dir="rtl"
                >
                  {word.arabic}
                </div>
              </div>
            </div>

            <div
              className="flex items-center justify-between gap-2 mt-3 pt-2.5"
              style={{ borderTop: '1px solid var(--qp-border, rgba(255,255,255,0.08))' }}
            >
              <button
                type="button"
                onClick={() => onSpeakArabic(word)}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold px-3 rounded-xl border qp-press cursor-pointer"
                style={{
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.05))',
                  color: 'var(--qp-text, #f4f4f5)',
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                }}
              >
                <Volume2 className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold, #d4af37)' }} aria-hidden="true" />
                <span>{playingId === word.id ? 'Bermain...' : 'Sebut'}</span>
              </button>
              <button
                type="button"
                aria-pressed={mastered}
                onClick={() => onMarkMastered(word.id)}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-bold px-3 rounded-xl border qp-press cursor-pointer"
                style={{
                  background: mastered
                    ? 'var(--qp-emerald-soft, rgba(16,185,129,0.15))'
                    : 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 12%, transparent))',
                  color: mastered ? 'var(--qp-emerald-text, #34d399)' : 'var(--qp-gold, #d4af37)',
                  borderColor: mastered
                    ? 'var(--qp-emerald-border, rgba(16,185,129,0.35))'
                    : 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 38%, transparent))',
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{mastered ? 'Dikuasai' : 'Tanda Faham'}</span>
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

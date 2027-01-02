'use client'

import { motion } from 'framer-motion'
import { Award, RotateCcw, Sparkles, Volume2 } from 'lucide-react'
import type { QuranVocabWord } from '@/lib/quran-vocab'

interface FahamiSolatQuizProps {
  currentWord: QuranVocabWord
  quizIndex: number
  totalFiltered: number
  sessionScore: number
  showRumi: boolean
  quizOptions: string[]
  selectedAnswer: string | null
  onSpeakArabic: (word: QuranVocabWord) => void
  onSelectAnswer: (option: string) => void
  onNext: () => void
}

export function FahamiSolatQuiz({
  currentWord,
  quizIndex,
  totalFiltered,
  sessionScore,
  showRumi,
  quizOptions,
  selectedAnswer,
  onSpeakArabic,
  onSelectAnswer,
  onNext,
}: FahamiSolatQuizProps) {
  return (
    <motion.div
      key={currentWord.id}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border p-4 space-y-3"
      style={{
        background: 'var(--qp-card-bg, #0a0a0a)',
        borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 35%, transparent))',
      }}
    >
      <div
        className="flex items-center justify-between text-xs"
        style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
      >
        <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums">
          <Sparkles className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} aria-hidden="true" />
          Soalan {(quizIndex % totalFiltered) + 1}/{totalFiltered}
        </span>
        <span
          className="inline-flex items-center gap-1.5 font-bold tabular-nums"
          style={{ color: 'var(--qp-emerald-text, #34d399)' }}
        >
          <Award className="h-4 w-4" aria-hidden="true" /> Skor: {sessionScore}
        </span>
      </div>

      <div className="text-center py-3">
        <div
          className="font-arabic text-5xl mb-2"
          style={{ color: 'var(--qp-text, #f4f4f5)' }}
          lang="ar"
          dir="rtl"
        >
          {currentWord.arabic}
        </div>
        <div className="text-xs font-medium" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
          {showRumi && currentWord.transliteration ? `${currentWord.transliteration} · ` : ''}
          {currentWord.exampleRef} ({currentWord.frequency}x)
        </div>
        <button
          type="button"
          onClick={() => onSpeakArabic(currentWord)}
          className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 px-4 rounded-xl border text-xs font-semibold qp-press cursor-pointer"
          style={{
            background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 12%, transparent))',
            color: 'var(--qp-gold, #d4af37)',
            borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 38%, transparent))',
          }}
        >
          <Volume2 className="h-4 w-4" aria-hidden="true" />
          <span>Dengar Sebutan</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2">
        {quizOptions.map((option) => {
          const isCorrect = option === currentWord.meaningMs
          const isChosen = selectedAnswer === option
          let bg = 'var(--qp-surface-subtle, rgba(255,255,255,0.05))'
          let border = 'var(--qp-border, rgba(255,255,255,0.1))'
          let color = 'var(--qp-text, #f4f4f5)'
          if (selectedAnswer) {
            if (isCorrect) {
              bg = 'var(--qp-emerald-soft, rgba(16,185,129,0.16))'
              border = 'var(--qp-emerald-border, rgba(16,185,129,0.4))'
              color = 'var(--qp-emerald-text, #34d399)'
            } else if (isChosen) {
              bg = 'rgba(244,63,94,0.14)'
              border = 'rgba(244,63,94,0.4)'
              color = '#fb7185'
            }
          }
          return (
            <button
              key={option}
              type="button"
              onClick={() => onSelectAnswer(option)}
              disabled={Boolean(selectedAnswer)}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl border text-left text-xs font-semibold transition-colors qp-press cursor-pointer disabled:cursor-default"
              style={{ background: bg, borderColor: border, color }}
            >
              {option}
            </button>
          )
        })}
      </div>

      {selectedAnswer && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-2 pt-3"
          style={{ borderTop: '1px solid var(--qp-border, rgba(255,255,255,0.08))' }}
        >
          <span
            className="text-xs font-semibold"
            style={{
              color:
                selectedAnswer === currentWord.meaningMs
                  ? 'var(--qp-emerald-text, #34d399)'
                  : 'var(--qp-gold, #d4af37)',
            }}
          >
            {selectedAnswer === currentWord.meaningMs
              ? 'Betul! Ditanda dikuasai'
              : `Jawapan tepat: ${currentWord.meaningMs}`}
          </span>
          <button
            type="button"
            onClick={onNext}
            className="inline-flex min-h-[40px] items-center gap-1.5 px-4 rounded-xl text-xs font-bold qp-press cursor-pointer"
            style={{ background: 'var(--qp-gold-bright, #d4af37)', color: '#09090b' }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Seterusnya</span>
          </button>
        </div>
      )}
    </motion.div>
  )
}

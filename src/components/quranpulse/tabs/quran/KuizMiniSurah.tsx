'use client'

import { useMemo, useState } from 'react'
import { Award, CheckCircle2, XCircle, RotateCcw, BookOpen, ChevronRight } from 'lucide-react'
import { SURAH_LIST } from '@/lib/quran/data'
import {
  getSurahMiniQuiz,
  getDailyRevisionSurahId,
  type SurahQuizQuestion,
} from '@/lib/quran/surah-quiz'
import { getMytDateKey } from '@/lib/quran/khatam-plan'
import { useQuranReaderStore } from '@/stores/quran-reader-store'

export interface KuizMiniSurahProps {
  /** Surah ID (1–114). Optional in `daily-revision` mode (auto-picks daily surah in MYT). */
  surahId?: number
  /** `'surah'` for end-of-surah comprehension check; `'daily-revision'` for Tab Belajar revision block. */
  mode?: 'surah' | 'daily-revision'
  /** Called once the user completes all questions in the mini quiz. */
  onComplete?: (result: { surahId: number; score: number; total: number }) => void
  /** Optional shortcut to jump to the surah inside Quran reader. */
  onOpenSurah?: (surahId: number) => void
  /** Compact visual variant for embedded blocks. */
  compact?: boolean
}

export function KuizMiniSurah({
  surahId,
  mode = 'surah',
  onComplete,
  onOpenSurah,
  compact = false,
}: KuizMiniSurahProps) {
  const recordQuizAttempt = useQuranReaderStore((s) => s.recordQuizAttempt)
  const quizHistory = useQuranReaderStore((s) => s.quizHistory)

  const todayKey = useMemo(() => getMytDateKey(), [])
  const resolvedSurahId = useMemo(() => {
    if (typeof surahId === 'number' && surahId >= 1 && surahId <= 114) {
      return Math.floor(surahId)
    }
    return getDailyRevisionSurahId(todayKey)
  }, [surahId, todayKey])

  const surahMeta = useMemo(
    () => SURAH_LIST.find((s) => s.id === resolvedSurahId) ?? SURAH_LIST[0],
    [resolvedSurahId]
  )

  const questions: SurahQuizQuestion[] = useMemo(
    () => getSurahMiniQuiz(resolvedSurahId),
    [resolvedSurahId]
  )

  const [currentIdx, setCurrentIdx] = useState(0)
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)

  const todayDone = useMemo(
    () => quizHistory.some((h) => h.surahId === resolvedSurahId && h.dateKey === todayKey),
    [quizHistory, resolvedSurahId, todayKey]
  )

  const currentQuestion = questions[currentIdx]

  const handleSelectOption = (optionIdx: number) => {
    if (selectedOption !== null || !currentQuestion) return
    setSelectedOption(optionIdx)
    if (optionIdx === currentQuestion.correctIndex) {
      setScore((prev) => prev + 1)
    }
  }

  const handleNext = () => {
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((prev) => prev + 1)
      setSelectedOption(null)
    } else {
      const finalScore = score
      setFinished(true)
      recordQuizAttempt(resolvedSurahId, finalScore, questions.length, todayKey)
      onComplete?.({ surahId: resolvedSurahId, score: finalScore, total: questions.length })
    }
  }

  const handleReset = () => {
    setCurrentIdx(0)
    setSelectedOption(null)
    setScore(0)
    setFinished(false)
  }

  return (
    <section
      aria-label={`Kuiz Mini Surah ${surahMeta.nameMs}`}
      className={`rounded-2xl ${compact ? 'p-3.5' : 'p-4'} space-y-3`}
      style={{
        background: 'var(--qp-card-bg, #0a0a0a)',
        border: '1px solid color-mix(in srgb, var(--qp-gold) 35%, transparent)',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{
              background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)',
              border: '1px solid color-mix(in srgb, var(--qp-gold) 35%, transparent)',
              color: 'var(--qp-gold, #d4af37)',
            }}
          >
            <Award className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--qp-gold, #d4af37)' }}>
              {mode === 'daily-revision' ? 'Ulangan Harian Surah' : 'Kuiz Mini Surah'}
            </div>
            <h3 className="truncate text-sm font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              {surahMeta.nameMs} ({surahMeta.id})
            </h3>
          </div>
        </div>
        {todayDone && !finished && (
          <span
            className="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium"
            style={{
              background: 'rgba(27, 107, 90, 0.14)',
              border: '1px solid rgba(27, 107, 90, 0.35)',
              color: 'var(--qp-accent, #10b981)',
            }}
          >
            Selesai Hari Ini
          </span>
        )}
      </div>

      {finished ? (
        <div
          className="space-y-3 rounded-xl p-4 text-center"
          style={{
            background: 'var(--qp-bg-medium, #0e0e11)',
            border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
          }}
        >
          <CheckCircle2 className="mx-auto h-10 w-10" style={{ color: 'var(--qp-accent, #10b981)' }} />
          <div className="text-base font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            Skor Anda: {score} / {questions.length}
          </div>
          <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            {score === questions.length
              ? 'Masya Allah! Kefahaman yang sangat mantap terhadap inti pati surah ini.'
              : 'Tahniah kerana melengkapkan ulangan kefahaman. Teruskan tadabbur ayat Al-Quran.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleReset}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold cursor-pointer"
              style={{
                background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)',
                border: '1px solid color-mix(in srgb, var(--qp-gold) 42%, transparent)',
                color: 'var(--qp-gold, #d4af37)',
              }}
            >
              <RotateCcw className="h-4 w-4" />
              Ulang Kuiz
            </button>
            {onOpenSurah && (
              <button
                type="button"
                onClick={() => onOpenSurah(resolvedSurahId)}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-medium cursor-pointer"
                style={{
                  background: 'var(--qp-bg-light, #141417)',
                  border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
                  color: 'var(--qp-text, #f4f4f5)',
                }}
              >
                <BookOpen className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                Baca Surah
              </button>
            )}
          </div>
        </div>
      ) : currentQuestion ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            <span>
              Soalan {currentIdx + 1} daripada {questions.length}
            </span>
            <span className="font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>Skor: {score}</span>
          </div>

          <p className="text-sm font-medium leading-relaxed" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            {currentQuestion.questionMs}
          </p>

          <div className="space-y-2">
            {currentQuestion.options.map((opt, idx) => {
              const isChosen = selectedOption === idx
              const isCorrect = idx === currentQuestion.correctIndex
              let optionStyle: React.CSSProperties = {
                background: 'var(--qp-bg-medium, #0e0e11)',
                border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
                color: 'var(--qp-text, #f4f4f5)',
              }
              if (selectedOption !== null) {
                if (isCorrect) {
                  optionStyle = {
                    background: 'rgba(27, 107, 90, 0.16)',
                    border: '1px solid rgba(27, 107, 90, 0.5)',
                    color: 'var(--qp-accent, #10b981)',
                  }
                } else if (isChosen) {
                  optionStyle = {
                    background: 'rgba(239, 68, 68, 0.14)',
                    border: '1px solid rgba(239, 68, 68, 0.5)',
                    color: '#ef4444',
                  }
                } else {
                  optionStyle = {
                    background: 'var(--qp-bg-medium, #0e0e11)',
                    border: '1px solid var(--qp-border, rgba(255,255,255,0.06))',
                    color: 'var(--qp-text-muted, #71717a)',
                  }
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={selectedOption !== null}
                  onClick={() => handleSelectOption(idx)}
                  className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer disabled:cursor-default"
                  style={optionStyle}
                >
                  <span className="leading-snug">{opt}</span>
                  {selectedOption !== null && isCorrect && (
                    <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-accent, #10b981)' }} />
                  )}
                  {selectedOption !== null && isChosen && !isCorrect && (
                    <XCircle className="h-4 w-4 shrink-0 text-red-500" />
                  )}
                </button>
              )
            })}
          </div>

          {selectedOption !== null && (
            <div className="space-y-2.5">
              <div
                className="rounded-xl p-3 text-xs leading-relaxed"
                style={{
                  background: 'var(--qp-bg-medium, #0e0e11)',
                  border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
                  color: 'var(--qp-text-secondary, #a1a1aa)',
                }}
              >
                {currentQuestion.explanationMs}
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold cursor-pointer"
                style={{
                  background: 'color-mix(in srgb, var(--qp-gold) 20%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--qp-gold) 45%, transparent)',
                  color: 'var(--qp-gold, #d4af37)',
                }}
              >
                <span>{currentIdx + 1 < questions.length ? 'Soalan Seterusnya' : 'Lihat Keputusan'}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      ) : null}
    </section>
  )
}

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
      className={`rounded-2xl border border-[#d4af37]/30 bg-[#0a0a0a] ${compact ? 'p-3.5' : 'p-4'} space-y-3`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/15 text-[#d4af37]">
            <Award className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold uppercase tracking-wide text-[#d4af37]">
              {mode === 'daily-revision' ? 'Ulangan Harian Surah' : 'Kuiz Mini Surah'}
            </div>
            <h3 className="truncate text-sm font-bold text-zinc-100">
              {surahMeta.nameMs} ({surahMeta.id})
            </h3>
          </div>
        </div>
        {todayDone && !finished && (
          <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
            Selesai Hari Ini
          </span>
        )}
      </div>

      {finished ? (
        <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
          <div className="text-base font-bold text-zinc-100">
            Skor Anda: {score} / {questions.length}
          </div>
          <p className="text-xs text-zinc-400">
            {score === questions.length
              ? 'Masya Allah! Kefahaman yang sangat mantap terhadap inti pati surah ini.'
              : 'Tahniah kerana melengkapkan ulangan kefahaman. Teruskan tadabbur ayat Al-Quran.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleReset}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/15 px-4 text-xs font-semibold text-[#d4af37] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Ulang Kuiz
            </button>
            {onOpenSurah && (
              <button
                type="button"
                onClick={() => onOpenSurah(resolvedSurahId)}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-4 text-xs font-medium text-zinc-200 cursor-pointer"
              >
                <BookOpen className="h-4 w-4 text-[#d4af37]" />
                Baca Surah
              </button>
            )}
          </div>
        </div>
      ) : currentQuestion ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>
              Soalan {currentIdx + 1} daripada {questions.length}
            </span>
            <span className="font-semibold text-[#d4af37]">Skor: {score}</span>
          </div>

          <p className="text-sm font-medium leading-relaxed text-zinc-100">
            {currentQuestion.questionMs}
          </p>

          <div className="space-y-2">
            {currentQuestion.options.map((opt, idx) => {
              const isChosen = selectedOption === idx
              const isCorrect = idx === currentQuestion.correctIndex
              let stateCls =
                'border-zinc-800 bg-zinc-950 text-zinc-200 hover:border-[#d4af37]/40'
              if (selectedOption !== null) {
                if (isCorrect) {
                  stateCls = 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                } else if (isChosen) {
                  stateCls = 'border-red-500/50 bg-red-500/15 text-red-200'
                } else {
                  stateCls = 'border-zinc-800/60 bg-zinc-950/60 text-zinc-500'
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={selectedOption !== null}
                  onClick={() => handleSelectOption(idx)}
                  className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer disabled:cursor-default ${stateCls}`}
                >
                  <span className="leading-snug">{opt}</span>
                  {selectedOption !== null && isCorrect && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  )}
                  {selectedOption !== null && isChosen && !isCorrect && (
                    <XCircle className="h-4 w-4 shrink-0 text-red-400" />
                  )}
                </button>
              )
            })}
          </div>

          {selectedOption !== null && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs leading-relaxed text-zinc-300">
                {currentQuestion.explanationMs}
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/45 bg-[#d4af37]/20 px-4 text-xs font-semibold text-[#d4af37] cursor-pointer"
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

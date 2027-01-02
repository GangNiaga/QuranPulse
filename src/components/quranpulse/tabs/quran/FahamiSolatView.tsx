'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Brain, Eye, EyeOff } from 'lucide-react'
import {
  QURAN_VOCAB_LIST,
  buildVocabQuizOptions,
  type QuranVocabWord,
} from '@/lib/quran-vocab'
import { apiUrl } from '@/lib/api-client'
import { FahamiSolatFlashcards } from './FahamiSolatFlashcards'
import { FahamiSolatQuiz } from './FahamiSolatQuiz'

type VocabCategory = 'all' | QuranVocabWord['category']

const STORAGE_KEY = 'qp-fahami-solat-mastered'

const CATEGORY_TABS: { key: VocabCategory; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'al-fatihah', label: 'Al-Fatihah' },
  { key: 'surah-lazim', label: 'Surah Lazim' },
  { key: 'kekerapan-tinggi', label: 'Kekerapan Tinggi' },
]

function loadMasteredIds(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

interface FahamiSolatViewProps {
  onBack?: () => void
}

/**
 * Fahami Solat & Kalimah Al-Quran (Arabic-first).
 * Pematuhan Malaysia (MKI Ke-24 / Akta 326):
 * - Teks Arab Rasm Uthmani sentiasa paparan utama.
 * - Transliterasi Rumi dimatikan secara lalai (`showRumi = false`) dan hanya
 *   boleh diaktifkan secara pilihan berpasangan dengan teks Arab.
 */
export function FahamiSolatView({ onBack }: FahamiSolatViewProps) {
  const [masteredVocabIds, setMasteredVocabIds] = useState<string[]>([])
  const [hydrated, setHydrated] = useState(false)
  const [category, setCategory] = useState<VocabCategory>('al-fatihah')
  const [mode, setMode] = useState<'learn' | 'quiz'>('learn')
  const [showRumi, setShowRumi] = useState(false)
  const [quizIndex, setQuizIndex] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null)
  const [sessionScore, setSessionScore] = useState(0)
  const [playingId, setPlayingId] = useState<string | null>(null)

  useEffect(() => {
    const t = window.setTimeout(() => {
      setMasteredVocabIds(loadMasteredIds())
      setHydrated(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(masteredVocabIds))
    } catch {
      // Ignore storage errors
    }
  }, [masteredVocabIds, hydrated])

  const markVocabMastered = (id: string) => {
    setMasteredVocabIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }

  const filteredWords = useMemo(() => {
    if (category === 'all') return QURAN_VOCAB_LIST
    return QURAN_VOCAB_LIST.filter((w) => w.category === category)
  }, [category])

  const currentWord = filteredWords[quizIndex % filteredWords.length] || QURAN_VOCAB_LIST[0]
  const quizOptions = useMemo(() => buildVocabQuizOptions(currentWord), [currentWord])

  const masteredCount = masteredVocabIds.length
  const totalWords = QURAN_VOCAB_LIST.length
  const masteryPct = totalWords > 0 ? Math.round((masteredCount / totalWords) * 100) : 0

  const speakArabic = async (word: QuranVocabWord) => {
    setPlayingId(word.id)
    try {
      const res = await fetch(apiUrl('/api/tts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: word.arabic }),
      })
      if (res.ok) {
        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        const audio = new Audio(url)
        const cleanup = () => {
          URL.revokeObjectURL(url)
          setPlayingId(null)
        }
        audio.onended = cleanup
        audio.onerror = cleanup
        await audio.play()
        return
      }
    } catch {
      // Silent fallback when TTS is unconfigured/offline
    }
    setPlayingId(null)
  }

  const handleSelectQuiz = (option: string) => {
    if (selectedAnswer) return
    setSelectedAnswer(option)
    if (option === currentWord.meaningMs) {
      setSessionScore((s) => s + 1)
      markVocabMastered(currentWord.id)
    }
  }

  const handleNextQuiz = () => {
    setSelectedAnswer(null)
    setQuizIndex((idx) => (idx + 1) % filteredWords.length)
  }

  return (
    <div className="space-y-3.5 pb-6" data-testid="fahami-solat-view">
      {/* Header / Banner */}
      <section
        aria-label="Ringkasan Fahami Solat"
        className="rounded-2xl border p-4 space-y-3"
        style={{
          background: 'var(--qp-card-bg, #0a0a0a)',
          borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 35%, transparent))',
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Kembali ke senarai surah"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border qp-press cursor-pointer"
                style={{
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.05))',
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                  color: 'var(--qp-text, #f4f4f5)',
                }}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Brain className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} aria-hidden="true" />
                <h2 className="text-sm font-bold truncate" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                  Fahami Solat &amp; Kalimah Al-Quran
                </h2>
              </div>
              <p className="text-[11px] leading-relaxed mt-0.5" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                Kuasai kalimah kekerapan tinggi dalam solat. Teks Arab diutamakan.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={showRumi}
            onClick={() => setShowRumi((v) => !v)}
            className="shrink-0 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-semibold qp-press cursor-pointer"
            style={{
              background: showRumi
                ? 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 15%, transparent))'
                : 'var(--qp-surface-subtle, rgba(255,255,255,0.05))',
              borderColor: showRumi
                ? 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 45%, transparent))'
                : 'var(--qp-border, rgba(255,255,255,0.1))',
              color: showRumi ? 'var(--qp-gold, #d4af37)' : 'var(--qp-text-secondary, #a1a1aa)',
            }}
            title="Togol bantuan sebutan Rumi pilihan (lalai: dimatikan)"
          >
            {showRumi ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>Rumi</span>
          </button>
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span className="tabular-nums" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              Penguasaan: <strong style={{ color: 'var(--qp-text, #f4f4f5)' }}>{masteredCount}/{totalWords}</strong> kalimah
            </span>
            <span className="font-bold tabular-nums" style={{ color: 'var(--qp-gold, #d4af37)' }}>
              {masteryPct}%
            </span>
          </div>
          <div
            className="h-2 rounded-full overflow-hidden"
            style={{ background: 'var(--qp-surface-subtle, rgba(255,255,255,0.08))' }}
            role="progressbar"
            aria-valuenow={masteryPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Kemajuan penguasaan kalimah solat"
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${Math.max(masteredCount > 0 ? 3 : 0, masteryPct)}%`, background: 'var(--qp-gold, #d4af37)' }}
            />
          </div>
        </div>
      </section>

      {/* Mode Switch */}
      <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Mod pembelajaran Fahami Solat">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'learn'}
          onClick={() => setMode('learn')}
          className="min-h-[44px] px-3 rounded-xl border text-xs font-bold transition-colors qp-press cursor-pointer"
          style={{
            background: mode === 'learn' ? 'var(--qp-gold-bright, #d4af37)' : 'var(--qp-card-bg, #0a0a0a)',
            color: mode === 'learn' ? '#09090b' : 'var(--qp-text-secondary, #a1a1aa)',
            borderColor: mode === 'learn' ? 'var(--qp-gold-bright, #d4af37)' : 'var(--qp-border, rgba(255,255,255,0.1))',
          }}
        >
          Kad Imbasan ({filteredWords.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'quiz'}
          onClick={() => {
            setMode('quiz')
            setSelectedAnswer(null)
          }}
          className="min-h-[44px] px-3 rounded-xl border text-xs font-bold transition-colors qp-press cursor-pointer"
          style={{
            background: mode === 'quiz' ? 'var(--qp-gold-bright, #d4af37)' : 'var(--qp-card-bg, #0a0a0a)',
            color: mode === 'quiz' ? '#09090b' : 'var(--qp-text-secondary, #a1a1aa)',
            borderColor: mode === 'quiz' ? 'var(--qp-gold-bright, #d4af37)' : 'var(--qp-border, rgba(255,255,255,0.1))',
          }}
        >
          Kuiz Ulang Kaji
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Tapis kategori kalimah">
        {CATEGORY_TABS.map((tab) => {
          const active = category === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setCategory(tab.key)
                setQuizIndex(0)
                setSelectedAnswer(null)
              }}
              className="shrink-0 min-h-[40px] px-3 rounded-xl border text-xs font-semibold transition-colors qp-press cursor-pointer"
              style={{
                background: active
                  ? 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 15%, transparent))'
                  : 'var(--qp-card-bg, #0a0a0a)',
                color: active ? 'var(--qp-gold, #d4af37)' : 'var(--qp-text-secondary, #a1a1aa)',
                borderColor: active
                  ? 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 45%, transparent))'
                  : 'var(--qp-border, rgba(255,255,255,0.1))',
              }}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {mode === 'learn' && (
        <FahamiSolatFlashcards
          words={filteredWords}
          masteredVocabIds={masteredVocabIds}
          showRumi={showRumi}
          playingId={playingId}
          onSpeakArabic={(word) => void speakArabic(word)}
          onMarkMastered={markVocabMastered}
        />
      )}

      {mode === 'quiz' && (
        <FahamiSolatQuiz
          currentWord={currentWord}
          quizIndex={quizIndex}
          totalFiltered={filteredWords.length}
          sessionScore={sessionScore}
          showRumi={showRumi}
          quizOptions={quizOptions}
          selectedAnswer={selectedAnswer}
          onSpeakArabic={(word) => void speakArabic(word)}
          onSelectAnswer={handleSelectQuiz}
          onNext={handleNextQuiz}
        />
      )}
    </div>
  )
}

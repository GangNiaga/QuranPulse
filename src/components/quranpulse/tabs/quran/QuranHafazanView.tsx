'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { motion } from 'framer-motion'
import {
  ChevronLeft, CheckCircle2, Eye, EyeOff, Brain, BarChart2,
  MapPin, RefreshCw, Target,
} from 'lucide-react'
import { SURAH_LIST, type SurahInfo } from '@/lib/quran-data'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useQuranReaderStore } from '@/stores/quran-reader-store'
import { SrsReviewPanel } from './SrsReviewPanel'
import { HafazanGoalsCard } from './HafazanGoalsCard'
import { HAFAZAN_LEVEL_COLORS, type HafazanPhase, type VerseData } from './types'

const HafazanAnalytics = dynamic(
  () => import('../../HafazanAnalytics').then((m) => m.HafazanAnalytics),
  { ssr: false }
)
const JourneyPlanner = dynamic(
  () => import('../../JourneyPlanner').then((m) => m.JourneyPlanner),
  { ssr: false }
)

interface QuranHafazanViewProps {
  view: 'list' | 'reader'
  setView: (v: 'list' | 'reader') => void
  selectedSurah: number
  setSelectedSurah: (id: number) => void
  surahInfo: SurahInfo | undefined
  verses: VerseData[]
  hafazanPhase: HafazanPhase
  setHafazanPhase: (p: HafazanPhase) => void
}

const CARD_STYLE = { background: 'var(--qp-card-bg, #0a0a0a)', border: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }
const GOLD_CHIP = { background: 'rgba(212, 175, 55, 0.16)', border: '1px solid rgba(212, 175, 55, 0.4)', color: 'var(--qp-gold, #d4af37)' }
const TEXT_SEC = { color: 'var(--qp-text-secondary, #a1a1aa)' }
const TEXT_GOLD = { color: 'var(--qp-gold, #d4af37)' }

export function QuranHafazanView({
  view, setView, selectedSurah, setSelectedSurah, surahInfo, verses, hafazanPhase, setHafazanPhase,
}: QuranHafazanViewProps) {
  const hafazanProgress = useQuranPulseStore((s) => s.hafazanProgress)
  const addXp = useQuranPulseStore((s) => s.addXp)
  const hafazanGoals = useQuranReaderStore((s) => s.hafazanGoals)
  const activeHafazanGoalId = useQuranReaderStore((s) => s.activeHafazanGoalId)
  const updateHafazanGoalProgress = useQuranReaderStore((s) => s.updateHafazanGoalProgress)

  const [subTab, setSubTab] = useState<'overview' | 'analytics' | 'planner'>('overview')
  const [revealLevel, setRevealLevel] = useState(0)
  const [hiddenSet, setHiddenSet] = useState<Set<number>>(() => new Set())
  const [revealedWords, setRevealedWords] = useState<Set<number>>(() => new Set())
  const [nowMs] = useState(() => Date.now())

  const startPractice = (surahId: number, verseNumber = 1) => {
    setSelectedSurah(surahId)
    setHafazanPhase('practice')
    setRevealLevel(Math.max(0, verseNumber - 1))
    setRevealedWords(new Set())
    setView('reader')
  }

  if (view === 'reader' && hafazanPhase === 'practice') {
    const currentVerse = verses[revealLevel]
    const activeGoal = hafazanGoals.find((g) => g.id === activeHafazanGoalId)

    return (
      <div className="pb-10">
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            className="flex min-h-[44px] items-center gap-1 text-sm cursor-pointer"
            style={{ color: 'var(--qp-gold, #d4af37)' }}
            onClick={() => {
              if (activeGoal && currentVerse) {
                updateHafazanGoalProgress(activeGoal.id, selectedSurah, currentVerse.verseNumber, false)
              }
              setHafazanPhase('select')
              setView('list')
            }}
          >
            <ChevronLeft className="h-5 w-5" /> Hafazan
          </button>
          <div className="text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
            Ayat {revealLevel + 1}/{verses.length}
          </div>
          <div className="w-12" />
        </div>

        <div className="rounded-xl p-5 text-center mb-3" style={CARD_STYLE}>
          <div className="text-xs mb-2" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            {surahInfo?.nameMs} : {currentVerse?.verseNumber}
          </div>
          {currentVerse && (
            <>
              <div className="text-2xl font-arabic leading-[2.5]" dir="rtl">
                {currentVerse.arabic.split(/\s+/).filter(Boolean).map((word, wIdx) => {
                  const isHidden = hiddenSet.has(revealLevel) && !revealedWords.has(wIdx)
                  return (
                    <button
                      key={wIdx}
                      type="button"
                      className="inline-block mx-1 cursor-pointer transition-all duration-300"
                      style={{
                        color: isHidden ? 'transparent' : 'var(--qp-text, #f4f4f5)',
                        textShadow: isHidden ? '0 0 15px var(--qp-text-muted, rgba(161,161,170,0.45))' : 'none',
                        borderBottom: isHidden ? '1px dashed rgba(212,175,55,0.45)' : 'none',
                        filter: isHidden ? 'blur(4px)' : 'none',
                      }}
                      onClick={() => {
                        if (isHidden) setRevealedWords((prev) => new Set(prev).add(wIdx))
                      }}
                    >
                      {word}
                    </button>
                  )
                })}
              </div>
              {hiddenSet.has(revealLevel) && (
                <p className="text-xs mt-4 flex items-center justify-center gap-1.5" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                  <EyeOff className="h-3.5 w-3.5" /> Ketik perkataan kabur untuk dedahkan
                </p>
              )}
            </>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            className="min-h-[44px] flex-1 py-2.5 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
            style={
              hiddenSet.has(revealLevel)
                ? GOLD_CHIP
                : { ...CARD_STYLE, color: 'var(--qp-text, #f4f4f5)' }
            }
            onClick={() => {
              setHiddenSet((prev) => {
                const next = new Set(prev)
                if (next.has(revealLevel)) next.delete(revealLevel)
                else {
                  next.add(revealLevel)
                  setRevealedWords(new Set())
                }
                return next
              })
            }}
          >
            {hiddenSet.has(revealLevel) ? (
              <><Eye className="h-4 w-4" /> Dedahkan</>
            ) : (
              <><EyeOff className="h-4 w-4" /> Mod Kabur</>
            )}
          </button>
          <button
            type="button"
            className="min-h-[44px] flex-1 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
            style={GOLD_CHIP}
            onClick={() => {
              if (activeGoal && currentVerse) {
                updateHafazanGoalProgress(activeGoal.id, selectedSurah, currentVerse.verseNumber, true)
              }
              if (revealLevel < verses.length - 1) {
                setRevealLevel(revealLevel + 1)
                setRevealedWords(new Set())
              } else {
                setHafazanPhase('complete')
                addXp(50)
              }
            }}
          >
            Seterusnya
          </button>
        </div>

        <div className="mt-4">
          <div className="text-xs font-medium mb-2" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Kemajuan Ayat
          </div>
          <div className="flex flex-wrap gap-1.5">
            {verses.map((v, i) => {
              const hProgress = hafazanProgress.find(
                (p) => p.surahId === selectedSurah && p.verseNumber === v.verseNumber
              )
              const level = hProgress?.level || 'new'
              const isCurrent = i === revealLevel
              return (
                <button
                  key={v.verseNumber}
                  type="button"
                  className="h-10 w-10 rounded-lg flex items-center justify-center text-xs font-bold transition-all cursor-pointer"
                  style={{
                    background: isCurrent ? 'rgba(212,175,55,0.2)' : `${HAFAZAN_LEVEL_COLORS[level]}20`,
                    border: `1px solid ${isCurrent ? '#d4af37' : `${HAFAZAN_LEVEL_COLORS[level]}40`}`,
                    color: isCurrent ? 'var(--qp-gold, #d4af37)' : HAFAZAN_LEVEL_COLORS[level],
                  }}
                  onClick={() => { setRevealLevel(i); setRevealedWords(new Set()) }}
                >
                  {v.verseNumber}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  if (hafazanPhase === 'complete') {
    return (
      <motion.div className="text-center py-8 pb-10" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
        <CheckCircle2 className="h-12 w-12 mx-auto mb-3" style={{ color: 'var(--qp-accent, #10b981)' }} />
        <h3 className="text-lg font-bold" style={{ color: 'var(--qp-gold, #d4af37)' }}>Masya Allah!</h3>
        <p className="text-sm mt-2" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
          Anda telah selesai sesi hafazan {surahInfo?.nameMs}
        </p>
        <p className="text-xs mt-1" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>+50 XP</p>
        <button
          type="button"
          className="mt-4 min-h-[44px] px-6 py-2 rounded-xl text-sm font-medium cursor-pointer"
          style={GOLD_CHIP}
          onClick={() => { setHafazanPhase('select'); setView('list') }}
        >
          Kembali
        </button>
      </motion.div>
    )
  }

  const hafazanSurahs = SURAH_LIST.filter((s) => s.versesCount <= 30).slice(0, 20)
  const weakVerses = hafazanProgress.filter(
    (p) => p.level === 'learning' || p.incorrectCount > p.correctCount
  )
  const dailyReview = hafazanProgress.filter(
    (p) => p.level !== 'mastered' && p.nextReview <= nowMs
  )
  const totalProgress = hafazanProgress.length
  const masteredCount = hafazanProgress.filter((p) => p.level === 'mastered').length
  const learningCount = hafazanProgress.filter((p) => p.level === 'learning').length
  const reviewCount = hafazanProgress.filter((p) => p.level === 'review').length

  return (
    <div className="space-y-4 pb-10">
      <div className="flex gap-1.5 p-1 rounded-xl" style={CARD_STYLE}>
        {([
          { id: 'overview', label: 'SRS & Hafazan', icon: <Brain className="h-3.5 w-3.5" /> },
          { id: 'analytics', label: 'Analitik', icon: <BarChart2 className="h-3.5 w-3.5" /> },
          { id: 'planner', label: 'Perancang', icon: <MapPin className="h-3.5 w-3.5" /> },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className="min-h-[44px] flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer"
            style={
              subTab === tab.id
                ? GOLD_CHIP
                : { border: '1px solid transparent', color: 'var(--qp-text-secondary, #a1a1aa)' }
            }
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'analytics' && <HafazanAnalytics />}
      {subTab === 'planner' && <JourneyPlanner />}

      {subTab === 'overview' && (
        <div className="space-y-4">
          <HafazanGoalsCard onResumeGoal={startPractice} />

          <div className="grid grid-cols-4 gap-2">
            {[
              { label: 'Baru', count: Math.max(0, totalProgress - masteredCount - learningCount - reviewCount), color: 'var(--qp-text-muted, #71717a)' },
              { label: 'Belajar', count: learningCount, color: 'var(--qp-gold, #d4af37)' },
              { label: 'Ulang', count: reviewCount, color: '#3b82f6' },
              { label: 'Kuasai', count: masteredCount, color: 'var(--qp-accent, #10b981)' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl p-2.5 text-center" style={CARD_STYLE}>
                <div className="text-lg font-bold" style={{ color: stat.color }}>{stat.count}</div>
                <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>{stat.label}</div>
              </div>
            ))}
          </div>

          <SrsReviewPanel onPracticeVerse={startPractice} />

          {dailyReview.length > 0 && (
            <div
              className="rounded-xl p-3"
              style={{ background: 'rgba(27, 107, 90, 0.08)', border: '1px solid rgba(27, 107, 90, 0.3)' }}
            >
              <div className="flex items-center gap-2 mb-2">
                <RefreshCw className="h-4 w-4" style={{ color: 'var(--qp-accent, #10b981)' }} />
                <span className="text-xs font-semibold" style={{ color: 'var(--qp-accent, #10b981)' }}>
                  Cadangan Ulang Hari Ini ({dailyReview.length})
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {dailyReview.slice(0, 8).map((v) => {
                  const surah = SURAH_LIST.find((s) => s.id === v.surahId)
                  return (
                    <button
                      key={`${v.surahId}-${v.verseNumber}`}
                      type="button"
                      className="min-h-[40px] px-2.5 py-1 rounded-lg text-xs cursor-pointer"
                      style={{ background: 'rgba(27, 107, 90, 0.14)', color: 'var(--qp-accent, #10b981)' }}
                      onClick={() => startPractice(v.surahId, v.verseNumber)}
                    >
                      {surah?.nameMs}:{v.verseNumber}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {weakVerses.length > 0 && (
            <div
              className="rounded-xl p-3"
              style={{ background: 'rgba(212, 175, 55, 0.08)', border: '1px solid rgba(212, 175, 55, 0.3)' }}
            >
              <div className="flex items-center gap-2 mb-2">
                <Target className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                  Ayat Lemah ({weakVerses.length})
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {weakVerses.slice(0, 8).map((v) => {
                  const surah = SURAH_LIST.find((s) => s.id === v.surahId)
                  return (
                    <button
                      key={`${v.surahId}-${v.verseNumber}`}
                      type="button"
                      className="min-h-[40px] px-2.5 py-1 rounded-lg text-xs cursor-pointer"
                      style={{ background: 'rgba(212, 175, 55, 0.14)', color: 'var(--qp-gold, #d4af37)' }}
                      onClick={() => startPractice(v.surahId, v.verseNumber)}
                    >
                      {surah?.nameMs}:{v.verseNumber}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-xs font-semibold mb-2" style={TEXT_GOLD}>Surah Pendek untuk Hafazan</h3>
            <div className="space-y-1.5">
              {hafazanSurahs.map((surah) => {
                const surahProgress = hafazanProgress.filter((p) => p.surahId === surah.id)
                const mastered = surahProgress.filter((p) => p.level === 'mastered').length
                const progressPct = surah.versesCount > 0 ? Math.round((mastered / surah.versesCount) * 100) : 0
                return (
                  <button
                    key={surah.id}
                    type="button"
                    className="flex min-h-[56px] w-full items-center justify-between rounded-xl p-3 text-left cursor-pointer active:scale-[0.98] transition-transform"
                    style={CARD_STYLE}
                    onClick={() => startPractice(surah.id, 1)}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 shrink-0 flex items-center justify-center rounded-lg text-xs font-bold" style={{ background: 'rgba(212, 175, 55, 0.16)', ...TEXT_GOLD }}>
                        {surah.id}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium" style={{ color: 'var(--qp-text, #f4f4f5)' }}>{surah.nameMs}</div>
                        <div className="text-xs" style={TEXT_SEC}>{surah.versesCount} ayat · {mastered}/{surah.versesCount} kuasai</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="w-12 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--qp-surface-subtle, rgba(255,255,255,0.08))' }}>
                        <div className="h-full rounded-full" style={{ width: `${progressPct}%`, background: 'linear-gradient(90deg, #b89428, var(--qp-accent, #10b981))' }} />
                      </div>
                      <span className="text-lg font-arabic" style={TEXT_SEC}>{surah.name}</span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


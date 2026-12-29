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

export function QuranHafazanView({
  view,
  setView,
  selectedSurah,
  setSelectedSurah,
  surahInfo,
  verses,
  hafazanPhase,
  setHafazanPhase,
}: QuranHafazanViewProps) {
  const store = useQuranPulseStore()
  const hafazanGoals = useQuranReaderStore((s) => s.hafazanGoals)
  const activeHafazanGoalId = useQuranReaderStore((s) => s.activeHafazanGoalId)
  const updateHafazanGoalProgress = useQuranReaderStore((s) => s.updateHafazanGoalProgress)

  const [subTab, setSubTab] = useState<'overview' | 'analytics' | 'planner'>('overview')
  const [revealLevel, setRevealLevel] = useState(0)
  const [hiddenSet, setHiddenSet] = useState<Set<number>>(() => new Set())
  const [revealedWords, setRevealedWords] = useState<Set<number>>(() => new Set())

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
      <div>
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            className="flex min-h-[44px] items-center gap-1 text-sm text-[#d4af37] cursor-pointer"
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
          <div className="text-xs font-semibold text-[#d4af37]">
            Ayat {revealLevel + 1}/{verses.length}
          </div>
          <div className="w-12" />
        </div>

        <div className="rounded-xl p-5 text-center mb-3 bg-[#0a0a0a] border border-zinc-800">
          <div className="text-xs mb-2 text-zinc-400">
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
                        color: isHidden ? 'transparent' : '#ffffff',
                        textShadow: isHidden ? '0 0 15px rgba(255,255,255,0.3)' : 'none',
                        borderBottom: isHidden ? '1px dashed rgba(212,175,55,0.4)' : 'none',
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
                <p className="text-xs mt-4 flex items-center justify-center gap-1.5 text-[#d4af37]">
                  <EyeOff className="h-3.5 w-3.5" /> Ketik perkataan kabur untuk dedahkan
                </p>
              )}
            </>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            className={`min-h-[44px] flex-1 py-2.5 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 border cursor-pointer ${
              hiddenSet.has(revealLevel)
                ? 'bg-[#d4af37]/15 text-[#d4af37] border-[#d4af37]/40'
                : 'bg-zinc-900 text-zinc-200 border-zinc-800'
            }`}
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
            className="min-h-[44px] flex-1 py-2.5 rounded-xl text-xs font-semibold bg-[#d4af37]/20 text-[#d4af37] border border-[#d4af37]/40 cursor-pointer"
            onClick={() => {
              if (activeGoal && currentVerse) {
                updateHafazanGoalProgress(activeGoal.id, selectedSurah, currentVerse.verseNumber, true)
              }
              if (revealLevel < verses.length - 1) {
                setRevealLevel(revealLevel + 1)
                setRevealedWords(new Set())
              } else {
                setHafazanPhase('complete')
                store.addXp(50)
              }
            }}
          >
            Seterusnya
          </button>
        </div>

        <div className="mt-4">
          <div className="text-xs font-medium mb-2 text-zinc-400">Kemajuan Ayat</div>
          <div className="flex flex-wrap gap-1.5">
            {verses.map((v, i) => {
              const hProgress = store.getHafazanVerse(selectedSurah, v.verseNumber)
              const level = hProgress?.level || 'new'
              const isCurrent = i === revealLevel
              return (
                <button
                  key={v.verseNumber}
                  type="button"
                  className="h-9 w-9 rounded-lg flex items-center justify-center text-xs font-bold transition-all cursor-pointer"
                  style={{
                    background: isCurrent ? 'rgba(212,175,55,0.2)' : `${HAFAZAN_LEVEL_COLORS[level]}20`,
                    border: `1px solid ${isCurrent ? '#d4af37' : `${HAFAZAN_LEVEL_COLORS[level]}40`}`,
                    color: isCurrent ? '#d4af37' : HAFAZAN_LEVEL_COLORS[level],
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
      <motion.div className="text-center py-8" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
        <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-emerald-400" />
        <h3 className="text-lg font-bold text-[#d4af37]">Masya Allah!</h3>
        <p className="text-sm mt-2 text-zinc-200">Anda telah selesai sesi hafazan {surahInfo?.nameMs}</p>
        <p className="text-xs mt-1 text-zinc-400">+50 XP</p>
        <button
          type="button"
          className="mt-4 min-h-[44px] px-6 py-2 rounded-xl text-sm font-medium bg-[#d4af37]/15 text-[#d4af37] border border-[#d4af37]/30 cursor-pointer"
          onClick={() => { setHafazanPhase('select'); setView('list') }}
        >
          Kembali
        </button>
      </motion.div>
    )
  }

  const hafazanSurahs = SURAH_LIST.filter((s) => s.versesCount <= 30).slice(0, 20)
  const weakVerses = store.getWeakVerses()
  const dailyReview = store.getDailyReviewVerses()
  const totalProgress = store.hafazanProgress.length
  const masteredCount = store.hafazanProgress.filter((p) => p.level === 'mastered').length
  const learningCount = store.hafazanProgress.filter((p) => p.level === 'learning').length
  const reviewCount = store.hafazanProgress.filter((p) => p.level === 'review').length

  return (
    <div className="space-y-4">
      <div className="flex gap-1.5 bg-[#0a0a0a] p-1 rounded-xl border border-zinc-800">
        {([
          { id: 'overview', label: 'SRS & Hafazan', icon: <Brain className="h-3.5 w-3.5" /> },
          { id: 'analytics', label: 'Analitik', icon: <BarChart2 className="h-3.5 w-3.5" /> },
          { id: 'planner', label: 'Perancang', icon: <MapPin className="h-3.5 w-3.5" /> },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`min-h-[44px] flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              subTab === tab.id
                ? 'bg-[#d4af37]/15 text-[#d4af37] border border-[#d4af37]/30'
                : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
            }`}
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
              { label: 'Baru', count: Math.max(0, totalProgress - masteredCount - learningCount - reviewCount), color: '#71717a' },
              { label: 'Belajar', count: learningCount, color: '#d4af37' },
              { label: 'Ulang', count: reviewCount, color: '#60a5fa' },
              { label: 'Kuasai', count: masteredCount, color: '#4ade80' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl p-2.5 text-center bg-[#0a0a0a] border border-zinc-800">
                <div className="text-lg font-bold" style={{ color: stat.color }}>{stat.count}</div>
                <div className="text-xs text-zinc-400">{stat.label}</div>
              </div>
            ))}
          </div>

          <SrsReviewPanel onPracticeVerse={startPractice} />

          {dailyReview.length > 0 && (
            <div className="rounded-xl p-3 bg-emerald-500/5 border border-emerald-500/20">
              <div className="flex items-center gap-2 mb-2">
                <RefreshCw className="h-4 w-4 text-emerald-400" />
                <span className="text-xs font-semibold text-emerald-400">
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
                      className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs bg-emerald-500/10 text-emerald-300 cursor-pointer"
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
            <div className="rounded-xl p-3 bg-amber-500/5 border border-amber-500/20">
              <div className="flex items-center gap-2 mb-2">
                <Target className="h-4 w-4 text-[#d4af37]" />
                <span className="text-xs font-semibold text-[#d4af37]">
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
                      className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs bg-[#d4af37]/10 text-[#d4af37] cursor-pointer"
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
            <h3 className="text-xs font-semibold mb-2 text-[#d4af37]">Surah Pendek untuk Hafazan</h3>
            <div className="space-y-1.5">
              {hafazanSurahs.map((surah) => {
                const surahProgress = store.hafazanProgress.filter((p) => p.surahId === surah.id)
                const mastered = surahProgress.filter((p) => p.level === 'mastered').length
                const progressPct = surah.versesCount > 0 ? Math.round((mastered / surah.versesCount) * 100) : 0
                return (
                  <button
                    key={surah.id}
                    type="button"
                    className="flex min-h-[56px] w-full items-center justify-between rounded-xl p-3 text-left cursor-pointer active:scale-[0.98] transition-transform bg-[#0a0a0a] border border-zinc-800 hover:border-[#d4af37]/40"
                    onClick={() => startPractice(surah.id, 1)}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 shrink-0 flex items-center justify-center rounded-lg text-xs font-bold bg-[#d4af37]/15 text-[#d4af37]">
                        {surah.id}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-white">{surah.nameMs}</div>
                        <div className="text-xs text-zinc-400">
                          {surah.versesCount} ayat · {mastered}/{surah.versesCount} kuasai
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="w-12 h-1.5 rounded-full overflow-hidden bg-zinc-900">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#b89428] to-emerald-400"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <span className="text-lg font-arabic text-zinc-300">{surah.name}</span>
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

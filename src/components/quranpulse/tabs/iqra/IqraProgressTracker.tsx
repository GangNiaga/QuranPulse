'use client'
import React from 'react'
import { motion } from 'framer-motion'
import {
  Award, Lock, TrendingUp, Target, Calendar, BarChart3,
  Clock, Shield, CheckCircle, Zap, Volume2, BookOpen, Brain, MessageCircle,
} from 'lucide-react'
import {
  BADGES, LEARNING_PATH, IQRA_BOOKS,
} from './types'

interface IqraProgressTrackerProps {
  earnedBadges: string[]
  pathProgress: number[]
  dailyChallenge: { type: string; instruction: string; items: string[] }
  dailyItem: string
  challengeXp: number
  handleHarakatChallenge: (choice: string) => void
  playAudio: (text: string, id: string) => void
  addXp: (amount: number) => void
  weeklyActivity: number[]
  dayNames: string[]
  strongest: { name: string; score: number }
  weakest: { name: string; score: number }
  xp: number
  hafazanVersesDone: number
  jakimLevel: { level: string; color: string }
  overallMastery: number
  overallProgress: number
  totalPagesCompleted: number
  tajwidMastered: Set<string>
  totalTajwidRules: number
  totalHafazanVerses: number
  bookProgress: (bookId: number) => number
  completedPages: Set<string>
  setIqraBook: (book: number) => void
  setIqraPage: (page: number) => void
  setView: (view: 'books' | 'reader' | 'letters') => void
  setSubTab: (tab: 'belajar' | 'latihan' | 'tajwid' | 'hafazan') => void
  setShowAITutor: (show: boolean) => void
  assessmentActive: boolean
  assessmentDone: boolean
  assessmentLetters: { id: number; letter: string; name: string }[]
  assessmentScore: number
  assessmentIdx: number
  assessmentOptions: string[][]
  startAssessment: () => void
  setAssessmentScore: React.Dispatch<React.SetStateAction<number>>
  setAssessmentDone: React.Dispatch<React.SetStateAction<boolean>>
  setAssessmentActive: React.Dispatch<React.SetStateAction<boolean>>
  setAssessmentIdx: React.Dispatch<React.SetStateAction<number>>
  addXpFn: (amount: number) => void
  learningMode: 'kids' | 'adult'
}

export function IqraProgressTracker({
  earnedBadges,
  pathProgress,
  dailyChallenge,
  dailyItem,
  challengeXp,
  handleHarakatChallenge,
  playAudio,
  addXp,
  weeklyActivity,
  dayNames,
  strongest,
  weakest,
  xp,
  hafazanVersesDone,
  jakimLevel,
  overallMastery,
  overallProgress,
  totalPagesCompleted,
  tajwidMastered,
  totalTajwidRules,
  totalHafazanVerses,
  bookProgress,
  completedPages,
  setIqraBook,
  setIqraPage,
  setView,
  setSubTab,
  setShowAITutor,
  assessmentActive,
  assessmentDone,
  assessmentLetters,
  assessmentScore,
  assessmentIdx,
  assessmentOptions,
  startAssessment,
  setAssessmentScore,
  setAssessmentDone,
  setAssessmentActive,
  setAssessmentIdx,
  addXpFn,
  learningMode,
}: IqraProgressTrackerProps) {
  return (
    <div>
      {/* Adult: Quick Assessment */}
      {learningMode === 'adult' && !assessmentActive && (
        <div className="rounded-xl p-3 mb-3" style={{ background: 'rgba(74,74,166,0.08)', border: '1px solid rgba(74,74,166,0.15)' }}>
          <div className="flex items-center gap-1.5 mb-1.5">
            <Target className="h-3.5 w-3.5" style={{ color: '#4a4aa6' }} />
            <span className="text-xs font-semibold" style={{ color: 'var(--qp-text, #ffffff)' }}>Penilaian Pantas</span>
          </div>
          <div className="text-xs mb-2" style={{ color: 'var(--qp-text-secondary, rgba(204,204,204,0.6))' }}>Uji tahap anda untuk melangkau kandungan yang sudah dikuasai</div>
          {assessmentDone && assessmentLetters.length > 0 && (
            <div className="rounded-lg p-2.5 mb-2" style={{ background: 'color-mix(in srgb, var(--qp-gold) 6%, transparent)', border: '1px solid color-mix(in srgb, var(--qp-gold) 12%, transparent)' }}>
              <div className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>
                Anda mengenali {assessmentScore}/5 huruf. Tahap: {assessmentScore >= 4 ? 'Lanjutan' : assessmentScore >= 2 ? 'Pertengahan' : 'Pemula'}
              </div>
              <div className="text-xs mt-1" style={{ color: 'var(--qp-text-secondary, rgba(204,204,204,0.5))' }}>
                Cadangan: Mula dari {assessmentScore >= 4 ? 'Iqra 3 (Tanwin & Mad)' : assessmentScore >= 2 ? 'Iqra 2 (Harakat)' : 'Iqra 1 (Hijaiyah)'}
              </div>
            </div>
          )}
          <button
            type="button"
            className="flex min-h-[40px] items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
            style={{ background: 'var(--qp-accent-soft)', color: 'var(--qp-accent)', border: '1px solid var(--qp-accent-border)' }}
            onClick={startAssessment}
          >
            <Zap className="h-3 w-3" /> Mula Penilaian
          </button>
        </div>
      )}

      {/* Adult: Assessment In-Progress */}
      {learningMode === 'adult' && assessmentActive && assessmentLetters.length > 0 && (
        <div className="rounded-xl p-4 mb-3" style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>Penilaian Pantas</span>
            <span className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>{assessmentIdx + 1}/5</span>
          </div>
          {assessmentIdx < 5 ? (
            <>
              <div className="text-center mb-3">
                <div className="text-xs mb-1" style={{ color: 'var(--qp-text-secondary)' }}>Huruf apakah ini?</div>
                <div className="text-6xl font-arabic" style={{ color: 'var(--qp-accent)' }}>{assessmentLetters[assessmentIdx].letter}</div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(assessmentOptions[assessmentIdx] || []).map((opt, i) => (
                  <motion.button
                    key={i}
                    type="button"
                    className="min-h-[44px] py-2.5 rounded-xl text-xs font-medium cursor-pointer"
                    style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)', color: 'var(--qp-text)' }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      if (opt === assessmentLetters[assessmentIdx].name) {
                        setAssessmentScore(s => s + 1)
                      }
                      if (assessmentIdx + 1 >= 5) {
                        setAssessmentDone(true)
                        setAssessmentActive(false)
                        addXpFn(25)
                      } else {
                        setAssessmentIdx(assessmentIdx + 1)
                      }
                    }}
                  >{opt}</motion.button>
                ))}
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* Achievement Badges */}
      <div className="rounded-xl p-3 mb-3" style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}>
        <div className="flex items-center gap-1.5 mb-2">
          <Award className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} />
          <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>Pencapaian</span>
          <span className="text-xs ml-auto" style={{ color: 'var(--qp-text-muted)' }}>{earnedBadges.length}/{BADGES.length}</span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {BADGES.map(badge => {
            const earned = earnedBadges.includes(badge.id)
            return (
              <motion.div
                key={badge.id}
                className="flex flex-col items-center gap-1 flex-shrink-0"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
              >
                <div
                  className="h-10 w-10 rounded-full flex items-center justify-center text-sm"
                  style={{
                    background: earned ? 'var(--qp-accent-soft)' : 'var(--qp-bg-medium)',
                    border: `2px solid ${earned ? 'var(--qp-gold)' : 'var(--qp-border)'}`,
                  }}
                >
                  {earned ? <Award className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} /> : <Lock className="h-3.5 w-3.5" style={{ color: 'var(--qp-text-muted)' }} />}
                </div>
                <span className="text-xs text-center max-w-[64px]" style={{ color: earned ? 'var(--qp-gold)' : 'var(--qp-text-muted)' }}>{badge.name}</span>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Learning Path */}
      <div className="rounded-xl p-3 mb-3" style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}>
        <div className="flex items-center gap-1.5 mb-2.5">
          <TrendingUp className="h-3.5 w-3.5" style={{ color: 'var(--qp-accent)' }} />
          <span className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>Laluan Pembelajaran</span>
        </div>
        <div className="flex items-start gap-1">
          {LEARNING_PATH.map((step, i) => {
            const prog = pathProgress[i]
            const unlocked = i === 0 || pathProgress[i - 1] >= 50
            const isComplete = prog >= 100
            return (
              <div key={step.step} className="flex-1 flex flex-col items-center relative">
                {i < LEARNING_PATH.length - 1 && (
                  <div className="absolute top-3 left-1/2 w-full h-0.5" style={{ background: isComplete ? 'var(--qp-gold)' : 'var(--qp-border)' }} />
                )}
                <div
                  className="h-6 w-6 rounded-full flex items-center justify-center text-xs z-10 mb-1"
                  style={{
                    background: isComplete ? 'var(--qp-accent-soft)' : unlocked ? 'var(--qp-surface-subtle)' : 'var(--qp-bg-medium)',
                    border: `2px solid ${isComplete ? 'var(--qp-gold)' : unlocked ? 'var(--qp-accent)' : 'var(--qp-border)'}`,
                    color: isComplete ? 'var(--qp-gold)' : unlocked ? 'var(--qp-text)' : 'var(--qp-text-muted)',
                  }}
                >
                  {isComplete ? '\u2713' : step.step}
                </div>
                <span className="text-xs text-center leading-tight" style={{ color: unlocked ? 'var(--qp-text)' : 'var(--qp-text-muted)' }}>{step.name}</span>
                <span className="text-xs" style={{ color: isComplete ? 'var(--qp-gold)' : 'var(--qp-text-muted)' }}>{prog}%</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Daily Challenge */}
      <div className="rounded-xl p-3 mb-3" style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-accent-border)' }}>
        <div className="flex items-center gap-1.5 mb-2">
          <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} />
          <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>Cabaran Harian</span>
          <span className="text-xs ml-auto px-1.5 py-0.5 rounded-full" style={{ background: 'var(--qp-accent-soft)', color: 'var(--qp-gold)' }}>+20 XP</span>
        </div>
        <div className="rounded-lg p-3 text-center" style={{ background: 'var(--qp-bg-medium)', border: '1px solid var(--qp-border)' }}>
          <div className="text-xs mb-2" style={{ color: 'var(--qp-text-secondary, rgba(204,204,204,0.6))' }}>{dailyChallenge.instruction}</div>
          {dailyChallenge.type === 'sebut' ? (
            <>
              <div className="text-5xl font-arabic mb-2" style={{ color: 'var(--qp-gold)' }}>{dailyItem}</div>
              <button
                type="button"
                className="flex min-h-[40px] items-center gap-1.5 mx-auto px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                style={{ background: 'var(--qp-accent-soft)', color: 'var(--qp-gold)', border: '1px solid var(--qp-accent-border)' }}
                onClick={() => { playAudio(dailyItem, 'daily-challenge'); addXp(20) }}
              >
                <Volume2 className="h-3 w-3" /> Sebut & Dengar
              </button>
            </>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {['\u0641\u064E\u062A\u0652\u062D\u064E\u0629 (a)', '\u0643\u064E\u0633\u0652\u0631\u064E\u0629 (i)', '\u0636\u064E\u0645\u0651\u064E\u0629 (u)'].map((opt, i) => (
                <button
                  key={i}
                  type="button"
                  className="min-h-[44px] py-2 rounded-lg text-xs font-medium cursor-pointer"
                  style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)', color: 'var(--qp-text)' }}
                  onClick={() => handleHarakatChallenge(opt)}
                >{opt}</button>
              ))}
            </div>
          )}
        </div>
        {challengeXp > 0 && <div className="text-xs mt-1.5 text-right" style={{ color: 'var(--qp-gold)' }}>+{challengeXp} XP hari ini</div>}
      </div>

      {/* Progress Analytics */}
      <div className="rounded-xl p-3 mb-3" style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}>
        <div className="flex items-center gap-1.5 mb-2.5">
          <BarChart3 className="h-3.5 w-3.5" style={{ color: '#4a4aa6' }} />
          <span className="text-xs font-semibold" style={{ color: 'var(--qp-text, #ffffff)' }}>Analisis Progres</span>
        </div>
        {/* Weekly activity bars */}
        <div className="flex items-end gap-1.5 mb-3 h-16">
          {weeklyActivity.map((val, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
              <motion.div
                className="w-full rounded-t"
                style={{ background: i === 6 ? 'var(--qp-gold)' : 'rgba(74,74,166,0.4)', minHeight: 2 }}
                animate={{ height: `${Math.max(4, (val / 100) * 48)}px` }}
              />
              <span className="text-xs" style={{ color: i === 6 ? 'var(--qp-gold)' : 'var(--qp-text-muted, rgba(204,204,204,0.35))' }}>{dayNames[i]}</span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg p-2" style={{ background: 'rgba(74,74,166,0.06)', border: '1px solid rgba(74,74,166,0.08)' }}>
            <div className="flex items-center gap-1 mb-0.5">
              <TrendingUp className="h-2.5 w-2.5" style={{ color: '#4a4aa6' }} />
              <span className="text-xs" style={{ color: 'var(--qp-text-muted, rgba(204,204,204,0.4))' }}>Terkuat</span>
            </div>
            <div className="text-xs font-medium" style={{ color: '#4a4aa6' }}>{strongest.name}</div>
            <div className="text-xs" style={{ color: 'var(--qp-text-secondary, rgba(204,204,204,0.5))' }}>{strongest.score}%</div>
          </div>
          <div className="rounded-lg p-2" style={{ background: 'color-mix(in srgb, var(--qp-gold) 4%, transparent)', border: '1px solid color-mix(in srgb, var(--qp-gold) 8%, transparent)' }}>
            <div className="flex items-center gap-1 mb-0.5">
              <Target className="h-2.5 w-2.5" style={{ color: 'var(--qp-gold)' }} />
              <span className="text-xs" style={{ color: 'var(--qp-text-muted, rgba(204,204,204,0.4))' }}>Perlu Latihan</span>
            </div>
            <div className="text-xs font-medium" style={{ color: 'var(--qp-gold)' }}>{weakest.name}</div>
            <div className="text-xs" style={{ color: 'var(--qp-text-secondary, rgba(204,204,204,0.5))' }}>{weakest.score}%</div>
          </div>
        </div>
        <div className="flex justify-between mt-2">
          <div className="flex items-center gap-1">
            <Clock className="h-2.5 w-2.5" style={{ color: 'var(--qp-text-muted, rgba(204,204,204,0.3))' }} />
            <span className="text-xs" style={{ color: 'var(--qp-text-muted, rgba(204,204,204,0.4))' }}>Masa belajar: ~{Math.max(1, Math.round(xp / 50))} jam</span>
          </div>
          <span className="text-xs" style={{ color: 'var(--qp-text-muted, rgba(204,204,204,0.4))' }}>Kadar: ~{Math.max(1, Math.round(hafazanVersesDone / Math.max(1, Math.round(xp / 50))))} ayat/jam</span>
        </div>
      </div>

      {/* Reading Skill Level */}
      <div className="rounded-xl p-3 mb-3" style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}>
        <div className="flex items-center gap-1.5 mb-1.5">
          <Shield className="h-3.5 w-3.5" style={{ color: jakimLevel.color }} />
          <span className="text-xs font-semibold" style={{ color: 'var(--qp-text, #ffffff)' }}>Tahap Kemahiran Bacaan</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-1.5 flex-1 rounded-full overflow-hidden" style={{ background: 'rgba(74,74,166,0.1)' }}>
            <div className="h-full rounded-full" style={{ width: `${overallMastery}%`, background: jakimLevel.color }} />
          </div>
          <span className="text-xs font-semibold" style={{ color: jakimLevel.color }}>{jakimLevel.level}</span>
        </div>
      </div>

      {/* Progress Overview */}
      <div
        className="rounded-xl p-3 mb-3"
        style={{ background: 'linear-gradient(135deg, rgba(74,74,166,0.1), color-mix(in srgb, var(--qp-gold) 5%, transparent))', border: '1px solid rgba(74,74,166,0.12)' }}
      >
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-medium" style={{ color: 'var(--qp-text, #ffffff)' }}>Progres Keseluruhan</span>
          <span className="text-xs" style={{ color: '#4a4aa6' }}>{overallProgress}%</span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(74,74,166,0.1)' }}>
          <motion.div className="h-full rounded-full" style={{ background: 'linear-gradient(90deg, #4a4aa6, var(--qp-gold))' }} animate={{ width: `${overallProgress}%` }} />
        </div>
        <div className="flex justify-between mt-2">
          <div className="text-center">
            <div className="text-xs font-bold" style={{ color: '#4a4aa6' }}>{totalPagesCompleted}</div>
            <div className="text-xs" style={{ color: 'var(--qp-text-muted, rgba(204,204,204,0.4))' }}>Halaman</div>
          </div>
          <div className="text-center">
            <div className="text-xs font-bold" style={{ color: 'var(--qp-gold)' }}>{tajwidMastered.size}/{totalTajwidRules}</div>
            <div className="text-xs" style={{ color: 'var(--qp-text-muted, rgba(204,204,204,0.4))' }}>Tajwid</div>
          </div>
          <div className="text-center">
            <div className="text-xs font-bold" style={{ color: '#6a6ab6' }}>{hafazanVersesDone}/{totalHafazanVerses}</div>
            <div className="text-xs" style={{ color: 'var(--qp-text-muted, rgba(204,204,204,0.4))' }}>Hafazan</div>
          </div>
        </div>
      </div>

      {/* Iqra Book Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        {IQRA_BOOKS.map((book, i) => {
          const prog = bookProgress(book.id)
          return (
            <motion.button
              key={book.id}
              type="button"
              className="rounded-xl p-3 text-left transition-transform active:scale-[0.97] cursor-pointer"
              style={{ background: `linear-gradient(135deg, ${book.color}15, ${book.color}05)`, border: `1px solid ${book.color}25` }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              onClick={() => { setIqraBook(book.id); setIqraPage(1); setView('reader') }}
            >
              <div className="flex items-center justify-between">
                <div className="h-9 w-9 rounded-lg flex items-center justify-center text-sm" style={{ background: `${book.color}20`, color: book.color }}>
                  {book.icon}
                </div>
                {prog > 0 && (prog === 100 ? <CheckCircle className="h-3.5 w-3.5" style={{ color: '#4a4aa6' }} /> : <span className="text-xs font-bold" style={{ color: book.color }}>{prog}%</span>)}
              </div>
              <div className="mt-1.5">
                <div className="text-xs font-semibold" style={{ color: 'var(--qp-text, #ffffff)' }}>{book.title}</div>
                <div className="text-xs" style={{ color: 'var(--qp-text-secondary, rgba(204,204,204,0.5))' }}>{book.desc}</div>
              </div>
              {prog > 0 && prog < 100 && (
                <div className="mt-1.5 h-1 rounded-full overflow-hidden" style={{ background: `${book.color}12` }}>
                  <div className="h-full rounded-full" style={{ width: `${prog}%`, background: book.color }} />
                </div>
              )}
            </motion.button>
          )
        })}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-3 gap-2 mt-3">
        <button
          type="button"
          className="min-h-[56px] rounded-xl p-2.5 flex flex-col items-center justify-center gap-1 cursor-pointer"
          style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}
          onClick={() => setView('letters')}
        >
          <BookOpen className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} />
          <div className="text-xs font-medium" style={{ color: 'var(--qp-text)' }}>Huruf</div>
        </button>
        <button
          type="button"
          className="min-h-[56px] rounded-xl p-2.5 flex flex-col items-center justify-center gap-1 cursor-pointer"
          style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}
          onClick={() => setSubTab('latihan')}
        >
          <Brain className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} />
          <div className="text-xs font-medium" style={{ color: 'var(--qp-text)' }}>Latihan</div>
        </button>
        <button
          type="button"
          className="min-h-[56px] rounded-xl p-2.5 flex flex-col items-center justify-center gap-1 cursor-pointer"
          style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}
          onClick={() => setShowAITutor(true)}
        >
          <MessageCircle className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} />
          <div className="text-xs font-medium" style={{ color: 'var(--qp-text)' }}>Tanya Cikgu</div>
        </button>
      </div>

      {/* JAKIM Footer */}
      <div className="mt-3 text-center py-2" style={{ borderTop: '1px solid rgba(74,74,166,0.06)' }}>
        <span className="text-xs" style={{ color: 'var(--qp-text-muted, rgba(204,204,204,0.3))' }}>Sumber: Kementerian Pendidikan Malaysia & JAKIM</span>
      </div>
    </div>
  )
}



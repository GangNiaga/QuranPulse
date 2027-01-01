'use client'

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { Target, AlertTriangle, CheckCircle, BarChart3, Zap, BookOpen } from 'lucide-react'
import { TAJWID_CATEGORIES, IQRA_BOOKS, HAFAZAN_SURAHS } from './types'

interface IqraWeakAreaDashboardProps {
  completedPages: Set<string>
  tajwidMastered: Set<string>
  hafazanProgress?: Record<number, number>
  bookProgress: (bookId: number) => number
  xp: number
  streak: number
}

const LEVEL_LABELS = [
  { min: 0, max: 20, label: 'Pemula', color: '#71717a' },
  { min: 20, max: 40, label: 'Asas', color: '#6a6ab6' },
  { min: 40, max: 60, label: 'Pertengahan', color: 'var(--qp-gold)' },
  { min: 60, max: 80, label: 'Mahir', color: '#22c55e' },
  { min: 80, max: 101, label: 'Mumtaz', color: 'var(--qp-gold)' },
]

function getLevel(score: number) {
  return LEVEL_LABELS.find(l => score >= l.min && score < l.max) || LEVEL_LABELS[0]
}

function CircularProgress({ value, size = 80, strokeWidth = 6, color = 'var(--qp-gold)' }: { value: number; size?: number; strokeWidth?: number; color?: string }) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (value / 100) * circumference

  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="var(--qp-border)"
        strokeWidth={strokeWidth}
      />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
      />
    </svg>
  )
}

interface AreaScore {
  id: string
  name: string
  icon: React.ReactNode
  score: number
  detail: string
  color: string
  hasData: boolean
}

export function IqraWeakAreaDashboard({
  completedPages,
  tajwidMastered,
  hafazanProgress = {},
  bookProgress,
  xp,
  streak,
}: IqraWeakAreaDashboardProps) {
  const totalTajwidRules = TAJWID_CATEGORIES.reduce((s, c) => s + c.rules.length, 0)
  const totalHafazanVerses = HAFAZAN_SURAHS.reduce((s, v) => s + v.verses, 0)
  const hafazanVersesDone = useMemo(
    () => Object.values(hafazanProgress).reduce((sum, n) => sum + (Number.isFinite(n) ? n : 0), 0),
    [hafazanProgress]
  )

  const book1Pages = useMemo(
    () => [...completedPages].filter(p => p.startsWith('1-')).length,
    [completedPages]
  )
  const book1Total = IQRA_BOOKS[0]?.pages || 29

  const hurufScore = useMemo(() => Math.min(100, Math.round((book1Pages / book1Total) * 100)), [book1Pages, book1Total])
  const harakatScore = useMemo(() => Math.min(100, Math.round((bookProgress(2) + bookProgress(3)) / 2)), [bookProgress])
  const tanwinScore = useMemo(() => Math.min(100, Math.round((bookProgress(3) + bookProgress(4)) / 2)), [bookProgress])
  const tajwidScore = useMemo(() => (totalTajwidRules > 0 ? Math.round((tajwidMastered.size / totalTajwidRules) * 100) : 0), [tajwidMastered, totalTajwidRules])
  const hafazanScore = useMemo(() => (totalHafazanVerses > 0 ? Math.min(100, Math.round((hafazanVersesDone / totalHafazanVerses) * 100)) : 0), [hafazanVersesDone, totalHafazanVerses])

  const hasAnyProgress = completedPages.size > 0 || tajwidMastered.size > 0 || hafazanVersesDone > 0

  const overallScore = useMemo(() => {
    if (!hasAnyProgress) return 0
    return Math.round((hurufScore + harakatScore + tanwinScore + tajwidScore + hafazanScore) / 5)
  }, [hasAnyProgress, hurufScore, harakatScore, tanwinScore, tajwidScore, hafazanScore])

  const level = getLevel(overallScore)

  const areaScores: AreaScore[] = useMemo(() => [
    {
      id: 'huruf',
      name: 'Huruf Hijaiyah (Iqra 1)',
      icon: <BookOpen className="h-3.5 w-3.5 text-[var(--qp-gold)]" />,
      score: hurufScore,
      detail: `${book1Pages}/${book1Total} halaman`,
      color: 'var(--qp-gold)',
      hasData: book1Pages > 0,
    },
    {
      id: 'harakat',
      name: 'Harakat & Bersambung (Iqra 2–3)',
      icon: <Target className="h-3.5 w-3.5 text-indigo-400" />,
      score: harakatScore,
      detail: `Purata Buku 2 & 3`,
      color: '#818cf8',
      hasData: bookProgress(2) > 0 || bookProgress(3) > 0,
    },
    {
      id: 'tanwin',
      name: 'Tanwin & Mad (Iqra 3–4)',
      icon: <Zap className="h-3.5 w-3.5 text-sky-400" />,
      score: tanwinScore,
      detail: `Purata Buku 3 & 4`,
      color: '#38bdf8',
      hasData: bookProgress(3) > 0 || bookProgress(4) > 0,
    },
    {
      id: 'tajwid',
      name: 'Tajwid',
      icon: <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />,
      score: tajwidScore,
      detail: `${tajwidMastered.size}/${totalTajwidRules} hukum dikuasai`,
      color: '#22c55e',
      hasData: tajwidMastered.size > 0,
    },
    {
      id: 'hafazan',
      name: 'Hafazan (Lapor Kendiri)',
      icon: <BarChart3 className="h-3.5 w-3.5 text-amber-400" />,
      score: hafazanScore,
      detail: `${hafazanVersesDone}/${totalHafazanVerses} ayat`,
      color: '#f59e0b',
      hasData: hafazanVersesDone > 0,
    },
  ], [book1Pages, book1Total, hurufScore, harakatScore, tanwinScore, tajwidScore, hafazanScore, tajwidMastered.size, totalTajwidRules, hafazanVersesDone, totalHafazanVerses, bookProgress])

  const weakAreas = useMemo(() => {
    if (!hasAnyProgress) return []
    return areaScores
      .filter(a => a.score < 60)
      .sort((a, b) => a.score - b.score)
      .slice(0, 3)
  }, [areaScores, hasAnyProgress])

  const recommendations = useMemo(() => {
    const recs: Array<{ text: string; xpLabel: string }> = []
    if (hurufScore < 50) {
      recs.push({ text: 'Lengkapkan halaman Iqra 1 untuk mengukuhkan asas huruf hijaiyah.', xpLabel: '+25 XP / halaman' })
    }
    if (harakatScore < 50) {
      recs.push({ text: 'Teruskan latihan huruf bersambung dan harakat di Iqra 2–3.', xpLabel: '+25 XP / halaman' })
    }
    if (tajwidScore < 40) {
      const unmastered = TAJWID_CATEGORIES.flatMap(c => c.rules).filter(r => !tajwidMastered.has(r.id))
      if (unmastered.length > 0) {
        recs.push({ text: `Pelajari hukum ${unmastered[0].name} di tab Hukum Tajwid.`, xpLabel: 'Semak hukum' })
      }
    }
    if (hafazanVersesDone === 0) {
      recs.push({ text: 'Mulakan hafazan Surah Lazim di tab Hafazan (rekod kendiri).', xpLabel: '+15 XP / ayat' })
    }
    return recs
  }, [hurufScore, harakatScore, tajwidScore, tajwidMastered, hafazanVersesDone])

  if (!hasAnyProgress) {
    return (
      <div className="rounded-2xl p-6 text-center bg-[var(--qp-card-bg)] border border-[var(--qp-border)] space-y-3 mb-10">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-[var(--qp-accent-soft)] border border-[var(--qp-accent-border)] flex items-center justify-center">
          <BarChart3 className="h-6 w-6 text-[var(--qp-gold)]" />
        </div>
        <h3 className="text-sm font-bold text-[var(--qp-text)]">Tiada Data Kemajuan Lagi</h3>
        <p className="text-xs text-[var(--qp-text-secondary)] leading-relaxed max-w-sm mx-auto">
          Analisis ini dikira terus daripada rekod sebenar anda (halaman Iqra siap, hukum tajwid ditanda, dan hafazan yang direkod). Mulakan di tab <strong className="text-[var(--qp-text)]">Belajar</strong> atau <strong className="text-[var(--qp-text)]">Hukum</strong> untuk melihat statistik sebenar.
        </p>
        <div className="flex items-center justify-center gap-4 pt-2 text-xs text-[var(--qp-text-muted)]">
          <span>XP: {xp}</span>
          <span>·</span>
          <span>Streak: {streak} hari</span>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 pb-10">
      {/* Overall Score Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl p-5 text-center bg-[var(--qp-card-bg)] border border-[var(--qp-border)]"
      >
        <div className="flex items-center justify-center mb-3">
          <div className="relative">
            <CircularProgress value={overallScore} size={100} strokeWidth={8} color={level.color} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-[var(--qp-text)] tabular-nums">{overallScore}%</span>
              <span className="text-xs font-medium" style={{ color: level.color }}>{level.label}</span>
            </div>
          </div>
        </div>
        <div className="text-xs font-semibold text-[var(--qp-text)]">Skor Keseluruhan (Data Sebenar)</div>
        <div className="text-xs mt-1 text-[var(--qp-text-secondary)]">
          {completedPages.size} halaman · {tajwidMastered.size}/{totalTajwidRules} tajwid · {hafazanVersesDone}/{totalHafazanVerses} ayat hafazan
        </div>
        <div className="flex items-center justify-center gap-3 mt-3 text-xs">
          <span className="font-bold text-[var(--qp-gold)] inline-flex items-center gap-1">
            <Zap className="h-3 w-3" /> {xp} XP
          </span>
          <span className="text-[var(--qp-text-secondary)]">Streak: {streak} hari</span>
        </div>
      </motion.div>

      {/* Per-Area Breakdown (no fake trend arrows) */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5">
          <BarChart3 className="h-3.5 w-3.5 text-[var(--qp-gold)]" />
          <span className="text-xs font-semibold text-[var(--qp-gold)]">Skor Mengikut Kawasan</span>
        </div>
        {areaScores.map(area => (
          <div key={area.id} className="rounded-xl p-3 bg-[var(--qp-card-bg)] border border-[var(--qp-border)]">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                {area.icon}
                <span className="text-xs font-semibold text-[var(--qp-text)]">{area.name}</span>
              </div>
              <div className="text-right">
                <span
                  className="text-xs font-bold tabular-nums"
                  style={{ color: area.hasData ? area.color : 'var(--qp-text-muted)' }}
                >
                  {area.hasData ? `${area.score}%` : 'Belum mula'}
                </span>
              </div>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden bg-[var(--qp-surface-subtle)]">
              <motion.div
                className="h-full rounded-full"
                style={{ background: area.color }}
                initial={{ width: 0 }}
                animate={{ width: `${area.score}%` }}
                transition={{ duration: 0.6 }}
              />
            </div>
            <div className="text-xs text-[var(--qp-text-secondary)] mt-1">{area.detail}</div>
          </div>
        ))}
      </div>

      {/* Weak Areas */}
      {weakAreas.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 text-[var(--qp-warn-text)]" />
            <span className="text-xs font-semibold text-[var(--qp-warn-text)]">Keutamaan Latihan</span>
          </div>
          {weakAreas.map(area => (
            <div key={area.id} className="rounded-xl p-3 bg-[var(--qp-warn-bg)] border border-[var(--qp-warn-border)] flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-[var(--qp-text)]">{area.name}</div>
                <div className="text-xs text-[var(--qp-text-secondary)]">{area.detail}</div>
              </div>
              <span className="text-xs font-bold text-[var(--qp-warn-text)] tabular-nums shrink-0">{60 - area.score}% ke tahap lancar</span>
            </div>
          ))}
        </div>
      )}

      {/* Book-by-Book Progress */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5 text-[var(--qp-text-secondary)]" />
          <span className="text-xs font-semibold text-[var(--qp-text)]">Progres Mengikut Buku</span>
        </div>
        {IQRA_BOOKS.map(book => {
          const progress = bookProgress(book.id)
          return (
            <div key={book.id} className="rounded-xl p-3 bg-[var(--qp-card-bg)] border border-[var(--qp-border)]">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-[var(--qp-text)]">
                  {book.title}
                </span>
                <span
                  className="text-xs font-bold tabular-nums"
                  style={{ color: progress >= 100 ? 'var(--qp-emerald-text)' : 'var(--qp-gold)' }}
                >
                  {progress}%
                </span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden bg-[var(--qp-surface-subtle)]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${progress}%`, background: progress >= 100 ? 'var(--qp-emerald-text)' : 'var(--qp-gold)' }}
                />
              </div>
            </div>
          )
        })}
      </div>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-[var(--qp-emerald-text)]" />
            <span className="text-xs font-semibold text-[var(--qp-emerald-text)]">Cadangan Seterusnya</span>
          </div>
          {recommendations.map((rec, i) => (
            <div key={i} className="rounded-xl p-3 bg-[var(--qp-emerald-soft)] border border-[var(--qp-emerald-border)] flex items-center justify-between gap-2">
              <p className="text-xs text-[var(--qp-text)] leading-relaxed">{rec.text}</p>
              <span className="shrink-0 text-xs font-medium text-[var(--qp-gold)]">{rec.xpLabel}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

'use client'

import React, { useMemo, useState } from 'react'
import {
  Activity, AlertTriangle, TrendingDown, BarChart2, Calendar,
  Target, Download, BookOpen,
} from 'lucide-react'
import { SURAH_LIST } from '@/lib/quran-data'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { loadReciteHistory, type ReciteHistoryEntry } from './tabs/quran/recitation-utils'

type DateRange = '7d' | '30d' | 'all'

export const HafazanAnalytics: React.FC = () => {
  const store = useQuranPulseStore()
  const [range, setRange] = useState<DateRange>('30d')
  const [history] = useState<ReciteHistoryEntry[]>(() => loadReciteHistory())
  const [nowMs] = useState(() => Date.now())

  const cutoffMs = useMemo(() => {
    if (range === '7d') return nowMs - 7 * 24 * 60 * 60 * 1000
    if (range === '30d') return nowMs - 30 * 24 * 60 * 60 * 1000
    return 0
  }, [range, nowMs])

  const filteredHistory = useMemo(() => {
    if (cutoffMs === 0) return history
    return history.filter(h => h.timestamp >= cutoffMs)
  }, [history, cutoffMs])

  const filteredHafazan = useMemo(() => {
    if (cutoffMs === 0) return store.hafazanProgress
    return store.hafazanProgress.filter(p => p.lastReviewed >= cutoffMs)
  }, [store.hafazanProgress, cutoffMs])

  const totalSessions = filteredHistory.length + filteredHafazan.length

  // Real daily fluency chart from recitation history (no Math.random!)
  const dailyBuckets = useMemo(() => {
    const days = range === '7d' ? 7 : 30
    const buckets: { dateKey: string; label: string; avgScore: number | null; count: number }[] = []
    const grouped = new Map<string, number[]>()

    for (const h of filteredHistory) {
      const d = new Date(h.timestamp)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      const arr = grouped.get(key) || []
      arr.push(h.accuracy)
      grouped.set(key, arr)
    }

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(nowMs - i * 24 * 60 * 60 * 1000)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      const scores = grouped.get(key) || []
      const avg = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null
      buckets.push({
        dateKey: key,
        label: `${d.getDate()}/${d.getMonth() + 1}`,
        avgScore: avg,
        count: scores.length,
      })
    }
    return buckets
  }, [filteredHistory, range, nowMs])

  // Real overall fluency average
  const overallFluency = useMemo(() => {
    if (filteredHistory.length === 0) return null
    const sum = filteredHistory.reduce((acc, h) => acc + h.accuracy, 0)
    return Math.round(sum / filteredHistory.length)
  }, [filteredHistory])

  // Real weak ayahs from both recite history errors & store hafazanProgress
  const weakAyahs = useMemo(() => {
    const map = new Map<string, { surahId: number; ayah: number; errorCount: number; source: string; bestScore?: number }>()

    for (const h of filteredHistory) {
      const errs = h.wrongCount + h.skippedCount
      if (errs > 0) {
        const key = `${h.surahId}:${h.verseNumber}`
        const existing = map.get(key)
        if (existing) {
          existing.errorCount += errs
        } else {
          map.set(key, { surahId: h.surahId, ayah: h.verseNumber, errorCount: errs, source: 'Bacaan ASR' })
        }
      }
    }

    for (const p of filteredHafazan) {
      if (p.incorrectCount > 0) {
        const key = `${p.surahId}:${p.verseNumber}`
        const existing = map.get(key)
        if (existing) {
          existing.errorCount += p.incorrectCount
          existing.source = 'ASR & SRS'
        } else {
          map.set(key, { surahId: p.surahId, ayah: p.verseNumber, errorCount: p.incorrectCount, source: 'Ulangan SRS' })
        }
      }
    }

    return Array.from(map.values())
      .sort((a, b) => b.errorCount - a.errorCount)
      .slice(0, 8)
  }, [filteredHistory, filteredHafazan])

  const masteredCount = store.hafazanProgress.filter(p => p.level === 'mastered').length
  const totalWordsMistakes = filteredHistory.reduce((acc, h) => acc + h.wrongCount + h.skippedCount, 0)

  // Real error trend across 4 quarters of the selected history
  const mistakeTrend = useMemo(() => {
    if (filteredHistory.length === 0) return []
    const sorted = [...filteredHistory].sort((a, b) => a.timestamp - b.timestamp)
    const bucketCount = Math.min(4, sorted.length)
    const size = Math.ceil(sorted.length / bucketCount)
    const out: { label: string; mistakes: number }[] = []
    for (let i = 0; i < bucketCount; i++) {
      const slice = sorted.slice(i * size, (i + 1) * size)
      const mistakes = slice.reduce((acc, h) => acc + h.wrongCount + h.skippedCount, 0)
      out.push({ label: `Sesi ${i + 1}`, mistakes })
    }
    return out
  }, [filteredHistory])

  const maxTrendMistake = Math.max(1, ...mistakeTrend.map(t => t.mistakes))

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      range,
      summary: {
        totalReciteAttempts: filteredHistory.length,
        totalHafazanRecords: filteredHafazan.length,
        masteredVerses: masteredCount,
        overallFluencyPct: overallFluency,
        totalWordsMistakes,
        streak: store.streak,
        xp: store.xp,
        khatamPagesRead: store.khatamPages.length,
      },
      weakAyahs,
      reciteHistory: filteredHistory,
      hafazanProgress: filteredHafazan,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `quranpulse-hafazan-analytics-${range}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="w-full bg-black text-zinc-100 p-4 rounded-2xl border border-zinc-800 space-y-4 font-sans">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h2 className="text-base font-bold tracking-tight text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-400" />
            Analitik Hafazan &amp; Sejarah Bacaan
          </h2>
          <p className="text-zinc-500 text-[11px] mt-0.5">
            Dikira terus daripada rekod sebenar dalam peranti anda
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-zinc-500" />
          {([
            { id: '7d', label: '7 Hari' },
            { id: '30d', label: '30 Hari' },
            { id: 'all', label: 'Semua' },
          ] as { id: DateRange; label: string }[]).map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] border transition-colors ${
                range === opt.id
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Honest Empty State */}
      {totalSessions === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-800 bg-[#0a0a0a] p-8 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-zinc-600 mx-auto" />
          <h3 className="text-sm font-semibold text-zinc-200">Belum ada sesi hafazan atau bacaan direkodkan</h3>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
            Gunakan Mod Baca (ASR), Semak Langsung, atau Ulangan SRS untuk mula merekod skor kelancaran sebenar. Tiada data simulasi dipaparkan.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Summary Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-[#0a0a0a] border border-zinc-800 rounded-xl p-3 text-center">
              <BarChart2 className="w-4 h-4 text-amber-400 mx-auto mb-1" />
              <div className="text-xl font-bold text-white">
                {overallFluency !== null ? `${overallFluency}%` : '—'}
              </div>
              <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Purata Ketepatan</div>
            </div>
            <div className="bg-[#0a0a0a] border border-zinc-800 rounded-xl p-3 text-center">
              <Target className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
              <div className="text-xl font-bold text-white">{masteredCount}</div>
              <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Ayat Dikuasai</div>
            </div>
            <div className="bg-[#0a0a0a] border border-zinc-800 rounded-xl p-3 text-center">
              <Activity className="w-4 h-4 text-blue-400 mx-auto mb-1" />
              <div className="text-xl font-bold text-white">{filteredHistory.length}</div>
              <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Sesi Bacaan</div>
            </div>
            <div className="bg-[#0a0a0a] border border-zinc-800 rounded-xl p-3 text-center">
              <AlertTriangle className="w-4 h-4 text-red-400 mx-auto mb-1" />
              <div className="text-xl font-bold text-white">{totalWordsMistakes}</div>
              <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Perkataan Ralat</div>
            </div>
          </div>

          {/* Daily Fluency Chart */}
          <div className="bg-[#0a0a0a] border border-zinc-800 rounded-xl p-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-amber-400" />
                Graf Ketepatan Harian ({range === '7d' ? '7 Hari' : '30 Hari'})
              </h3>
              <span className="text-[10px] text-zinc-400">
                {overallFluency !== null ? `Purata ${overallFluency}%` : 'Tiada rekod ASR'}
              </span>
            </div>

            <div className="h-28 flex items-end gap-1">
              {dailyBuckets.map(b => (
                <div key={b.dateKey} className="flex-1 flex flex-col justify-end h-full group relative">
                  <div
                    className={`w-full rounded-sm transition-all ${
                      b.avgScore === null
                        ? 'bg-zinc-900'
                        : b.avgScore >= 80
                          ? 'bg-emerald-500/80'
                          : b.avgScore >= 50
                            ? 'bg-amber-500/80'
                            : 'bg-red-500/80'
                    }`}
                    style={{ height: b.avgScore === null ? '4%' : `${Math.max(8, b.avgScore)}%` }}
                    title={b.avgScore === null ? `${b.label}: tiada sesi` : `${b.label}: ${b.avgScore}% (${b.count} sesi)`}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Mistake Trend & Weakest Ayahs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-[#0a0a0a] border border-zinc-800 rounded-xl p-4">
              <h3 className="text-xs font-semibold text-zinc-200 mb-3 flex items-center gap-1.5">
                <TrendingDown className="w-3.5 h-3.5 text-emerald-400" />
                Trend Kesilapan Bacaan
              </h3>
              {mistakeTrend.length === 0 ? (
                <p className="text-[11px] text-zinc-500 py-4 text-center">Tiada data bacaan dalam tempoh ini.</p>
              ) : (
                <div className="h-28 flex items-end justify-around gap-3 pt-2">
                  {mistakeTrend.map((t, idx) => (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                      <span className="text-[10px] text-zinc-300 font-mono">{t.mistakes}</span>
                      <div
                        className="w-full max-w-[36px] bg-zinc-700 rounded-t-md"
                        style={{ height: `${Math.max(6, (t.mistakes / maxTrendMistake) * 100)}%` }}
                      />
                      <span className="text-[10px] text-zinc-500">{t.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#0a0a0a] border border-zinc-800 rounded-xl p-4">
              <h3 className="text-xs font-semibold text-zinc-200 mb-3 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                Ayat Perlu Diberi Perhatian
              </h3>
              {weakAyahs.length === 0 ? (
                <p className="text-[11px] text-zinc-500 py-4 text-center">Tiada ayat bermasalah direkodkan.</p>
              ) : (
                <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                  {weakAyahs.map(item => {
                    const surah = SURAH_LIST.find(s => s.id === item.surahId)
                    return (
                      <div
                        key={`${item.surahId}:${item.ayah}`}
                        className="flex items-center justify-between bg-zinc-950 border border-zinc-800 px-3 py-2 rounded-lg"
                      >
                        <div>
                          <div className="text-xs font-medium text-white">
                            {surah?.nameMs || `Surah ${item.surahId}`} : {item.ayah}
                          </div>
                          <div className="text-[10px] text-zinc-500">{item.source}</div>
                        </div>
                        <span className="bg-red-500/10 text-red-400 text-[10px] px-2 py-0.5 rounded font-medium">
                          {item.errorCount} ralat
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Export Action */}
      <button
        type="button"
        onClick={handleExportJson}
        className="w-full flex items-center justify-between bg-[#0a0a0a] hover:bg-zinc-900 border border-zinc-800 hover:border-amber-500/40 rounded-xl px-4 py-3 transition-colors"
      >
        <div className="text-left">
          <div className="text-xs font-semibold text-white">Muat Turun Laporan JSON</div>
          <div className="text-[10px] text-zinc-500">Eksport semua data analitik hafazan &amp; bacaan</div>
        </div>
        <Download className="w-4 h-4 text-amber-400" />
      </button>
    </div>
  )
}

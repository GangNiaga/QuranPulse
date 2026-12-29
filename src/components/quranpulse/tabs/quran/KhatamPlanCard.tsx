'use client'

import { useMemo, useState } from 'react'
import {
  Flame, Target, Calendar, CheckCircle2, ChevronDown, ChevronUp, Plus, RotateCcw,
} from 'lucide-react'
import {
  KHATAM_PLAN_PRESETS,
  computeKhatamAutoAdjust,
  computeReadingStreak,
  getMytDateKey,
  type KhatamPlanPresetId,
} from '@/lib/quran/khatam-plan'
import { useQuranReaderStore } from '@/stores/quran-reader-store'

interface KhatamPlanCardProps {
  onOpenSurah?: (surahId: number) => void
}

export function KhatamPlanCard({ onOpenSurah }: KhatamPlanCardProps) {
  const khatamPlan = useQuranReaderStore((s) => s.khatamPlan)
  const dailyAyahLogs = useQuranReaderStore((s) => s.dailyAyahLogs)
  const startKhatamPlan = useQuranReaderStore((s) => s.startKhatamPlan)
  const clearKhatamPlan = useQuranReaderStore((s) => s.clearKhatamPlan)
  const logAyahsRead = useQuranReaderStore((s) => s.logAyahsRead)

  const [expanded, setExpanded] = useState(false)
  const [showPresets, setShowPresets] = useState(false)

  const todayKey = useMemo(() => getMytDateKey(), [])
  const streak = useMemo(() => computeReadingStreak(dailyAyahLogs, todayKey), [dailyAyahLogs, todayKey])
  const summary = useMemo(
    () => (khatamPlan ? computeKhatamAutoAdjust(khatamPlan, dailyAyahLogs, todayKey) : null),
    [khatamPlan, dailyAyahLogs, todayKey]
  )

  const handleSelectPreset = (presetId: KhatamPlanPresetId) => {
    startKhatamPlan(presetId)
    setShowPresets(false)
    setExpanded(true)
  }

  return (
    <section
      aria-label="Pelan Khatam Auto-Adjust & Streak Bacaan"
      className="glass-v7 mb-2.5 rounded-2xl p-3"
      style={{
        background: 'var(--qp-card-bg, #0a0a0a)',
        border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="qp-press flex min-h-[44px] flex-1 items-center gap-2.5 text-left cursor-pointer min-w-0"
        >
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{
              border: '1px solid rgba(212, 175, 55, 0.35)',
              background: 'rgba(212, 175, 55, 0.14)',
              color: 'var(--qp-gold, #d4af37)',
            }}
          >
            <Target className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="truncate text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                {khatamPlan ? khatamPlan.titleMs : 'Pelan Khatam Auto-Adjust'}
              </span>
              <span
                className="qp-tabular inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold"
                style={{
                  border: '1px solid rgba(27, 107, 90, 0.35)',
                  background: 'rgba(27, 107, 90, 0.14)',
                  color: 'var(--qp-accent, #10b981)',
                }}
              >
                <Flame className="h-3.5 w-3.5" />
                {streak.currentStreak} hari
              </span>
            </div>
            <p className="truncate text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              {summary
                ? `Hari ini: ${summary.readToday}/${summary.todayTargetAyahs} ayat · Esok: ${summary.tomorrowTargetAyahs} ayat`
                : '1 ayat sehari kekalkan streak · 30/120/365 hari, Juz 30 & 20 Surah'}
            </p>
          </div>
          {expanded ? (
            <ChevronUp className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }} />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }} />
          )}
        </button>

        <button
          type="button"
          onClick={() => logAyahsRead(1, todayKey)}
          className="qp-press flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl px-3 text-xs font-semibold cursor-pointer"
          style={{
            border: '1px solid rgba(212, 175, 55, 0.45)',
            background: 'rgba(212, 175, 55, 0.14)',
            color: 'var(--qp-gold, #d4af37)',
          }}
          aria-label="Rekod bacaan 1 ayat hari ini"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>1 Ayat</span>
        </button>
      </div>

      {expanded && (
        <div className="mt-3 space-y-3 border-t border-zinc-800/80 pt-3">
          {summary && khatamPlan ? (
            <>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">
                    Kemajuan: {summary.totalRead.toLocaleString()} / {summary.totalAyahs.toLocaleString()} ayat
                  </span>
                  <span className="font-semibold text-[#d4af37]">{summary.percentComplete}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-900">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#b89428] to-[#d4af37] transition-all"
                    style={{ width: `${summary.percentComplete}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-center">
                  <div className="text-xs text-zinc-400">Sasaran Hari Ini</div>
                  <div className="mt-0.5 text-sm font-bold text-zinc-100">
                    {summary.todayTargetAyahs} ayat
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-center">
                  <div className="text-xs text-zinc-400">Pelarasan Esok</div>
                  <div className="mt-0.5 text-sm font-bold text-[#d4af37]">
                    {summary.tomorrowTargetAyahs} ayat
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-center">
                  <div className="text-xs text-zinc-400">Baki Hari</div>
                  <div className="mt-0.5 text-sm font-bold text-emerald-400">
                    {summary.daysLeftIncludingToday} hari
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-300">
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${
                    streak.streakActiveToday ? 'text-emerald-400' : 'text-zinc-500'
                  }`}
                />
                <span>
                  {summary.isCompleted
                    ? 'Alhamdulillah! Pelan khatam anda telah selesai.'
                    : summary.todayDelta > 0
                      ? `Mendahului ${summary.todayDelta} ayat — sasaran esok dikurangkan secara automatik.`
                      : streak.streakActiveToday
                        ? `Streak hari ini aktif (${streak.todayAyahs} ayat dibaca · min 1 ayat/hari).`
                        : 'Baca sekurang-kurangnya 1 ayat hari ini (MYT) untuk kekalkan streak.'}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {onOpenSurah && khatamPlan.surahIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onOpenSurah(khatamPlan.surahIds[0])}
                    className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/15 px-3 text-xs font-semibold text-[#d4af37] cursor-pointer"
                  >
                    <Calendar className="h-4 w-4" />
                    Buka Surah Pelan
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowPresets((v) => !v)}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs font-medium text-zinc-200 cursor-pointer"
                >
                  Tukar Pelan
                </button>
                <button
                  type="button"
                  onClick={clearKhatamPlan}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-red-400 cursor-pointer"
                  aria-label="Reset pelan khatam"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <p className="text-xs text-zinc-400 leading-relaxed">
              Pilih pelan berpandu di bawah. Baki bacaan esok akan dilaraskan secara automatik jika hari ini terlebih atau terkurang. Membaca 1 ayat sehari mengekalkan streak anda.
            </p>
          )}

          {(!khatamPlan || showPresets) && (
            <div className="grid grid-cols-1 gap-2">
              {KHATAM_PLAN_PRESETS.map((preset) => {
                const active = khatamPlan?.presetId === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#d4af37]/50 bg-[#d4af37]/15'
                        : 'border-zinc-800 bg-zinc-950 hover:border-[#d4af37]/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-100">{preset.titleMs}</div>
                      <div className="text-xs text-zinc-400">{preset.subtitleMs}</div>
                    </div>
                    <span className="shrink-0 rounded-lg bg-zinc-900 px-2 py-1 text-xs font-semibold text-[#d4af37]">
                      {preset.defaultDays}h
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}
    </section>
  )
}

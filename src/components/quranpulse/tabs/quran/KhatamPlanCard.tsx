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

  const pct = summary?.percentComplete ?? (streak.streakActiveToday ? 100 : 0)

  return (
    <section
      aria-label="Pelan Khatam Auto-Adjust & Streak Bacaan"
      className="mb-2 rounded-2xl px-3 py-1.5"
      style={{
        background: 'var(--qp-card-bg, #0a0a0a)',
        border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
      }}
    >
      {/* Collapsed Default: Slim 1-line progress strip so 114 Surahs appear immediately */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="qp-press flex min-h-[40px] flex-1 items-center gap-2 text-left cursor-pointer min-w-0"
        >
          <Target className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                {summary
                  ? `${khatamPlan?.titleMs} · ${summary.readToday}/${summary.todayTargetAyahs} ayat`
                  : 'Pelan Khatam Auto-Adjust'}
              </span>
              <span
                className="qp-tabular inline-flex shrink-0 items-center gap-1 text-xs font-semibold"
                style={{ color: 'var(--qp-accent, #10b981)' }}
              >
                <Flame className="h-3.5 w-3.5" />
                {streak.currentStreak}h
              </span>
            </div>
            <div
              className="mt-1 h-1 w-full overflow-hidden rounded-full"
              style={{ background: 'var(--qp-bg-light, #141417)' }}
            >
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${pct}%`, background: 'var(--qp-gold, #d4af37)' }}
              />
            </div>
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
          className="qp-press flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold cursor-pointer"
          style={{
            border: '1px solid color-mix(in srgb, var(--qp-gold) 40%, transparent)',
            background: 'color-mix(in srgb, var(--qp-gold) 14%, transparent)',
            color: 'var(--qp-gold, #d4af37)',
          }}
          aria-label="Rekod bacaan 1 ayat hari ini"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>1 Ayat</span>
        </button>
      </div>

      {expanded && (
        <div
          className="mt-2.5 space-y-3 pt-2.5 pb-1.5"
          style={{ borderTop: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}
        >
          {summary && khatamPlan ? (
            <>
              <div className="flex items-center justify-between text-xs">
                <span style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                  Kemajuan: {summary.totalRead.toLocaleString()} / {summary.totalAyahs.toLocaleString()} ayat
                </span>
                <span className="qp-tabular font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                  {summary.percentComplete}%
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div
                  className="rounded-xl p-2 text-center"
                  style={{ background: 'var(--qp-bg-medium, #0a0a0a)', border: '1px solid var(--qp-border, rgba(255,255,255,0.08))' }}
                >
                  <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Hari Ini</div>
                  <div className="qp-tabular mt-0.5 text-sm font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                    {summary.todayTargetAyahs} ayat
                  </div>
                </div>
                <div
                  className="rounded-xl p-2 text-center"
                  style={{ background: 'var(--qp-bg-medium, #0a0a0a)', border: '1px solid var(--qp-border, rgba(255,255,255,0.08))' }}
                >
                  <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Esok</div>
                  <div className="qp-tabular mt-0.5 text-sm font-bold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                    {summary.tomorrowTargetAyahs} ayat
                  </div>
                </div>
                <div
                  className="rounded-xl p-2 text-center"
                  style={{ background: 'var(--qp-bg-medium, #0a0a0a)', border: '1px solid var(--qp-border, rgba(255,255,255,0.08))' }}
                >
                  <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Baki</div>
                  <div className="qp-tabular mt-0.5 text-sm font-bold" style={{ color: 'var(--qp-accent, #10b981)' }}>
                    {summary.daysLeftIncludingToday} hari
                  </div>
                </div>
              </div>

              <div
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs"
                style={{
                  background: 'var(--qp-bg-medium, #0a0a0a)',
                  border: '1px solid var(--qp-border, rgba(255,255,255,0.08))',
                  color: 'var(--qp-text, #f4f4f5)',
                }}
              >
                <CheckCircle2
                  className="h-4 w-4 shrink-0"
                  style={{ color: streak.streakActiveToday ? 'var(--qp-accent, #10b981)' : 'var(--qp-text-muted, #71717a)' }}
                />
                <span>
                  {summary.isCompleted
                    ? 'Alhamdulillah! Pelan khatam anda telah selesai.'
                    : summary.todayDelta > 0
                      ? `Mendahului ${summary.todayDelta} ayat — sasaran esok dikurangkan automatik.`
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
                    className="qp-press flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold cursor-pointer"
                    style={{
                      border: '1px solid color-mix(in srgb, var(--qp-gold) 45%, transparent)',
                      background: 'color-mix(in srgb, var(--qp-gold) 15%, transparent)',
                      color: 'var(--qp-gold, #d4af37)',
                    }}
                  >
                    <Calendar className="h-4 w-4" /> Buka Surah Pelan
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowPresets((v) => !v)}
                  className="qp-press flex min-h-[44px] items-center justify-center rounded-xl px-3 text-xs font-medium cursor-pointer"
                  style={{
                    border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
                    background: 'var(--qp-bg-light, #141417)',
                    color: 'var(--qp-text, #f4f4f5)',
                  }}
                >
                  Tukar Pelan
                </button>
                <button
                  type="button"
                  onClick={clearKhatamPlan}
                  className="qp-press flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl cursor-pointer"
                  style={{
                    border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
                    background: 'var(--qp-bg-light, #141417)',
                    color: 'var(--qp-text-secondary, #a1a1aa)',
                  }}
                  aria-label="Reset pelan khatam"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              Pilih pelan berpandu di bawah. Baki bacaan esok dilaraskan automatik apabila hari ini terlebih/terkurang. 1 ayat sehari kekalkan streak.
            </p>
          )}

          {(!khatamPlan || showPresets) && (
            <div className="grid grid-cols-1 gap-1.5">
              {KHATAM_PLAN_PRESETS.map((preset) => {
                const active = khatamPlan?.presetId === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className="qp-press flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer"
                    style={
                      active
                        ? { border: '1px solid color-mix(in srgb, var(--qp-gold) 50%, transparent)', background: 'color-mix(in srgb, var(--qp-gold) 15%, transparent)' }
                        : { border: '1px solid var(--qp-border, rgba(255,255,255,0.1))', background: 'var(--qp-bg-medium, #0a0a0a)' }
                    }
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>{preset.titleMs}</div>
                      <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>{preset.subtitleMs}</div>
                    </div>
                    <span
                      className="qp-tabular shrink-0 rounded-lg px-2 py-1 text-xs font-semibold"
                      style={{ background: 'var(--qp-bg-light, #141417)', color: 'var(--qp-gold, #d4af37)' }}
                    >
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

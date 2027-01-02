'use client'

import { BookOpen, CheckCircle2, Heart } from 'lucide-react'
import type { buildDailySolatKhatamPlan } from '@/lib/smart-khatam'

type DailyKhatamPlan = ReturnType<typeof buildDailySolatKhatamPlan>

export const TARGET_DAY_OPTIONS = [15, 30, 60, 90]

interface KhatamPlanPanelProps {
  plan: DailyKhatamPlan
  targetDays: number
  uzurActive: boolean
  onSelectTargetDays: (days: number) => void
  onToggleUzur: () => void
  onCompleteSlot: (pages: number[]) => void
  onOpenRead: () => void
}

export function KhatamPlanPanel({
  plan,
  targetDays,
  uzurActive,
  onSelectTargetDays,
  onToggleUzur,
  onCompleteSlot,
  onOpenRead,
}: KhatamPlanPanelProps) {
  return (
    <>
      <div
        className="rounded-2xl border p-4 space-y-3"
        style={{
          background: 'var(--qp-bg-medium, #0e0e11)',
          borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              Kemajuan: {plan.pagesReadCount} / {plan.totalPages} muka surat ({plan.percent}%)
            </div>
            <div className="text-[11px] mt-0.5" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              Baki {plan.remainingPages} muka · Sasaran {plan.pagesPerDay} muka/hari ({plan.targetDays} hari)
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {TARGET_DAY_OPTIONS.map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => onSelectTargetDays(days)}
                className="min-h-[38px] min-w-[42px] px-2 rounded-xl border text-xs font-bold qp-press cursor-pointer"
                style={{
                  background: targetDays === days ? 'var(--qp-gold-bright, #d4af37)' : 'var(--qp-card-bg, #0a0a0a)',
                  color: targetDays === days ? '#09090b' : 'var(--qp-text-secondary, #a1a1aa)',
                  borderColor: targetDays === days ? 'var(--qp-gold-bright, #d4af37)' : 'var(--qp-border, rgba(255,255,255,0.1))',
                }}
              >
                {days}h
              </button>
            ))}
          </div>
        </div>

        <div
          className="h-2 rounded-full overflow-hidden"
          style={{ background: 'var(--qp-surface-subtle, rgba(255,255,255,0.08))' }}
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${Math.max(plan.percent, plan.pagesReadCount > 0 ? 2 : 0)}%`,
              background: 'var(--qp-gold, #d4af37)',
            }}
          />
        </div>

        <div
          className="flex items-center justify-between gap-2 pt-2.5"
          style={{ borderTop: '1px solid var(--qp-border, rgba(255,255,255,0.08))' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Heart className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-xs font-semibold">Mod Uzur / Jeda Sementara</div>
              <div className="text-[11px] truncate" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                Jeda sasaran harian tanpa hilangkan rekod Khatam.
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={uzurActive}
            onClick={onToggleUzur}
            className="min-h-[40px] px-3 rounded-xl border text-xs font-bold shrink-0 qp-press cursor-pointer"
            style={{
              background: uzurActive ? 'rgba(244,63,94,0.14)' : 'var(--qp-card-bg, #0a0a0a)',
              color: uzurActive ? '#fb7185' : 'var(--qp-text-secondary, #a1a1aa)',
              borderColor: uzurActive ? 'rgba(244,63,94,0.4)' : 'var(--qp-border, rgba(255,255,255,0.1))',
            }}
          >
            {uzurActive ? 'Dijeda' : 'Aktif'}
          </button>
        </div>
      </div>

      {plan.pausedForUzur && (
        <div
          className="rounded-xl border p-3 text-xs"
          style={{
            background: 'rgba(244,63,94,0.1)',
            borderColor: 'rgba(244,63,94,0.35)',
            color: '#fda4af',
          }}
        >
          Mod Uzur sedang aktif — sasaran harian dijeda dengan lembut. Anda masih boleh mendengar bacaan audio qari atau berzikir.
        </div>
      )}

      <div className="space-y-2">
        {plan.slots.map((slot) => (
          <div
            key={slot.id}
            className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border p-3.5"
            style={{
              background: 'var(--qp-bg-medium, #0e0e11)',
              borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
            }}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                  {slot.label}
                </span>
                <span className="text-[10.5px]" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
                  · {slot.timeHint}
                </span>
              </div>
              <div
                className="text-xs mt-0.5 tabular-nums font-semibold"
                style={{ color: 'var(--qp-gold, #d4af37)' }}
              >
                {slot.pages.length > 0
                  ? `Muka surat ${slot.startPage}${slot.endPage !== slot.startPage ? ` – ${slot.endPage}` : ''} (${slot.pages.length} muka)`
                  : 'Semua muka surat telah selesai'}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onOpenRead}
                className="min-h-[40px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 qp-press cursor-pointer"
                style={{
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.05))',
                  color: 'var(--qp-text, #f4f4f5)',
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                }}
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Baca</span>
              </button>
              <button
                type="button"
                disabled={slot.pages.length === 0}
                data-testid={`khatam-slot-done-${slot.id}`}
                onClick={() => onCompleteSlot(slot.pages)}
                className="min-h-[40px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40 qp-press cursor-pointer"
                style={{
                  background: 'var(--qp-gold-bright, #d4af37)',
                  color: '#09090b',
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Selesai</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

'use client'

import { useMemo } from 'react'
import { useReducedMotion } from 'framer-motion'
import { AlertTriangle, ChevronRight, MapPin, RefreshCw } from 'lucide-react'
import { PRAYER_TIMES_ERROR_MESSAGE_MS } from '@/lib/jakim-service'

export interface PrayerScheduleSlot {
  key: string
  label: string
  time: string
  isEstimate?: boolean
  isCountdownTarget: boolean
}

export interface PrayerCountdown {
  hours: number
  minutes: number
  seconds: number
  progress: number
}

interface HomePrayerHeroProps {
  effectiveSelectedZone: string
  zoneNameMs?: string
  effectiveElderlyMode: boolean
  prayerLoading: boolean
  prayerError: string | null
  livePrayers: { source?: string | null } | null
  nextPrayerInfo: PrayerScheduleSlot | null
  scheduleSlots: PrayerScheduleSlot[]
  countdown: PrayerCountdown | null
  onOpenSettings: () => void
  onRetryPrayers: () => void
  onOpenFullSchedule: () => void
}

export function HomePrayerHero({
  effectiveSelectedZone,
  zoneNameMs,
  effectiveElderlyMode,
  prayerLoading,
  prayerError,
  livePrayers,
  nextPrayerInfo,
  scheduleSlots,
  countdown,
  onOpenSettings,
  onRetryPrayers,
  onOpenFullSchedule,
}: HomePrayerHeroProps) {
  const prefersReducedMotion = useReducedMotion()
  const ringRadius = 31
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringOffset = countdown
    ? ringCircumference * (1 - countdown.progress)
    : ringCircumference * 0.72

  // UX Fix #8: Screen-reader announcement ONLY when the active prayer window
  // changes or crosses the 5-minute threshold — never every second.
  const hasCountdown = Boolean(countdown)
  const isUnderFiveMin = countdown ? countdown.hours * 60 + countdown.minutes <= 5 : false
  const politeAnnouncement = useMemo(() => {
    if (!livePrayers || !nextPrayerInfo || !hasCountdown) return ''
    if (isUnderFiveMin) {
      return `Waktu ${nextPrayerInfo.label} akan masuk dalam kurang daripada 5 minit (${nextPrayerInfo.time}).`
    }
    return `Waktu solat seterusnya ialah ${nextPrayerInfo.label} pada ${nextPrayerInfo.time}.`
  }, [livePrayers, nextPrayerInfo, hasCountdown, isUnderFiveMin])

  return (
    <section
      aria-label="Waktu Solat Rasmi"
      className="rounded-[1.75rem] glass-v7 px-4 py-3.5 transition-colors"
      style={{
        borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 35%, transparent))',
      }}
    >
      {/* Polite SR-only announcement that only updates on prayer window or 5-min threshold */}
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {politeAnnouncement}
      </span>

      {/* Top row: Zone + Next Prayer + Circular SVG Countdown Ring */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex min-h-[40px] max-w-full items-center gap-1 rounded-xl pr-1.5 text-xs font-medium qp-press cursor-pointer"
            style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
          >
            <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-accent, #d4af37)' }} />
            <span className="truncate" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              {zoneNameMs || effectiveSelectedZone}
            </span>
            {zoneNameMs && (
              <span
                className="shrink-0 font-mono text-[11px]"
                style={{ color: 'var(--qp-text-muted)' }}
              >
                · {effectiveSelectedZone}
              </span>
            )}
          </button>

          {prayerLoading ? (
            <div className="mt-2 h-7 w-36 qp-skeleton" />
          ) : livePrayers && nextPrayerInfo ? (
            <div className="mt-1 flex items-baseline gap-2">
              <span
                className={`${effectiveElderlyMode ? 'text-2xl' : 'text-xl'} font-bold tracking-tight`}
                style={{ color: 'var(--qp-text, #f4f4f5)' }}
              >
                {nextPrayerInfo.label}
              </span>
              <span
                className={`${effectiveElderlyMode ? 'text-xl' : 'text-lg'} font-mono font-bold qp-tabular`}
                style={{ color: 'var(--qp-gold, #d4af37)' }}
              >
                {nextPrayerInfo.time}
              </span>
            </div>
          ) : null}
        </div>

        {/* Circular SVG Countdown Ring — aria-live="off" to stop per-second SR chatter */}
        {livePrayers && countdown && (
          <div
            className="relative flex h-[70px] w-[70px] shrink-0 items-center justify-center"
            aria-live="off"
            aria-label={`Akan masuk dalam ${String(countdown.hours).padStart(2, '0')} jam ${String(countdown.minutes).padStart(2, '0')} minit`}
          >
            <svg className="h-full w-full -rotate-90" viewBox="0 0 74 74" aria-hidden="true">
              <circle
                cx="37"
                cy="37"
                r={ringRadius}
                fill="none"
                stroke="var(--qp-border, rgba(255,255,255,0.12))"
                strokeWidth="4"
              />
              <circle
                cx="37"
                cy="37"
                r={ringRadius}
                fill="none"
                stroke="var(--qp-gold-bright, #d4af37)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                style={prefersReducedMotion ? undefined : { transition: 'stroke-dashoffset 600ms var(--ease-out)' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span
                className="font-mono text-[11px] font-bold qp-tabular leading-tight"
                style={{ color: 'var(--qp-text, #f4f4f5)' }}
              >
                {String(countdown.hours).padStart(2, '0')}:{String(countdown.minutes).padStart(2, '0')}
              </span>
              <span
                className="font-mono text-[10px] font-semibold qp-tabular leading-none"
                style={{ color: 'var(--qp-gold, #d4af37)' }}
              >
                :{String(countdown.seconds).padStart(2, '0')}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Flat 6 Prayer Times + Dhuha Strip OR Honest Error State */}
      {prayerLoading ? (
        <div
          className="mt-3 grid grid-cols-7 gap-1 border-t pt-2.5"
          style={{ borderColor: 'var(--qp-border, rgba(255,255,255,0.08))' }}
        >
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-9 qp-skeleton" />
          ))}
        </div>
      ) : prayerError || !livePrayers ? (
        <div
          className="mt-3 rounded-xl border p-3"
          style={{
            background: 'var(--qp-warn-bg, rgba(245,158,11,0.12))',
            borderColor: 'var(--qp-warn-border, rgba(245,158,11,0.38))',
          }}
        >
          <div className="flex items-start gap-2">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: 'var(--qp-gold-bright, #d4af37)' }}
            />
            <div className="min-w-0 flex-1">
              <p
                className={`${effectiveElderlyMode ? 'text-sm' : 'text-xs'} font-semibold`}
                style={{ color: 'var(--qp-warn-text, #fde68a)' }}
              >
                {prayerError || PRAYER_TIMES_ERROR_MESSAGE_MS}
              </p>
              <p
                className="mt-0.5 text-[11px] leading-snug"
                style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
              >
                Waktu solat rasmi tidak dipaparkan apabila sambungan gagal bagi mengelakkan maklumat tidak tepat.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetryPrayers}
            className="mt-2.5 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold qp-press cursor-pointer"
            style={{
              background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 15%, transparent))',
              borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 40%, transparent))',
              color: 'var(--qp-text, #f4f4f5)',
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" /> Cuba Semula
          </button>
        </div>
      ) : (
        <>
          <div
            className={`mt-3 border-t pt-2.5 ${
              effectiveElderlyMode ? 'grid grid-cols-4 gap-1.5' : 'grid grid-cols-7 gap-0.5'
            }`}
            style={{ borderColor: 'var(--qp-border, rgba(255,255,255,0.08))' }}
          >
            {scheduleSlots.map((slot) => {
              const isNext = nextPrayerInfo?.key === slot.key
              const isDhuha = slot.key === 'dhuha'
              return (
                <div
                  key={slot.key}
                  className="flex flex-col items-center justify-center rounded-xl py-1.5 text-center transition-colors"
                  style={{
                    background: isNext
                      ? 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 15%, transparent))'
                      : 'transparent',
                  }}
                >
                  <span
                    className={`${effectiveElderlyMode ? 'text-xs' : 'text-[10px]'} font-semibold leading-tight`}
                    style={{
                      color: isNext
                        ? 'var(--qp-accent, #d4af37)'
                        : isDhuha
                          ? 'var(--qp-emerald-text, #34d399)'
                          : 'var(--qp-text-muted)',
                    }}
                  >
                    {slot.label}
                  </span>
                  <span
                    className={`mt-0.5 font-mono ${effectiveElderlyMode ? 'text-sm' : 'text-[11px]'} font-bold qp-tabular`}
                    style={{
                      color: isNext ? 'var(--qp-accent, #d4af37)' : 'var(--qp-text, #f4f4f5)',
                    }}
                  >
                    {slot.time}
                  </span>
                  {isDhuha && slot.isEstimate && (
                    <span
                      className="text-[8px] leading-none"
                      style={{ color: 'var(--qp-emerald-text, #34d399)' }}
                    >
                      ~
                    </span>
                  )}
                </div>
              )
            })}
          </div>

          <div
            className="mt-1 flex items-center justify-between gap-2 text-[11px]"
            style={{ color: 'var(--qp-text-muted)' }}
          >
            <span className="truncate">Sumber: {livePrayers.source || 'JAKIM e-Solat'}</span>
            <button
              type="button"
              onClick={onOpenFullSchedule}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-0.5 rounded-lg px-1.5 font-semibold hover:underline cursor-pointer"
              style={{ color: 'var(--qp-accent, #d4af37)' }}
            >
              Jadual penuh <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </>
      )}
    </section>
  )
}

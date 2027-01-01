'use client'

import { logger } from '@/lib/logger'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ChevronRight, ArrowLeftRight } from 'lucide-react'
import { AsyncStateView } from '@/components/quranpulse/AsyncStateView'
import type { IslamicCalendarEntry, HijriDate } from './types'
import { jakimService } from '@/lib/jakim-service'
import { getMalaysiaDateParts, getMalaysiaWallDate } from '@/components/quranpulse/malaysia-time'

const CARD_SURFACE = {
  background: 'var(--qp-card-bg, #0a0a0a)',
  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
} as const

const SUB_SURFACE = {
  background: 'var(--qp-surface-subtle, var(--qp-bg-medium, #141417))',
  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
} as const

export function KalendarView() {
  const [hijriDate, setHijriDate] = useState<HijriDate | null>(null)
  const [calendarData, setCalendarData] = useState<IslamicCalendarEntry[]>([])
  const [selectedMonth, setSelectedMonth] = useState(0)
  const [loading, setLoading] = useState(true)

  // Hydration-safe: Gregorian "today" labels are computed only after mount.
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 0)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const mytWall = getMalaysiaWallDate()
    const hDate = jakimService.gregorianToHijri(mytWall)
    const t = setTimeout(() => {
      setHijriDate(hDate)
      setSelectedMonth(hDate.month - 1)
    }, 0)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    async function fetchCalendar() {
      try {
        const data = await jakimService.getIslamicCalendar()
        setCalendarData(data)
      } catch (error) {
        logger.error(error instanceof Error ? error.message : String(error))
      } finally {
        setLoading(false)
      }
    }
    void fetchCalendar()
  }, [])

  const currentMonth = calendarData[selectedMonth]
  const notableDays = currentMonth?.notableDays || []
  // Hijri months alternate 29/30 days — derive from the service instead of hardcoding 30.
  const hijriDaysInMonth =
    currentMonth?.hijriYear != null
      ? jakimService.getHijriDaysInMonth(currentMonth.hijriYear, selectedMonth + 1)
      : 30
  const dayNames = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab']
  const gregorianTodayFull = mounted ? getMalaysiaDateParts().gregorianLabel : ''
  const gregorianTodayShort = mounted ? new Intl.DateTimeFormat('ms-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date()) : ''

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto px-4 pt-3 pb-12"
      style={{ color: 'var(--qp-text, #f4f4f5)' }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Current Hijri Date (Takwim Malaysia, zero umalqura) */}
      {hijriDate && (
        <motion.div
          className="glass-v7 rounded-2xl p-4 mb-4 border"
          style={{
            background: 'var(--qp-card-bg, #0a0a0a)',
            borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 35%, transparent)',
          }}
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="text-xs font-semibold mb-1" style={{ color: 'var(--qp-gold, #d4af37)' }}>
            Tarikh Hijriah Malaysia (MYT)
          </div>
          <div className="text-2xl font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            {hijriDate.day} {hijriDate.monthNameMs} {hijriDate.year}H
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            {gregorianTodayFull}
          </div>
        </motion.div>
      )}

      {/* Month Navigation */}
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          className="qp-press flex h-11 w-11 items-center justify-center rounded-xl border disabled:opacity-30 cursor-pointer"
          style={{ ...CARD_SURFACE, color: 'var(--qp-gold, #d4af37)' }}
          onClick={() => setSelectedMonth(Math.max(0, selectedMonth - 1))}
          disabled={selectedMonth === 0}
          aria-label="Bulan sebelumnya"
        >
          <ChevronRight className="h-4 w-4 rotate-180" />
        </button>
        <div className="text-center">
          <div className="text-sm font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            {currentMonth?.hijriMonthNameMs || '...'}
          </div>
          <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            {currentMonth?.hijriYear || ''}H
          </div>
        </div>
        <button
          type="button"
          className="qp-press flex h-11 w-11 items-center justify-center rounded-xl border disabled:opacity-30 cursor-pointer"
          style={{ ...CARD_SURFACE, color: 'var(--qp-gold, #d4af37)' }}
          onClick={() => setSelectedMonth(Math.min(11, selectedMonth + 1))}
          disabled={selectedMonth === 11}
          aria-label="Bulan seterusnya"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="rounded-2xl p-3 border" style={CARD_SURFACE}>
        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayNames.map((day) => (
            <div
              key={day}
              className="text-center text-xs font-semibold py-1"
              style={{ color: 'var(--qp-text-muted, #71717a)' }}
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {loading ? (
            <div className="col-span-7">
              <AsyncStateView
                state={{ status: 'loading', label: 'Memuatkan kalendar...' }}
                compact
                className="border-0 bg-transparent"
              />
            </div>
          ) : (
            Array.from({ length: hijriDaysInMonth }).map((_, i) => {
              const day = i + 1
              const isToday =
                hijriDate && day === hijriDate.day && selectedMonth === hijriDate.month - 1
              const isNotable = notableDays.some((d) => d.day === day)

              return (
                <div
                  key={day}
                  className="flex flex-col items-center justify-center py-2 rounded-lg relative"
                  style={{
                    background: isToday
                      ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 22%, transparent)'
                      : isNotable
                        ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 10%, transparent)'
                        : 'transparent',
                    border: isToday
                      ? '1px solid color-mix(in srgb, var(--qp-gold, #d4af37) 65%, transparent)'
                      : isNotable
                        ? '1px solid color-mix(in srgb, var(--qp-gold, #d4af37) 30%, transparent)'
                        : '1px solid transparent',
                  }}
                >
                  <span
                    className="text-xs tabular-nums"
                    style={{
                      color:
                        isToday || isNotable
                          ? 'var(--qp-gold, #d4af37)'
                          : 'var(--qp-text, #f4f4f5)',
                      fontWeight: isToday || isNotable ? 700 : 400,
                    }}
                  >
                    {day}
                  </span>
                  {isNotable && (
                    <div
                      className="absolute bottom-0.5 w-1 h-1 rounded-full"
                      style={{ background: 'var(--qp-gold, #d4af37)' }}
                    />
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Notable Days */}
      {notableDays.length > 0 && (
        <div className="mt-4">
          <div className="text-xs font-bold mb-2" style={{ color: 'var(--qp-gold, #d4af37)' }}>
            Hari-hari Penting
          </div>
          <div className="space-y-2">
            {notableDays.map((day) => (
              <div
                key={day.day}
                className="flex items-center gap-3 rounded-xl p-3 border"
                style={{
                  background: 'var(--qp-card-bg, #0a0a0a)',
                  borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 28%, transparent)',
                }}
              >
                <div
                  className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{
                    background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, transparent)',
                  }}
                >
                  <span className="text-xs font-bold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                    {day.day}
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                    {day.nameMs}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                    {day.name}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Islamic Date Converter */}
      <div className="mt-4 rounded-2xl p-4 border" style={CARD_SURFACE}>
        <div className="flex items-center gap-1.5 mb-2">
          <ArrowLeftRight className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
            Penukar Tarikh Islam
          </span>
        </div>
        {hijriDate && (
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl p-2.5 text-center border" style={SUB_SURFACE}>
              <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                Masihi (MYT)
              </div>
              <div className="text-xs font-semibold mt-0.5" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                {gregorianTodayShort}
              </div>
            </div>
            <div
              className="rounded-xl p-2.5 text-center border"
              style={{
                background: 'var(--qp-surface-subtle, var(--qp-bg-medium, #141417))',
                borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 35%, transparent)',
              }}
            >
              <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                Hijriah
              </div>
              <div className="text-xs font-semibold mt-0.5" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                {hijriDate.day} {hijriDate.monthNameMs} {hijriDate.year}H
              </div>
            </div>
          </div>
        )}
        <p className="text-xs mt-2 text-center" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
          Berpandukan takwim rasmi Malaysia. Rujuk e-Solat JAKIM untuk pengesahan anak bulan.
        </p>
      </div>

      {/* Month Quick Select */}
      <div className="mt-4">
        <div className="text-xs font-semibold mb-2" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
          Pilih Bulan Hijriah
        </div>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
          {(calendarData.length > 0
            ? calendarData.map((m) => m.hijriMonthNameMs)
            : [
                'Muharram',
                'Safar',
                'Rabiulawal',
                'Rabiulakhir',
                'Jamadilawal',
                'Jamadilakhir',
                'Rejab',
                'Syaaban',
                'Ramadan',
                'Syawal',
                'Zulkaedah',
                'Zulhijjah',
              ]
          ).map((monthName, i) => {
            const active = selectedMonth === i
            return (
              <button
                key={i}
                type="button"
                className="qp-press min-h-[44px] rounded-xl border px-2 text-xs transition-colors cursor-pointer"
                style={
                  active
                    ? {
                        background:
                          'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, var(--qp-card-bg, #0a0a0a))',
                        borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 50%, transparent)',
                        color: 'var(--qp-gold, #d4af37)',
                        fontWeight: 600,
                      }
                    : {
                        ...CARD_SURFACE,
                        color: 'var(--qp-text-secondary, #a1a1aa)',
                      }
                }
                onClick={() => setSelectedMonth(i)}
              >
                {monthName}
              </button>
            )
          })}
        </div>
      </div>
    </motion.div>
  )
}



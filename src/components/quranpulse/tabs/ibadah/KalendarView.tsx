'use client'

import { logger } from '@/lib/logger'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ChevronRight, ArrowLeftRight } from 'lucide-react'
import type { IslamicCalendarEntry, HijriDate } from './types'
import { jakimService } from '@/lib/jakim-service'
import { getMalaysiaDateParts, getMalaysiaWallDate } from '@/components/quranpulse/malaysia-time'

export function KalendarView() {
  const [hijriDate, setHijriDate] = useState<HijriDate | null>(null)
  const [calendarData, setCalendarData] = useState<IslamicCalendarEntry[]>([])
  const [selectedMonth, setSelectedMonth] = useState(0)
  const [loading, setLoading] = useState(true)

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
  const dayNames = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab']
  const gregorianTodayFull = getMalaysiaDateParts().gregorianLabel
  const gregorianTodayShort = new Intl.DateTimeFormat('ms-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date())

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto px-4 pb-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Current Hijri Date (Takwim Malaysia, zero umalqura) */}
      {hijriDate && (
        <motion.div
          className="rounded-2xl p-4 mb-4 border border-[#d4af37]/30 bg-[#0a0a0a]"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="text-xs font-medium mb-1 text-[#d4af37]">
            Tarikh Hijriah Malaysia (MYT)
          </div>
          <div className="text-2xl font-bold text-zinc-100">
            {hijriDate.day} {hijriDate.monthNameMs} {hijriDate.year}H
          </div>
          <div className="text-xs mt-1 text-zinc-400">
            {gregorianTodayFull}
          </div>
        </motion.div>
      )}

      {/* Month Navigation */}
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#0a0a0a] text-[#d4af37] disabled:opacity-30 cursor-pointer"
          onClick={() => setSelectedMonth(Math.max(0, selectedMonth - 1))}
          disabled={selectedMonth === 0}
          aria-label="Bulan sebelumnya"
        >
          <ChevronRight className="h-4 w-4 rotate-180" />
        </button>
        <div className="text-center">
          <div className="text-sm font-semibold text-zinc-100">
            {currentMonth?.hijriMonthNameMs || '...'}
          </div>
          <div className="text-[11px] text-zinc-500">
            {currentMonth?.hijriYear || ''}H
          </div>
        </div>
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#0a0a0a] text-[#d4af37] disabled:opacity-30 cursor-pointer"
          onClick={() => setSelectedMonth(Math.min(11, selectedMonth + 1))}
          disabled={selectedMonth === 11}
          aria-label="Bulan seterusnya"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="rounded-2xl p-3 bg-[#0a0a0a] border border-white/10">
        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayNames.map((day) => (
            <div key={day} className="text-center text-[10px] font-medium py-1 text-zinc-500">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {loading ? (
            <div className="col-span-7 text-center py-8 text-xs text-zinc-500">
              Memuatkan kalendar...
            </div>
          ) : (
            Array.from({ length: 30 }).map((_, i) => {
              const day = i + 1
              const isToday = hijriDate && day === hijriDate.day && selectedMonth === hijriDate.month - 1
              const isNotable = notableDays.some((d) => d.day === day)

              return (
                <div
                  key={day}
                  className="flex flex-col items-center justify-center py-2 rounded-lg relative"
                  style={{
                    background: isToday
                      ? 'rgba(212,175,55,0.2)'
                      : isNotable
                        ? 'rgba(212,175,55,0.08)'
                        : 'transparent',
                    border: isToday
                      ? '1px solid rgba(212,175,55,0.6)'
                      : isNotable
                        ? '1px solid rgba(212,175,55,0.2)'
                        : '1px solid transparent',
                  }}
                >
                  <span
                    className="text-xs"
                    style={{
                      color: isToday || isNotable ? '#d4af37' : '#d4d4d8',
                      fontWeight: isToday || isNotable ? 700 : 400,
                    }}
                  >
                    {day}
                  </span>
                  {isNotable && (
                    <div className="absolute bottom-0.5 w-1 h-1 rounded-full bg-[#d4af37]" />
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
          <div className="text-xs font-semibold mb-2 text-[#d4af37]">
            Hari-hari Penting
          </div>
          <div className="space-y-2">
            {notableDays.map((day) => (
              <div
                key={day.day}
                className="flex items-center gap-3 rounded-xl p-3 bg-[#0a0a0a] border border-[#d4af37]/20"
              >
                <div className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0 bg-[#d4af37]/15">
                  <span className="text-xs font-bold text-[#d4af37]">{day.day}</span>
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-zinc-100">{day.nameMs}</div>
                  <div className="text-[10px] text-zinc-400">{day.name}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Islamic Date Converter */}
      <div className="mt-4 rounded-2xl p-4 bg-[#0a0a0a] border border-white/10">
        <div className="flex items-center gap-1.5 mb-2">
          <ArrowLeftRight className="h-3.5 w-3.5 text-[#d4af37]" />
          <span className="text-xs font-semibold text-[#d4af37]">Penukar Tarikh Islam</span>
        </div>
        {hijriDate && (
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl p-2.5 text-center bg-zinc-950 border border-white/8">
              <div className="text-[10px] text-zinc-500">Masihi (MYT)</div>
              <div className="text-xs font-semibold text-zinc-100">{gregorianTodayShort}</div>
            </div>
            <div className="rounded-xl p-2.5 text-center bg-zinc-950 border border-[#d4af37]/25">
              <div className="text-[10px] text-zinc-500">Hijriah</div>
              <div className="text-xs font-semibold text-[#d4af37]">
                {hijriDate.day} {hijriDate.monthNameMs} {hijriDate.year}H
              </div>
            </div>
          </div>
        )}
        <p className="text-[10px] mt-2 text-center text-zinc-500">
          Berpandukan takwim rasmi Malaysia. Rujuk e-Solat JAKIM untuk pengesahan anak bulan.
        </p>
      </div>

      {/* Month Quick Select */}
      <div className="mt-4">
        <div className="text-xs font-semibold mb-2 text-zinc-400">
          Pilih Bulan Hijriah
        </div>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
          {(calendarData.length > 0
            ? calendarData.map((m) => m.hijriMonthNameMs)
            : [
                'Muharram', 'Safar', 'Rabiulawal', 'Rabiulakhir',
                'Jamadilawal', 'Jamadilakhir', 'Rejab', 'Syaaban',
                'Ramadan', 'Syawal', 'Zulkaedah', 'Zulhijjah',
              ]
          ).map((monthName, i) => (
            <button
              key={i}
              type="button"
              className={`min-h-[40px] rounded-xl px-2 text-xs transition-colors cursor-pointer ${
                selectedMonth === i
                  ? 'border border-[#d4af37]/45 bg-[#d4af37]/15 font-semibold text-[#d4af37]'
                  : 'border border-white/10 bg-[#0a0a0a] text-zinc-400 hover:text-zinc-200'
              }`}
              onClick={() => setSelectedMonth(i)}
            >
              {monthName}
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

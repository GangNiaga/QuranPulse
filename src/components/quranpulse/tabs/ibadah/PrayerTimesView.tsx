'use client'

import { useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MapPin, ChevronDown, Shield, ExternalLink, AlertTriangle } from 'lucide-react'
import { useQuranPulseStore, type IbadahRecord } from '@/stores/quranpulse-store'
import { usePrayerTimes } from './usePrayerTimes'
import { getLocalDateKey } from './qibla-utils'

const SOLAT_COLS: Array<{ key: keyof IbadahRecord['solat']; label: string }> = [
  { key: 'subuh', label: 'Sub' },
  { key: 'zohor', label: 'Zoh' },
  { key: 'asar', label: 'Asr' },
  { key: 'maghrib', label: 'Mag' },
  { key: 'isyak', label: 'Isy' },
]

export function PrayerTimesView() {
  const {
    prayerZone, setPrayerZone,
    livePrayers, loading, isFallback, source, error,
    showZonePicker, setShowZonePicker,
    currentPrayerIdx, prayerList,
    currentZone, zonesByState,
  } = usePrayerTimes()

  const ibadahRecords = useQuranPulseStore(s => s.ibadahRecords)

  const last7Days = useMemo(() => {
    const days: Array<{ key: string; label: string; record?: IbadahRecord }> = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = getLocalDateKey(d)
      const label = d.toLocaleDateString('ms-MY', { weekday: 'short' })
      days.push({ key, label, record: ibadahRecords[key] })
    }
    return days
  }, [ibadahRecords])

  const totalLoggedLast7 = useMemo(() => {
    return last7Days.reduce((sum, day) => {
      if (!day.record) return sum
      return sum + Object.values(day.record.solat).filter(Boolean).length
    }, 0)
  }, [last7Days])

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto px-4 pb-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Zone Selector */}
      <button
        className="w-full flex items-center gap-2 mb-3 px-3 py-2.5 rounded-xl"
        style={{ background: 'rgba(17,17,24,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}
        onClick={() => setShowZonePicker(!showZonePicker)}
      >
        <MapPin className="h-4 w-4" style={{ color: '#d4af37' }} />
        <span className="text-xs flex-1 text-left" style={{ color: 'var(--qp-text, #ffffff)' }}>
          {currentZone ? `${currentZone.nameMs}, ${currentZone.stateMs}` : prayerZone}
        </span>
        <span
          className="text-[10px] px-2 py-0.5 rounded-full"
          style={{
            background: isFallback ? 'rgba(245,158,11,0.15)' : 'rgba(212,175,55,0.15)',
            color: isFallback ? '#fbbf24' : '#d4af37',
          }}
        >
          {isFallback ? 'Offline' : 'JAKIM'}
        </span>
        <ChevronDown
          className="h-3.5 w-3.5"
          style={{
            color: 'var(--qp-text-secondary, rgba(204,204,204,0.5))',
            transform: showZonePicker ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.2s',
          }}
        />
      </button>

      {/* Honest fallback banner */}
      {isFallback && !loading && (
        <div className="mb-3 rounded-xl p-3 bg-amber-500/10 border border-amber-500/30 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="text-[11px] text-amber-200 leading-relaxed">
            <strong className="font-semibold text-amber-300">Data Offline / Anggaran:</strong>{' '}
            {error || `Waktu solat dari sumber "${source || 'fallback'}" — bukan bacaan langsung e-Solat JAKIM bagi zon ${prayerZone}.`}
          </p>
        </div>
      )}

      {/* Zone Picker Dropdown */}
      <AnimatePresence>
        {showZonePicker && (
          <motion.div
            className="mb-4 rounded-xl overflow-hidden max-h-64 overflow-y-auto"
            style={{ background: 'rgba(17,17,24,0.98)', border: '1px solid rgba(255,255,255,0.12)' }}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            {Object.entries(zonesByState).map(([state, stateZones]) => (
              <div key={state}>
                <div className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider" style={{ color: '#d4af37', background: 'rgba(212,175,55,0.08)' }}>
                  {state}
                </div>
                {(stateZones ?? []).map(zone => (
                  <button
                    key={zone.code}
                    className="w-full flex items-center justify-between px-3 py-2 text-xs transition-colors hover:bg-white/5"
                    style={{
                      color: zone.code === prayerZone ? '#d4af37' : 'var(--qp-text, #ffffff)',
                      background: zone.code === prayerZone ? 'rgba(212,175,55,0.1)' : 'transparent',
                    }}
                    onClick={() => { setPrayerZone(zone.code); setShowZonePicker(false) }}
                  >
                    <span>{zone.nameMs}</span>
                    <span className="text-[10px]" style={{ color: 'var(--qp-text-muted, rgba(204,204,204,0.4))' }}>{zone.code}</span>
                  </button>
                ))}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Current/Next Prayer Highlight */}
      {prayerList[currentPrayerIdx] && (
        <motion.div
          className="rounded-xl p-5 mb-4 relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(212,175,55,0.12), rgba(17,17,24,0.95))',
            border: '1px solid rgba(212,175,55,0.28)',
          }}
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="absolute top-3 right-3 text-4xl opacity-20">
            {prayerList[currentPrayerIdx].icon}
          </div>
          <div className="text-xs font-medium mb-1" style={{ color: '#d4af37' }}>
            Solat Seterusnya
          </div>
          <div className="text-2xl font-bold" style={{ color: 'var(--qp-text, #ffffff)' }}>
            {prayerList[currentPrayerIdx].nameMs}
          </div>
          <div className="text-3xl font-bold mt-1 tabular-nums" style={{ color: '#d4af37' }}>
            {loading ? '...' : prayerList[currentPrayerIdx].time}
          </div>
          {livePrayers?.hijriDate && (
            <div className="text-[10px] mt-1.5" style={{ color: 'rgba(212,175,55,0.75)' }}>
              {livePrayers.hijriDate}
            </div>
          )}
        </motion.div>
      )}

      {/* All Prayer Times */}
      <div className="space-y-2">
        {prayerList.map((prayer, idx) => {
          const isCurrent = idx === currentPrayerIdx
          return (
            <motion.div
              key={prayer.name}
              className="flex items-center justify-between rounded-xl p-3.5"
              style={{
                background: isCurrent ? 'rgba(212,175,55,0.1)' : 'rgba(17,17,24,0.85)',
                border: isCurrent ? '1px solid rgba(212,175,55,0.3)' : '1px solid rgba(255,255,255,0.06)',
              }}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.04 }}
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">{prayer.icon}</span>
                <div>
                  <div className="text-sm font-medium" style={{ color: 'var(--qp-text, #ffffff)' }}>
                    {prayer.nameMs}
                  </div>
                  <div className="text-[10px]" style={{ color: 'var(--qp-text-secondary, rgba(204,204,204,0.5))' }}>
                    {prayer.name}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-bold tabular-nums" style={{ color: isCurrent ? '#d4af37' : 'var(--qp-text, #ffffff)' }}>
                  {loading ? '...' : prayer.time}
                </div>
                {isCurrent && (
                  <div className="text-[9px] px-1.5 py-0.5 rounded-full inline-block" style={{ background: 'rgba(212,175,55,0.18)', color: '#d4af37' }}>
                    Seterusnya
                  </div>
                )}
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Real 7-Day Logged Prayer History */}
      <div className="mt-4 rounded-xl p-3.5" style={{ background: 'rgba(17,17,24,0.85)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[11px] font-semibold text-white">Rekod Solat 7 Hari Lepas</span>
          <span className="text-[10px] tabular-nums" style={{ color: totalLoggedLast7 > 0 ? '#d4af37' : '#71717a' }}>
            {totalLoggedLast7}/35 direkod
          </span>
        </div>

        {totalLoggedLast7 === 0 ? (
          <p className="text-[11px] text-zinc-400 py-3 text-center">
            Belum ada rekod solat. Tanda solat anda di tab <strong className="text-zinc-200">Jejak</strong> untuk melihat statistik sebenar.
          </p>
        ) : (
          <div className="space-y-1.5">
            <div className="grid grid-cols-6 gap-1 text-[9px] text-zinc-500 text-center pb-1">
              <div className="text-left">Hari</div>
              {SOLAT_COLS.map(col => (
                <div key={col.key}>{col.label}</div>
              ))}
            </div>
            {last7Days.map(day => (
              <div key={day.key} className="grid grid-cols-6 gap-1 items-center text-center">
                <div className="text-[10px] text-zinc-400 text-left">{day.label}</div>
                {SOLAT_COLS.map(col => {
                  const done = Boolean(day.record?.solat[col.key])
                  return (
                    <div key={col.key} className="flex justify-center">
                      <div
                        className="w-2.5 h-2.5 rounded-full"
                        style={{
                          background: done ? '#d4af37' : 'rgba(255,255,255,0.08)',
                          border: done ? 'none' : '1px solid rgba(255,255,255,0.08)',
                        }}
                        title={`${day.key} · ${col.label}: ${done ? 'Selesai' : 'Belum direkod'}`}
                      />
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Source Info Badge */}
      <div className="mt-3 rounded-xl p-3" style={{ background: 'rgba(17,17,24,0.85)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="flex items-center gap-2 mb-1">
          <Shield className="h-3.5 w-3.5" style={{ color: isFallback ? '#fbbf24' : '#22c55e' }} />
          <span className="text-[10px] font-semibold" style={{ color: isFallback ? '#fbbf24' : '#22c55e' }}>
            {isFallback ? 'Mod Anggaran Offline' : 'Sumber: JAKIM e-Solat'}
          </span>
        </div>
        <p className="text-[10px] leading-relaxed text-zinc-400">
          Hukum fiqh mengikut mazhab Syafie. Rujuk mufti negeri untuk hukum rasmi.
        </p>
        <a
          href="https://www.islam.gov.my"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-[10px] mt-1 hover:underline text-[#d4af37]/80"
        >
          <ExternalLink className="h-2.5 w-2.5" /> Rujuk islam.gov.my
        </a>
      </div>
    </motion.div>
  )
}

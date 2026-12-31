'use client'

import { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  CheckCircle2,
  Circle,
  Sun,
  Moon,
  Sunrise,
  Sunset,
  Flame,
  AlertTriangle,
  CloudSun,
  Heart,
  PauseCircle,
} from 'lucide-react'
import { useQuranPulseStore, type IbadahRecord } from '@/stores/quranpulse-store'
import { usePrayerTimes } from './usePrayerTimes'
import { getLocalDateKey } from './qibla-utils'

type SolatKey = keyof IbadahRecord['solat']

const PRAYER_META: Array<{ id: SolatKey; name: string; icon: React.ReactNode }> = [
  { id: 'subuh', name: 'Subuh', icon: <Sunrise className="w-5 h-5" /> },
  { id: 'zohor', name: 'Zohor', icon: <Sun className="w-5 h-5" /> },
  { id: 'asar', name: 'Asar', icon: <CloudSun className="w-5 h-5" /> },
  { id: 'maghrib', name: 'Maghrib', icon: <Sunset className="w-5 h-5" /> },
  { id: 'isyak', name: 'Isyak', icon: <Moon className="w-5 h-5" /> },
]

const CARD_SURFACE = {
  background: 'var(--qp-card-bg, #0a0a0a)',
  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
} as const

export function TrackerView() {
  const ibadahRecords = useQuranPulseStore((s) => s.ibadahRecords)
  const updateIbadahSolat = useQuranPulseStore((s) => s.updateIbadahSolat)
  const updateIbadahPuasa = useQuranPulseStore((s) => s.updateIbadahPuasa)
  const uzurMode = useQuranPulseStore((s) => s.uzurMode)
  const toggleUzurMode = useQuranPulseStore((s) => s.toggleUzurMode)
  const streak = useQuranPulseStore((s) => s.streak)
  const qadhaPuasaEntries = useQuranPulseStore((s) => s.qadhaPuasaEntries)
  const setIbadahTargetView = useQuranPulseStore((s) => s.setIbadahTargetView)
  const { livePrayers, loading, isFallback, prayerZone, currentZone } = usePrayerTimes()

  const qadhaRemaining = useMemo(() => {
    let owed = 0
    let done = 0
    for (const e of qadhaPuasaEntries) {
      if (e.type === 'owed') owed += e.days
      else done += e.days
    }
    return Math.max(0, owed - done)
  }, [qadhaPuasaEntries])

  const todayKey = useMemo(() => getLocalDateKey(new Date()), [])
  const record: IbadahRecord = ibadahRecords[todayKey] || {
    date: todayKey,
    solat: { subuh: false, zohor: false, asar: false, maghrib: false, isyak: false },
    puasa: 'none',
  }

  const timeMap: Record<SolatKey, string> = {
    subuh: livePrayers?.fajr || '--:--',
    zohor: livePrayers?.dhuhr || '--:--',
    asar: livePrayers?.asr || '--:--',
    maghrib: livePrayers?.maghrib || '--:--',
    isyak: livePrayers?.isha || '--:--',
  }

  const completedCount = Object.values(record.solat).filter(Boolean).length
  const progress = (completedCount / PRAYER_META.length) * 100

  const togglePrayer = (id: SolatKey) => {
    updateIbadahSolat(todayKey, id, !record.solat[id])
  }

  const cyclePuasa = () => {
    const next: IbadahRecord['puasa'] =
      record.puasa === 'none' ? 'sunat' : record.puasa === 'sunat' ? 'fardu' : 'none'
    updateIbadahPuasa(todayKey, next)
  }

  const puasaLabel =
    record.puasa === 'fardu'
      ? 'Puasa Fardu'
      : record.puasa === 'sunat'
        ? 'Puasa Sunat'
        : 'Tidak Berpuasa'

  return (
    <div
      className="qp-scroll flex-1 overflow-y-auto px-4 pb-12 pt-3"
      style={{ color: 'var(--qp-text, #f4f4f5)' }}
    >
      <div className="flex flex-col gap-4">
        {/* Header Hero Bento */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-v7 relative overflow-hidden rounded-2xl border p-4"
          style={CARD_SURFACE}
        >
          <div className="relative z-10">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h2 className="text-lg font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                Ibadah Harian
              </h2>
              <span
                className="text-xs font-medium px-2.5 py-0.5 rounded-full border shrink-0"
                style={{
                  background: 'var(--qp-surface-subtle, var(--qp-bg-medium, #141417))',
                  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.1))',
                  color: 'var(--qp-text-secondary, #a1a1aa)',
                }}
              >
                {currentZone ? currentZone.nameMs : prayerZone}
              </span>
            </div>
            <p className="text-xs mb-3.5" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              {completedCount}/5 solat fardu direkodkan · {todayKey}
            </p>

            {/* Progress Bar */}
            <div className="flex items-center gap-3">
              <div
                className="flex-1 h-2 rounded-full overflow-hidden border"
                style={{
                  background: 'var(--qp-surface-subtle, var(--qp-bg-medium, #141417))',
                  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                }}
              >
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: 'var(--qp-gold, #d4af37)' }}
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.45, type: 'spring' }}
                />
              </div>
              <span
                className="text-xs font-bold tabular-nums"
                style={{ color: 'var(--qp-gold, #d4af37)' }}
              >
                {Math.round(progress)}%
              </span>
            </div>
          </div>
        </motion.div>

        {/* Honest fallback banner */}
        {isFallback && !loading && (
          <div
            className="rounded-xl p-3 border flex items-center gap-2 text-xs"
            style={{
              background: 'color-mix(in srgb, #f59e0b 12%, var(--qp-card-bg, #0a0a0a))',
              borderColor: 'color-mix(in srgb, #f59e0b 40%, transparent)',
              color: 'var(--qp-text, #f4f4f5)',
            }}
          >
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Waktu solat menggunakan anggaran offline (API JAKIM tidak tersedia).</span>
          </div>
        )}

        {/* Mod Uzur / Haid (Pause Prayer Streak — 100% Local) */}
        <div
          className="rounded-2xl border p-4 transition-all"
          style={
            uzurMode.active
              ? {
                  background: 'color-mix(in srgb, #f43f5e 12%, var(--qp-card-bg, #0a0a0a))',
                  borderColor: 'color-mix(in srgb, #f43f5e 45%, transparent)',
                }
              : CARD_SURFACE
          }
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className="p-2.5 rounded-xl shrink-0"
                style={{
                  background: uzurMode.active
                    ? 'color-mix(in srgb, #f43f5e 18%, transparent)'
                    : 'var(--qp-surface-subtle, var(--qp-bg-medium, #141417))',
                  color: uzurMode.active ? '#e11d48' : 'var(--qp-text-secondary, #a1a1aa)',
                }}
              >
                {uzurMode.active ? (
                  <PauseCircle className="w-5 h-5" />
                ) : (
                  <Heart className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-sm" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                    Mod Uzur / Haid
                  </h3>
                  {uzurMode.active && (
                    <span className="rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-xs font-semibold text-rose-600 dark:text-rose-200">
                      Streak Dijeda ({uzurMode.pausedStreakValue ?? streak} hari)
                    </span>
                  )}
                </div>
                <p
                  className="text-xs mt-0.5 leading-relaxed"
                  style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                >
                  {uzurMode.active
                    ? `Aktif sejak ${uzurMode.startedDate || todayKey}. Streak solat anda kekal terpelihara (100% lokal).`
                    : "Jedakan streak solat semasa uzur syar'ie tanpa hilang rekod istiqamah (simpanan lokal)."}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={uzurMode.active}
              onClick={() => toggleUzurMode(todayKey)}
              className="relative flex h-11 w-14 shrink-0 items-center rounded-full border p-1 transition-colors cursor-pointer"
              style={{
                background: uzurMode.active
                  ? 'color-mix(in srgb, #f43f5e 28%, transparent)'
                  : 'var(--qp-surface-subtle, var(--qp-bg-medium, #141417))',
                borderColor: uzurMode.active
                  ? '#f43f5e'
                  : 'var(--qp-border, rgba(255, 255, 255, 0.15))',
              }}
              aria-label="Aktifkan Mod Uzur atau Haid untuk jeda streak solat"
            >
              <span
                className={`h-7 w-7 rounded-full transition-transform ${
                  uzurMode.active ? 'translate-x-5' : 'translate-x-0'
                }`}
                style={{
                  background: uzurMode.active
                    ? '#f43f5e'
                    : 'var(--qp-text-secondary, #71717a)',
                }}
              />
            </button>
          </div>
          {uzurMode.active && (
            <button
              type="button"
              onClick={() => setIbadahTargetView('qadha')}
              className="qp-press mt-3 flex min-h-[44px] w-full items-center justify-center rounded-xl border px-3 text-xs font-semibold cursor-pointer"
              style={{
                background: 'var(--qp-card-bg, #0a0a0a)',
                borderColor: 'color-mix(in srgb, #f43f5e 40%, transparent)',
                color: 'var(--qp-text, #f4f4f5)',
              }}
            >
              Buka Penjejak Qadha Puasa (Baki: {qadhaRemaining} hari)
            </button>
          )}
        </div>

        {/* Puasa Tracker Bento */}
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
          whileTap={{ scale: 0.98 }}
          onClick={cyclePuasa}
          className="flex min-h-[60px] items-center justify-between p-4 rounded-2xl border transition-all duration-200 cursor-pointer"
          style={
            record.puasa !== 'none'
              ? {
                  background:
                    'color-mix(in srgb, var(--qp-gold, #d4af37) 14%, var(--qp-card-bg, #0a0a0a))',
                  borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 45%, transparent)',
                }
              : CARD_SURFACE
          }
        >
          <div className="flex items-center gap-3.5">
            <div
              className="p-2.5 rounded-xl"
              style={{
                background:
                  record.puasa !== 'none'
                    ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 18%, transparent)'
                    : 'var(--qp-surface-subtle, var(--qp-bg-medium, #141417))',
                color:
                  record.puasa !== 'none'
                    ? 'var(--qp-gold, #d4af37)'
                    : 'var(--qp-text-secondary, #a1a1aa)',
              }}
            >
              <Flame className="w-5 h-5" />
            </div>
            <div className="text-left">
              <h3 className="font-semibold text-sm" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                {puasaLabel}
              </h3>
              <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                Ketik untuk tukar: Tiada / Sunat / Fardu
              </p>
            </div>
          </div>
          <div>
            {record.puasa !== 'none' ? (
              <CheckCircle2 className="w-6 h-6" style={{ color: 'var(--qp-gold, #d4af37)' }} />
            ) : (
              <Circle className="w-6 h-6" style={{ color: 'var(--qp-text-muted, #71717a)' }} />
            )}
          </div>
        </motion.button>

        {/* Solat 5 Waktu Bento List */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl border overflow-hidden"
          style={CARD_SURFACE}
        >
          <div
            className="px-4 py-3 border-b flex items-center justify-between"
            style={{ borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))' }}
          >
            <h3 className="font-semibold text-sm" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              Solat Fardu
            </h3>
            <span className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              {loading ? 'Memuat waktu...' : isFallback ? 'Anggaran Offline' : 'JAKIM e-Solat'}
            </span>
          </div>

          <div className="flex flex-col">
            {PRAYER_META.map((prayer, index) => {
              const isCompleted = record.solat[prayer.id]
              return (
                <motion.button
                  key={prayer.id}
                  type="button"
                  onClick={() => togglePrayer(prayer.id)}
                  whileTap={{ scale: 0.99 }}
                  className="flex min-h-[56px] items-center justify-between px-4 py-3 transition-colors cursor-pointer"
                  style={{
                    borderBottom:
                      index !== PRAYER_META.length - 1
                        ? '1px solid var(--qp-border, rgba(255, 255, 255, 0.08))'
                        : 'none',
                  }}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      style={{
                        color: isCompleted
                          ? 'var(--qp-gold, #d4af37)'
                          : 'var(--qp-text-secondary, #a1a1aa)',
                      }}
                    >
                      {prayer.icon}
                    </div>
                    <div className="text-left">
                      <div
                        className="font-semibold text-sm"
                        style={{ color: 'var(--qp-text, #f4f4f5)' }}
                      >
                        {prayer.name}
                      </div>
                      <div
                        className="text-xs mt-0.5 tabular-nums"
                        style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                      >
                        {loading ? '...' : timeMap[prayer.id]}
                      </div>
                    </div>
                  </div>
                  <div>
                    {isCompleted ? (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring' }}
                      >
                        <CheckCircle2 className="w-6 h-6" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                      </motion.div>
                    ) : (
                      <Circle className="w-6 h-6" style={{ color: 'var(--qp-text-muted, #71717a)' }} />
                    )}
                  </div>
                </motion.button>
              )
            })}
          </div>
        </motion.div>
      </div>
    </div>
  )
}


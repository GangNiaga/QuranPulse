'use client'

import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, Circle, Sun, Moon, Sunrise, Sunset, Flame, AlertTriangle, CloudSun, Heart, PauseCircle } from 'lucide-react'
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

export function TrackerView() {
  const {
    ibadahRecords,
    updateIbadahSolat,
    updateIbadahPuasa,
    uzurMode,
    toggleUzurMode,
    streak,
    qadhaPuasaEntries,
    setIbadahTargetView,
  } = useQuranPulseStore()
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
    <div className="qp-scroll flex-1 overflow-y-auto px-4 pb-6 pt-4">
      <div className="flex flex-col gap-4">
        {/* Header Hero Bento */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl border border-white/10 p-5"
          style={{ background: 'linear-gradient(145deg, rgba(17,17,20,0.92) 0%, rgba(24,24,27,0.95) 100%)' }}
        >
          <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full opacity-15 blur-3xl pointer-events-none" style={{ background: '#d4af37' }} />

          <div className="relative z-10">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h2 className="text-xl font-bold text-white">Ibadah Harian</h2>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-zinc-300">
                {currentZone ? currentZone.nameMs : prayerZone}
              </span>
            </div>
            <p className="text-xs text-zinc-400 mb-4">
              {completedCount}/5 solat fardu direkodkan · {todayKey}
            </p>

            {/* Progress Bar */}
            <div className="flex items-center gap-4">
              <div className="flex-1 h-2 rounded-full bg-black/50 overflow-hidden border border-white/5">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: 'linear-gradient(90deg, #d4af37, #f3e5ab)' }}
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.5, type: 'spring' }}
                />
              </div>
              <span className="text-xs font-semibold tabular-nums" style={{ color: '#d4af37' }}>
                {Math.round(progress)}%
              </span>
            </div>
          </div>
        </motion.div>

        {/* Honest fallback banner */}
        {isFallback && !loading && (
          <div className="rounded-xl p-3 bg-amber-500/10 border border-amber-500/30 flex items-center gap-2 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Waktu solat menggunakan anggaran offline (API JAKIM tidak tersedia).</span>
          </div>
        )}

        {/* Mod Uzur / Haid (Pause Prayer Streak — 100% Local) */}
        <div
          className={`rounded-2xl border p-4 transition-all ${
            uzurMode.active
              ? 'border-rose-400/45 bg-rose-500/10'
              : 'border-white/10 bg-[#111114]'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`p-2.5 rounded-xl shrink-0 ${
                  uzurMode.active
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'bg-white/5 text-zinc-400'
                }`}
              >
                {uzurMode.active ? <PauseCircle className="w-5 h-5" /> : <Heart className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-sm text-white">Mod Uzur / Haid</h3>
                  {uzurMode.active && (
                    <span className="rounded-full border border-rose-400/40 bg-rose-500/20 px-2 py-0.5 text-[11px] font-semibold text-rose-200">
                      Streak Dijeda ({uzurMode.pausedStreakValue ?? streak} hari)
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                  {uzurMode.active
                    ? `Aktif sejak ${uzurMode.startedDate || todayKey}. Streak solat anda kekal terpelihara (100% lokal).`
                    : 'Jedakan streak solat semasa uzur syar\'ie tanpa hilang rekod istiqamah (simpanan lokal).'}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={uzurMode.active}
              onClick={() => toggleUzurMode(todayKey)}
              className={`relative flex h-11 w-14 shrink-0 items-center rounded-full border p-1 transition-colors cursor-pointer ${
                uzurMode.active ? 'border-rose-400 bg-rose-500/30' : 'border-white/15 bg-zinc-900'
              }`}
              aria-label="Aktifkan Mod Uzur atau Haid untuk jeda streak solat"
            >
              <span
                className={`h-7 w-7 rounded-full transition-transform ${
                  uzurMode.active ? 'translate-x-5 bg-rose-300' : 'translate-x-0 bg-zinc-500'
                }`}
              />
            </button>
          </div>
          {uzurMode.active && (
            <button
              type="button"
              onClick={() => setIbadahTargetView('qadha')}
              className="mt-3 flex min-h-[44px] w-full items-center justify-center rounded-xl border border-rose-400/35 bg-black/40 px-3 text-xs font-semibold text-rose-200 hover:bg-black/60 cursor-pointer"
            >
              Buka Penjejak Qadha Puasa (Baki: {qadhaRemaining} hari)
            </button>
          )}
        </div>

        {/* Puasa Tracker Bento */}
        <motion.button
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          onClick={cyclePuasa}
          className={`flex items-center justify-between p-4 rounded-2xl border transition-all duration-200 ${
            record.puasa !== 'none' ? 'border-[#d4af37]/30 bg-[#d4af37]/10' : 'border-white/10 bg-[#111114]'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div className={`p-2.5 rounded-xl ${record.puasa !== 'none' ? 'bg-[#d4af37]/20 text-[#d4af37]' : 'bg-white/5 text-zinc-400'}`}>
              <Flame className="w-5 h-5" />
            </div>
            <div className="text-left">
              <h3 className="font-semibold text-sm text-white">{puasaLabel}</h3>
              <p className="text-[11px] text-zinc-400">Ketik untuk tukar: Tiada / Sunat / Fardu</p>
            </div>
          </div>
          <div>
            {record.puasa !== 'none' ? (
              <CheckCircle2 className="w-6 h-6 text-[#d4af37]" />
            ) : (
              <Circle className="w-6 h-6 text-zinc-600" />
            )}
          </div>
        </motion.button>

        {/* Solat 5 Waktu Bento List */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.14 }}
          className="rounded-2xl border border-white/10 bg-[#111114] overflow-hidden"
        >
          <div className="px-5 py-3.5 border-b border-white/5 flex items-center justify-between">
            <h3 className="font-semibold text-white text-sm">Solat Fardu</h3>
            <span className="text-[10px] text-zinc-400">
              {loading ? 'Memuat waktu...' : isFallback ? 'Anggaran Offline' : 'JAKIM e-Solat'}
            </span>
          </div>

          <div className="flex flex-col">
            {PRAYER_META.map((prayer, index) => {
              const isCompleted = record.solat[prayer.id]
              return (
                <motion.button
                  key={prayer.id}
                  onClick={() => togglePrayer(prayer.id)}
                  whileHover={{ backgroundColor: 'rgba(255,255,255,0.02)' }}
                  whileTap={{ scale: 0.99 }}
                  className={`flex items-center justify-between p-4 px-5 transition-colors ${index !== PRAYER_META.length - 1 ? 'border-b border-white/5' : ''}`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`transition-colors ${isCompleted ? 'text-[#d4af37]' : 'text-zinc-500'}`}>
                      {prayer.icon}
                    </div>
                    <div className="text-left">
                      <div className={`font-medium text-sm transition-colors ${isCompleted ? 'text-white' : 'text-zinc-300'}`}>
                        {prayer.name}
                      </div>
                      <div className="text-xs text-zinc-500 mt-0.5 tabular-nums">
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
                        <CheckCircle2 className="w-6 h-6 text-[#d4af37]" />
                      </motion.div>
                    ) : (
                      <Circle className="w-6 h-6 text-zinc-600" />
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

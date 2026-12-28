'use client'

import { useMemo, useState, useSyncExternalStore } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MapPin,
  ChevronDown,
  Shield,
  ExternalLink,
  AlertTriangle,
  Navigation,
  Compass,
  CheckCircle2,
  BookOpen,
  Loader2,
  Home,
} from 'lucide-react'
import { useQuranPulseStore, type IbadahRecord } from '@/stores/quranpulse-store'
import {
  MARHALAH_TWO_KM,
  MUSAFIR_HOME_ZONE_STORAGE_KEY,
  JAMAK_QASAR_GUIDE,
  JAMAK_QASAR_SOURCE_CITATION,
  evaluateMusafirEligibility,
} from '@/lib/musafir-utils'
import { usePrayerTimes } from './usePrayerTimes'
import { getLocalDateKey, JAKIM_ZONE_COORDS } from './qibla-utils'

const homeZoneListeners = new Set<() => void>()

function subscribeHomeZone(callback: () => void) {
  homeZoneListeners.add(callback)
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', callback)
  }
  return () => {
    homeZoneListeners.delete(callback)
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', callback)
    }
  }
}

function getHomeZoneSnapshot(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(MUSAFIR_HOME_ZONE_STORAGE_KEY)
  } catch {
    return null
  }
}

function getHomeZoneServerSnapshot(): string | null {
  return null
}

function persistHomeZone(zoneCode: string) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(MUSAFIR_HOME_ZONE_STORAGE_KEY, zoneCode)
  } catch {
    // Ignore storage quota or private-mode restriction
  }
  homeZoneListeners.forEach(listener => listener())
}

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
    zones, showZonePicker, setShowZonePicker,
    currentPrayerIdx, prayerList,
    currentZone, zonesByState,
  } = usePrayerTimes()

  const ibadahRecords = useQuranPulseStore(s => s.ibadahRecords)

  const storedHomeZone = useSyncExternalStore(
    subscribeHomeZone,
    getHomeZoneSnapshot,
    getHomeZoneServerSnapshot
  )
  const homeZoneCode =
    storedHomeZone && JAKIM_ZONE_COORDS[storedHomeZone] ? storedHomeZone : prayerZone

  const [showMusafirCard, setShowMusafirCard] = useState(false)
  const [showHomeZoneEditor, setShowHomeZoneEditor] = useState(false)
  const [showJamakGuide, setShowJamakGuide] = useState(false)
  const [gpsState, setGpsState] = useState<'idle' | 'locating' | 'success' | 'error'>('idle')
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [gpsError, setGpsError] = useState<string | null>(null)

  const homeZoneInfo = useMemo(
    () => zones.find(z => z.code === homeZoneCode),
    [zones, homeZoneCode]
  )

  const musafirEval = useMemo(() => {
    if (!gpsCoords) return null
    return evaluateMusafirEligibility(homeZoneCode, gpsCoords.lat, gpsCoords.lng)
  }, [gpsCoords, homeZoneCode])

  const nearestZoneInfo = useMemo(() => {
    if (!musafirEval) return null
    return zones.find(z => z.code === musafirEval.nearestZoneCode) ?? null
  }, [zones, musafirEval])

  const handleDetectGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsState('error')
      setGpsError('Pelayar atau peranti ini tidak menyokong pengesanan lokasi GPS.')
      return
    }

    setGpsState('locating')
    setGpsError(null)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        })
        setGpsState('success')
        setGpsError(null)
      },
      (geoError) => {
        setGpsState('error')
        if (geoError.code === 1) {
          setGpsError('Kebenaran lokasi ditolak. Sila benarkan akses lokasi di pelayar dan cuba semula.')
        } else if (geoError.code === 2) {
          setGpsError('Isyarat GPS tidak tersedia buat masa ini. Pastikan GPS peranti dihidupkan.')
        } else if (geoError.code === 3) {
          setGpsError('Tempoh carian lokasi tamat. Sila cuba lagi di kawasan terbuka.')
        } else {
          setGpsError('Gagal mengesan lokasi GPS. Sila pilih zon secara manual atau cuba semula.')
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 60000,
      }
    )
  }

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

      {/* Mod Musafir & Auto-Zon GPS (Collapsible Calm OLED Card) */}
      <div
        className="mb-3 rounded-xl overflow-hidden"
        style={{ background: 'rgba(17,17,24,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}
      >
        <button
          type="button"
          className="w-full flex items-center gap-2 px-3 py-2.5 text-left"
          onClick={() => setShowMusafirCard(prev => !prev)}
          aria-expanded={showMusafirCard}
        >
          <Compass className="h-4 w-4 shrink-0" style={{ color: '#d4af37' }} />
          <span className="text-xs font-medium flex-1 min-w-0 truncate text-white">
            Mod Musafir &amp; Auto-Zon GPS
          </span>
          <span
            className="text-[10px] px-2 py-0.5 rounded-full shrink-0"
            style={{
              background: musafirEval
                ? musafirEval.isEligibleJamakQasar
                  ? 'rgba(34,197,94,0.16)'
                  : 'rgba(245,158,11,0.15)'
                : 'rgba(255,255,255,0.06)',
              color: musafirEval
                ? musafirEval.isEligibleJamakQasar
                  ? '#4ade80'
                  : '#fbbf24'
                : 'rgba(212,175,55,0.85)',
            }}
          >
            {musafirEval
              ? musafirEval.isEligibleJamakQasar
                ? 'Layak Qasar'
                : '< 81 km'
              : `${MARHALAH_TWO_KM} km`}
          </span>
          <ChevronDown
            className="h-3.5 w-3.5 shrink-0"
            style={{
              color: 'var(--qp-text-secondary, rgba(204,204,204,0.5))',
              transform: showMusafirCard ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.2s',
            }}
          />
        </button>

        <AnimatePresence initial={false}>
          {showMusafirCard && (
            <motion.div
              className="overflow-hidden border-t border-white/10"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="p-3 space-y-3">
                {/* Home Zone Row */}
                <div className="rounded-lg p-2.5 bg-black/40 border border-white/8 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Home className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      <span className="text-[11px] text-zinc-400 shrink-0">Zon Asal:</span>
                      <span className="text-[11px] font-medium text-white truncate">
                        {homeZoneInfo ? `${homeZoneInfo.nameMs} (${homeZoneCode})` : homeZoneCode}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="text-[10px] px-2 py-1 rounded-md shrink-0 font-medium transition-colors"
                      style={{
                        background: 'rgba(212,175,55,0.14)',
                        color: '#d4af37',
                        border: '1px solid rgba(212,175,55,0.28)',
                      }}
                      onClick={() => setShowHomeZoneEditor(prev => !prev)}
                    >
                      Tetapkan Zon Asal
                    </button>
                  </div>

                  {showHomeZoneEditor && (
                    <div className="pt-1.5 border-t border-white/8 space-y-2">
                      <label htmlFor="musafir-home-zone-select" className="sr-only">
                        Pilih Zon Asal Bermastautin
                      </label>
                      <select
                        id="musafir-home-zone-select"
                        value={homeZoneCode}
                        onChange={(e) => {
                          persistHomeZone(e.target.value)
                          setShowHomeZoneEditor(false)
                        }}
                        className="w-full max-w-full rounded-lg px-2.5 py-2 text-xs bg-[#0b0b10] text-white border border-white/15 focus:outline-none focus:border-[#d4af37]"
                      >
                        {Object.entries(zonesByState).map(([state, stateZones]) => (
                          <optgroup key={state} label={state} className="bg-[#0b0b10] text-zinc-300">
                            {(stateZones ?? []).map(zone => (
                              <option key={zone.code} value={zone.code} className="bg-[#0b0b10] text-white">
                                {zone.nameMs} ({zone.code})
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                      {homeZoneCode !== prayerZone && (
                        <button
                          type="button"
                          className="w-full text-[11px] py-1.5 px-2.5 rounded-lg text-zinc-200 bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                          onClick={() => {
                            persistHomeZone(prayerZone)
                            setShowHomeZoneEditor(false)
                          }}
                        >
                          Guna Zon Semasa ({prayerZone}) sebagai Zon Asal
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* GPS Detection Trigger (User-Click Only) */}
                <button
                  type="button"
                  onClick={handleDetectGps}
                  disabled={gpsState === 'locating'}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60"
                  style={{
                    background: 'rgba(212,175,55,0.16)',
                    color: '#f3d46b',
                    border: '1px solid rgba(212,175,55,0.35)',
                  }}
                >
                  {gpsState === 'locating' ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                      <span>Mengesan Lokasi GPS...</span>
                    </>
                  ) : (
                    <>
                      <Navigation className="h-3.5 w-3.5 shrink-0" />
                      <span>Kesan Zon GPS Sekarang</span>
                    </>
                  )}
                </button>

                {/* GPS Error Feedback */}
                {gpsState === 'error' && gpsError && (
                  <div className="rounded-lg p-2.5 bg-amber-500/10 border border-amber-500/30 flex items-start gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-[11px] text-amber-200 leading-relaxed break-words min-w-0">
                      {gpsError}
                    </p>
                  </div>
                )}

                {/* GPS Success & Musafir Eligibility Result */}
                {musafirEval && (
                  <div className="rounded-lg p-3 bg-black/45 border border-white/10 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] text-zinc-400">Zon JAKIM Terdekat</div>
                        <div className="text-xs font-semibold text-white break-words">
                          {nearestZoneInfo
                            ? `${nearestZoneInfo.nameMs}, ${nearestZoneInfo.stateMs}`
                            : musafirEval.nearestZoneLabel}{' '}
                          <span className="text-[#d4af37]">({musafirEval.nearestZoneCode})</span>
                        </div>
                      </div>

                      {prayerZone === musafirEval.nearestZoneCode ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-1 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0">
                          <CheckCircle2 className="h-3 w-3" />
                          Zon Aktif
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPrayerZone(musafirEval.nearestZoneCode)}
                          className="text-[11px] font-semibold px-2.5 py-1.5 rounded-md shrink-0 transition-colors"
                          style={{
                            background: '#d4af37',
                            color: '#0a0a0f',
                          }}
                        >
                          Tukar ke Zon {musafirEval.nearestZoneCode}
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/8">
                      <div className="rounded-md p-2 bg-white/[0.03] border border-white/6 min-w-0">
                        <div className="text-[10px] text-zinc-400">Jarak dari Zon Asal</div>
                        <div className="text-sm font-bold tabular-nums text-white mt-0.5">
                          {musafirEval.distanceKm.toFixed(1)} km
                        </div>
                      </div>
                      <div className="rounded-md p-2 bg-white/[0.03] border border-white/6 min-w-0">
                        <div className="text-[10px] text-zinc-400">Had 2 Marhalah</div>
                        <div className="text-sm font-bold tabular-nums text-[#d4af37] mt-0.5">
                          &gt;= {musafirEval.thresholdKm} km
                        </div>
                      </div>
                    </div>

                    <div
                      className="rounded-md px-2.5 py-2 flex items-start gap-2"
                      style={{
                        background: musafirEval.isEligibleJamakQasar
                          ? 'rgba(34,197,94,0.12)'
                          : 'rgba(245,158,11,0.1)',
                        border: musafirEval.isEligibleJamakQasar
                          ? '1px solid rgba(34,197,94,0.3)'
                          : '1px solid rgba(245,158,11,0.28)',
                      }}
                    >
                      {musafirEval.isEligibleJamakQasar ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 space-y-0.5">
                        <div
                          className="text-[11px] font-semibold"
                          style={{
                            color: musafirEval.isEligibleJamakQasar ? '#4ade80' : '#fbbf24',
                          }}
                        >
                          {musafirEval.isEligibleJamakQasar
                            ? `Layak Jamak & Qasar (>= ${MARHALAH_TWO_KM} km)`
                            : `Belum Capai 2 Marhalah (< ${MARHALAH_TWO_KM} km)`}
                        </div>
                        <p className="text-[10px] text-zinc-300 leading-relaxed break-words">
                          {musafirEval.summaryMs}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Collapsible Offline Panduan Jamak & Qasar */}
                <div className="rounded-lg border border-white/8 bg-black/30 overflow-hidden">
                  <button
                    type="button"
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-2 text-left"
                    onClick={() => setShowJamakGuide(prev => !prev)}
                    aria-expanded={showJamakGuide}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#d4af37]" />
                      <span className="text-[11px] font-medium text-zinc-200 truncate">
                        Panduan Ringkas Jamak &amp; Qasar (Offline)
                      </span>
                    </span>
                    <ChevronDown
                      className="h-3.5 w-3.5 shrink-0 text-zinc-400"
                      style={{
                        transform: showJamakGuide ? 'rotate(180deg)' : 'none',
                        transition: 'transform 0.2s',
                      }}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {showJamakGuide && (
                      <motion.div
                        className="overflow-hidden border-t border-white/8"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className="p-2.5 space-y-2.5">
                          {JAMAK_QASAR_GUIDE.map(section => (
                            <div
                              key={section.id}
                              className="rounded-md p-2.5 bg-white/[0.02] border border-white/6 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <h4 className="text-[11px] font-semibold text-white leading-snug min-w-0 break-words">
                                  {section.titleMs}
                                </h4>
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#d4af37]/15 text-[#d4af37] shrink-0 font-medium">
                                  {section.badgeMs}
                                </span>
                              </div>
                              <ul className="space-y-1 pl-3.5 list-disc text-[10px] text-zinc-300 leading-relaxed">
                                {section.pointsMs.map((point, idx) => (
                                  <li key={idx} className="break-words">
                                    {point}
                                  </li>
                                ))}
                              </ul>
                              <div className="text-[9px] text-zinc-500 pt-0.5">
                                {section.referenceMs}
                              </div>
                            </div>
                          ))}

                          <div className="pt-1 text-[10px] text-zinc-400 leading-relaxed space-y-1">
                            <p>{JAMAK_QASAR_SOURCE_CITATION.noteMs}</p>
                            <a
                              href={JAMAK_QASAR_SOURCE_CITATION.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#d4af37]/85 hover:underline"
                            >
                              <ExternalLink className="h-2.5 w-2.5" />
                              Rujuk {JAMAK_QASAR_SOURCE_CITATION.authorityMs}
                            </a>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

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

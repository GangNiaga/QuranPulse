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
  Sunrise,
  Sun,
  Sunset,
  Moon,
  Sparkles,
  RefreshCw,
} from 'lucide-react'
import { useQuranPulseStore, type IbadahRecord } from '@/stores/quranpulse-store'
import { PRAYER_TIMES_ERROR_MESSAGE_MS } from '@/lib/jakim-service'
import {
  MARHALAH_TWO_KM,
  MUSAFIR_HOME_ZONE_STORAGE_KEY,
  MUSAFIR_GUIDE_TITLE_MS,
  SYAFII_MUSAFIR_CHECKLIST,
  MUSAFIR_CONSULTATION_NOTE_MS,
  JAMAK_QASAR_GUIDE,
  JAMAK_QASAR_SOURCE_CITATION,
  buildMusafirGuidance,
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
    livePrayers, loading, isFallback, error, retryFetch,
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
  const [showQunutGuide, setShowQunutGuide] = useState(false)
  const [gpsState, setGpsState] = useState<'idle' | 'locating' | 'success' | 'error'>('idle')
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [gpsError, setGpsError] = useState<string | null>(null)

  const homeZoneInfo = useMemo(
    () => zones.find(z => z.code === homeZoneCode),
    [zones, homeZoneCode]
  )

  const musafirEval = useMemo(() => {
    if (!gpsCoords) return null
    return buildMusafirGuidance(homeZoneCode, gpsCoords.lat, gpsCoords.lng)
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

      {/* Honest failure banner (zero fake fallback times) */}
      {(error || (!loading && !livePrayers)) && (
        <div className="mb-3 rounded-xl p-3.5 bg-amber-500/10 border border-amber-500/35 space-y-2.5">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-200 leading-relaxed">
              <strong className="block font-semibold text-amber-300">
                {error || PRAYER_TIMES_ERROR_MESSAGE_MS}
              </strong>
              <span className="text-[11px] text-amber-200/80">
                Waktu solat tidak direka apabila sambungan gagal. Sila semak sambungan internet anda.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void retryFetch()}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/20 text-xs font-semibold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Cuba Semula
          </button>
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

      {/* Panduan Musafir (Mazhab Syafi'i) — Informative Checklist, Zero Automated Hukum Verdict */}
      <div
        className="mb-3 rounded-xl overflow-hidden"
        style={{ background: 'rgba(17,17,24,0.9)', border: '1px solid rgba(255,255,255,0.08)' }}
      >
        <button
          type="button"
          className="w-full min-h-[44px] flex items-center gap-2 px-3 py-2.5 text-left cursor-pointer"
          onClick={() => setShowMusafirCard(prev => !prev)}
          aria-expanded={showMusafirCard}
        >
          <Compass className="h-4 w-4 shrink-0" style={{ color: '#d4af37' }} />
          <span className="text-xs font-medium flex-1 min-w-0 truncate text-white">
            {MUSAFIR_GUIDE_TITLE_MS}
          </span>
          <span
            className="text-[11px] px-2 py-0.5 rounded-full shrink-0"
            style={{
              background: 'rgba(212,175,55,0.12)',
              color: '#d4af37',
            }}
          >
            {musafirEval
              ? `~${musafirEval.straightLineDistanceKm.toFixed(0)} km`
              : `>= ${MARHALAH_TWO_KM} km`}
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
                        <div className="text-[11px] text-zinc-400">Anggaran Garis Lurus</div>
                        <div className="text-sm font-bold tabular-nums text-white mt-0.5">
                          {musafirEval.straightLineDistanceKm.toFixed(1)} km
                        </div>
                      </div>
                      <div className="rounded-md p-2 bg-white/[0.03] border border-white/6 min-w-0">
                        <div className="text-[11px] text-zinc-400">Rujukan 2 Marhalah</div>
                        <div className="text-sm font-bold tabular-nums text-[#d4af37] mt-0.5">
                          &gt;= {musafirEval.thresholdKm} km
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#d4af37]/25 bg-[#d4af37]/8 px-3 py-2.5 space-y-1">
                      <div className="text-xs font-semibold text-[#d4af37]">
                        Panduan Jarak (Bukan Keputusan Hukum Automatik)
                      </div>
                      <p className="text-xs text-zinc-200 leading-relaxed break-words">
                        {musafirEval.summaryMs}
                      </p>
                    </div>
                  </div>
                )}

                {/* Senarai Semak 4 Syarat Sah Musafir (Mazhab Al-Syafi'i) */}
                <div className="rounded-lg border border-white/10 bg-black/45 p-3 space-y-2">
                  <div className="text-xs font-semibold text-[#d4af37]">
                    Senarai Semak Syarat Sah Musafir (Mazhab Al-Syafi&apos;i)
                  </div>
                  <ul className="space-y-2">
                    {(musafirEval?.checklist ?? SYAFII_MUSAFIR_CHECKLIST).map((item) => (
                      <li
                        key={item.id}
                        className="rounded-lg border border-white/8 bg-zinc-950/90 p-2.5 space-y-0.5"
                      >
                        <div className="flex items-start gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#d4af37] shrink-0 mt-0.5" />
                          <span className="text-xs font-semibold text-zinc-100 leading-snug">
                            {item.titleMs}
                          </span>
                        </div>
                        <p className="pl-5 text-xs text-zinc-400 leading-relaxed">
                          {item.detailMs}
                        </p>
                      </li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-zinc-400 leading-relaxed border-t border-white/8 pt-2">
                    {musafirEval?.consultationNoteMs ?? MUSAFIR_CONSULTATION_NOTE_MS}
                  </p>
                </div>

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

      {/* Current/Next Prayer Highlight (strictly live official data) */}
      {livePrayers && currentPrayerIdx >= 0 && prayerList[currentPrayerIdx] && (
        <motion.div
          className="rounded-xl p-4 mb-3.5 relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(212,175,55,0.12), rgba(17,17,24,0.95))',
            border: '1px solid rgba(212,175,55,0.28)',
          }}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-medium mb-0.5" style={{ color: '#d4af37' }}>
                Solat Seterusnya
              </div>
              <div className="text-xl font-bold" style={{ color: 'var(--qp-text, #ffffff)' }}>
                {prayerList[currentPrayerIdx].label}
              </div>
              {livePrayers.hijriDate && (
                <div className="text-[11px] mt-1" style={{ color: 'rgba(212,175,55,0.85)' }}>
                  {livePrayers.hijriDate}
                </div>
              )}
            </div>
            <div className="text-right">
              <div className="text-3xl font-mono font-bold tabular-nums" style={{ color: '#d4af37' }}>
                {loading ? '...' : prayerList[currentPrayerIdx].time}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* All Prayer Times (6 Waktu + Waktu Dhuha, Zero Duplicate Labels, SVG Icons) */}
      {livePrayers && (
        <div className="space-y-1.5">
          {prayerList.map((prayer, idx) => {
            const isCurrent = idx === currentPrayerIdx
            const isDhuha = prayer.key === 'dhuha'
            const slotIcon =
              prayer.key === 'subuh' || prayer.key === 'syuruk' ? (
                <Sunrise className="h-4 w-4 text-[#d4af37]" />
              ) : prayer.key === 'dhuha' ? (
                <Sparkles className="h-4 w-4 text-emerald-400" />
              ) : prayer.key === 'zohor' || prayer.key === 'asar' ? (
                <Sun className="h-4 w-4 text-[#d4af37]" />
              ) : prayer.key === 'maghrib' ? (
                <Sunset className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-300" />
              )

            return (
              <div
                key={prayer.key}
                className="flex min-h-[48px] items-center justify-between rounded-xl px-3.5 py-2.5"
                style={{
                  background: isCurrent
                    ? 'rgba(212,175,55,0.12)'
                    : isDhuha
                      ? 'rgba(16,185,129,0.08)'
                      : 'rgba(17,17,24,0.85)',
                  border: isCurrent
                    ? '1px solid rgba(212,175,55,0.35)'
                    : isDhuha
                      ? '1px solid rgba(16,185,129,0.28)'
                      : '1px solid rgba(255,255,255,0.06)',
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-black/40">
                    {slotIcon}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-medium text-white">{prayer.label}</span>
                      {isDhuha && prayer.isEstimate && (
                        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-medium text-emerald-300">
                          Anggaran
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isCurrent && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#d4af37]/20 text-[#d4af37] font-semibold">
                      Seterusnya
                    </span>
                  )}
                  <span
                    className="text-base font-mono font-bold tabular-nums"
                    style={{ color: isCurrent ? '#d4af37' : '#f4f4f5' }}
                  >
                    {loading ? '...' : prayer.time}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Panduan Solat & Doa Qunut Subuh (Mazhab Al-Syafi'i) */}
      <div className="mt-4 rounded-xl border border-[#d4af37]/25 bg-[#0a0a0a] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowQunutGuide((v) => !v)}
          aria-expanded={showQunutGuide}
          className="flex min-h-[48px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="h-4 w-4 shrink-0 text-[#d4af37]" />
            <span className="truncate text-xs font-semibold text-zinc-100">
              Panduan Solat &amp; Doa Qunut (Mazhab Al-Syafi&apos;i)
            </span>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${showQunutGuide ? 'rotate-180' : ''}`}
          />
        </button>

        <AnimatePresence initial={false}>
          {showQunutGuide && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t border-white/10"
            >
              <div className="space-y-3 p-3.5">
                <div className="rounded-xl border border-white/10 bg-zinc-950 p-3 space-y-2">
                  <div className="text-xs font-semibold text-[#d4af37]">
                    Doa Qunut Solat Subuh (Sunat Ab&apos;ad — Mazhab Al-Syafi&apos;i)
                  </div>
                  <p className="font-arabic text-right text-xl leading-[2.3] text-zinc-100" dir="rtl">
                    اللَّهُمَّ اهْدِنِي فِيمَنْ هَدَيْتَ، وَعَافِنِي فِيمَنْ عَافَيْتَ، وَتَوَلَّنِي فِيمَنْ تَوَلَّيْتَ، وَبَارِكْ لِي فِيمَا أَعْطَيْتَ، وَقِنِي شَرَّ مَا قَضَيْتَ، فَإِنَّكَ تَقْضِي وَلَا يُقْضَى عَلَيْكَ، وَإِنَّهُ لَا يَذِلُّ مَنْ وَالَيْتَ، وَلَا يَعِزُّ مَنْ عَادَيْتَ، تَبَارَكْتَ رَبَّنَا وَتَعَالَيْتَ، فَلَكَ الْحَمْدُ عَلَى مَا قَضَيْتَ، أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ، وَصَلَّى اللَّهُ عَلَى سَيِّدِنَا مُحَمَّدٍ النَّبِيِّ الْأُمِّيِّ وَعَلَى آلِهِ وَصَحْبِهِ وَسَلَّمَ.
                  </p>
                  <p className="text-[11px] leading-relaxed text-zinc-300">
                    Maksud: Ya Allah, berilah aku petunjuk bersama orang yang Engkau beri petunjuk, sejahterakanlah aku bersama orang yang Engkau sejahterakan, pimpinlah aku bersama orang yang Engkau pimpin, berkatilah bagiku pada apa yang Engkau kurniakan, dan peliharalah aku daripada keburukan apa yang Engkau takdirkan. Sesungguhnya Engkau yang memutuskan dan tidak diputuskan ke atas-Mu...
                  </p>
                  <p className="text-[10px] text-zinc-500">
                    Nota: Jika menjadi imam, tukar lafaz <em>ihdini</em> kepada <em>ihdina</em> (jamak). Jika terlupa Qunut Subuh, disunatkan Sujud Sahwi sebelum salam.
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-zinc-950 p-3 space-y-1.5 text-[11px] text-zinc-300">
                  <div className="text-xs font-semibold text-[#d4af37]">Ringkasan Rakaat Solat Fardu</div>
                  <div className="grid grid-cols-5 gap-1.5 text-center pt-1">
                    {[
                      { name: 'Subuh', r: '2' },
                      { name: 'Zohor', r: '4' },
                      { name: 'Asar', r: '4' },
                      { name: 'Maghrib', r: '3' },
                      { name: 'Isyak', r: '4' },
                    ].map((s) => (
                      <div key={s.name} className="rounded-lg border border-white/8 bg-black/40 py-2">
                        <div className="text-[10px] text-zinc-400">{s.name}</div>
                        <div className="text-sm font-bold text-[#d4af37]">{s.r}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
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

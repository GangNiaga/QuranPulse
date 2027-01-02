'use client'

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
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
  ASR_SHADOW_FACTOR_SYAFII,
  FAJR_ANGLE_MY,
  ISHA_ANGLE_MY,
  MALAYSIA_HIJRI_DISCLAIMER,
  MALAYSIA_OFFLINE_SOLAT_DISCLAIMER,
} from '@/lib/malaysia-compliance'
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
  homeZoneListeners.forEach((listener) => listener())
}

const SOLAT_COLS: Array<{ key: keyof IbadahRecord['solat']; label: string }> = [
  { key: 'subuh', label: 'Sub' },
  { key: 'zohor', label: 'Zoh' },
  { key: 'asar', label: 'Asr' },
  { key: 'maghrib', label: 'Mag' },
  { key: 'isyak', label: 'Isy' },
]

const CARD_SURFACE = {
  background: 'var(--qp-card-bg, #0a0a0a)',
  border: '1px solid var(--qp-border, rgba(255, 255, 255, 0.08))',
  color: 'var(--qp-text, #f4f4f5)',
} as const

const SUB_SURFACE = {
  background: 'var(--qp-surface-subtle, var(--qp-bg-medium, #141417))',
  border: '1px solid var(--qp-border, rgba(255, 255, 255, 0.08))',
} as const

export function PrayerTimesView() {
  const {
    prayerZone,
    setPrayerZone,
    livePrayers,
    loading,
    isFallback,
    error,
    retryFetch,
    zones,
    showZonePicker,
    setShowZonePicker,
    currentPrayerIdx,
    prayerList,
    currentZone,
    zonesByState,
  } = usePrayerTimes()

  const ibadahRecords = useQuranPulseStore((s) => s.ibadahRecords)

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

  // Hydration-safe: date-derived "last 7 days" labels are computed only after mount.
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 0)
    return () => clearTimeout(t)
  }, [])

  const homeZoneInfo = useMemo(
    () => zones.find((z) => z.code === homeZoneCode),
    [zones, homeZoneCode]
  )

  const musafirEval = useMemo(() => {
    if (!gpsCoords) return null
    return buildMusafirGuidance(homeZoneCode, gpsCoords.lat, gpsCoords.lng)
  }, [gpsCoords, homeZoneCode])

  const nearestZoneInfo = useMemo(() => {
    if (!musafirEval) return null
    return zones.find((z) => z.code === musafirEval.nearestZoneCode) ?? null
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
          setGpsError(
            'Kebenaran lokasi ditolak. Sila benarkan akses lokasi di pelayar dan cuba semula.'
          )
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
    if (!mounted) return []
    const days: Array<{ key: string; label: string; record?: IbadahRecord }> = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = getLocalDateKey(d)
      const label = d.toLocaleDateString('ms-MY', { weekday: 'short' })
      days.push({ key, label, record: ibadahRecords[key] })
    }
    return days
  }, [mounted, ibadahRecords])

  const totalLoggedLast7 = useMemo(() => {
    return last7Days.reduce((sum, day) => {
      if (!day.record) return sum
      return sum + Object.values(day.record.solat).filter(Boolean).length
    }, 0)
  }, [last7Days])

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto px-4 pt-3 pb-12"
      style={{ color: 'var(--qp-text, #f4f4f5)' }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Zone Selector */}
      <button
        type="button"
        className="qp-press w-full min-h-[44px] flex items-center gap-2 mb-3 px-3.5 py-2.5 rounded-xl cursor-pointer"
        style={CARD_SURFACE}
        onClick={() => setShowZonePicker(!showZonePicker)}
      >
        <MapPin className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
        <span className="text-xs font-medium flex-1 text-left truncate" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
          {currentZone ? `${currentZone.nameMs}, ${currentZone.stateMs}` : prayerZone}
        </span>
        <span
          className="text-xs px-2 py-0.5 rounded-full font-semibold shrink-0"
          style={{
            background: isFallback
              ? 'color-mix(in srgb, #f59e0b 16%, transparent)'
              : 'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, transparent)',
            color: isFallback ? '#d97706' : 'var(--qp-gold, #d4af37)',
          }}
        >
          {isFallback ? 'Offline' : 'JAKIM'}
        </span>
        <ChevronDown
          className="h-4 w-4 shrink-0"
          style={{
            color: 'var(--qp-text-secondary, #a1a1aa)',
            transform: showZonePicker ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.2s',
          }}
        />
      </button>

      {/* Honest failure banner (zero fake fallback times) */}
      {(error || (!loading && !livePrayers)) && (
        <div
          className="mb-3 rounded-xl p-3.5 space-y-2.5 border"
          style={{
            background: 'color-mix(in srgb, #f59e0b 12%, var(--qp-card-bg, #0a0a0a))',
            borderColor: 'color-mix(in srgb, #f59e0b 45%, transparent)',
          }}
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              <strong className="block font-semibold">
                {error || PRAYER_TIMES_ERROR_MESSAGE_MS}
              </strong>
              <span className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                Waktu solat tidak direka apabila sambungan gagal. Sila semak sambungan internet anda.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void retryFetch()}
            className="qp-press flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold cursor-pointer"
            style={{
              background: 'color-mix(in srgb, #f59e0b 18%, transparent)',
              borderColor: 'color-mix(in srgb, #f59e0b 45%, transparent)',
              color: 'var(--qp-text, #f4f4f5)',
            }}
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
            style={CARD_SURFACE}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            {Object.entries(zonesByState).map(([state, stateZones]) => (
              <div key={state}>
                <div
                  className="px-3 py-2 text-xs font-semibold uppercase tracking-wider"
                  style={{
                    color: 'var(--qp-gold, #d4af37)',
                    background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 10%, var(--qp-bg-medium, #141417))',
                  }}
                >
                  {state}
                </div>
                {(stateZones ?? []).map((zone) => (
                  <button
                    key={zone.code}
                    type="button"
                    className="w-full min-h-[44px] flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer"
                    style={{
                      color:
                        zone.code === prayerZone
                          ? 'var(--qp-gold, #d4af37)'
                          : 'var(--qp-text, #f4f4f5)',
                      background:
                        zone.code === prayerZone
                          ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 14%, transparent)'
                          : 'transparent',
                    }}
                    onClick={() => {
                      setPrayerZone(zone.code)
                      setShowZonePicker(false)
                    }}
                  >
                    <span className="truncate pr-2">{zone.nameMs}</span>
                    <span className="text-xs font-mono shrink-0" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
                      {zone.code}
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Panduan Musafir (Mazhab Syafi'i) — Informative Checklist, Zero Automated Hukum Verdict */}
      <div className="mb-3 rounded-xl overflow-hidden" style={CARD_SURFACE}>
        <button
          type="button"
          className="w-full min-h-[44px] flex items-center gap-2 px-3.5 py-2.5 text-left cursor-pointer"
          onClick={() => setShowMusafirCard((prev) => !prev)}
          aria-expanded={showMusafirCard}
        >
          <Compass className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          <span
            className="text-xs font-semibold flex-1 min-w-0 truncate"
            style={{ color: 'var(--qp-text, #f4f4f5)' }}
          >
            {MUSAFIR_GUIDE_TITLE_MS}
          </span>
          <span
            className="text-xs px-2 py-0.5 rounded-full shrink-0 font-medium"
            style={{
              background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 14%, transparent)',
              color: 'var(--qp-gold, #d4af37)',
            }}
          >
            {musafirEval
              ? `~${musafirEval.straightLineDistanceKm.toFixed(0)} km`
              : `>= ${MARHALAH_TWO_KM} km`}
          </span>
          <ChevronDown
            className="h-4 w-4 shrink-0"
            style={{
              color: 'var(--qp-text-secondary, #a1a1aa)',
              transform: showMusafirCard ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.2s',
            }}
          />
        </button>

        <AnimatePresence initial={false}>
          {showMusafirCard && (
            <motion.div
              className="overflow-hidden border-t"
              style={{ borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))' }}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="p-3 space-y-3">
                {/* Home Zone Row */}
                <div className="rounded-lg p-2.5 space-y-2" style={SUB_SURFACE}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Home className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }} />
                      <span className="text-xs shrink-0" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                        Zon Asal:
                      </span>
                      <span className="text-xs font-semibold truncate" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                        {homeZoneInfo ? `${homeZoneInfo.nameMs} (${homeZoneCode})` : homeZoneCode}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="min-h-[40px] text-xs px-2.5 py-1.5 rounded-lg shrink-0 font-semibold transition-colors cursor-pointer"
                      style={{
                        background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 14%, transparent)',
                        color: 'var(--qp-gold, #d4af37)',
                        border: '1px solid color-mix(in srgb, var(--qp-gold, #d4af37) 35%, transparent)',
                      }}
                      onClick={() => setShowHomeZoneEditor((prev) => !prev)}
                    >
                      Tetapkan Zon Asal
                    </button>
                  </div>

                  {showHomeZoneEditor && (
                    <div
                      className="pt-2 border-t space-y-2"
                      style={{ borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))' }}
                    >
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
                        className="w-full min-h-[44px] max-w-full rounded-lg px-2.5 py-2 text-xs outline-none"
                        style={{
                          background: 'var(--qp-card-bg, #0a0a0a)',
                          color: 'var(--qp-text, #f4f4f5)',
                          border: '1px solid var(--qp-border, rgba(255, 255, 255, 0.14))',
                        }}
                      >
                        {Object.entries(zonesByState).map(([state, stateZones]) => (
                          <optgroup key={state} label={state}>
                            {(stateZones ?? []).map((zone) => (
                              <option key={zone.code} value={zone.code}>
                                {zone.nameMs} ({zone.code})
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                      {homeZoneCode !== prayerZone && (
                        <button
                          type="button"
                          className="w-full min-h-[40px] text-xs py-1.5 px-2.5 rounded-lg font-medium transition-colors cursor-pointer"
                          style={{
                            ...CARD_SURFACE,
                            color: 'var(--qp-text, #f4f4f5)',
                          }}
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
                  className="qp-press w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                  style={{
                    background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, transparent)',
                    color: 'var(--qp-gold, #d4af37)',
                    border: '1px solid color-mix(in srgb, var(--qp-gold, #d4af37) 40%, transparent)',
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
                  <div
                    className="rounded-lg p-2.5 border flex items-start gap-2"
                    style={{
                      background: 'color-mix(in srgb, #f59e0b 12%, var(--qp-card-bg, #0a0a0a))',
                      borderColor: 'color-mix(in srgb, #f59e0b 40%, transparent)',
                    }}
                  >
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-xs leading-relaxed break-words min-w-0" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                      {gpsError}
                    </p>
                  </div>
                )}

                {/* GPS Success & Musafir Guidance Result */}
                {musafirEval && (
                  <div className="rounded-lg p-3 space-y-2.5" style={SUB_SURFACE}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                          Zon JAKIM Terdekat
                        </div>
                        <div className="text-xs font-semibold break-words" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                          {nearestZoneInfo
                            ? `${nearestZoneInfo.nameMs}, ${nearestZoneInfo.stateMs}`
                            : musafirEval.nearestZoneLabel}{' '}
                          <span style={{ color: 'var(--qp-gold, #d4af37)' }}>({musafirEval.nearestZoneCode})</span>
                        </div>
                      </div>

                      {prayerZone === musafirEval.nearestZoneCode ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/35 shrink-0">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Zon Aktif
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPrayerZone(musafirEval.nearestZoneCode)}
                          className="min-h-[40px] text-xs font-semibold px-3 py-1.5 rounded-lg shrink-0 transition-colors cursor-pointer"
                          style={{
                            background: 'var(--qp-gold, #d4af37)',
                            color: '#0a0a0f',
                          }}
                        >
                          Tukar ke Zon {musafirEval.nearestZoneCode}
                        </button>
                      )}
                    </div>

                    <div
                      className="grid grid-cols-2 gap-2 pt-2 border-t"
                      style={{ borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))' }}
                    >
                      <div className="rounded-md p-2 min-w-0" style={CARD_SURFACE}>
                        <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                          Anggaran Garis Lurus
                        </div>
                        <div
                          className="text-sm font-bold tabular-nums mt-0.5"
                          style={{ color: 'var(--qp-text, #f4f4f5)' }}
                        >
                          {musafirEval.straightLineDistanceKm.toFixed(1)} km
                        </div>
                      </div>
                      <div className="rounded-md p-2 min-w-0" style={CARD_SURFACE}>
                        <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                          Rujukan 2 Marhalah
                        </div>
                        <div
                          className="text-sm font-bold tabular-nums mt-0.5"
                          style={{ color: 'var(--qp-gold, #d4af37)' }}
                        >
                          &gt;= {musafirEval.thresholdKm} km
                        </div>
                      </div>
                    </div>

                    <div
                      className="rounded-lg border px-3 py-2.5 space-y-1"
                      style={{
                        background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 10%, var(--qp-card-bg, #0a0a0a))',
                        borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 35%, transparent)',
                      }}
                    >
                      <div className="text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                        Panduan Jarak (Bukan Keputusan Hukum Automatik)
                      </div>
                      <p className="text-xs leading-relaxed break-words" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                        {musafirEval.summaryMs}
                      </p>
                    </div>
                  </div>
                )}

                {/* Senarai Semak 4 Syarat Sah Musafir (Mazhab Al-Syafi'i) */}
                <div className="rounded-lg p-3 space-y-2" style={SUB_SURFACE}>
                  <div className="text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                    Senarai Semak Syarat Sah Musafir (Mazhab Al-Syafi&apos;i)
                  </div>
                  <ul className="space-y-2">
                    {(musafirEval?.checklist ?? SYAFII_MUSAFIR_CHECKLIST).map((item) => (
                      <li key={item.id} className="rounded-lg p-2.5 space-y-0.5" style={CARD_SURFACE}>
                        <div className="flex items-start gap-2">
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0 mt-0.5"
                            style={{ color: 'var(--qp-gold, #d4af37)' }}
                          />
                          <span
                            className="text-xs font-semibold leading-snug"
                            style={{ color: 'var(--qp-text, #f4f4f5)' }}
                          >
                            {item.titleMs}
                          </span>
                        </div>
                        <p
                          className="pl-5 text-xs leading-relaxed"
                          style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                        >
                          {item.detailMs}
                        </p>
                      </li>
                    ))}
                  </ul>
                  <p
                    className="text-xs leading-relaxed border-t pt-2"
                    style={{
                      color: 'var(--qp-text-secondary, #a1a1aa)',
                      borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                    }}
                  >
                    {musafirEval?.consultationNoteMs ?? MUSAFIR_CONSULTATION_NOTE_MS}
                  </p>
                </div>

                {/* Collapsible Offline Panduan Jamak & Qasar */}
                <div className="rounded-lg overflow-hidden" style={SUB_SURFACE}>
                  <button
                    type="button"
                    className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 text-left cursor-pointer"
                    onClick={() => setShowJamakGuide((prev) => !prev)}
                    aria-expanded={showJamakGuide}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <BookOpen className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                      <span
                        className="text-xs font-medium truncate"
                        style={{ color: 'var(--qp-text, #f4f4f5)' }}
                      >
                        Panduan Ringkas Jamak &amp; Qasar (Offline)
                      </span>
                    </span>
                    <ChevronDown
                      className="h-4 w-4 shrink-0"
                      style={{
                        color: 'var(--qp-text-secondary, #a1a1aa)',
                        transform: showJamakGuide ? 'rotate(180deg)' : 'none',
                        transition: 'transform 0.2s',
                      }}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {showJamakGuide && (
                      <motion.div
                        className="overflow-hidden border-t"
                        style={{ borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))' }}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className="p-2.5 space-y-2.5">
                          {JAMAK_QASAR_GUIDE.map((section) => (
                            <div key={section.id} className="rounded-md p-2.5 space-y-1.5" style={CARD_SURFACE}>
                              <div className="flex items-center justify-between gap-2">
                                <h4
                                  className="text-xs font-semibold leading-snug min-w-0 break-words"
                                  style={{ color: 'var(--qp-text, #f4f4f5)' }}
                                >
                                  {section.titleMs}
                                </h4>
                                <span
                                  className="text-xs px-2 py-0.5 rounded shrink-0 font-medium"
                                  style={{
                                    background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 14%, transparent)',
                                    color: 'var(--qp-gold, #d4af37)',
                                  }}
                                >
                                  {section.badgeMs}
                                </span>
                              </div>
                              <ul
                                className="space-y-1 pl-4 list-disc text-xs leading-relaxed"
                                style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                              >
                                {section.pointsMs.map((point, idx) => (
                                  <li key={idx} className="break-words">
                                    {point}
                                  </li>
                                ))}
                              </ul>
                              <div className="text-xs pt-0.5" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
                                {section.referenceMs}
                              </div>
                            </div>
                          ))}

                          <div
                            className="pt-1 text-xs leading-relaxed space-y-1"
                            style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                          >
                            <p>{JAMAK_QASAR_SOURCE_CITATION.noteMs}</p>
                            <a
                              href={JAMAK_QASAR_SOURCE_CITATION.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[40px] items-center gap-1.5 font-medium hover:underline"
                              style={{ color: 'var(--qp-gold, #d4af37)' }}
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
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
          className="glass-v7 rounded-2xl p-4 mb-3.5 relative overflow-hidden border"
          style={{
            background:
              'color-mix(in srgb, var(--qp-gold, #d4af37) 12%, var(--qp-card-bg, #0a0a0a))',
            borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 35%, transparent)',
          }}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold mb-0.5" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                Solat Seterusnya
              </div>
              <div className="text-xl font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                {prayerList[currentPrayerIdx].label}
              </div>
              {livePrayers.hijriDate && (
                <div className="text-xs mt-1 font-medium" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                  {livePrayers.hijriDate}
                </div>
              )}
            </div>
            <div className="text-right">
              <div
                className="text-3xl font-mono font-bold tabular-nums"
                style={{ color: 'var(--qp-gold, #d4af37)' }}
              >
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
                <Sunrise className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
              ) : prayer.key === 'dhuha' ? (
                <Sparkles className="h-4 w-4 text-emerald-500" />
              ) : prayer.key === 'zohor' || prayer.key === 'asar' ? (
                <Sun className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
              ) : prayer.key === 'maghrib' ? (
                <Sunset className="h-4 w-4 text-amber-500" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-400" />
              )

            return (
              <div
                key={prayer.key}
                className="flex min-h-[48px] items-center justify-between rounded-xl px-3.5 py-2.5 border"
                style={{
                  background: isCurrent
                    ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 14%, var(--qp-card-bg, #0a0a0a))'
                    : isDhuha
                      ? 'color-mix(in srgb, #10b981 10%, var(--qp-card-bg, #0a0a0a))'
                      : 'var(--qp-card-bg, #0a0a0a)',
                  borderColor: isCurrent
                    ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 45%, transparent)'
                    : isDhuha
                      ? 'color-mix(in srgb, #10b981 32%, transparent)'
                      : 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                    style={SUB_SURFACE}
                  >
                    {slotIcon}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                        {prayer.label}
                      </span>
                      {isDhuha && prayer.isEstimate && (
                        <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-1.5 py-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-300">
                          Anggaran
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isCurrent && (
                    <span
                      className="text-xs px-2 py-0.5 rounded-full font-semibold"
                      style={{
                        background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 18%, transparent)',
                        color: 'var(--qp-gold, #d4af37)',
                      }}
                    >
                      Seterusnya
                    </span>
                  )}
                  <span
                    className="text-base font-mono font-bold tabular-nums"
                    style={{
                      color: isCurrent ? 'var(--qp-gold, #d4af37)' : 'var(--qp-text, #f4f4f5)',
                    }}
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
      <div className="mt-4 rounded-xl overflow-hidden" style={CARD_SURFACE}>
        <button
          type="button"
          onClick={() => setShowQunutGuide((v) => !v)}
          aria-expanded={showQunutGuide}
          className="flex min-h-[48px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
            <span className="truncate text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              Panduan Solat &amp; Doa Qunut (Mazhab Al-Syafi&apos;i)
            </span>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 transition-transform ${showQunutGuide ? 'rotate-180' : ''}`}
            style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
          />
        </button>

        <AnimatePresence initial={false}>
          {showQunutGuide && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t"
              style={{ borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))' }}
            >
              <div className="space-y-3 p-3.5">
                <div className="rounded-xl p-3 space-y-2" style={SUB_SURFACE}>
                  <div className="text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                    Doa Qunut Solat Subuh (Sunat Ab&apos;ad — Mazhab Al-Syafi&apos;i)
                  </div>
                  <p
                    className="font-arabic text-right text-xl leading-[2.3]"
                    style={{ color: 'var(--qp-text, #f4f4f5)' }}
                    dir="rtl"
                  >
                    اللَّهُمَّ اهْدِنِي فِيمَنْ هَدَيْتَ، وَعَافِنِي فِيمَنْ عَافَيْتَ، وَتَوَلَّنِي فِيمَنْ تَوَلَّيْتَ، وَبَارِكْ لِي فِيمَا أَعْطَيْتَ، وَقِنِي شَرَّ مَا قَضَيْتَ، فَإِنَّكَ تَقْضِي وَلَا يُقْضَى عَلَيْكَ، وَإِنَّهُ لَا يَذِلُّ مَنْ وَالَيْتَ، وَلَا يَعِزُّ مَنْ عَادَيْتَ، تَبَارَكْتَ رَبَّنَا وَتَعَالَيْتَ، فَلَكَ الْحَمْدُ عَلَى مَا قَضَيْتَ، أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ، وَصَلَّى اللَّهُ عَلَى سَيِّدِنَا مُحَمَّدٍ النَّبِيِّ الْأُمِّيِّ وَعَلَى آلِهِ وَصَحْبِهِ وَسَلَّمَ.
                  </p>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                    Maksud: Ya Allah, berilah aku petunjuk bersama orang yang Engkau beri petunjuk, sejahterakanlah aku bersama orang yang Engkau sejahterakan, pimpinlah aku bersama orang yang Engkau pimpin, berkatilah bagiku pada apa yang Engkau kurniakan, dan peliharalah aku daripada keburukan apa yang Engkau takdirkan. Sesungguhnya Engkau yang memutuskan dan tidak diputuskan ke atas-Mu...
                  </p>
                  <p className="text-xs" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
                    Nota: Jika menjadi imam, tukar lafaz <em>ihdini</em> kepada <em>ihdina</em> (jamak). Jika terlupa Qunut Subuh, disunatkan Sujud Sahwi sebelum salam.
                  </p>
                </div>

                <div className="rounded-xl p-3 space-y-1.5 text-xs" style={SUB_SURFACE}>
                  <div className="text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                    Ringkasan Rakaat Solat Fardu
                  </div>
                  <div className="grid grid-cols-5 gap-1.5 text-center pt-1">
                    {[
                      { name: 'Subuh', r: '2' },
                      { name: 'Zohor', r: '4' },
                      { name: 'Asar', r: '4' },
                      { name: 'Maghrib', r: '3' },
                      { name: 'Isyak', r: '4' },
                    ].map((s) => (
                      <div key={s.name} className="rounded-lg py-2" style={CARD_SURFACE}>
                        <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                          {s.name}
                        </div>
                        <div className="text-sm font-bold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                          {s.r}
                        </div>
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
      <div className="mt-4 rounded-xl p-3.5" style={CARD_SURFACE}>
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            Rekod Solat 7 Hari Lepas
          </span>
          <span
            className="text-xs tabular-nums font-medium"
            style={{
              color: totalLoggedLast7 > 0 ? 'var(--qp-gold, #d4af37)' : 'var(--qp-text-muted, #71717a)',
            }}
          >
            {totalLoggedLast7}/35 direkod
          </span>
        </div>

        {totalLoggedLast7 === 0 ? (
          <p className="text-xs py-3 text-center" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Belum ada rekod solat. Tanda solat anda di modul{' '}
            <strong style={{ color: 'var(--qp-text, #f4f4f5)' }}>Jejak &amp; Uzur</strong> untuk melihat statistik sebenar.
          </p>
        ) : (
          <div className="space-y-1.5">
            <div
              className="grid grid-cols-6 gap-1 text-xs text-center pb-1"
              style={{ color: 'var(--qp-text-muted, #71717a)' }}
            >
              <div className="text-left">Hari</div>
              {SOLAT_COLS.map((col) => (
                <div key={col.key}>{col.label}</div>
              ))}
            </div>
            {last7Days.map((day) => (
              <div key={day.key} className="grid grid-cols-6 gap-1 items-center text-center">
                <div className="text-xs text-left" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                  {day.label}
                </div>
                {SOLAT_COLS.map((col) => {
                  const done = Boolean(day.record?.solat[col.key])
                  return (
                    <div key={col.key} className="flex justify-center">
                      <div
                        className="w-2.5 h-2.5 rounded-full"
                        style={{
                          background: done
                            ? 'var(--qp-gold, #d4af37)'
                            : 'var(--qp-border, rgba(255,255,255,0.12))',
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
      <div className="mt-3 rounded-xl p-3.5 space-y-2" style={CARD_SURFACE}>
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 shrink-0" style={{ color: isFallback ? '#d97706' : '#10b981' }} />
          <span className="text-xs font-semibold" style={{ color: isFallback ? '#d97706' : '#10b981' }}>
            {isFallback ? 'Mod Anggaran Offline' : 'Sumber: JAKIM e-Solat (69 Zon Aktif 2027)'}
          </span>
        </div>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
          Parameter rasmi Malaysia: Subuh {FAJR_ANGLE_MY}° · Asar Syafi&apos;i (faktor bayang {ASR_SHADOW_FACTOR_SYAFII}) · Isyak {ISHA_ANGLE_MY}°.
        </p>
        <p className="text-[11px] leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
          Kemas kini 1 Januari 2027: Selangor (9 zon: SGR01–SGR09) dan Sarawak (12 zon: SWK01–SWK12).
        </p>
        <p className="text-[11px] leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
          {MALAYSIA_OFFLINE_SOLAT_DISCLAIMER}
        </p>
        <p className="text-[11px] leading-relaxed" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
          {MALAYSIA_HIJRI_DISCLAIMER}
        </p>
        <a
          href="https://www.islam.gov.my"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium mt-1 hover:underline"
          style={{ color: 'var(--qp-gold, #d4af37)' }}
        >
          <ExternalLink className="h-3.5 w-3.5" /> Rujuk islam.gov.my
        </a>
      </div>
    </motion.div>
  )
}

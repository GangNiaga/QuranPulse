'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MapPin, Navigation, Type, Sparkles, Check, ChevronRight,
  ChevronLeft, X, ShieldCheck, Loader2, Eye,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { jakimService, type JakimZone } from '@/lib/jakim-service'
import { findNearestJakimZone } from '@/lib/musafir-utils'
import { getArabicFontClass } from './malaysia-time'
import { apiUrl } from '@/lib/api-client'

interface OnboardingFlowProps {
  isOpen: boolean
  onClose: () => void
}

const FONT_STEPS: Array<{ value: 'small' | 'medium' | 'large' | 'x-large'; label: string }> = [
  { value: 'small', label: 'Kecil' },
  { value: 'medium', label: 'Sederhana' },
  { value: 'large', label: 'Besar' },
  { value: 'x-large', label: 'Sangat Besar' },
]

export function OnboardingFlow({ isOpen, onClose }: OnboardingFlowProps) {
  // Narrow selectors (TUGAS-15)
  const selectedZone = useQuranPulseStore((s) => s.selectedZone)
  const setSelectedZone = useQuranPulseStore((s) => s.setSelectedZone)
  const arabicFontSize = useQuranPulseStore((s) => s.arabicFontSize)
  const setArabicFontSize = useQuranPulseStore((s) => s.setArabicFontSize)
  const elderlyMode = useQuranPulseStore((s) => s.elderlyMode)
  const setElderlyMode = useQuranPulseStore((s) => s.setElderlyMode)
  const setOnboardingCompleted = useQuranPulseStore((s) => s.setOnboardingCompleted)

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [zones, setZones] = useState<JakimZone[]>(() => jakimService.getZones())
  const [zoneQuery, setZoneQuery] = useState('')
  const [gpsLoading, setGpsLoading] = useState(false)
  const [gpsError, setGpsError] = useState<string | null>(null)
  const [gpsSuggestion, setGpsSuggestion] = useState<{ code: string; label: string } | null>(null)

  const dialogRef = useRef<HTMLDivElement>(null)
  const previousActiveElement = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!isOpen) return
    let cancelled = false
    fetch(apiUrl('/api/jakim/zones'))
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled && json?.success && Array.isArray(json.data) && json.data.length > 0) {
          setZones(json.data as JakimZone[])
        }
      })
      .catch(() => {
        // Keep static official fallback from jakimService
      })
    return () => {
      cancelled = true
    }
  }, [isOpen])

  // Focus trap + Escape key handler for the onboarding dialog (vestibular + keyboard a11y)
  useEffect(() => {
    if (!isOpen) return

    // Remember the element that had focus before the dialog opened so we can restore it on close
    previousActiveElement.current = document.activeElement as HTMLElement | null

    // Move focus into the dialog container on open
    const dialog = dialogRef.current
    if (dialog) {
      dialog.focus()
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (e.key === 'Tab' && dialog) {
        const focusable = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
          )
        )
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault()
            last.focus()
          }
        } else if (
          document.activeElement === last ||
          !focusable.includes(document.activeElement as HTMLElement)
        ) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      // Restore focus to the element that triggered the dialog
      previousActiveElement.current?.focus()
      previousActiveElement.current = null
    }
  }, [isOpen, onClose])

  const filteredZones = useMemo(() => {
    const q = zoneQuery.trim().toLowerCase()
    if (!q) return zones.slice(0, 24)
    return zones
      .filter(
        (z) =>
          z.code.toLowerCase().includes(q) ||
          z.nameMs.toLowerCase().includes(q) ||
          z.stateMs.toLowerCase().includes(q)
      )
      .slice(0, 24)
  }, [zones, zoneQuery])

  const handleSuggestGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('GPS tidak disokong pada peranti ini.')
      return
    }
    setGpsLoading(true)
    setGpsError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nearest = findNearestJakimZone(pos.coords.latitude, pos.coords.longitude)
        const matched = zones.find((z) => z.code === nearest.zoneCode)
        setGpsSuggestion({
          code: nearest.zoneCode,
          label: matched ? `${matched.nameMs}, ${matched.stateMs}` : nearest.label,
        })
        setGpsLoading(false)
      },
      () => {
        setGpsLoading(false)
        setGpsError('Lokasi GPS tidak dapat dikesan. Sila pilih zon secara manual.')
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    )
  }

  const handleFinish = () => {
    setOnboardingCompleted(true)
    onClose()
  }

  const handleSkip = () => {
    setOnboardingCompleted(true)
    onClose()
  }

  const fontIndex = Math.max(
    0,
    FONT_STEPS.findIndex((s) => s.value === arabicFontSize)
  )

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md overscroll-contain qp-focus-ring"
        role="dialog"
        aria-modal="true"
        aria-label="Panduan Mula QuranPulse Malaysia"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          className="relative flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border shadow-2xl glass-v7"
          style={{
            borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 30%, transparent))',
            background: 'var(--qp-bg-medium, #0a0a0a)',
            color: 'var(--qp-text, #f4f4f5)',
          }}
        >
          {/* Top bar with progress + always-available Langkau button */}
          <div
            className="flex items-center justify-between px-5 py-3.5"
            style={{ borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}
          >
            <div className="flex items-center gap-2">
              {[1, 2, 3].map((n) => (
                <span
                  key={n}
                  className={`h-1.5 rounded-full transition-all ${step === n ? 'w-7' : 'w-4'}`}
                  style={{
                    background:
                      step === n
                        ? 'var(--qp-accent, #d4af37)'
                        : step > n
                          ? 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 60%, transparent))'
                          : 'var(--qp-border, rgba(255,255,255,0.15))',
                  }}
                />
              ))}
              <span className="ml-1 text-[11px] font-medium" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                Langkah {step}/3
              </span>
            </div>
            <button
              type="button"
              onClick={handleSkip}
              className="flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-xs font-medium qp-press cursor-pointer"
              style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
            >
              Langkau
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Step content */}
          <div className="flex-1 overflow-y-auto p-5 overscroll-contain qp-scroll">
            {step === 1 && (
              <div className="space-y-4">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-2xl border"
                  style={{
                    borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 30%, transparent))',
                    background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 12%, transparent))',
                    color: 'var(--qp-accent, #d4af37)',
                  }}
                >
                  <Sparkles className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                    Selamat Datang ke QuranPulse
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                    Aplikasi ibadah harian keluarga Malaysia berasaskan Ahli Sunnah Wal Jamaah &amp; Fiqh Mazhab Al-Syafi&apos;i.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  {['0 Iklan', '0 Log Masuk', '0 Penjejakan'].map((badge) => (
                    <div
                      key={badge}
                      className="rounded-xl border px-2 py-2.5 text-[11px] font-semibold"
                      style={{
                        borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                        background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                        color: 'var(--qp-accent, #d4af37)',
                      }}
                    >
                      {badge}
                    </div>
                  ))}
                </div>

                <div
                  className="rounded-2xl border p-3.5"
                  style={{
                    borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                    background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <Eye className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--qp-accent, #d4af37)' }} />
                      <div>
                        <div className="text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                          Mod Warga Emas
                        </div>
                        <p className="mt-0.5 text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                          Teks lebih besar &amp; paparan Utama ringkas (Solat + Sambung Bacaan).
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={elderlyMode}
                      onClick={() => setElderlyMode(!elderlyMode)}
                      className="relative flex h-11 w-14 shrink-0 items-center rounded-full border p-1 transition-colors cursor-pointer"
                      style={{
                        borderColor: elderlyMode
                          ? 'var(--qp-accent, #d4af37)'
                          : 'var(--qp-border, rgba(255,255,255,0.15))',
                        background: elderlyMode
                          ? 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 25%, transparent))'
                          : 'var(--qp-bg-light, #141417)',
                      }}
                      aria-label="Aktifkan Mod Warga Emas"
                    >
                      <span
                        className={`h-7 w-7 rounded-full transition-transform ${
                          elderlyMode ? 'translate-x-5' : 'translate-x-0'
                        }`}
                        style={{
                          background: elderlyMode ? 'var(--qp-accent, #d4af37)' : 'var(--qp-text-muted)',
                        }}
                      />
                    </button>
                  </div>
                </div>

                <p className="flex items-start gap-1.5 text-[11px] leading-relaxed" style={{ color: 'var(--qp-text-muted)' }}>
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM.
                </p>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3.5">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl border"
                    style={{
                      borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 30%, transparent))',
                      background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 12%, transparent))',
                      color: 'var(--qp-accent, #d4af37)',
                    }}
                  >
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                      Pilih Zon Waktu Solat
                    </h2>
                    <p className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                      GPS hanya mencadangkan — anda sahkan sendiri.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSuggestGps}
                  disabled={gpsLoading}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold qp-press cursor-pointer"
                  style={{
                    borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 35%, transparent))',
                    background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 12%, transparent))',
                    color: 'var(--qp-accent, #d4af37)',
                  }}
                >
                  {gpsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Navigation className="h-4 w-4" />}
                  {gpsLoading ? 'Mengesan cadangan lokasi...' : 'Cadangkan Zon Guna GPS'}
                </button>

                {gpsError && (
                  <p
                    className="rounded-xl border px-3 py-2 text-[11px]"
                    style={{
                      borderColor: 'var(--qp-warn-border, rgba(245,158,11,0.35))',
                      background: 'var(--qp-warn-bg, rgba(245,158,11,0.12))',
                      color: 'var(--qp-warn-text, #fde68a)',
                    }}
                  >
                    {gpsError}
                  </p>
                )}

                {gpsSuggestion && (
                  <div
                    className="rounded-xl border p-3"
                    style={{
                      borderColor: 'var(--qp-emerald-border, rgba(16,185,129,0.35))',
                      background: 'var(--qp-emerald-soft, rgba(16,185,129,0.1))',
                    }}
                  >
                    <div className="text-[11px]" style={{ color: 'var(--qp-emerald-text, #34d399)' }}>
                      Cadangan GPS: <strong style={{ color: 'var(--qp-text, #f4f4f5)' }}>{gpsSuggestion.label} ({gpsSuggestion.code})</strong>
                    </div>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedZone(gpsSuggestion.code)
                          setGpsSuggestion(null)
                        }}
                        className="flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" /> Sahkan Zon Ini
                      </button>
                      <button
                        type="button"
                        onClick={() => setGpsSuggestion(null)}
                        className="min-h-[44px] rounded-lg border px-3 text-xs cursor-pointer"
                        style={{
                          borderColor: 'var(--qp-border, rgba(255,255,255,0.15))',
                          color: 'var(--qp-text-secondary, #a1a1aa)',
                        }}
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}

                <input
                  type="text"
                  value={zoneQuery}
                  onChange={(e) => setZoneQuery(e.target.value)}
                  placeholder="Cari negeri, daerah atau kod zon (cth: SGR01, WLY01)..."
                  className="min-h-[44px] w-full rounded-xl border px-3 py-2 text-xs outline-none"
                  style={{
                    borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                    background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                    color: 'var(--qp-text, #f4f4f5)',
                  }}
                />

                <div
                  className="max-h-44 space-y-1 overflow-y-auto rounded-xl border p-1.5 qp-scroll"
                  style={{
                    borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                    background: 'var(--qp-surface-subtle, rgba(255,255,255,0.03))',
                  }}
                >
                  {filteredZones.map((z) => {
                    const active = selectedZone === z.code
                    return (
                      <button
                        key={z.code}
                        type="button"
                        onClick={() => setSelectedZone(z.code)}
                        className="flex min-h-[44px] w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer"
                        style={
                          active
                            ? {
                                borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 40%, transparent))',
                                background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 15%, transparent))',
                                color: 'var(--qp-accent, #d4af37)',
                              }
                            : {
                                borderColor: 'transparent',
                                background: 'transparent',
                                color: 'var(--qp-text, #f4f4f5)',
                              }
                        }
                      >
                        <span className="truncate pr-2">
                          {z.nameMs}{' '}
                          <span className="text-[10px]" style={{ color: 'var(--qp-text-muted)' }}>
                            · {z.stateMs}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-[10px]">{z.code}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl border"
                    style={{
                      borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 30%, transparent))',
                      background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 12%, transparent))',
                      color: 'var(--qp-accent, #d4af37)',
                    }}
                  >
                    <Type className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                      Saiz Tulisan Al-Quran
                    </h2>
                    <p className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                      Laraskan keselesaan bacaan teks Arab Rasm Uthmani.
                    </p>
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-4"
                  style={{
                    borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 28%, transparent))',
                    background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                  }}
                >
                  <p
                    className={`font-arabic text-right ${getArabicFontClass(arabicFontSize, elderlyMode)}`}
                    style={{ color: 'var(--qp-text, #f4f4f5)' }}
                    dir="rtl"
                  >
                    بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
                  </p>
                  <p className="mt-2 text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                    Dengan nama Allah Yang Maha Pemurah lagi Maha Mengasihani.
                  </p>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Saiz pilihan</span>
                    <span className="font-semibold" style={{ color: 'var(--qp-accent, #d4af37)' }}>
                      {FONT_STEPS[fontIndex]?.label}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={3}
                    step={1}
                    value={fontIndex}
                    onChange={(e) => {
                      const next = FONT_STEPS[Number(e.target.value)]
                      if (next) setArabicFontSize(next.value)
                    }}
                    className="h-2 w-full accent-[var(--qp-gold)] cursor-pointer"
                    aria-label="Laraskan saiz fon Arab"
                  />
                  <div className="mt-1.5 flex justify-between text-[10px]" style={{ color: 'var(--qp-text-muted)' }}>
                    {FONT_STEPS.map((s) => (
                      <span key={s.value}>{s.label}</span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer controls */}
          <div
            className="flex items-center justify-between gap-2 px-5 py-3.5"
            style={{ borderTop: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}
          >
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((step - 1) as 1 | 2)}
                className="flex min-h-[44px] items-center gap-1 rounded-xl border px-4 text-xs font-medium qp-press cursor-pointer"
                style={{
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.12))',
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                  color: 'var(--qp-text, #f4f4f5)',
                }}
              >
                <ChevronLeft className="h-4 w-4" /> Kembali
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((step + 1) as 2 | 3)}
                className="flex min-h-[44px] items-center gap-1 rounded-xl px-5 text-xs font-bold qp-press cursor-pointer"
                style={{ background: 'var(--qp-gold-bright, #d4af37)', color: '#000000' }}
              >
                Seterusnya <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-5 text-xs font-bold qp-press cursor-pointer"
                style={{ background: 'var(--qp-gold-bright, #d4af37)', color: '#000000' }}
              >
                <Check className="h-4 w-4" /> Mula Ibadah
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

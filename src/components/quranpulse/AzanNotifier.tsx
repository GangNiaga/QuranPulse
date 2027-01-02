'use client'

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { Bell, Volume2, VolumeX, X, Moon, CheckCircle2, AlertTriangle } from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useSharedPrayerTimes } from '@/lib/prayer-times-client'
import { PRAYER_TIMES_ERROR_MESSAGE_MS } from '@/lib/jakim-service'

interface SolatTimesMap {
  subuh: string
  zohor: string
  asar: string
  maghrib: string
  isyak: string
}

const PRAYER_LABELS: Record<keyof SolatTimesMap, string> = {
  subuh: 'Subuh',
  zohor: 'Zohor',
  asar: 'Asar',
  maghrib: 'Maghrib',
  isyak: 'Isyak',
}

function getTodayIsoDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kuala_Lumpur',
  }).format(new Date())
}

function parseTimeToMinutes(hhmm: string): number | null {
  const parts = hhmm.trim().split(':')
  if (parts.length < 2) return null
  const h = Number(parts[0])
  const m = Number(parts[1])
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return null
  return h * 60 + m
}

function playGentleChime(): void {
  if (typeof window === 'undefined') return
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return
  try {
    const ctx = new AudioCtx()
    const notes = [523.25, 659.25, 783.99]
    const now = ctx.currentTime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.25)
      gain.gain.setValueAtTime(0.0001, now + idx * 0.25)
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.25 + 0.04)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.25 + 0.9)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + idx * 0.25)
      osc.stop(now + idx * 0.25 + 0.95)
    })
    window.setTimeout(() => {
      ctx.close().catch(() => {})
    }, 2200)
  } catch {
    // Web Audio API may be blocked before user gesture
  }
}

export function AzanNotifier({ inlineTrigger = false }: { inlineTrigger?: boolean }) {
  const selectedZone = useQuranPulseStore((s) => s.selectedZone)
  const azanSettings = useQuranPulseStore((s) => s.azanSettings)
  const setAzanSettings = useQuranPulseStore((s) => s.setAzanSettings)
  const logPrayer = useQuranPulseStore((s) => s.logPrayer)
  const prayerLogs = useQuranPulseStore((s) => s.prayerLogs)
  const focusMode = useQuranPulseStore((s) => s.focusMode)

  const sharedPrayer = useSharedPrayerTimes(selectedZone)
  const prayerTimes = useMemo<SolatTimesMap | null>(() => {
    const d = sharedPrayer.data
    if (!d) return null
    return {
      subuh: d.fajr || '',
      zohor: d.dhuhr || '',
      asar: d.asr || '',
      maghrib: d.maghrib || '',
      isyak: d.isha || '',
    }
  }, [sharedPrayer.data])
  const sourceLabel = sharedPrayer.loading
    ? 'Memuatkan...'
    : sharedPrayer.data
      ? sharedPrayer.source || `JAKIM e-Solat (${selectedZone})`
      : sharedPrayer.error || PRAYER_TIMES_ERROR_MESSAGE_MS
  const isFallback = false
  const fetchError = !sharedPrayer.loading && (!sharedPrayer.data || Boolean(sharedPrayer.error))
  const [showSettings, setShowSettings] = useState(false)
  const [activeNotification, setActiveNotification] = useState<{
    type: 'azan' | 'fasting'
    prayerKey?: keyof SolatTimesMap
    title: string
    message: string
    logged?: boolean
  } | null>(null)

  const triggeredKeysRef = useRef<Set<string>>(new Set())

  const triggerAzan = useCallback(
    (prayerKey: keyof SolatTimesMap) => {
      const label = PRAYER_LABELS[prayerKey]
      const todayKey = getTodayIsoDate()
      const alreadyLogged = Boolean(prayerLogs[todayKey]?.[prayerKey])
      setActiveNotification({
        type: 'azan',
        prayerKey,
        title: `Waktu ${label}`,
        message: `Telah masuk waktu solat fardu ${label} bagi zon ${selectedZone}.`,
        logged: alreadyLogged,
      })
      if (azanSettings.soundEnabled) {
        playGentleChime()
      }
    },
    [selectedZone, azanSettings.soundEnabled, prayerLogs]
  )

  const triggerFastingReminder = useCallback(
    (maghribTime: string) => {
      setActiveNotification({
        type: 'fasting',
        title: 'Peringatan Berbuka Puasa',
        message: `Waktu Maghrib (${maghribTime}) akan masuk dalam 20 minit bagi zon ${selectedZone}.`,
      })
      if (azanSettings.soundEnabled) {
        playGentleChime()
      }
    },
    [selectedZone, azanSettings.soundEnabled]
  )

  // Check real prayer times once per minute without external audio URLs
  useEffect(() => {
    if (!prayerTimes) return
    const checkSchedule = () => {
      const now = new Date()
      const today = getTodayIsoDate()
      // Post-midnight guard: never fire azan/berbuka from yesterday's snapshot
      // (the shared client refetches at midnight MYT; until then, skip).
      if (sharedPrayer.data?.date && sharedPrayer.data.date !== today) return
      const currentTotal = now.getHours() * 60 + now.getMinutes()

      if (azanSettings.enabled) {
        const keys: Array<keyof SolatTimesMap> = ['subuh', 'zohor', 'asar', 'maghrib', 'isyak']
        for (const key of keys) {
          const pMin = parseTimeToMinutes(prayerTimes[key])
          const dedup = `${today}:${key}`
          // Window of up to 2 minutes so a missed 15s tick (backgrounded tab)
          // still triggers the azan; dedup key prevents repeat notifications.
          if (
            pMin !== null &&
            currentTotal >= pMin &&
            currentTotal <= pMin + 2 &&
            !triggeredKeysRef.current.has(dedup)
          ) {
            triggeredKeysRef.current.add(dedup)
            triggerAzan(key)
          }
        }
      }

      if (azanSettings.berbukaAlert && prayerTimes.maghrib) {
        const maghribMin = parseTimeToMinutes(prayerTimes.maghrib)
        const berbukaDedup = `${today}:berbuka`
        // Null-guard first (TS18047): compute the window only when maghribMin exists.
        if (maghribMin !== null) {
          const windowStart = maghribMin - 20
          const windowEnd = maghribMin - 18 // tolerance of up to 2 minutes
          if (
            currentTotal >= windowStart &&
            currentTotal < windowEnd &&
            !triggeredKeysRef.current.has(berbukaDedup)
          ) {
            triggeredKeysRef.current.add(berbukaDedup)
            triggerFastingReminder(prayerTimes.maghrib)
          }
        }
      }
    }

    const interval = window.setInterval(checkSchedule, 15000)
    return () => window.clearInterval(interval)
  }, [prayerTimes, sharedPrayer.data?.date, azanSettings.enabled, azanSettings.berbukaAlert, triggerAzan, triggerFastingReminder])

  const handleLogPrayer = () => {
    if (!activeNotification?.prayerKey) {
      setActiveNotification(null)
      return
    }
    const today = getTodayIsoDate()
    logPrayer(today, activeNotification.prayerKey, true)
    setActiveNotification((prev) => (prev ? { ...prev, logged: true } : null))
    window.setTimeout(() => setActiveNotification(null), 900)
  }

  if (focusMode && !activeNotification) return null

  return (
    <>
      {/* Settings Trigger */}
      {!focusMode && (
        inlineTrigger ? (
          <button
            type="button"
            onClick={() => setShowSettings((prev) => !prev)}
            className="relative flex h-11 w-11 items-center justify-center rounded-xl border qp-press cursor-pointer"
            style={{
              borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
              background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
              color: 'var(--qp-text-secondary, #a1a1aa)',
            }}
            title="Tetapan Notifikasi Azan"
            aria-label="Tetapan Notifikasi Azan"
          >
            <Bell className="h-4 w-4" />
            {azanSettings.enabled && (
              <span
                className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full"
                style={{ background: 'var(--qp-gold-bright, #d4af37)' }}
              />
            )}
          </button>
        ) : (
          <div className="fixed top-4 right-[7rem] z-[45]">
            <button
              type="button"
              onClick={() => setShowSettings((prev) => !prev)}
              className="flex h-11 w-11 items-center justify-center rounded-xl border backdrop-blur-xl qp-press cursor-pointer"
              style={{
                borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                background: 'var(--qp-surface-glass, rgba(14,14,18,0.88))',
                color: 'var(--qp-text-secondary, #a1a1aa)',
              }}
              title="Tetapan Notifikasi Azan"
              aria-label="Tetapan Notifikasi Azan"
            >
              <Bell className="h-4 w-4" />
              {azanSettings.enabled && (
                <span
                  className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full"
                  style={{ background: 'var(--qp-gold-bright, #d4af37)' }}
                />
              )}
            </button>
          </div>
        )
      )}

      {/* Settings Popover */}
      {showSettings && (
        <>
          <div
            className="fixed inset-0 z-[54]"
            onClick={() => setShowSettings(false)}
            aria-hidden="true"
          />
          <div
            className="fixed right-3 z-[55] w-72 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border p-4 shadow-2xl glass-v7"
            style={{
              top: 'calc(3.5rem + env(safe-area-inset-top, 0px))',
              background: 'var(--qp-bg-medium, #0a0a0a)',
              borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
              color: 'var(--qp-text, #f4f4f5)',
            }}
          >
            <div
              className="mb-3 flex items-center justify-between pb-3"
              style={{ borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}
            >
              <div>
                <h3
                  className="flex items-center gap-2 text-sm font-semibold"
                  style={{ color: 'var(--qp-text, #f4f4f5)' }}
                >
                  <Bell className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                  Notifikasi Azan
                </h3>
                <p
                  className="mt-0.5 flex items-center gap-1 text-[11px]"
                  style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                >
                  {(isFallback || fetchError) && (
                    <AlertTriangle className="h-3 w-3" style={{ color: 'var(--qp-gold-bright, #d4af37)' }} />
                  )}
                  {sourceLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg qp-press cursor-pointer"
                style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                aria-label="Tutup tetapan azan"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className="rounded-lg p-2"
                    style={
                      azanSettings.enabled
                        ? {
                            background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 15%, transparent))',
                            color: 'var(--qp-accent, #d4af37)',
                          }
                        : {
                            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.05))',
                            color: 'var(--qp-text-muted)',
                          }
                    }
                  >
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-medium" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                      Peringatan Solat
                    </div>
                    <div className="text-[10px]" style={{ color: 'var(--qp-text-muted)' }}>
                      Ikut zon {selectedZone}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={azanSettings.enabled}
                  onClick={() => setAzanSettings({ enabled: !azanSettings.enabled })}
                  className="relative inline-flex h-7 w-11 items-center rounded-full transition-colors cursor-pointer"
                  style={{
                    background: azanSettings.enabled
                      ? 'var(--qp-accent, #d4af37)'
                      : 'var(--qp-bg-light, #141417)',
                  }}
                  aria-label="Togol peringatan solat"
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      azanSettings.enabled ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className="rounded-lg p-2"
                    style={
                      azanSettings.soundEnabled
                        ? {
                            background: 'var(--qp-emerald-soft, rgba(16,185,129,0.15))',
                            color: 'var(--qp-emerald-text, #34d399)',
                          }
                        : {
                            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.05))',
                            color: 'var(--qp-text-muted)',
                          }
                    }
                  >
                    {azanSettings.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                  </div>
                  <div>
                    <div className="text-xs font-medium" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                      Nada Loceng Lembut
                    </div>
                    <div className="text-[10px]" style={{ color: 'var(--qp-text-muted)' }}>
                      Audio sintesis tempatan
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={azanSettings.soundEnabled}
                  onClick={() => setAzanSettings({ soundEnabled: !azanSettings.soundEnabled })}
                  className="relative inline-flex h-7 w-11 items-center rounded-full transition-colors cursor-pointer"
                  style={{
                    background: azanSettings.soundEnabled ? '#059669' : 'var(--qp-bg-light, #141417)',
                  }}
                  aria-label="Togol bunyi azan"
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      azanSettings.soundEnabled ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className="rounded-lg p-2"
                    style={
                      azanSettings.berbukaAlert
                        ? {
                            background: 'rgba(14, 165, 233, 0.15)',
                            color: '#0284c7',
                          }
                        : {
                            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.05))',
                            color: 'var(--qp-text-muted)',
                          }
                    }
                  >
                    <Moon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-medium" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                      Peringatan Berbuka
                    </div>
                    <div className="text-[10px]" style={{ color: 'var(--qp-text-muted)' }}>
                      {prayerTimes?.maghrib ? `20 min sebelum ${prayerTimes.maghrib}` : 'Ikut waktu Maghrib'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={azanSettings.berbukaAlert}
                  onClick={() => setAzanSettings({ berbukaAlert: !azanSettings.berbukaAlert })}
                  className="relative inline-flex h-7 w-11 items-center rounded-full transition-colors cursor-pointer"
                  style={{
                    background: azanSettings.berbukaAlert ? '#0284c7' : 'var(--qp-bg-light, #141417)',
                  }}
                  aria-label="Togol peringatan berbuka"
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      azanSettings.berbukaAlert ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {prayerTimes && (
                <div
                  className="rounded-xl border p-2.5 text-[10px]"
                  style={{
                    borderColor: 'var(--qp-border, rgba(255,255,255,0.08))',
                    background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                    color: 'var(--qp-text-secondary, #a1a1aa)',
                  }}
                >
                  <div className="mb-1 flex items-center justify-between" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                    <span>Jadual Hari Ini</span>
                    <span className="font-mono font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                      {selectedZone}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1 text-center font-mono qp-tabular">
                    {(['subuh', 'zohor', 'asar', 'maghrib', 'isyak'] as Array<keyof SolatTimesMap>).map((k) => (
                      <div key={k}>
                        <div className="text-[9px]" style={{ color: 'var(--qp-text-muted)' }}>
                          {PRAYER_LABELS[k].slice(0, 3)}
                        </div>
                        <div className="text-[10px] font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                          {prayerTimes[k] || '--'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Active Notification Banner */}
      {activeNotification && (
        <div
          className="fixed top-6 left-1/2 z-[70] w-[92%] max-w-md -translate-x-1/2 overflow-hidden rounded-2xl border shadow-2xl glass-v7"
          style={{
            borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 35%, transparent))',
            background: 'var(--qp-bg-medium, #0a0a0a)',
            color: 'var(--qp-text, #f4f4f5)',
          }}
        >
          <div
            className="h-1 w-full"
            style={{
              background: activeNotification.type === 'azan' ? 'var(--qp-gold-bright, #d4af37)' : '#0284c7',
            }}
          />
          <div className="flex items-start gap-3 p-4">
            <div
              className="mt-0.5 rounded-xl p-2"
              style={
                activeNotification.type === 'azan'
                  ? {
                      background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 15%, transparent))',
                      color: 'var(--qp-accent, #d4af37)',
                    }
                  : {
                      background: 'rgba(14,165,233,0.15)',
                      color: '#0284c7',
                    }
              }
            >
              {activeNotification.type === 'azan' ? <Bell className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                {activeNotification.title}
              </h4>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                {activeNotification.message}
              </p>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveNotification(null)}
                  className="min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-medium qp-press cursor-pointer"
                  style={{
                    borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                    background: 'var(--qp-surface-subtle, rgba(255,255,255,0.05))',
                    color: 'var(--qp-text, #f4f4f5)',
                  }}
                >
                  Tutup
                </button>
                {activeNotification.type === 'azan' && activeNotification.prayerKey && (
                  <button
                    type="button"
                    onClick={handleLogPrayer}
                    disabled={activeNotification.logged}
                    className="flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold qp-press cursor-pointer"
                    style={
                      activeNotification.logged
                        ? {
                            background: 'var(--qp-emerald-soft, rgba(16,185,129,0.2))',
                            color: 'var(--qp-emerald-text, #34d399)',
                            border: '1px solid var(--qp-emerald-border, rgba(16,185,129,0.35))',
                          }
                        : {
                            background: 'var(--qp-gold-bright, #d4af37)',
                            color: '#000000',
                          }
                    }
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {activeNotification.logged ? 'Direkod' : 'Log Solat'}
                  </button>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveNotification(null)}
              className="flex h-10 w-10 items-center justify-center rounded-lg qp-press cursor-pointer"
              style={{ color: 'var(--qp-text-muted)' }}
              aria-label="Tutup notifikasi"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  )
}

'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Bell, Volume2, VolumeX, X, Moon, CheckCircle2, AlertTriangle } from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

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
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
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

  const [prayerTimes, setPrayerTimes] = useState<SolatTimesMap | null>(null)
  const [sourceLabel, setSourceLabel] = useState<string>('Memuatkan...')
  const [isFallback, setIsFallback] = useState<boolean>(false)
  const [fetchError, setFetchError] = useState<boolean>(false)
  const [showSettings, setShowSettings] = useState(false)
  const [activeNotification, setActiveNotification] = useState<{
    type: 'azan' | 'fasting'
    prayerKey?: keyof SolatTimesMap
    title: string
    message: string
    logged?: boolean
  } | null>(null)

  const triggeredKeysRef = useRef<Set<string>>(new Set())

  // Fetch live JAKIM prayer times for the user's selected zone
  useEffect(() => {
    let cancelled = false
    const loadTimes = async () => {
      try {
        const res = await fetch(`/api/jakim/solat?zone=${encodeURIComponent(selectedZone)}`)
        if (!res.ok) throw new Error('HTTP ' + res.status)
        const json = await res.json()
        const d = json?.data
        if (!cancelled && json?.success && d) {
          setPrayerTimes({
            subuh: d.fajr || '',
            zohor: d.dhuhr || '',
            asar: d.asr || '',
            maghrib: d.maghrib || '',
            isyak: d.isha || '',
          })
          const fallbackFlag = Boolean(json.isFallback || d.isFallback)
          setIsFallback(fallbackFlag)
          setSourceLabel(fallbackFlag ? `Anggaran Offline (${selectedZone})` : (json.source || `JAKIM e-Solat (${selectedZone})`))
          setFetchError(false)
        }
      } catch {
        if (!cancelled) {
          setPrayerTimes(null)
          setIsFallback(true)
          setFetchError(true)
          setSourceLabel('Tidak dapat capai API JAKIM')
        }
      }
    }
    loadTimes()
    return () => {
      cancelled = true
    }
  }, [selectedZone])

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
      const currentTotal = now.getHours() * 60 + now.getMinutes()

      if (azanSettings.enabled) {
        const keys: Array<keyof SolatTimesMap> = ['subuh', 'zohor', 'asar', 'maghrib', 'isyak']
        for (const key of keys) {
          const pMin = parseTimeToMinutes(prayerTimes[key])
          const dedup = `${today}:${key}`
          if (pMin !== null && pMin === currentTotal && !triggeredKeysRef.current.has(dedup)) {
            triggeredKeysRef.current.add(dedup)
            triggerAzan(key)
          }
        }
      }

      if (azanSettings.berbukaAlert && prayerTimes.maghrib) {
        const maghribMin = parseTimeToMinutes(prayerTimes.maghrib)
        const berbukaDedup = `${today}:berbuka`
        if (
          maghribMin !== null &&
          currentTotal === maghribMin - 20 &&
          !triggeredKeysRef.current.has(berbukaDedup)
        ) {
          triggeredKeysRef.current.add(berbukaDedup)
          triggerFastingReminder(prayerTimes.maghrib)
        }
      }
    }

    const interval = window.setInterval(checkSchedule, 15000)
    return () => window.clearInterval(interval)
  }, [prayerTimes, azanSettings.enabled, azanSettings.berbukaAlert, triggerAzan, triggerFastingReminder])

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
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#0a0a0a]/90 text-zinc-300 transition-colors hover:border-[#d4af37]/40 hover:text-[#d4af37] cursor-pointer"
            title="Tetapan Notifikasi Azan"
            aria-label="Tetapan Notifikasi Azan"
          >
            <Bell className="h-4 w-4" />
            {azanSettings.enabled && (
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#d4af37]" />
            )}
          </button>
        ) : (
          <div className="fixed top-4 right-[7rem] z-[45]">
            <button
              type="button"
              onClick={() => setShowSettings((prev) => !prev)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#0a0a0a]/90 text-zinc-300 backdrop-blur-xl transition-colors hover:border-[#d4af37]/40 hover:text-[#d4af37] cursor-pointer"
              title="Tetapan Notifikasi Azan"
              aria-label="Tetapan Notifikasi Azan"
            >
              <Bell className="h-4 w-4" />
              {azanSettings.enabled && (
                <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#d4af37]" />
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
            className="fixed right-3 z-[55] w-72 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-white/10 bg-[#0a0a0a]/95 p-4 shadow-2xl backdrop-blur-xl"
            style={{ top: 'calc(3.5rem + env(safe-area-inset-top, 0px))' }}
          >
          <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                <Bell className="h-4 w-4 text-[#d4af37]" />
                Notifikasi Azan
              </h3>
              <p className="mt-0.5 flex items-center gap-1 text-[10px] text-zinc-400">
                {(isFallback || fetchError) && (
                  <AlertTriangle className="h-3 w-3 text-amber-400" />
                )}
                {sourceLabel}
              </p>
            </div>
            <button
              onClick={() => setShowSettings(false)}
              className="rounded-lg p-1 text-zinc-400 transition-colors hover:bg-white/5 hover:text-zinc-100"
              aria-label="Tutup tetapan azan"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`rounded-lg p-2 ${azanSettings.enabled ? 'bg-[#d4af37]/15 text-[#d4af37]' : 'bg-zinc-900 text-zinc-500'}`}>
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-medium text-zinc-100">Peringatan Solat</div>
                  <div className="text-[10px] text-zinc-500">Ikut zon {selectedZone}</div>
                </div>
              </div>
              <button
                onClick={() => setAzanSettings({ enabled: !azanSettings.enabled })}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${azanSettings.enabled ? 'bg-[#d4af37]' : 'bg-zinc-800'}`}
                aria-label="Togol peringatan solat"
              >
                <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-black transition-transform ${azanSettings.enabled ? 'translate-x-4.5' : 'translate-x-1'}`} />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`rounded-lg p-2 ${azanSettings.soundEnabled ? 'bg-emerald-500/15 text-emerald-400' : 'bg-zinc-900 text-zinc-500'}`}>
                  {azanSettings.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </div>
                <div>
                  <div className="text-xs font-medium text-zinc-100">Nada Loceng Lembut</div>
                  <div className="text-[10px] text-zinc-500">Audio sintesis tempatan</div>
                </div>
              </div>
              <button
                onClick={() => setAzanSettings({ soundEnabled: !azanSettings.soundEnabled })}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${azanSettings.soundEnabled ? 'bg-emerald-500' : 'bg-zinc-800'}`}
                aria-label="Togol bunyi azan"
              >
                <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-black transition-transform ${azanSettings.soundEnabled ? 'translate-x-4.5' : 'translate-x-1'}`} />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`rounded-lg p-2 ${azanSettings.berbukaAlert ? 'bg-sky-500/15 text-sky-400' : 'bg-zinc-900 text-zinc-500'}`}>
                  <Moon className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-medium text-zinc-100">Peringatan Berbuka</div>
                  <div className="text-[10px] text-zinc-500">
                    {prayerTimes?.maghrib ? `20 min sebelum ${prayerTimes.maghrib}` : 'Ikut waktu Maghrib'}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setAzanSettings({ berbukaAlert: !azanSettings.berbukaAlert })}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${azanSettings.berbukaAlert ? 'bg-sky-500' : 'bg-zinc-800'}`}
                aria-label="Togol peringatan berbuka"
              >
                <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-black transition-transform ${azanSettings.berbukaAlert ? 'translate-x-4.5' : 'translate-x-1'}`} />
              </button>
            </div>

            {prayerTimes && (
              <div className="rounded-xl border border-white/5 bg-black/60 p-2.5 text-[10px] text-zinc-400">
                <div className="mb-1 flex items-center justify-between text-zinc-300">
                  <span>Jadual Hari Ini</span>
                  <span className="font-mono text-[#d4af37]">{selectedZone}</span>
                </div>
                <div className="grid grid-cols-5 gap-1 text-center font-mono">
                  {(['subuh', 'zohor', 'asar', 'maghrib', 'isyak'] as Array<keyof SolatTimesMap>).map((k) => (
                    <div key={k}>
                      <div className="text-[9px] text-zinc-500">{PRAYER_LABELS[k].slice(0, 3)}</div>
                      <div className="text-[10px] text-zinc-200">{prayerTimes[k] || '--'}</div>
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
        <div className="fixed top-6 left-1/2 z-[70] w-[92%] max-w-md -translate-x-1/2 overflow-hidden rounded-2xl border border-[#d4af37]/30 bg-[#0a0a0a]/95 shadow-2xl backdrop-blur-xl">
          <div className={`h-1 w-full ${activeNotification.type === 'azan' ? 'bg-[#d4af37]' : 'bg-sky-500'}`} />
          <div className="flex items-start gap-3 p-4">
            <div className={`mt-0.5 rounded-xl p-2 ${activeNotification.type === 'azan' ? 'bg-[#d4af37]/15 text-[#d4af37]' : 'bg-sky-500/15 text-sky-400'}`}>
              {activeNotification.type === 'azan' ? <Bell className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-zinc-100">{activeNotification.title}</h4>
              <p className="mt-0.5 text-xs text-zinc-400">{activeNotification.message}</p>

              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => setActiveNotification(null)}
                  className="rounded-lg border border-white/10 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800"
                >
                  Tutup
                </button>
                {activeNotification.type === 'azan' && activeNotification.prayerKey && (
                  <button
                    onClick={handleLogPrayer}
                    disabled={activeNotification.logged}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      activeNotification.logged
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-[#d4af37] text-black hover:bg-[#e5c454]'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {activeNotification.logged ? 'Direkod' : 'Log Solat'}
                  </button>
                )}
              </div>
            </div>
            <button
              onClick={() => setActiveNotification(null)}
              className="text-zinc-500 transition-colors hover:text-zinc-200"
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

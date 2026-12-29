'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  Bell,
  BatteryCharging,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Volume2,
  VolumeX,
  Square,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  LayoutGrid,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import {
  type AzanHealthStatus,
  getAzanHealth,
  refreshAzanWidget,
  requestExactAlarmPermission,
  requestBatteryOptimizationExemption,
  setAzanNativePreferences,
  syncMonthlyAzanFromJakim,
  testAzan,
  stopAzan,
} from '@/lib/azan-native'

export interface AzanHealthCardProps {
  /** Optional JAKIM zone override; defaults to store selectedZone */
  zone?: string
  /** Compact density for tight bento layouts */
  compact?: boolean
  className?: string
}

export function AzanHealthCard({
  zone,
  compact = false,
  className = '',
}: AzanHealthCardProps) {
  const storeZone = useQuranPulseStore((s) => s.selectedZone)
  const activeZone = (zone || storeZone || 'WLY01').trim().toUpperCase()

  const [health, setHealth] = useState<AzanHealthStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [playingTest, setPlayingTest] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const refreshHealth = useCallback(async () => {
    try {
      const status = await getAzanHealth()
      setHealth(status)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshHealth()
  }, [refreshHealth])

  const handleSync30Days = useCallback(async () => {
    setSyncing(true)
    setErrorMsg(null)
    setFeedback(null)
    try {
      const res = await syncMonthlyAzanFromJakim(activeZone)
      setHealth(res)
      if (res.ok) {
        setFeedback(`Jadual 30 hari zon ${activeZone} disegerakkan (${res.scheduledCount} waktu).`)
      } else {
        setErrorMsg(res.error || 'Gagal memuat waktu solat rasmi — sila semak sambungan')
      }
    } finally {
      setSyncing(false)
    }
  }, [activeZone])

  const handleToggleShortAzan = useCallback(async () => {
    const nextValue = !(health?.shortAzan ?? false)
    setFeedback(null)
    const updated = await setAzanNativePreferences({
      shortAzan: nextValue,
      zone: activeZone,
    })
    setHealth((prev) => (prev ? { ...prev, shortAzan: updated.shortAzan } : prev))
    setFeedback(
      nextValue
        ? 'Azan Ringkas (Mod Pejabat) diaktifkan.'
        : 'Mod Azan Penuh diaktifkan.'
    )
  }, [health?.shortAzan, activeZone])

  const handleToggleRespectSilentDnd = useCallback(async () => {
    const nextValue = !(health?.respectSilentDnd ?? true)
    setFeedback(null)
    const updated = await setAzanNativePreferences({
      respectSilentDnd: nextValue,
      zone: activeZone,
    })
    setHealth((prev) =>
      prev ? { ...prev, respectSilentDnd: updated.respectSilentDnd } : prev
    )
    setFeedback(
      nextValue
        ? 'Mod Senyap & Jangan Ganggu (DND) dihormati sepenuhnya.'
        : 'Peringatan: Azan boleh berbunyi walaupun telefon dalam mod senyap.'
    )
  }, [health?.respectSilentDnd, activeZone])

  const handleRefreshWidget = useCallback(async () => {
    setFeedback(null)
    const res = await refreshAzanWidget()
    if (res.updated) {
      setFeedback(`Widget Skrin Utama (${res.widgetCount}) telah dikemas kini.`)
    } else {
      setFeedback('Tambah widget "Waktu Solat QuranPulse" daripada skrin utama Android.')
    }
    await refreshHealth()
  }, [refreshHealth])

  const handleRequestExactAlarm = useCallback(async () => {
    const res = await requestExactAlarmPermission()
    if (res.opened) {
      setFeedback('Tetapan Penggera Tepat dibuka. Sila benarkan dan kembali ke aplikasi.')
    }
    await refreshHealth()
  }, [refreshHealth])

  const handleRequestBatteryExemption = useCallback(async () => {
    const res = await requestBatteryOptimizationExemption()
    if (res.opened) {
      setFeedback('Tetapan Pengoptimuman Bateri dibuka. Pilih QuranPulse Malaysia → Tidak Terhad.')
    }
    await refreshHealth()
  }, [refreshHealth])

  const handleTestAzan = useCallback(async () => {
    setErrorMsg(null)
    const shortMode = health?.shortAzan ?? false
    const res = await testAzan({ shortAzan: shortMode, prayerName: 'Ujian' })
    setPlayingTest(res.started)
    if (res.started) {
      setFeedback(
        shortMode
          ? 'Memainkan Ujian Azan Ringkas (Mod Pejabat)...'
          : 'Memainkan Ujian Azan Penuh...'
      )
      window.setTimeout(() => setPlayingTest(false), shortMode ? 2400 : 5600)
    } else {
      setErrorMsg('Audio ujian tidak dapat dimainkan pada pelayar ini.')
    }
  }, [health?.shortAzan])

  const handleStopAzan = useCallback(async () => {
    await stopAzan()
    setPlayingTest(false)
    setFeedback('Audio azan dihentikan.')
  }, [])

  const isNative = health?.isNative ?? false
  const exactOk = isNative ? Boolean(health?.exactAlarmAllowed) : true
  const batteryOk = isNative ? Boolean(health?.batteryOptimizationIgnored) : true
  const notifOk = Boolean(health?.notificationAllowed)
  const respectSilentDnd = health?.respectSilentDnd ?? true
  const overallReady = isNative ? exactOk && batteryOk && notifOk : (health?.scheduledCount ?? 0) > 0

  const ringerLabel =
    health?.dndActive
      ? 'DND Aktif'
      : health?.ringerMode === 'silent'
        ? 'Senyap'
        : health?.ringerMode === 'vibrate'
          ? 'Getar'
          : health?.ringerMode === 'normal'
            ? 'Normal'
            : 'Mod Web'

  return (
    <section
      aria-label="Kesihatan Azan"
      className={`rounded-2xl border border-zinc-800 bg-zinc-950/90 text-zinc-100 ${
        compact ? 'p-3.5' : 'p-4'
      } space-y-3.5 overflow-hidden ${className}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            <h3 className="text-sm font-semibold tracking-tight text-white">
              Kesihatan Azan
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-zinc-400">
            Enjin Anti-Putus &amp; Beradab e-Solat JAKIM ({activeZone})
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
            <Smartphone className="h-3 w-3 text-zinc-400" aria-hidden="true" />
            {isNative ? 'Android Natif' : 'Mod Web'}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
              overallReady
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
            }`}
          >
            {overallReady ? (
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
            )}
            {overallReady ? 'Sedia' : 'Perlu Semakan'}
          </span>
        </div>
      </div>

      {/* Diagnostic Status Rows */}
      <div className="grid grid-cols-1 gap-2">
        {/* Exact Alarm */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800/90 bg-zinc-900/60 px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Clock
              className={`h-4 w-4 shrink-0 ${
                exactOk ? 'text-emerald-400' : 'text-amber-400'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-xs font-medium text-zinc-100">
                Izin Penggera Tepat (Exact Alarm)
              </div>
              <div className="text-[11px] text-zinc-400">
                {isNative
                  ? exactOk
                    ? 'Aktif — azan dibunyikan tepat waktu walaupun mod Doze'
                    : 'Belum dibenarkan — azan mungkin lewat pada Android 14–16'
                  : 'Diperlukan pada aplikasi Android natif (APK)'}
              </div>
            </div>
          </div>
          {isNative && !exactOk ? (
            <button
              type="button"
              onClick={handleRequestExactAlarm}
              className="min-h-[44px] shrink-0 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 text-xs font-medium text-amber-200 transition hover:bg-amber-500/25"
            >
              Benarkan
            </button>
          ) : (
            <span
              className={`shrink-0 text-xs font-medium ${
                exactOk ? 'text-emerald-400' : 'text-zinc-400'
              }`}
            >
              {isNative ? 'Aktif' : 'Web'}
            </span>
          )}
        </div>

        {/* Battery Optimization */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800/90 bg-zinc-900/60 px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <BatteryCharging
              className={`h-4 w-4 shrink-0 ${
                batteryOk ? 'text-emerald-400' : 'text-amber-400'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-xs font-medium text-zinc-100">
                Pengoptimuman Bateri
              </div>
              <div className="text-[11px] text-zinc-400">
                {isNative
                  ? batteryOk
                    ? 'Dikecualikan — perkhidmatan azan tidak dimatikan sistem'
                    : 'Terhad — kecualikan bateri agar azan tidak terhenti'
                  : 'Urus pengecualian bateri apabila dipasang di Android'}
              </div>
            </div>
          </div>
          {isNative && !batteryOk ? (
            <button
              type="button"
              onClick={handleRequestBatteryExemption}
              className="min-h-[44px] shrink-0 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 text-xs font-medium text-amber-200 transition hover:bg-amber-500/25"
            >
              Tetapkan
            </button>
          ) : (
            <span
              className={`shrink-0 text-xs font-medium ${
                batteryOk ? 'text-emerald-400' : 'text-zinc-400'
              }`}
            >
              {isNative ? 'Dikecualikan' : 'Web'}
            </span>
          )}
        </div>

        {/* Notifications + AudioFocus Anti-Putus */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800/90 bg-zinc-900/60 px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Bell
              className={`h-4 w-4 shrink-0 ${
                notifOk ? 'text-emerald-400' : 'text-zinc-400'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-xs font-medium text-zinc-100">
                Notifikasi, AudioFocus &amp; Volume Down
              </div>
              <div className="text-[11px] text-zinc-400">
                AudioFocus anti-putus WhatsApp; Volume Down hanya perlahankan bunyi; tekan Hentikan Azan untuk tamat.
              </div>
            </div>
          </div>
          <span
            className={`shrink-0 text-xs font-medium ${
              notifOk ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {notifOk ? 'Aktif' : 'Belum Aktif'}
          </span>
        </div>

        {/* Calm OLED Gold Home Screen Widget */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-zinc-900/60 px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <LayoutGrid className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-xs font-medium text-zinc-100">
                Widget Skrin Utama (Calm OLED Emas)
              </div>
              <div className="text-[11px] text-zinc-400">
                {isNative
                  ? (health?.widgetInstalledCount ?? 0) > 0
                    ? `${health?.widgetInstalledCount} widget aktif memaparkan kiraan detik & zon ${activeZone}`
                    : 'Sedia dipasang: tahan lama skrin utama → Widget → Waktu Solat QuranPulse'
                  : 'Tersedia pada APK Android (Skrin Utama & Skrin Kunci)'}
              </div>
            </div>
          </div>
          {isNative ? (
            <button
              type="button"
              onClick={handleRefreshWidget}
              className="min-h-[44px] shrink-0 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
            >
              Segar
            </button>
          ) : (
            <span className="shrink-0 text-xs font-medium text-amber-300">
              APK
            </span>
          )}
        </div>
      </div>

      {/* Next Scheduled Azan + 30-day cache sync */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-black/70 px-3 py-2.5">
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider text-zinc-500">
            Jadual Azan Seterusnya
          </div>
          <div className="mt-0.5 truncate text-sm font-semibold text-white">
            {loading
              ? 'Menyemak jadual...'
              : health?.nextScheduledAzan || 'Belum disegerakkan'}
          </div>
          <div className="text-[11px] text-zinc-400">
            {health?.scheduledCount
              ? `${health.scheduledCount} waktu dijadualkan (auto-muat turun sebelum 25 haribulan)`
              : 'Tekan Segerak 30 Hari untuk simpan jadual bulanan luar talian'}
          </div>
        </div>
        <button
          type="button"
          onClick={handleSync30Days}
          disabled={syncing}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-xs font-medium text-zinc-100 transition hover:border-emerald-500/50 hover:text-emerald-300 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          {syncing ? 'Menyegerak...' : 'Segerak 30 Hari'}
        </button>
      </div>

      {/* Respect Silent / DND Etiquette Toggle */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800/90 bg-zinc-900/50 px-3 py-2.5">
        <div className="flex min-w-0 items-start gap-2.5">
          <VolumeX className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-zinc-100">
              <span>Hormat Mod Senyap &amp; DND</span>
              <span className="rounded-md border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">
                {ringerLabel}
              </span>
            </div>
            <div className="text-[11px] text-zinc-400">
              Tidak pernah mainkan audio kuat apabila telefon dalam mod senyap, getar atau Jangan Ganggu (DND).
            </div>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={respectSilentDnd}
          aria-label="Hormat Mod Senyap dan DND"
          onClick={handleToggleRespectSilentDnd}
          className={`relative inline-flex h-7 w-12 min-w-[48px] shrink-0 items-center rounded-full border transition ${
            respectSilentDnd
              ? 'border-emerald-500/60 bg-emerald-600'
              : 'border-zinc-700 bg-zinc-800'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white transition ${
              respectSilentDnd ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {/* Short Azan (Mod Pejabat) Toggle */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800/90 bg-zinc-900/50 px-3 py-2.5">
        <div className="min-w-0">
          <div className="text-xs font-medium text-zinc-100">
            Azan Ringkas (Mod Pejabat)
          </div>
          <div className="text-[11px] text-zinc-400">
            Mainkan nada azan ringkas mesra pejabat berbanding azan penuh. Tetapan kekal selepas kemas kini.
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={Boolean(health?.shortAzan)}
          aria-label="Aktifkan Azan Ringkas Mod Pejabat"
          onClick={handleToggleShortAzan}
          className={`relative inline-flex h-7 w-12 min-w-[48px] shrink-0 items-center rounded-full border transition ${
            health?.shortAzan
              ? 'border-emerald-500/60 bg-emerald-600'
              : 'border-zinc-700 bg-zinc-800'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white transition ${
              health?.shortAzan ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {/* Test Azan & Stop Controls */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleTestAzan}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
        >
          <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          Uji Azan
        </button>

        <button
          type="button"
          onClick={handleStopAzan}
          className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition ${
            playingTest
              ? 'border-rose-500/50 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
              : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
          }`}
        >
          <Square className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Hentikan Azan
        </button>
      </div>

      {feedback && (
        <p className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
          {feedback}
        </p>
      )}
      {errorMsg && (
        <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {errorMsg}
        </p>
      )}
    </section>
  )
}

export default AzanHealthCard

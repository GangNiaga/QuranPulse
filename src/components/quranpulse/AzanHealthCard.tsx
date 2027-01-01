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
      className={`rounded-2xl border glass-v7 ${
        compact ? 'p-3.5' : 'p-4'
      } space-y-3.5 overflow-hidden ${className}`}
      style={{
        borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
        color: 'var(--qp-text, #f4f4f5)',
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <ShieldCheck
              className="h-4 w-4 shrink-0"
              style={{ color: 'var(--qp-emerald-text, #34d399)' }}
              aria-hidden="true"
            />
            <h3 className="text-sm font-semibold tracking-tight" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              Kesihatan Azan
            </h3>
          </div>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Enjin Anti-Putus &amp; Beradab e-Solat JAKIM ({activeZone})
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
          <span
            className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium"
            style={{
              borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
              background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
              color: 'var(--qp-text-secondary, #a1a1aa)',
            }}
          >
            <Smartphone className="h-3 w-3" style={{ color: 'var(--qp-text-muted, #71717a)' }} aria-hidden="true" />
            {isNative ? 'Android Natif' : 'Mod Web'}
          </span>
          <span
            className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium"
            style={
              overallReady
                ? {
                    borderColor: 'var(--qp-emerald-border, rgba(16,185,129,0.3))',
                    background: 'var(--qp-emerald-soft, rgba(16,185,129,0.1))',
                    color: 'var(--qp-emerald-text, #34d399)',
                  }
                : {
                    borderColor: 'var(--qp-warn-border, rgba(245,158,11,0.35))',
                    background: 'var(--qp-warn-bg, rgba(245,158,11,0.12))',
                    color: 'var(--qp-warn-text, #fde68a)',
                  }
            }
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
        <div
          className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5"
          style={{
            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
          }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Clock
              className="h-4 w-4 shrink-0"
              style={{ color: exactOk ? 'var(--qp-emerald-text, #34d399)' : 'var(--qp-gold, #d4af37)' }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-xs font-medium" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                Izin Penggera Tepat (Exact Alarm)
              </div>
              <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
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
              className="min-h-[44px] shrink-0 rounded-lg border px-3 text-xs font-medium qp-press cursor-pointer"
              style={{
                borderColor: 'var(--qp-warn-border, rgba(245,158,11,0.4))',
                background: 'var(--qp-warn-bg, rgba(245,158,11,0.15))',
                color: 'var(--qp-warn-text, #fde68a)',
              }}
            >
              Benarkan
            </button>
          ) : (
            <span
              className="shrink-0 text-xs font-medium"
              style={{ color: exactOk ? 'var(--qp-emerald-text, #34d399)' : 'var(--qp-text-secondary, #a1a1aa)' }}
            >
              {isNative ? 'Aktif' : 'Web'}
            </span>
          )}
        </div>

        {/* Battery Optimization */}
        <div
          className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5"
          style={{
            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
          }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <BatteryCharging
              className="h-4 w-4 shrink-0"
              style={{ color: batteryOk ? 'var(--qp-emerald-text, #34d399)' : 'var(--qp-gold, #d4af37)' }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-xs font-medium" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                Pengoptimuman Bateri
              </div>
              <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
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
              className="min-h-[44px] shrink-0 rounded-lg border px-3 text-xs font-medium qp-press cursor-pointer"
              style={{
                borderColor: 'var(--qp-warn-border, rgba(245,158,11,0.4))',
                background: 'var(--qp-warn-bg, rgba(245,158,11,0.15))',
                color: 'var(--qp-warn-text, #fde68a)',
              }}
            >
              Tetapkan
            </button>
          ) : (
            <span
              className="shrink-0 text-xs font-medium"
              style={{ color: batteryOk ? 'var(--qp-emerald-text, #34d399)' : 'var(--qp-text-secondary, #a1a1aa)' }}
            >
              {isNative ? 'Dikecualikan' : 'Web'}
            </span>
          )}
        </div>

        {/* Notifications + AudioFocus Anti-Putus */}
        <div
          className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5"
          style={{
            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
          }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Bell
              className="h-4 w-4 shrink-0"
              style={{ color: notifOk ? 'var(--qp-emerald-text, #34d399)' : 'var(--qp-text-muted, #71717a)' }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-xs font-medium" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                Notifikasi, AudioFocus &amp; Volume Down
              </div>
              <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                AudioFocus anti-putus WhatsApp; Volume Down hanya perlahankan bunyi; tekan Hentikan Azan untuk tamat.
              </div>
            </div>
          </div>
          <span
            className="shrink-0 text-xs font-medium"
            style={{ color: notifOk ? 'var(--qp-emerald-text, #34d399)' : 'var(--qp-gold, #d4af37)' }}
          >
            {notifOk ? 'Aktif' : 'Belum Aktif'}
          </span>
        </div>

        {/* Calm OLED Gold Home Screen Widget */}
        <div
          className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5"
          style={{
            borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 30%, transparent))',
            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
          }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <LayoutGrid className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-xs font-medium" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                Widget Skrin Utama (Calm OLED Emas)
              </div>
              <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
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
              className="min-h-[44px] shrink-0 rounded-lg border px-2.5 text-xs font-medium qp-press cursor-pointer"
              style={{
                borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 35%, transparent))',
                background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 12%, transparent))',
                color: 'var(--qp-accent, #d4af37)',
              }}
            >
              Segar
            </button>
          ) : (
            <span className="shrink-0 text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
              APK
            </span>
          )}
        </div>
      </div>

      {/* Next Scheduled Azan + 30-day cache sync */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5"
        style={{
          borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
          background: 'var(--qp-bg-medium, #0a0a0a)',
        }}
      >
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
            Jadual Azan Seterusnya
          </div>
          <div className="mt-0.5 truncate text-sm font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            {loading
              ? 'Menyemak jadual...'
              : health?.nextScheduledAzan || 'Belum disegerakkan'}
          </div>
          <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            {health?.scheduledCount
              ? `${health.scheduledCount} waktu dijadualkan (auto-muat turun sebelum 25 haribulan)`
              : 'Tekan Segerak 30 Hari untuk simpan jadual bulanan luar talian'}
          </div>
        </div>
        <button
          type="button"
          onClick={handleSync30Days}
          disabled={syncing}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium qp-press disabled:opacity-50 cursor-pointer"
          style={{
            borderColor: 'var(--qp-border, rgba(255,255,255,0.15))',
            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.05))',
            color: 'var(--qp-text, #f4f4f5)',
          }}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          {syncing ? 'Menyegerak...' : 'Segerak 30 Hari'}
        </button>
      </div>

      {/* Respect Silent / DND Etiquette Toggle */}
      <div
        className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5"
        style={{
          borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
          background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
        }}
      >
        <div className="flex min-w-0 items-start gap-2.5">
          <VolumeX
            className="mt-0.5 h-4 w-4 shrink-0"
            style={{ color: 'var(--qp-emerald-text, #34d399)' }}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              <span>Hormat Mod Senyap &amp; DND</span>
              <span
                className="rounded-md border px-1.5 py-0.5 text-[10px]"
                style={{
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.12))',
                  background: 'var(--qp-bg-medium, #0a0a0a)',
                  color: 'var(--qp-text-secondary, #a1a1aa)',
                }}
              >
                {ringerLabel}
              </span>
            </div>
            <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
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
          className="relative inline-flex min-h-[44px] h-11 w-12 min-w-[48px] shrink-0 items-center rounded-full border transition cursor-pointer"
          style={{
            borderColor: respectSilentDnd
              ? 'var(--qp-emerald-border, rgba(16,185,129,0.6))'
              : 'var(--qp-border, rgba(255,255,255,0.15))',
            background: respectSilentDnd ? '#059669' : 'var(--qp-bg-light, #141417)',
          }}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
              respectSilentDnd ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {/* Short Azan (Mod Pejabat) Toggle */}
      <div
        className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5"
        style={{
          borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
          background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
        }}
      >
        <div className="min-w-0">
          <div className="text-xs font-medium" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            Azan Ringkas (Mod Pejabat)
          </div>
          <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Mainkan nada azan ringkas mesra pejabat berbanding azan penuh. Tetapan kekal selepas kemas kini.
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={Boolean(health?.shortAzan)}
          aria-label="Aktifkan Azan Ringkas Mod Pejabat"
          onClick={handleToggleShortAzan}
          className="relative inline-flex min-h-[44px] h-11 w-12 min-w-[48px] shrink-0 items-center rounded-full border transition cursor-pointer"
          style={{
            borderColor: health?.shortAzan
              ? 'var(--qp-emerald-border, rgba(16,185,129,0.6))'
              : 'var(--qp-border, rgba(255,255,255,0.15))',
            background: health?.shortAzan ? '#059669' : 'var(--qp-bg-light, #141417)',
          }}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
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
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold qp-press cursor-pointer"
          style={{
            borderColor: 'var(--qp-emerald-border, rgba(16,185,129,0.4))',
            background: 'var(--qp-emerald-soft, rgba(16,185,129,0.14))',
            color: 'var(--qp-emerald-text, #34d399)',
          }}
        >
          <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          Uji Azan
        </button>

        <button
          type="button"
          onClick={handleStopAzan}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold qp-press cursor-pointer"
          style={
            playingTest
              ? {
                  borderColor: 'rgba(244, 63, 94, 0.5)',
                  background: 'rgba(244, 63, 94, 0.16)',
                  color: '#fb7185',
                }
              : {
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.12))',
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                  color: 'var(--qp-text-secondary, #a1a1aa)',
                }
          }
        >
          <Square className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Hentikan Azan
        </button>
      </div>

      {feedback && (
        <p
          className="rounded-lg border px-3 py-2 text-xs"
          style={{
            borderColor: 'var(--qp-emerald-border, rgba(16,185,129,0.3))',
            background: 'var(--qp-emerald-soft, rgba(16,185,129,0.1))',
            color: 'var(--qp-emerald-text, #34d399)',
          }}
        >
          {feedback}
        </p>
      )}
      {errorMsg && (
        <p className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-500 dark:text-rose-200">
          {errorMsg}
        </p>
      )}
    </section>
  )
}

export default AzanHealthCard

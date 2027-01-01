'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import {
  MapPin,
  Navigation,
  Bell,
  Type,
  Eye,
  Globe,
  Palette,
  Download,
  Upload,
  ShieldCheck,
  ExternalLink,
  Sparkles,
  Check,
  Loader2,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  HeartHandshake,
  Cpu,
  Cloud,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import {
  exportQuranReaderData,
  importQuranReaderData,
} from '@/stores/quran-reader-store'
import {
  jakimService,
  getZoneSplit2027Notice,
  readConfirmedZoneSplit2027,
  markZoneSplit2027Confirmed,
  ZONE_SPLIT_2027_BANNER_MESSAGE_MS,
  type JakimZone,
} from '@/lib/jakim-service'
import { inspectOfflineSolatCache } from '@/lib/prayer-times-client'
import { findNearestJakimZone } from '@/lib/musafir-utils'
import { THEMES, applyTheme, type AppThemeId } from '../ThemeSwitcherModal'
import { OnboardingFlow } from '../OnboardingFlow'
import { AzanHealthCard } from '../AzanHealthCard'
import { SokongBeradab } from './ibadah/SokongBeradab'
import { DhikrReminderCard } from './ibadah/DhikrReminderCard'
import { setAzanNativePreferences } from '@/lib/azan-native'
import { getArabicFontClass, getMalaysiaDateParts } from '../malaysia-time'
import { toast } from '@/hooks/use-toast'
import { apiUrl } from '@/lib/api-client'

const AiEdgeSettingsView = dynamic(
  () => import('./tetapan/AiEdgeSettingsView').then((m) => m.AiEdgeSettingsView),
  {
    ssr: false,
    loading: () => (
      <div
        className="glass-v7 rounded-2xl border p-4 text-xs"
        style={{
          background: 'var(--qp-card-bg, #0a0a0a)',
          borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
          color: 'var(--qp-text-secondary, #a1a1aa)',
        }}
      >
        Memuatkan tetapan AI Luar Talian...
      </div>
    ),
  }
)

const AccountSettingsView = dynamic(
  () => import('./tetapan/AccountSettingsView').then((m) => m.AccountSettingsView),
  {
    ssr: false,
    loading: () => (
      <div
        className="glass-v7 rounded-2xl border p-4 text-xs"
        style={{
          background: 'var(--qp-card-bg, #0a0a0a)',
          borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
          color: 'var(--qp-text-secondary, #a1a1aa)',
        }}
      >
        Memuatkan tetapan akaun...
      </div>
    ),
  }
)

type SettingsSectionId = 'akaun' | 'solat' | 'paparan' | 'ai-edge' | 'data' | 'sokong' | 'tentang'

const ARABIC_FONT_STEPS: Array<{ value: 'small' | 'medium' | 'large' | 'x-large'; label: string }> = [
  { value: 'small', label: 'Kecil' },
  { value: 'medium', label: 'Sederhana' },
  { value: 'large', label: 'Besar' },
  { value: 'x-large', label: 'Sangat Besar' },
]

const OFFICIAL_PORTALS = [
  { label: 'Portal e-Solat JAKIM', url: 'https://www.e-solat.gov.my' },
  { label: 'MyHadith JAKIM', url: 'https://myhadith.islam.gov.my' },
  { label: 'Pejabat Mufti Wilayah Persekutuan', url: 'https://muftiwp.gov.my' },
  { label: 'Sumber Maklumat Al-Ahkam Al-Fiqhiyyah (e-SMAF)', url: 'https://e-smaf.islam.gov.my' },
  { label: 'e-Khutbah Rasmi JAKIM', url: 'https://www.islam.gov.my/ms/e-khutbah' },
]

const SECTION_TITLES: Record<SettingsSectionId, string> = {
  akaun: 'Akaun & Penyegerakan Awan',
  solat: 'Zon Solat & Azan',
  paparan: 'Paparan & Tema',
  'ai-edge': 'AI Luar Talian (Edge)',
  data: 'Data & Sandaran',
  sokong: 'Sokong Pembangun',
  tentang: 'Tentang & Pematuhan ASWJ',
}

const CARD_STYLE = {
  background: 'var(--qp-card-bg, #0a0a0a)',
  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
  color: 'var(--qp-text, #f4f4f5)',
} as const

const SUB_SURFACE_STYLE = {
  background: 'var(--qp-bg-medium, #111114)',
  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
} as const

export function TetapanTab() {
  // Narrow selectors (TUGAS-15): settings tab re-renders only for the fields it edits.
  const navigateToIbadah = useQuranPulseStore((s) => s.navigateToIbadah)
  const selectedZone = useQuranPulseStore((s) => s.selectedZone)
  const setSelectedZone = useQuranPulseStore((s) => s.setSelectedZone)
  const azanSettings = useQuranPulseStore((s) => s.azanSettings)
  const setAzanSettings = useQuranPulseStore((s) => s.setAzanSettings)
  const arabicFontSize = useQuranPulseStore((s) => s.arabicFontSize)
  const setArabicFontSize = useQuranPulseStore((s) => s.setArabicFontSize)
  const elderlyMode = useQuranPulseStore((s) => s.elderlyMode)
  const setElderlyMode = useQuranPulseStore((s) => s.setElderlyMode)
  const language = useQuranPulseStore((s) => s.language)
  const setLanguage = useQuranPulseStore((s) => s.setLanguage)
  const importBackupState = useQuranPulseStore((s) => s.importBackupState)

  // iOS Settings-style 1-screen grouped root list -> drill-down focused section view
  const [activeSection, setActiveSection] = useState<SettingsSectionId | null>(null)

  const [zones, setZones] = useState<JakimZone[]>(() => jakimService.getZones())
  const [zoneSourceLabel, setZoneSourceLabel] = useState('Senarai Rasmi')
  const [zonePickerOpen, setZonePickerOpen] = useState(false)
  const [zoneSearch, setZoneSearch] = useState('')
  const [gpsLoading, setGpsLoading] = useState(false)
  const [gpsError, setGpsError] = useState<string | null>(null)
  const [gpsSuggestion, setGpsSuggestion] = useState<{ code: string; label: string } | null>(null)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [confirmedSplitZones, setConfirmedSplitZones] = useState<string[]>(() =>
    readConfirmedZoneSplit2027()
  )
  const [activeTheme, setActiveTheme] = useState<AppThemeId>(() => {
    if (typeof window === 'undefined') return 'oled'
    const saved = localStorage.getItem('quranpulse_theme') as AppThemeId | null
    return saved && THEMES.some((t) => t.id === saved) ? saved : 'oled'
  })

  const zoneSplitNotice = useMemo(
    () => getZoneSplit2027Notice(selectedZone, confirmedSplitZones),
    [selectedZone, confirmedSplitZones]
  )

  const handleConfirmZoneSelection = (zoneCode: string, label?: string) => {
    setSelectedZone(zoneCode)
    markZoneSplit2027Confirmed(selectedZone)
    markZoneSplit2027Confirmed(zoneCode)
    setConfirmedSplitZones(readConfirmedZoneSplit2027())
    if (label) {
      toast({ title: 'Zon solat disahkan', description: `${label} (${zoneCode})` })
    }
  }

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Dynamic remote zones fetch (with local fallback via jakimService)
  useEffect(() => {
    let cancelled = false
    fetch(apiUrl('/api/jakim/zones'))
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled && json?.success && Array.isArray(json.data) && json.data.length > 0) {
          setZones(json.data as JakimZone[])
          setZoneSourceLabel(json.source ? `Dinamik (${json.source})` : 'Zon Dinamik Rasmi')
        }
      })
      .catch(() => {
        // Keep static official fallback
      })
    return () => {
      cancelled = true
    }
  }, [])

  const currentZone = useMemo(
    () => zones.find((z) => z.code.toUpperCase() === selectedZone.toUpperCase()),
    [zones, selectedZone]
  )

  const filteredZonesByState = useMemo(() => {
    const q = zoneSearch.trim().toLowerCase()
    const list = q
      ? zones.filter(
          (z) =>
            z.code.toLowerCase().includes(q) ||
            z.nameMs.toLowerCase().includes(q) ||
            z.stateMs.toLowerCase().includes(q)
        )
      : zones

    const grouped: Record<string, JakimZone[]> = {}
    for (const z of list) {
      const key = z.stateMs || z.state || 'Malaysia'
      if (!grouped[key]) grouped[key] = []
      grouped[key].push(z)
    }
    return grouped
  }, [zones, zoneSearch])

  const handleSuggestGpsZone = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('Pelayar atau peranti ini tidak menyokong pengesanan GPS.')
      return
    }
    setGpsLoading(true)
    setGpsError(null)
    setGpsSuggestion(null)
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
      (err) => {
        setGpsLoading(false)
        setGpsError(
          err.code === 1
            ? 'Kebenaran lokasi ditolak. Sila pilih zon secara manual.'
            : 'Isyarat GPS tidak tersedia buat masa ini.'
        )
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    )
  }

  const handleSelectTheme = (id: AppThemeId) => {
    setActiveTheme(id)
    const cachedSolat = inspectOfflineSolatCache(selectedZone)
    const prayerWindow =
      cachedSolat.kind === 'fresh'
        ? {
            subuh: cachedSolat.data.fajr,
            syuruk: cachedSolat.data.syuruk,
            maghrib: cachedSolat.data.maghrib,
          }
        : undefined
    applyTheme(id, prayerWindow)
    toast({ title: 'Tema dikemas kini', description: THEMES.find((t) => t.id === id)?.name })
  }

  const handleExportJson = () => {
    const s = useQuranPulseStore.getState()
    const quranReader = exportQuranReaderData()
    const payload = {
      schema: 'quranpulse-backup-v2',
      exportedAt: new Date().toISOString(),
      data: {
        userName: s.userName,
        selectedZone: s.selectedZone,
        arabicFontSize: s.arabicFontSize,
        elderlyMode: s.elderlyMode,
        language: s.language,
        lastReadSurah: s.lastReadSurah,
        lastReadAyah: s.lastReadAyah,
        lastReadSurahName: s.lastReadSurahName,
        bookmarkedVerses: s.bookmarkedVerses,
        bookmarkedSurahs: s.bookmarkedSurahs,
        khatamPages: s.khatamPages,
        khatamMarkedVerses: s.khatamMarkedVerses,
        iqraBook: s.iqraBook,
        iqraPage: s.iqraPage,
        iqraCompletedPages: s.iqraCompletedPages,
        ibadahRecords: s.ibadahRecords,
        prayerLogs: s.prayerLogs,
        azanSettings: s.azanSettings,
        uzurMode: s.uzurMode,
        qadhaPuasaEntries: s.qadhaPuasaEntries,
        penyokongPro: s.penyokongPro,
        quranReader,
      },
    }

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `quranpulse-backup-${getMalaysiaDateParts().dateKey}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast({
      title: 'Sandaran JSON dimuat turun',
      description: 'Termasuk nota tadabbur, pelan Khatam, qadha & rekod ibadah lokal.',
    })
  }

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const data = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed
      if (!data || typeof data !== 'object') {
        throw new Error('Format JSON tidak sah')
      }
      importBackupState(data)
      const readerResult = importQuranReaderData(data)
      if (data.language === 'ms' || data.language === 'en') {
        try {
          localStorage.setItem('quranpulse_language', data.language)
          document.documentElement.lang = data.language
        } catch {
          // ignore
        }
      }
      toast({
        title: 'Sandaran berjaya diimport',
        description: readerResult.imported
          ? `Dipulihkan (termasuk ${readerResult.notesCount} nota & ${readerResult.goalsCount} matlamat hafazan).`
          : 'Tetapan dan rekod ibadah telah dipulihkan.',
      })
    } catch {
      toast({
        title: 'Gagal mengimport fail',
        description: 'Sila pastikan fail adalah sandaran JSON QuranPulse yang sah.',
      })
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const fontStepIdx = Math.max(
    0,
    ARABIC_FONT_STEPS.findIndex((s) => s.value === arabicFontSize)
  )
  const activeThemeName = THEMES.find((t) => t.id === activeTheme)?.name || 'Calm OLED'

  // ═══ DEFAULT 1-SCREEN ROOT VIEW (<= 820px height, iOS Settings grouped list) ═══
  if (activeSection === null) {
    const rows: Array<{
      id: SettingsSectionId
      title: string
      value: string
      badge?: string
      icon: React.ReactNode
    }> = [
      {
        id: 'akaun',
        title: 'Akaun & Penyegerakan Awan',
        value: 'Log masuk / Daftar · Sandaran data pilihan',
        icon: <Cloud className="h-4 w-4" />,
      },
      {
        id: 'solat',
        title: 'Zon Solat & Azan',
        value: `${currentZone ? currentZone.nameMs : selectedZone} · Azan ${azanSettings.enabled ? 'Aktif' : 'Dimatikan'}`,
        badge: zoneSplitNotice.affected ? '2027' : undefined,
        icon: <MapPin className="h-4 w-4" />,
      },
      {
        id: 'paparan',
        title: 'Paparan & Tema',
        value: `${activeThemeName} · Fon ${ARABIC_FONT_STEPS[fontStepIdx]?.label || 'Sederhana'}${elderlyMode ? ' · Warga Emas' : ''}`,
        icon: <Palette className="h-4 w-4" />,
      },
      {
        id: 'ai-edge',
        title: 'AI Luar Talian (Edge)',
        value: 'WebGPU, model opt-in & benchmark',
        icon: <Cpu className="h-4 w-4" />,
      },
      {
        id: 'data',
        title: 'Data & Sandaran',
        value: 'Eksport / Import JSON lokal · Panduan mula',
        icon: <BookOpen className="h-4 w-4" />,
      },
      {
        id: 'sokong',
        title: 'Sokong Pembangun',
        value: 'Upah kejuruteraan halal · 0 Iklan',
        icon: <HeartHandshake className="h-4 w-4" />,
      },
      {
        id: 'tentang',
        title: 'Tentang & Pematuhan ASWJ',
        value: 'PDPA 2024 · Portal rasmi · KDN Akta 326',
        icon: <ShieldCheck className="h-4 w-4" />,
      },
    ]

    return (
      <div
        className="qp-scroll flex flex-1 flex-col overflow-y-auto px-4 pt-3 pb-6 space-y-4"
        style={{ color: 'var(--qp-text, #f4f4f5)' }}
      >
        <div>
          <h2
            className={`${elderlyMode ? 'text-2xl' : 'text-lg'} font-bold tracking-tight`}
            style={{ color: 'var(--qp-text, #f4f4f5)' }}
          >
            Tetapan
          </h2>
          <p
            className="text-xs leading-relaxed"
            style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
          >
            Urus akaun, zon waktu solat, paparan bacaan &amp; sandaran peranti
          </p>
        </div>

        {/* Grouped 1-Screen Settings List */}
        <div
          className="glass-v7 overflow-hidden rounded-2xl border divide-y"
          style={{
            background: 'var(--qp-card-bg, #0a0a0a)',
            borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
          }}
        >
          {rows.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => setActiveSection(row.id)}
              className="qp-press flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
              style={{
                borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                color: 'var(--qp-text, #f4f4f5)',
              }}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 14%, transparent)',
                    color: 'var(--qp-gold, #d4af37)',
                  }}
                >
                  {row.icon}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-semibold">{row.title}</span>
                    {row.badge && (
                      <span className="shrink-0 rounded-full border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-500">
                        {row.badge}
                      </span>
                    )}
                  </div>
                  <div
                    className="truncate text-xs"
                    style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                  >
                    {row.value}
                  </div>
                </div>
              </div>
              <ChevronRight
                className="h-4 w-4 shrink-0"
                style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
              />
            </button>
          ))}
        </div>

        {/* Quick 1-Tap Mod Warga Emas Switch right on the calm root screen */}
        <div
          className="glass-v7 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3"
          style={CARD_STYLE}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              style={{
                background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 14%, transparent)',
                color: 'var(--qp-gold, #d4af37)',
              }}
            >
              <Eye className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">Mod Warga Emas</div>
              <div
                className="truncate text-xs"
                style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
              >
                Teks besar &amp; paparan Utama ringkas
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={elderlyMode}
            onClick={() => setElderlyMode(!elderlyMode)}
            className="relative flex h-11 w-14 shrink-0 items-center rounded-full border p-1 transition-colors cursor-pointer"
            style={{
              background: elderlyMode
                ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 25%, transparent)'
                : 'var(--qp-bg-medium, #111114)',
              borderColor: elderlyMode
                ? 'var(--qp-gold, #d4af37)'
                : 'var(--qp-border, rgba(255, 255, 255, 0.15))',
            }}
            aria-label="Togol Mod Warga Emas"
          >
            <span
              className={`h-7 w-7 rounded-full transition-transform ${
                elderlyMode ? 'translate-x-5' : 'translate-x-0'
              }`}
              style={{
                background: elderlyMode
                  ? 'var(--qp-gold, #d4af37)'
                  : 'var(--qp-text-secondary, #71717a)',
              }}
            />
          </button>
        </div>

        <p
          className="px-1 text-center text-xs"
          style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
        >
          100% Simpanan Lokal · 0 Iklan · 0 Penjejakan ·{' '}
          <Link href="/privacy" className="underline" style={{ color: 'var(--qp-gold, #d4af37)' }}>
            Privasi PDPA 2024
          </Link>
        </p>

        <OnboardingFlow isOpen={showOnboarding} onClose={() => setShowOnboarding(false)} />
      </div>
    )
  }

  // ═══ FOCUSED SECTION DRILL-DOWN VIEW (with single-row `← Tetapan` bar) ═══
  return (
    <div
      className="flex flex-1 flex-col overflow-hidden"
      style={{ color: 'var(--qp-text, #f4f4f5)' }}
    >
      <div
        className="flex items-center justify-between gap-2 px-4 py-2 border-b"
        style={{
          background: 'var(--qp-bg-medium, rgba(10, 10, 10, 0.92))',
          borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveSection(null)}
          className="qp-press inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl px-2 text-xs font-semibold cursor-pointer"
          style={{ color: 'var(--qp-gold, #d4af37)' }}
          aria-label="Kembali ke Tetapan"
        >
          <ChevronLeft className="h-4 w-4 shrink-0" />
          <span>Tetapan</span>
        </button>
        <h2 className="min-w-0 flex-1 truncate text-center text-sm font-bold tracking-tight">
          {SECTION_TITLES[activeSection]}
        </h2>
        <span className="w-[72px] shrink-0" aria-hidden="true" />
      </div>

      <div className="qp-scroll flex-1 overflow-y-auto px-4 pt-3 pb-6 space-y-4">
        {/* ═══ SEKSYEN 1: Zon Solat & Kesihatan Azan ═══ */}
        {activeSection === 'solat' && (
          <section
            aria-label="Zon Solat dan Kesihatan Azan"
            className="glass-v7 rounded-2xl border p-4 space-y-4"
            style={CARD_STYLE}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <MapPin className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                <h3 className="text-sm font-bold truncate">Zon Waktu Solat (JAKIM)</h3>
              </div>
              <span
                className="shrink-0 rounded-full border px-2 py-0.5 text-xs"
                style={{ ...SUB_SURFACE_STYLE, color: 'var(--qp-text-secondary, #a1a1aa)' }}
              >
                {zoneSourceLabel}
              </span>
            </div>

            {zoneSplitNotice.affected && (
              <div
                className="rounded-xl border p-3 space-y-2"
                style={{
                  background: 'color-mix(in srgb, #f59e0b 12%, var(--qp-card-bg, #0a0a0a))',
                  borderColor: 'color-mix(in srgb, #f59e0b 45%, transparent)',
                }}
              >
                <p className="text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                  {zoneSplitNotice.messageMs || ZONE_SPLIT_2027_BANNER_MESSAGE_MS}
                </p>
                <p
                  className="text-xs leading-relaxed"
                  style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                >
                  Zon lama {zoneSplitNotice.currentZone}
                  {zoneSplitNotice.state ? ` (${zoneSplitNotice.state})` : ''} terlibat dengan pecahan
                  daerah 2027. Pilih daerah anda di bawah atau sahkan pilihan sedia ada.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setZonePickerOpen(true)}
                    className="qp-press min-h-[44px] flex-1 rounded-xl px-3 text-xs font-bold text-black cursor-pointer"
                    style={{ background: 'var(--qp-gold, #d4af37)' }}
                  >
                    Pilih Daerah 2027
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleConfirmZoneSelection(selectedZone, currentZone?.nameMs || selectedZone)
                    }
                    className="qp-press min-h-[44px] rounded-xl border px-3 text-xs font-semibold cursor-pointer"
                    style={{ ...SUB_SURFACE_STYLE, color: 'var(--qp-text, #f4f4f5)' }}
                  >
                    Sahkan Zon Ini
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setZonePickerOpen((v) => !v)}
                className="qp-press flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left cursor-pointer"
                style={SUB_SURFACE_STYLE}
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                    {currentZone ? `${currentZone.nameMs}, ${currentZone.stateMs}` : selectedZone}
                  </div>
                  <div className="font-mono text-xs" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                    Kod Zon: {selectedZone}
                  </div>
                </div>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform ${zonePickerOpen ? 'rotate-180' : ''}`}
                  style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                />
              </button>

              <button
                type="button"
                onClick={handleSuggestGpsZone}
                disabled={gpsLoading}
                className="qp-press flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold cursor-pointer"
                style={{
                  background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 14%, transparent)',
                  borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 40%, transparent)',
                  color: 'var(--qp-gold, #d4af37)',
                }}
              >
                {gpsLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Navigation className="h-4 w-4" />
                )}
                {gpsLoading ? 'Mencari zon terdekat...' : 'Cadangkan Zon Guna GPS'}
              </button>

              {gpsError && (
                <p
                  className="rounded-xl border px-3 py-2 text-xs"
                  style={{
                    background: 'color-mix(in srgb, #f59e0b 12%, var(--qp-card-bg, #0a0a0a))',
                    borderColor: 'color-mix(in srgb, #f59e0b 38%, transparent)',
                    color: 'var(--qp-text, #f4f4f5)',
                  }}
                >
                  {gpsError}
                </p>
              )}

              {gpsSuggestion && (
                <div
                  className="rounded-xl border p-3 space-y-2.5"
                  style={{
                    background: 'color-mix(in srgb, #10b981 12%, var(--qp-card-bg, #0a0a0a))',
                    borderColor: 'color-mix(in srgb, #10b981 40%, transparent)',
                  }}
                >
                  <p className="text-xs" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                    Cadangan lokasi GPS: <strong>{gpsSuggestion.label}</strong> ({gpsSuggestion.code}).
                    Sahkan untuk menukar zon waktu solat anda?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        handleConfirmZoneSelection(gpsSuggestion.code, gpsSuggestion.label)
                        setGpsSuggestion(null)
                      }}
                      className="qp-press flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-500 px-3 text-xs font-bold text-black cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" /> Sahkan Zon
                    </button>
                    <button
                      type="button"
                      onClick={() => setGpsSuggestion(null)}
                      className="qp-press min-h-[44px] rounded-xl border px-4 text-xs cursor-pointer"
                      style={{ ...SUB_SURFACE_STYLE, color: 'var(--qp-text, #f4f4f5)' }}
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}

              {zonePickerOpen && (
                <div className="space-y-2 rounded-xl border p-2.5" style={SUB_SURFACE_STYLE}>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                      style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                    />
                    <input
                      type="text"
                      value={zoneSearch}
                      onChange={(e) => setZoneSearch(e.target.value)}
                      placeholder="Cari negeri atau daerah..."
                      className="min-h-[44px] w-full rounded-lg border pl-8 pr-3 text-xs outline-none"
                      style={{
                        background: 'var(--qp-card-bg, #0a0a0a)',
                        borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                        color: 'var(--qp-text, #f4f4f5)',
                      }}
                    />
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-2">
                    {Object.entries(filteredZonesByState).map(([stateName, stateZones]) => (
                      <div key={stateName}>
                        <div
                          className="sticky top-0 px-2 py-1 text-xs font-bold uppercase tracking-wider"
                          style={{
                            background: 'var(--qp-bg-medium, #111114)',
                            color: 'var(--qp-gold, #d4af37)',
                          }}
                        >
                          {stateName}
                        </div>
                        <div className="space-y-0.5">
                          {stateZones.map((z) => {
                            const active = z.code.toUpperCase() === selectedZone.toUpperCase()
                            return (
                              <button
                                key={z.code}
                                type="button"
                                onClick={() => {
                                  handleConfirmZoneSelection(z.code, z.nameMs)
                                  setZonePickerOpen(false)
                                }}
                                className="flex min-h-[44px] w-full items-center justify-between rounded-lg border px-2.5 py-2 text-left text-xs cursor-pointer"
                                style={{
                                  background: active
                                    ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, transparent)'
                                    : 'transparent',
                                  borderColor: active
                                    ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 45%, transparent)'
                                    : 'transparent',
                                  color: active
                                    ? 'var(--qp-gold, #d4af37)'
                                    : 'var(--qp-text, #f4f4f5)',
                                }}
                              >
                                <span className="truncate pr-2">{z.nameMs}</span>
                                <span
                                  className="shrink-0 font-mono text-xs"
                                  style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                                >
                                  {z.code}
                                </span>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div
              className="border-t pt-3.5 space-y-3"
              style={{ borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))' }}
            >
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                <h4 className="text-xs font-bold uppercase tracking-wide">Tetapan &amp; Kesihatan Azan</h4>
              </div>

              <div className="space-y-2">
                {[
                  {
                    key: 'enabled' as const,
                    label: 'Peringatan Masuk Waktu Solat',
                    desc: 'Paparkan notifikasi ketika masuk waktu solat fardu',
                    val: azanSettings.enabled,
                  },
                  {
                    key: 'soundEnabled' as const,
                    label: 'Bunyi Nada Azan / Chime',
                    desc: 'Mainkan bunyi peringatan semasa masuk waktu',
                    val: azanSettings.soundEnabled,
                  },
                  {
                    key: 'berbukaAlert' as const,
                    label: 'Peringatan Berbuka (Maghrib)',
                    desc: 'Amaran 15 minit sebelum waktu Maghrib',
                    val: azanSettings.berbukaAlert,
                  },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5"
                    style={SUB_SURFACE_STYLE}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                        {item.label}
                      </div>
                      <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                        {item.desc}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.val}
                      onClick={() => {
                        const nextVal = !item.val
                        setAzanSettings({ [item.key]: nextVal })
                        if (item.key === 'enabled') {
                          void setAzanNativePreferences({ enabled: nextVal, zone: selectedZone })
                        }
                      }}
                      className="relative flex h-11 w-14 shrink-0 items-center rounded-full border p-1 transition-colors cursor-pointer"
                      style={{
                        background: item.val
                          ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 25%, transparent)'
                          : 'var(--qp-card-bg, #0a0a0a)',
                        borderColor: item.val
                          ? 'var(--qp-gold, #d4af37)'
                          : 'var(--qp-border, rgba(255, 255, 255, 0.15))',
                      }}
                      aria-label={item.label}
                    >
                      <span
                        className={`h-7 w-7 rounded-full transition-transform ${
                          item.val ? 'translate-x-5' : 'translate-x-0'
                        }`}
                        style={{
                          background: item.val
                            ? 'var(--qp-gold, #d4af37)'
                            : 'var(--qp-text-secondary, #71717a)',
                        }}
                      />
                    </button>
                  </div>
                ))}
              </div>

              <AzanHealthCard zone={selectedZone} compact />

              <DhikrReminderCard />
            </div>
          </section>
        )}

        {/* ═══ SEKSYEN 2: Paparan, Tema V2027 & Keselesaan ═══ */}
        {activeSection === 'paparan' && (
          <section
            aria-label="Paparan Tema V2027 dan Keselesaan"
            className="glass-v7 rounded-2xl border p-4 space-y-4"
            style={CARD_STYLE}
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                <h3 className="text-sm font-bold">Tema Paparan</h3>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {THEMES.map((theme) => {
                  const selected = activeTheme === theme.id
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => handleSelectTheme(theme.id)}
                      className="qp-press flex min-h-[44px] items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left cursor-pointer"
                      style={{
                        transition: 'all 180ms var(--ease-out, cubic-bezier(0.23, 1, 0.32, 1))',
                        background: selected
                          ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 14%, var(--qp-bg-medium, #111114))'
                          : 'var(--qp-bg-medium, #111114)',
                        borderColor: selected
                          ? 'var(--qp-gold, #d4af37)'
                          : 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-6 w-6 shrink-0 rounded-lg border"
                          style={{
                            background: theme.bgDeep,
                            borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.2))',
                          }}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                            {theme.name}
                          </div>
                          <div className="truncate text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                            {theme.desc}
                          </div>
                        </div>
                      </div>
                      {selected && (
                        <Check className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            <div
              className="border-t pt-3.5"
              style={{ borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))' }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                    style={{
                      background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 14%, transparent)',
                      borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 35%, transparent)',
                      color: 'var(--qp-gold, #d4af37)',
                    }}
                  >
                    <Eye className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className={`${elderlyMode ? 'text-base' : 'text-sm'} font-semibold`}>
                      Mod Warga Emas
                    </div>
                    <p
                      className="text-xs mt-0.5 leading-relaxed"
                      style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                    >
                      Besarkan teks automatik &amp; ringkaskan halaman Utama kepada Waktu Solat + Sambung Bacaan.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={elderlyMode}
                  onClick={() => setElderlyMode(!elderlyMode)}
                  className="relative flex h-11 w-16 shrink-0 items-center rounded-full border p-1 transition-colors cursor-pointer"
                  style={{
                    background: elderlyMode
                      ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 25%, transparent)'
                      : 'var(--qp-bg-medium, #111114)',
                    borderColor: elderlyMode
                      ? 'var(--qp-gold, #d4af37)'
                      : 'var(--qp-border, rgba(255, 255, 255, 0.15))',
                  }}
                  aria-label="Togol Mod Warga Emas"
                >
                  <span
                    className={`h-8 w-8 rounded-full transition-transform ${
                      elderlyMode ? 'translate-x-5' : 'translate-x-0'
                    }`}
                    style={{
                      background: elderlyMode
                        ? 'var(--qp-gold, #d4af37)'
                        : 'var(--qp-text-secondary, #71717a)',
                    }}
                  />
                </button>
              </div>
            </div>

            <div
              className="border-t pt-3.5 space-y-3"
              style={{ borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))' }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Type className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                  <h4 className="text-xs font-bold uppercase tracking-wide">Saiz Fon Arab</h4>
                </div>
                <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                  {ARABIC_FONT_STEPS[fontStepIdx]?.label}
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={3}
                step={1}
                value={fontStepIdx}
                onChange={(e) => {
                  const next = ARABIC_FONT_STEPS[Number(e.target.value)]
                  if (next) setArabicFontSize(next.value)
                }}
                className="h-2 w-full cursor-pointer"
                style={{ accentColor: 'var(--qp-gold, #d4af37)' }}
                aria-label="Pelaras saiz fon Arab"
              />

              <div className="grid grid-cols-4 gap-1.5">
                {ARABIC_FONT_STEPS.map((s) => {
                  const active = arabicFontSize === s.value
                  return (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => setArabicFontSize(s.value)}
                      className="qp-press min-h-[44px] rounded-xl border px-1.5 text-xs font-medium cursor-pointer"
                      style={{
                        background: active
                          ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, transparent)'
                          : 'var(--qp-bg-medium, #111114)',
                        borderColor: active
                          ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 50%, transparent)'
                          : 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                        color: active
                          ? 'var(--qp-gold, #d4af37)'
                          : 'var(--qp-text-secondary, #a1a1aa)',
                      }}
                    >
                      {s.label}
                    </button>
                  )
                })}
              </div>

              <div className="rounded-xl border p-3.5" style={SUB_SURFACE_STYLE}>
                <div className="mb-1 text-xs font-medium" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                  Pratonton Langsung (Rasm Uthmani)
                </div>
                <p
                  className={`font-arabic text-right ${getArabicFontClass(arabicFontSize, elderlyMode)}`}
                  style={{ color: 'var(--qp-text, #f4f4f5)' }}
                  dir="rtl"
                >
                  الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ
                </p>
                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                  Segala puji tertentu bagi Allah, Tuhan yang memelihara dan mentadbirkan sekalian alam.
                </p>
              </div>
            </div>

            <div
              className="border-t pt-3.5"
              style={{ borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))' }}
            >
              <div className="flex items-center gap-2 mb-2">
                <Globe className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                <h4 className="text-xs font-bold uppercase tracking-wide">Bahasa Antaramuka</h4>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'ms' as const, label: 'Bahasa Melayu' },
                  { id: 'en' as const, label: 'English (coming soon)', disabled: true },
                ].map((lang) => {
                  const active = language === lang.id
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => {
                        if ('disabled' in lang && lang.disabled) return
                        setLanguage(lang.id)
                        try {
                          localStorage.setItem('quranpulse_language', lang.id)
                          document.documentElement.lang = lang.id
                        } catch {
                          // ignore
                        }
                        toast({ title: 'Bahasa disimpan', description: lang.label })
                      }}
                      title={'disabled' in lang && lang.disabled ? 'Sokongan Bahasa Inggeris akan datang' : undefined}
                      aria-disabled={'disabled' in lang && lang.disabled ? true : undefined}
                      className="qp-press min-h-[44px] rounded-xl border px-3 text-xs font-semibold cursor-pointer"
                      style={{
                        background: active
                          ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, transparent)'
                          : 'var(--qp-bg-medium, #111114)',
                        borderColor: active
                          ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 50%, transparent)'
                          : 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                        color: active
                          ? 'var(--qp-gold, #d4af37)'
                          : 'var(--qp-text-secondary, #a1a1aa)',
                      }}
                    >
                      {lang.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </section>
        )}

        {/* ═══ SEKSYEN 3: Data & Sandaran Lokal ═══ */}
        {activeSection === 'data' && (
          <section
            aria-label="Data dan Sandaran Lokal"
            className="glass-v7 rounded-2xl border p-4 space-y-3"
            style={CARD_STYLE}
          >
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
              <h3 className="text-sm font-bold">Sandaran Data Lokal (JSON)</h3>
            </div>
            <p
              className="text-xs leading-relaxed"
              style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
            >
              Simpanan lokal dahulu — eksport &amp; import penanda buku, nota tadabbur, pelan Khatam,
              matlamat hafazan, Iqra &amp; rekod solat anda tanpa akaun awan.
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="qp-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold cursor-pointer"
                style={{
                  background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 14%, transparent)',
                  borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 40%, transparent)',
                  color: 'var(--qp-gold, #d4af37)',
                }}
              >
                <Download className="h-4 w-4" /> Eksport JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="qp-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold cursor-pointer"
                style={{ ...SUB_SURFACE_STYLE, color: 'var(--qp-text, #f4f4f5)' }}
              >
                <Upload className="h-4 w-4" /> Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportJson}
                className="hidden"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowOnboarding(true)}
              className="qp-press flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold cursor-pointer"
              style={{
                background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 10%, var(--qp-bg-medium, #111114))',
                borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 35%, transparent)',
                color: 'var(--qp-gold, #d4af37)',
              }}
            >
              <span className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" /> Panduan Mula Pantas (3 Langkah)
              </span>
              <span className="text-xs">Buka</span>
            </button>
          </section>
        )}

        {/* ═══ SEKSYEN AKAUAN & PENYEGERAKAN AWAN ═══ */}
        {activeSection === 'akaun' && <AccountSettingsView />}

        {/* ═══ SEKSYEN AI LUAR TALIAN (EDGE) ═══ */}
        {activeSection === 'ai-edge' && <AiEdgeSettingsView />}

        {/* ═══ SEKSYEN 4: Sokong Pembangun ═══ */}
        {activeSection === 'sokong' && (
          <section
            aria-label="Sokong Pembangun"
            className="glass-v7 rounded-2xl border p-4 space-y-2.5"
            style={CARD_STYLE}
          >
            <SokongBeradab
              moment="tetapan"
              compact
              onOpenFullSupport={() => navigateToIbadah('wakaf')}
            />
          </section>
        )}

        {/* ═══ SEKSYEN 5: Tentang & Pematuhan ASWJ ═══ */}
        {activeSection === 'tentang' && (
          <section
            aria-label="Tentang dan Pematuhan"
            className="glass-v7 rounded-2xl border p-4 space-y-3"
            style={CARD_STYLE}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                <h3 className="text-sm font-bold truncate">Tentang &amp; Pematuhan</h3>
              </div>
              <span className="shrink-0 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-500">
                0 Iklan · 0 Penjejakan
              </span>
            </div>

            <Link
              href="/privacy"
              className="qp-press flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
              style={{ ...SUB_SURFACE_STYLE, color: 'var(--qp-text, #f4f4f5)' }}
            >
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-500" /> Polisi Privasi &amp; PDPA 2024 (Akta A1727)
              </span>
              <ExternalLink className="h-3.5 w-3.5" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }} />
            </Link>

            <div className="rounded-xl border p-3 space-y-1" style={SUB_SURFACE_STYLE}>
              <div className="text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                1. Penafian Rasmi Bebas JAKIM
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM. Panduan akidah dan fiqh
                diselaraskan mengikut Ahli Sunnah Wal Jamaah (Al-Asya&apos;irah &amp; Al-Maturidiyah)
                serta Mazhab Al-Syafi&apos;i di Malaysia.
              </p>
            </div>

            <div className="rounded-xl border p-3 space-y-2" style={SUB_SURFACE_STYLE}>
              <div className="text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                2. Portal Rujukan Rasmi Malaysia (HTTPS)
              </div>
              <div className="space-y-1.5">
                {OFFICIAL_PORTALS.map((portal) => (
                  <a
                    key={portal.url}
                    href={portal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="qp-press flex min-h-[44px] items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium"
                    style={{
                      background: 'var(--qp-card-bg, #0a0a0a)',
                      borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                      color: 'var(--qp-gold, #d4af37)',
                    }}
                  >
                    <span className="truncate pr-2">{portal.label}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ))}
              </div>
            </div>

            <div
              className="rounded-xl border p-3 space-y-1.5"
              style={{
                background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 8%, var(--qp-bg-medium, #111114))',
                borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 35%, transparent)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                  3. Perakuan LPPPQ KDN (Akta 326)
                </div>
                <span className="shrink-0 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-500">
                  Menunggu Perakuan
                </span>
              </div>
              <div
                className="rounded-lg border px-2.5 py-2 font-mono text-xs"
                style={{
                  background: 'var(--qp-card-bg, #0a0a0a)',
                  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                  color: 'var(--qp-text, #f4f4f5)',
                }}
              >
                No. Perakuan LPPPQ KDN:{' '}
                <span style={{ color: 'var(--qp-gold, #d4af37)' }}>
                  Belum Ditetapkan (Sedia Untuk Permohonan UPQ KDN)
                </span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                Teks Al-Quran dipaparkan dalam Rasm Uthmani tanpa tulisan Rumi selaras Akta Pencetakan
                Teks Al-Qur&apos;an 1986 (Akta 326). Nombor perakuan rasmi hanya akan diisi selepas
                binaan akhir diluluskan oleh Lembaga Pengawalan dan Pelesenan Pencetakan Al-Qur&apos;an
                (LPPPQ) KDN.
              </p>
            </div>
          </section>
        )}
      </div>

      <OnboardingFlow isOpen={showOnboarding} onClose={() => setShowOnboarding(false)} />
    </div>
  )
}

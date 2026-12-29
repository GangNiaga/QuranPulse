'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import Link from 'next/link'
import {
  MapPin, Navigation, Bell, Type, Eye, Globe, Palette,
  Download, Upload, ShieldCheck, ExternalLink, Sparkles, Check,
  Loader2, Search, ChevronDown, BookOpen,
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
import { setAzanNativePreferences } from '@/lib/azan-native'
import { getArabicFontClass, getMalaysiaDateParts } from '../malaysia-time'
import { toast } from '@/hooks/use-toast'
import { apiUrl } from '@/lib/api-client'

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

export function TetapanTab() {
  const store = useQuranPulseStore()
  const {
    selectedZone,
    setSelectedZone,
    azanSettings,
    setAzanSettings,
    arabicFontSize,
    setArabicFontSize,
    elderlyMode,
    setElderlyMode,
    language,
    setLanguage,
    importBackupState,
  } = store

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
    const prayerWindow = cachedSolat.kind === 'fresh'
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

  return (
    <div className="qp-scroll flex-1 overflow-y-auto px-4 pt-3 pb-6 space-y-4">
      <div>
        <h2 className={`${elderlyMode ? 'text-2xl' : 'text-lg'} font-bold text-zinc-100`}>Tetapan</h2>
        <p className={`${elderlyMode ? 'text-sm' : 'text-xs'} text-zinc-400`}>
          Zon waktu solat, azan, paparan bacaan &amp; sandaran lokal
        </p>
      </div>

      {/* 1. Mod Warga Emas (Prominent Accessibility Toggle) */}
      <section className="rounded-2xl border border-[#d4af37]/30 bg-[#0a0a0a] p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/10 text-[#d4af37]">
              <Eye className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className={`${elderlyMode ? 'text-base' : 'text-sm'} font-semibold text-zinc-100`}>
                Mod Warga Emas
              </div>
              <p className={`${elderlyMode ? 'text-xs' : 'text-[11px]'} mt-0.5 text-zinc-400 leading-relaxed`}>
                Besarkan teks secara automatik &amp; ringkaskan halaman Utama kepada Waktu Solat + Sambung Bacaan.
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={elderlyMode}
            onClick={() => setElderlyMode(!elderlyMode)}
            className={`relative flex h-11 w-16 shrink-0 items-center rounded-full border p-1 transition-colors cursor-pointer ${
              elderlyMode
                ? 'border-[#d4af37] bg-[#d4af37]/25'
                : 'border-white/15 bg-zinc-900'
            }`}
            aria-label="Togol Mod Warga Emas"
          >
            <span
              className={`h-8 w-8 rounded-full transition-transform ${
                elderlyMode ? 'translate-x-5 bg-[#d4af37]' : 'translate-x-0 bg-zinc-500'
              }`}
            />
          </button>
        </div>
      </section>

      {/* 2. Pemilih Zon Dinamik (GPS Suggests -> User Confirms) */}
      <section className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#d4af37]" />
            <h3 className="text-sm font-semibold text-zinc-100">Zon Waktu Solat</h3>
          </div>
          <span className="rounded-full border border-white/10 bg-zinc-900 px-2 py-0.5 text-[10px] text-zinc-400">
            {zoneSourceLabel}
          </span>
        </div>

        {zoneSplitNotice.affected && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 space-y-2">
            <p className="text-xs font-semibold text-amber-200">
              {zoneSplitNotice.messageMs || ZONE_SPLIT_2027_BANNER_MESSAGE_MS}
            </p>
            <p className="text-xs text-amber-100/80">
              Zon lama {zoneSplitNotice.currentZone}{zoneSplitNotice.state ? ` (${zoneSplitNotice.state})` : ''} terlibat dengan pecahan daerah 2027. Pilih daerah anda di bawah atau sahkan pilihan sedia ada.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setZonePickerOpen(true)}
                className="min-h-[44px] flex-1 rounded-xl bg-[#d4af37] px-3 text-xs font-bold text-black cursor-pointer"
              >
                Pilih Daerah 2027
              </button>
              <button
                type="button"
                onClick={() => handleConfirmZoneSelection(selectedZone, currentZone?.nameMs || selectedZone)}
                className="min-h-[44px] rounded-xl border border-amber-400/40 bg-black/40 px-3 text-xs font-semibold text-amber-200 cursor-pointer"
              >
                Sahkan Zon Ini
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setZonePickerOpen((v) => !v)}
          className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-zinc-950 px-3 py-2.5 text-left cursor-pointer hover:border-[#d4af37]/40"
        >
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-zinc-100">
              {currentZone ? `${currentZone.nameMs}, ${currentZone.stateMs}` : selectedZone}
            </div>
            <div className="font-mono text-[10px] text-[#d4af37]">Kod Zon: {selectedZone}</div>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${zonePickerOpen ? 'rotate-180' : ''}`}
          />
        </button>

        <button
          type="button"
          onClick={handleSuggestGpsZone}
          disabled={gpsLoading}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/10 px-3 text-xs font-semibold text-[#d4af37] transition-colors hover:bg-[#d4af37]/20 cursor-pointer"
        >
          {gpsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Navigation className="h-4 w-4" />}
          {gpsLoading ? 'Mencari zon terdekat...' : 'Cadangkan Zon Guna GPS'}
        </button>

        {gpsError && (
          <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-300">
            {gpsError}
          </p>
        )}

        {gpsSuggestion && (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3">
            <p className="text-xs text-emerald-100">
              Cadangan lokasi GPS: <strong>{gpsSuggestion.label}</strong> ({gpsSuggestion.code}).
              Sahkan untuk menukar zon waktu solat anda?
            </p>
            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  handleConfirmZoneSelection(gpsSuggestion.code, gpsSuggestion.label)
                  setGpsSuggestion(null)
                }}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-500 px-3 text-xs font-bold text-black cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" /> Sahkan Zon
              </button>
              <button
                type="button"
                onClick={() => setGpsSuggestion(null)}
                className="min-h-[44px] rounded-xl border border-white/15 px-4 text-xs text-zinc-300 cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        {zonePickerOpen && (
          <div className="space-y-2 rounded-xl border border-white/10 bg-zinc-950 p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={zoneSearch}
                onChange={(e) => setZoneSearch(e.target.value)}
                placeholder="Cari negeri atau daerah..."
                className="min-h-[44px] w-full rounded-lg border border-white/10 bg-black pl-8 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-[#d4af37]/50"
              />
            </div>
            <div className="max-h-56 overflow-y-auto space-y-2">
              {Object.entries(filteredZonesByState).map(([stateName, stateZones]) => (
                <div key={stateName}>
                  <div className="sticky top-0 bg-zinc-950/95 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#d4af37]">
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
                          className={`flex min-h-[44px] w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs cursor-pointer ${
                            active
                              ? 'border border-[#d4af37]/40 bg-[#d4af37]/15 text-[#d4af37]'
                              : 'text-zinc-200 hover:bg-white/5'
                          }`}
                        >
                          <span className="truncate pr-2">{z.nameMs}</span>
                          <span className="shrink-0 font-mono text-[10px] text-zinc-400">{z.code}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 3. Pelaras Saiz Fon Arab dengan Pratonton Langsung */}
      <section className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Type className="h-4 w-4 text-[#d4af37]" />
            <h3 className="text-sm font-semibold text-zinc-100">Saiz Fon Arab</h3>
          </div>
          <span className="text-xs font-semibold text-[#d4af37]">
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
          className="h-2 w-full accent-[#d4af37] cursor-pointer"
          aria-label="Pelaras saiz fon Arab"
        />

        <div className="grid grid-cols-4 gap-1.5">
          {ARABIC_FONT_STEPS.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => setArabicFontSize(s.value)}
              className={`min-h-[44px] rounded-xl border px-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                arabicFontSize === s.value
                  ? 'border-[#d4af37]/50 bg-[#d4af37]/15 text-[#d4af37]'
                  : 'border-white/10 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Live preview */}
        <div className="rounded-xl border border-[#d4af37]/20 bg-zinc-950 p-3.5">
          <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
            Pratonton Langsung (Rasm Uthmani)
          </div>
          <p
            className={`font-arabic text-right text-zinc-100 ${getArabicFontClass(arabicFontSize, elderlyMode)}`}
            dir="rtl"
          >
            الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ
          </p>
          <p className="mt-1.5 text-xs text-zinc-400">
            Segala puji tertentu bagi Allah, Tuhan yang memelihara dan mentadbirkan sekalian alam.
          </p>
        </div>
      </section>

      {/* 4. Tetapan & Kesihatan Azan */}
      <section className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#d4af37]" />
          <h3 className="text-sm font-semibold text-zinc-100">Tetapan &amp; Kesihatan Azan</h3>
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
              className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-zinc-950 px-3 py-2.5"
            >
              <div className="min-w-0">
                <div className="text-xs font-medium text-zinc-100">{item.label}</div>
                <div className="text-[10px] text-zinc-500">{item.desc}</div>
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
                className={`relative flex h-11 w-14 shrink-0 items-center rounded-full border p-1 transition-colors cursor-pointer ${
                  item.val ? 'border-[#d4af37] bg-[#d4af37]/25' : 'border-white/15 bg-zinc-900'
                }`}
                aria-label={item.label}
              >
                <span
                  className={`h-7 w-7 rounded-full transition-transform ${
                    item.val ? 'translate-x-5 bg-[#d4af37]' : 'translate-x-0 bg-zinc-500'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>

        {/* Native/Web Azan Health, 30-Day Sync, Short Azan & Uji Azan */}
        <AzanHealthCard zone={selectedZone} compact />
      </section>

      {/* 5. Bahasa & Tema */}
      <section className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-4 space-y-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Globe className="h-4 w-4 text-[#d4af37]" />
            <h3 className="text-sm font-semibold text-zinc-100">Bahasa Antaramuka</h3>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'ms' as const, label: 'Bahasa Melayu' },
              { id: 'en' as const, label: 'English' },
            ].map((lang) => (
              <button
                key={lang.id}
                type="button"
                onClick={() => {
                  setLanguage(lang.id)
                  try {
                    localStorage.setItem('quranpulse_language', lang.id)
                    document.documentElement.lang = lang.id
                  } catch {
                    // ignore
                  }
                  toast({ title: 'Bahasa disimpan', description: lang.label })
                }}
                className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  language === lang.id
                    ? 'border-[#d4af37]/50 bg-[#d4af37]/15 text-[#d4af37]'
                    : 'border-white/10 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-white/10 pt-4">
          <div className="flex items-center gap-2 mb-2.5">
            <Palette className="h-4 w-4 text-[#d4af37]" />
            <h3 className="text-sm font-semibold text-zinc-100">Tema Paparan</h3>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {THEMES.map((theme) => {
              const selected = activeTheme === theme.id
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => handleSelectTheme(theme.id)}
                  className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#d4af37]/60 bg-[#d4af37]/10'
                      : 'border-white/10 bg-zinc-950 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-6 w-6 shrink-0 rounded-lg border border-white/20"
                      style={{ background: theme.bgDeep }}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-zinc-100">{theme.name}</div>
                      <div className="truncate text-[10px] text-zinc-500">{theme.desc}</div>
                    </div>
                  </div>
                  {selected && <Check className="h-4 w-4 shrink-0 text-[#d4af37]" />}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* 6. Eksport / Import Data JSON Lokal */}
      <section className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-4 space-y-2.5">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#d4af37]" />
          <h3 className="text-sm font-semibold text-zinc-100">Sandaran Data Lokal (JSON)</h3>
        </div>
        <p className="text-[11px] text-zinc-400">
          Simpanan lokal dahulu — eksport penanda buku, rekod khatam, Iqra &amp; solat anda tanpa akaun awan.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/10 px-3 text-xs font-semibold text-[#d4af37] hover:bg-[#d4af37]/20 cursor-pointer"
          >
            <Download className="h-4 w-4" /> Eksport JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-zinc-950 px-3 text-xs font-semibold text-zinc-200 hover:border-[#d4af37]/40 cursor-pointer"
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
      </section>

      {/* 6B. Momen Sokongan Beradab di Tetapan (Bukan Wakaf Tunai — 0 Iklan) */}
      <SokongBeradab
        moment="tetapan"
        compact
        onOpenFullSupport={() => store.navigateToIbadah('wakaf')}
      />

      {/* 7. Panduan Mula 3-Langkah + Polisi Privasi & Pematuhan */}
      <section className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-4 space-y-3">
        <button
          type="button"
          onClick={() => setShowOnboarding(true)}
          className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/10 px-3.5 py-2.5 text-left text-xs font-semibold text-[#d4af37] hover:bg-[#d4af37]/20 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" /> Panduan Mula Pantas (3 Langkah)
          </span>
          <span className="text-[10px]">Buka</span>
        </button>

        <Link
          href="/privacy"
          className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-xs font-semibold text-zinc-100 hover:border-[#d4af37]/40"
        >
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" /> Polisi Privasi &amp; Data
          </span>
          <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
        </Link>

        {/* Bahagian Berstruktur: Tentang & Pematuhan Institusi */}
        <div className="rounded-2xl border border-white/10 bg-zinc-950 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#d4af37]">
              Tentang &amp; Pematuhan
            </h3>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
              0 Iklan · 0 Penjejakan
            </span>
          </div>

          {/* 1. Penafian Bebas JAKIM */}
          <div className="rounded-xl border border-white/8 bg-black/50 p-3 space-y-1">
            <div className="text-[11px] font-semibold text-zinc-100">1. Penafian Rasmi Bebas JAKIM</div>
            <p className="text-[11px] leading-relaxed text-zinc-400">
              QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM. Panduan akidah dan fiqh
              diselaraskan mengikut Ahli Sunnah Wal Jamaah (Al-Asya&apos;irah &amp; Al-Maturidiyah) serta
              Mazhab Al-Syafi&apos;i di Malaysia.
            </p>
          </div>

          {/* 2. Pautan Rasmi HTTPS */}
          <div className="rounded-xl border border-white/8 bg-black/50 p-3 space-y-2">
            <div className="text-[11px] font-semibold text-zinc-100">2. Portal Rujukan Rasmi Malaysia (HTTPS)</div>
            <div className="space-y-1.5">
              {OFFICIAL_PORTALS.map((portal) => (
                <a
                  key={portal.url}
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] items-center justify-between rounded-xl border border-white/8 bg-zinc-950 px-3 py-2 text-xs text-[#d4af37] hover:border-[#d4af37]/40"
                >
                  <span className="truncate pr-2">{portal.label}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              ))}
            </div>
          </div>

          {/* 3. Ruang Perakuan LPPPQ KDN (Akta 326) */}
          <div className="rounded-xl border border-[#d4af37]/25 bg-[#d4af37]/5 p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-semibold text-zinc-100">
                3. Perakuan LPPPQ KDN (Akta 326)
              </div>
              <span className="shrink-0 rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[9px] font-semibold text-amber-300">
                Menunggu Perakuan
              </span>
            </div>
            <div className="rounded-lg border border-white/8 bg-black/50 px-2.5 py-2 font-mono text-[10px] text-zinc-300">
              No. Perakuan LPPPQ KDN: <span className="text-amber-300">Belum Ditetapkan (Sedia Untuk Permohonan UPQ KDN)</span>
            </div>
            <p className="text-[10px] leading-relaxed text-zinc-400">
              Teks Al-Quran dipaparkan dalam Rasm Uthmani tanpa tulisan Rumi selaras Akta Pencetakan Teks
              Al-Qur&apos;an 1986 (Akta 326). Nombor perakuan rasmi hanya akan diisi selepas binaan akhir
              diluluskan oleh Lembaga Pengawalan dan Pelesenan Pencetakan Al-Qur&apos;an (LPPPQ) KDN.
            </p>
          </div>
        </div>
      </section>

      <OnboardingFlow isOpen={showOnboarding} onClose={() => setShowOnboarding(false)} />
    </div>
  )
}

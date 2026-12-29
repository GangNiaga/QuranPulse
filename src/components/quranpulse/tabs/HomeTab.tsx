'use client'

import { useState, useEffect, useRef, useMemo, useSyncExternalStore } from 'react'
import Link from 'next/link'
import {
  BookOpen, Compass, Clock, CircleDot, ScrollText,
  Share2, Bookmark, ChevronRight, Volume2, Pause,
  Calendar, Sparkles, AlertTriangle, RefreshCw, MapPin,
  MessageCircleQuestion, ShieldCheck, ExternalLink, Settings, X, CheckCircle2,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import {
  getDailyVerse, getIslamicGreeting, SURAH_LIST,
} from '@/lib/quran-data'
import {
  jakimService,
  PRAYER_TIMES_ERROR_MESSAGE_MS,
  getZoneSplit2027Notice,
  readConfirmedZoneSplit2027,
  markZoneSplit2027Confirmed,
} from '@/lib/jakim-service'
import { useSharedPrayerTimes } from '@/lib/prayer-times-client'
import {
  getMalaysiaSeasonalContext,
  type SeasonalContextAction,
} from '@/lib/malaysia-seasonal'
import { toast } from '@/hooks/use-toast'
import { VersePosterModal } from '@/components/quranpulse/VersePosterModal'
import {
  getMalaysiaDateParts,
  getMalaysiaWallDate,
  parseTimeToMinutes,
  resolveDhuhaTime,
  getArabicFontClass,
} from '@/components/quranpulse/malaysia-time'

const emptySubscribe = () => () => {}
function useIsClient(): boolean {
  return useSyncExternalStore(emptySubscribe, () => true, () => false)
}

function getAbsoluteAyahNumber(surahId: number, verseNumber: number): number {
  let total = 0
  for (let i = 0; i < surahId - 1 && i < SURAH_LIST.length; i++) {
    total += SURAH_LIST[i].versesCount
  }
  return total + verseNumber
}

interface HomeTabProps {
  onOpenOnboarding?: () => void
}

interface PrayerScheduleSlot {
  key: string
  label: string
  time: string
  isEstimate?: boolean
  isCountdownTarget: boolean
}

export function HomeTab({ onOpenOnboarding }: HomeTabProps) {
  const isClient = useIsClient()
  const {
    lastReadSurah,
    lastReadAyah,
    lastReadSurahName,
    selectedZone,
    setSelectedZone,
    arabicFontSize,
    elderlyMode,
    onboardingCompleted,
    setOnboardingCompleted,
    setActiveTab,
    navigateToIbadah,
    setLastRead,
    toggleVerseBookmark,
    isVerseBookmarked,
    openUstazWithPrompt,
  } = useQuranPulseStore()

  const sharedPrayer = useSharedPrayerTimes(selectedZone)
  const livePrayers = sharedPrayer.data
  const prayerLoading = sharedPrayer.loading
  const prayerError = sharedPrayer.error
  const fetchPrayers = sharedPrayer.retry

  const [mounted, setMounted] = useState(false)
  const [confirmedSplitZones, setConfirmedSplitZones] = useState<string[]>([])
  const [showZoneSplitPicker, setShowZoneSplitPicker] = useState(false)
  const [countdown, setCountdown] = useState<{ hours: number; minutes: number; seconds: number } | null>(null)
  const [isPlayingAudio, setIsPlayingAudio] = useState(false)
  const [audioError, setAudioError] = useState<string | null>(null)
  const [showDailyPoster, setShowDailyPoster] = useState(false)

  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    const t = window.setTimeout(() => {
      setConfirmedSplitZones(readConfirmedZoneSplit2027())
      setMounted(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const effectiveSelectedZone = mounted ? selectedZone : 'WPKL01'
  const effectiveElderlyMode = mounted ? elderlyMode : false
  const effectiveLastReadSurah = mounted ? lastReadSurah : null
  const effectiveLastReadAyah = mounted ? lastReadAyah : 1
  const effectiveLastReadSurahName = mounted ? lastReadSurahName : 'Al-Fatihah'
  const effectiveOnboardingCompleted = mounted ? onboardingCompleted : true

  const zoneSplit2027Notice = useMemo(
    () => (mounted ? getZoneSplit2027Notice(selectedZone, confirmedSplitZones) : null),
    [mounted, selectedZone, confirmedSplitZones]
  )

  const handleConfirm2027Zone = (zoneCode: string) => {
    setSelectedZone(zoneCode)
    const next = markZoneSplit2027Confirmed(zoneCode)
    setConfirmedSplitZones(next)
    setShowZoneSplitPicker(false)
    toast({
      title: 'Zon JAKIM 2027 disahkan',
      description: `Zon pilihan anda ditetapkan kepada ${zoneCode}.`,
    })
  }

  const handleDismiss2027Banner = () => {
    const next = markZoneSplit2027Confirmed(selectedZone)
    setConfirmedSplitZones(next)
    setShowZoneSplitPicker(false)
  }

  const mytParts = useMemo(() => (isClient ? getMalaysiaDateParts() : null), [isClient])
  const greeting = useMemo(() => (isClient ? getIslamicGreeting() : 'Assalamualaikum'), [isClient])
  const dailyVerse = useMemo(
    () => (isClient && mytParts ? getDailyVerse(mytParts.day) : null),
    [isClient, mytParts]
  )

  const { hijriLabel, seasonalContext } = useMemo(() => {
    if (!isClient) return { hijriLabel: '', seasonalContext: null }
    const mytWall = getMalaysiaWallDate()
    const hijri = jakimService.gregorianToHijri(mytWall)
    return {
      hijriLabel: livePrayers?.hijriDate || `${hijri.day} ${hijri.monthNameMs} ${hijri.year}H`,
      seasonalContext: getMalaysiaSeasonalContext(mytWall, hijri),
    }
  }, [isClient, livePrayers?.hijriDate])

  const currentZoneInfo = useMemo(
    () =>
      mounted
        ? jakimService.getZones().find((z) => z.code.toUpperCase() === effectiveSelectedZone.toUpperCase())
        : undefined,
    [mounted, effectiveSelectedZone]
  )

  // Build 6 prayer times + Waktu Dhuha schedule (strictly from live official data)
  const scheduleSlots = useMemo<PrayerScheduleSlot[]>(() => {
    if (!livePrayers) return []
    const dhuhaResolved = resolveDhuhaTime(livePrayers)
    return [
      { key: 'subuh', label: 'Subuh', time: livePrayers.fajr, isCountdownTarget: true },
      { key: 'syuruk', label: 'Syuruk', time: livePrayers.syuruk, isCountdownTarget: true },
      {
        key: 'dhuha',
        label: 'Dhuha',
        time: dhuhaResolved.time || '--:--',
        isEstimate: dhuhaResolved.isEstimate,
        isCountdownTarget: false,
      },
      { key: 'zohor', label: 'Zohor', time: livePrayers.dhuhr, isCountdownTarget: true },
      { key: 'asar', label: 'Asar', time: livePrayers.asr, isCountdownTarget: true },
      { key: 'maghrib', label: 'Maghrib', time: livePrayers.maghrib, isCountdownTarget: true },
      { key: 'isyak', label: 'Isyak', time: livePrayers.isha, isCountdownTarget: true },
    ]
  }, [livePrayers])

  // Next prayer & live MYT countdown
  const nextPrayerInfo = useMemo(() => {
    if (!isClient || scheduleSlots.length === 0) return null
    const nowMyt = getMalaysiaDateParts()
    const currentTotal = nowMyt.hours * 60 + nowMyt.minutes
    const targets = scheduleSlots.filter((s) => s.isCountdownTarget)
    for (const slot of targets) {
      const mins = parseTimeToMinutes(slot.time)
      if (mins !== null && currentTotal < mins) {
        return slot
      }
    }
    return targets[0] ?? null
  }, [isClient, scheduleSlots])

  useEffect(() => {
    if (!isClient || scheduleSlots.length === 0) return
    const targets = scheduleSlots.filter((s) => s.isCountdownTarget)

    const tick = () => {
      const nowMyt = getMalaysiaDateParts()
      const currentTotal = nowMyt.hours * 60 + nowMyt.minutes
      let nextSlot = targets[0]
      for (const slot of targets) {
        const mins = parseTimeToMinutes(slot.time)
        if (mins !== null && currentTotal < mins) {
          nextSlot = slot
          break
        }
      }
      const nextMins = parseTimeToMinutes(nextSlot?.time)
      if (nextMins === null) return
      let diff = nextMins - currentTotal
      if (diff <= 0) diff += 24 * 60
      const secs = (60 - nowMyt.seconds) % 60
      const adjMinutes = secs > 0 ? Math.max(0, diff - 1) : diff
      setCountdown({
        hours: Math.floor(adjMinutes / 60),
        minutes: adjMinutes % 60,
        seconds: secs,
      })
    }

    const initTimer = window.setTimeout(tick, 0)
    const interval = window.setInterval(tick, 1000)
    return () => {
      window.clearTimeout(initTimer)
      window.clearInterval(interval)
    }
  }, [isClient, scheduleSlots])

  // Cleanup daily verse audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
    }
  }, [])

  const handlePlayDailyVerse = async () => {
    if (!dailyVerse) return
    setAudioError(null)
    if (isPlayingAudio && audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
      setIsPlayingAudio(false)
      return
    }
    setIsPlayingAudio(true)
    const absoluteAyah = getAbsoluteAyahNumber(dailyVerse.surahId, dailyVerse.verseNumber)
    const cdnUrl = `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${absoluteAyah}.mp3`
    try {
      const audio = new Audio(cdnUrl)
      audioRef.current = audio
      audio.onended = () => {
        setIsPlayingAudio(false)
        audioRef.current = null
      }
      audio.onerror = () => {
        setIsPlayingAudio(false)
        setAudioError('Audio ayat tidak tersedia buat masa ini.')
      }
      await audio.play()
    } catch {
      setIsPlayingAudio(false)
      setAudioError('Audio tidak dapat dimainkan di pelayar ini.')
    }
  }

  const handleBookmarkDailyVerse = () => {
    if (!dailyVerse) return
    const wasBookmarked = isVerseBookmarked(dailyVerse.surahId, dailyVerse.verseNumber)
    toggleVerseBookmark(dailyVerse.surahId, dailyVerse.verseNumber)
    toast({
      title: wasBookmarked ? 'Penanda dibuang' : 'Ayat disimpan',
      description: dailyVerse.reference,
    })
  }

  const handleSeasonalAction = (action: SeasonalContextAction) => {
    if (action.target.type === 'quran') {
      if (typeof action.target.surahId === 'number') {
        setLastRead(action.target.surahId, action.target.ayah ?? 1)
      }
      setActiveTab('quran')
      return
    }
    navigateToIbadah(action.target.view)
  }

  const handleResumeQuran = () => {
    if (!lastReadSurah) {
      setLastRead(1, 1)
    }
    setActiveTab('quran')
  }

  const isDailyBookmarked = dailyVerse ? isVerseBookmarked(dailyVerse.surahId, dailyVerse.verseNumber) : false

  // ─── Reusable Above-The-Fold Prayer Card (6 Waktu + Dhuha) ───
  const prayerHeroCard = (
    <section
      aria-label="Waktu Solat Rasmi"
      className="rounded-2xl border border-[#d4af37]/30 bg-[#0a0a0a] p-3.5"
    >
      {/* Top row: Zone + Next prayer countdown */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => setActiveTab('tetapan')}
            className="inline-flex min-h-[32px] max-w-full items-center gap-1 rounded-full border border-white/10 bg-zinc-950 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300 hover:border-[#d4af37]/40 hover:text-[#d4af37] cursor-pointer"
          >
            <MapPin className="h-3 w-3 shrink-0 text-[#d4af37]" />
            <span className="truncate">
              {currentZoneInfo ? currentZoneInfo.nameMs : effectiveSelectedZone}
            </span>
            {currentZoneInfo && (
              <span className="shrink-0 font-mono text-[10px] text-zinc-500">({effectiveSelectedZone})</span>
            )}
          </button>

          {prayerLoading ? (
            <div className="mt-2 h-6 w-36 animate-pulse rounded bg-white/10" />
          ) : livePrayers && nextPrayerInfo ? (
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className={`${effectiveElderlyMode ? 'text-2xl' : 'text-lg'} font-bold text-zinc-100`}>
                {nextPrayerInfo.label}
              </span>
              <span className={`${effectiveElderlyMode ? 'text-xl' : 'text-base'} font-mono font-bold text-[#d4af37]`}>
                {nextPrayerInfo.time}
              </span>
            </div>
          ) : null}
        </div>

        {livePrayers && countdown && (
          <div className="shrink-0 rounded-xl border border-[#d4af37]/25 bg-[#d4af37]/10 px-2.5 py-1.5 text-right">
            <div className="text-[9px] font-medium uppercase tracking-wider text-zinc-400">
              Akan Masuk
            </div>
            <div className={`${effectiveElderlyMode ? 'text-lg' : 'text-sm'} font-mono font-bold tabular-nums text-[#d4af37]`}>
              {String(countdown.hours).padStart(2, '0')}:{String(countdown.minutes).padStart(2, '0')}:
              {String(countdown.seconds).padStart(2, '0')}
            </div>
          </div>
        )}
      </div>

      {/* Prayer schedule OR honest error state */}
      {prayerLoading ? (
        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-xl bg-white/5" />
          ))}
        </div>
      ) : prayerError || !livePrayers ? (
        <div className="mt-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div className="min-w-0 flex-1">
              <p className={`${effectiveElderlyMode ? 'text-sm' : 'text-xs'} font-semibold text-amber-200`}>
                {prayerError || PRAYER_TIMES_ERROR_MESSAGE_MS}
              </p>
              <p className="mt-0.5 text-[10px] text-amber-200/75">
                Waktu solat rasmi tidak dipaparkan apabila sambungan gagal bagi mengelakkan maklumat tidak tepat.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void fetchPrayers()}
            className="mt-2.5 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/20 px-3 text-xs font-semibold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Cuba Semula
          </button>
        </div>
      ) : (
        <>
          {/* Compact 6 Prayer Times + Waktu Dhuha Grid (Zero duplicate labels!) */}
          <div className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-7">
            {scheduleSlots.map((slot) => {
              const isNext = nextPrayerInfo?.key === slot.key
              const isDhuha = slot.key === 'dhuha'
              return (
                <div
                  key={slot.key}
                  className={`flex flex-col items-center justify-center rounded-xl border px-1.5 py-2 text-center ${
                    isNext
                      ? 'border-[#d4af37]/60 bg-[#d4af37]/15'
                      : isDhuha
                        ? 'border-emerald-500/30 bg-emerald-500/10'
                        : 'border-white/8 bg-zinc-950'
                  }`}
                >
                  <span
                    className={`${effectiveElderlyMode ? 'text-xs' : 'text-[10px]'} font-semibold leading-tight ${
                      isNext ? 'text-[#d4af37]' : isDhuha ? 'text-emerald-300' : 'text-zinc-400'
                    }`}
                  >
                    {slot.label}
                  </span>
                  <span
                    className={`mt-0.5 font-mono ${effectiveElderlyMode ? 'text-sm' : 'text-xs'} font-bold tabular-nums ${
                      isNext ? 'text-white' : 'text-zinc-100'
                    }`}
                  >
                    {slot.time}
                  </span>
                  {isDhuha && slot.isEstimate && (
                    <span className="mt-0.5 text-[8px] leading-none text-emerald-300/80">
                      Anggaran
                    </span>
                  )}
                </div>
              )
            })}
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 text-[10px] text-zinc-500">
            <span className="truncate">Sumber: {livePrayers.source || 'JAKIM e-Solat'}</span>
            <button
              type="button"
              onClick={() => navigateToIbadah('prayer')}
              className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-[#d4af37] hover:underline cursor-pointer"
            >
              Jadual &amp; Musafir <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        </>
      )}
    </section>
  )

  // ─── Mod Warga Emas (Simplified High-Contrast Large View) ───
  if (effectiveElderlyMode) {
    return (
      <div className="qp-scroll flex-1 overflow-y-auto px-4 pt-3 pb-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-zinc-100">{greeting}</h1>
            {isClient && (
              <p className="mt-0.5 text-sm font-medium text-[#d4af37]">{hijriLabel}</p>
            )}
          </div>
        </div>

        {prayerHeroCard}

        {/* Large Sambung Bacaan Card */}
        <button
          type="button"
          onClick={handleResumeQuran}
          className="flex min-h-[76px] w-full items-center justify-between gap-3 rounded-2xl border border-[#d4af37]/40 bg-[#0a0a0a] p-4 text-left hover:border-[#d4af37] cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/15 text-[#d4af37]">
              <BookOpen className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold uppercase tracking-wide text-[#d4af37]">
                Sambung Bacaan Al-Quran
              </div>
              <div className="truncate text-lg font-bold text-zinc-100">
                {lastReadSurah ? `${lastReadSurahName} · Ayat ${lastReadAyah}` : 'Al-Fatihah · Ayat 1'}
              </div>
            </div>
          </div>
          <ChevronRight className="h-6 w-6 shrink-0 text-[#d4af37]" />
        </button>

        {/* Large Simplified Actions */}
        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => navigateToIbadah('qibla')}
            className="flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-[#0a0a0a] p-3 text-sm font-semibold text-zinc-100 cursor-pointer"
          >
            <Compass className="h-6 w-6 text-[#d4af37]" />
            Kiblat
          </button>
          <button
            type="button"
            onClick={() => navigateToIbadah('tasbih')}
            className="flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-[#0a0a0a] p-3 text-sm font-semibold text-zinc-100 cursor-pointer"
          >
            <CircleDot className="h-6 w-6 text-[#d4af37]" />
            Tasbih
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tetapan')}
            className="flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-[#0a0a0a] p-3 text-sm font-semibold text-zinc-100 cursor-pointer"
          >
            <Settings className="h-6 w-6 text-[#d4af37]" />
            Tetapan
          </button>
        </div>
      </div>
    )
  }

  // ─── Standard Calm OLED Utama View ──────────────────────────
  return (
    <div className="qp-scroll flex-1 overflow-y-auto px-4 pt-2.5 pb-6 space-y-3.5">
      {/* Compact Header & MYT Date Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold text-zinc-100">{greeting}</h1>
          {isClient && mytParts && (
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#d4af37]">
                <Calendar className="h-3 w-3 shrink-0" />
                {hijriLabel}
              </span>
              <span className="text-zinc-600">·</span>
              <span className="truncate text-zinc-400">{mytParts.gregorianLabel}</span>
            </div>
          )}
        </div>
      </div>

      {/* 1. Above-The-Fold Next Prayer + 6 Waktu + Waktu Dhuha */}
      {prayerHeroCard}

      {/* 2027 Selangor / Sarawak Zone Split Confirmation Banner (Dismissible & Confirmable) */}
      {zoneSplit2027Notice?.affected && (
        <section
          aria-label="Pengesahan Zon JAKIM 2027"
          className="rounded-2xl border border-amber-500/35 bg-amber-950/20 p-3.5 space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-amber-200">
                  {zoneSplit2027Notice.messageMs}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-amber-200/80">
                  Zon semasa ({zoneSplit2027Notice.currentZone} · {zoneSplit2027Notice.state}) terlibat dengan pecahan daerah baharu 1 Jan 2027. Sahkan daerah anda untuk waktu solat yang tepat.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismiss2027Banner}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-amber-300/70 hover:text-amber-100 cursor-pointer"
              aria-label="Tutup peringatan zon 2027"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowZoneSplitPicker((v) => !v)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/20 px-3 text-xs font-semibold text-amber-100 hover:bg-amber-500/30 cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {showZoneSplitPicker ? 'Tutup Senarai Daerah' : 'Sahkan Daerah 2027'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tetapan')}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-zinc-950 px-3 text-xs font-medium text-zinc-200 hover:border-[#d4af37]/40 hover:text-[#d4af37] cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5" /> Buka Tetapan Zon
            </button>
          </div>

          {showZoneSplitPicker && (
            <div className="grid grid-cols-1 gap-1.5 pt-1 sm:grid-cols-2">
              {zoneSplit2027Notice.candidateZones.map((z) => (
                <button
                  key={z.code}
                  type="button"
                  onClick={() => handleConfirm2027Zone(z.code)}
                  className="min-h-[44px] flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/60 px-3 py-2 text-left text-xs text-zinc-100 hover:border-[#d4af37]/60 hover:text-[#d4af37] cursor-pointer"
                >
                  <span className="truncate">{z.nameMs}</span>
                  <span className="shrink-0 font-mono text-[10px] text-[#d4af37]">{z.code}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Non-blocking 3-Step First-Time Onboarding Pill (skippable) */}
      {mounted && !effectiveOnboardingCompleted && onOpenOnboarding && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/10 px-3 py-2">
          <button
            type="button"
            onClick={onOpenOnboarding}
            className="flex min-h-[44px] flex-1 items-center gap-2 text-left text-xs font-medium text-[#d4af37] cursor-pointer"
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>Sediakan zon &amp; saiz tulisan Arab (3 langkah)</span>
          </button>
          <button
            type="button"
            onClick={() => setOnboardingCompleted(true)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-100 cursor-pointer"
            aria-label="Langkau panduan mula"
            title="Langkau"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 2. Quick Actions (Exact Sub-View Routing, >= 44px touch targets) */}
      <div className="grid grid-cols-4 gap-2" aria-label="Aksi Pantas">
        {[
          { label: 'Waktu Solat', icon: <Clock className="h-4 w-4" />, onClick: () => navigateToIbadah('prayer') },
          { label: 'Kiblat', icon: <Compass className="h-4 w-4" />, onClick: () => navigateToIbadah('qibla') },
          { label: 'Tasbih', icon: <CircleDot className="h-4 w-4" />, onClick: () => navigateToIbadah('tasbih') },
          { label: 'Tahlil', icon: <ScrollText className="h-4 w-4" />, onClick: () => navigateToIbadah('tahlil') },
        ].map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={action.onClick}
            className="flex min-h-[60px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-[#0a0a0a] px-1.5 py-2.5 text-center transition-colors hover:border-[#d4af37]/45 active:scale-95 cursor-pointer"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#d4af37]/25 bg-[#d4af37]/10 text-[#d4af37]">
              {action.icon}
            </span>
            <span className="truncate text-[11px] font-medium text-zinc-200">{action.label}</span>
          </button>
        ))}
      </div>

      {/* 3. Sambung Bacaan Card */}
      <button
        type="button"
        onClick={handleResumeQuran}
        className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0a0a0a] p-3.5 text-left transition-colors hover:border-[#d4af37]/45 cursor-pointer"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/25 bg-[#d4af37]/10 text-[#d4af37]">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#d4af37]">Sambung Bacaan</div>
            <div className="truncate text-sm font-semibold text-zinc-100">
              {effectiveLastReadSurah ? `${effectiveLastReadSurahName} · Ayat ${effectiveLastReadAyah}` : 'Mula Membaca Al-Fatihah'}
            </div>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-[#d4af37]" />
      </button>

      {/* 4. Ayat Harian Card (Rasm Uthmani ONLY — Zero Rumi) */}
      {isClient && dailyVerse && (
        <section
          aria-label="Ayat Harian"
          className="rounded-2xl border border-white/10 border-l-2 border-l-[#d4af37] bg-[#0a0a0a] p-4"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-[#d4af37]">
              <Sparkles className="h-3.5 w-3.5" /> Ayat Harian
            </span>
            <span className="rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-2.5 py-0.5 text-[10px] font-medium text-[#d4af37]">
              {dailyVerse.reference}
            </span>
          </div>

          <p
            className={`font-arabic text-right text-zinc-100 ${getArabicFontClass(arabicFontSize, false)}`}
            dir="rtl"
          >
            {dailyVerse.arabic}
          </p>
          <p className="mt-2.5 text-sm leading-relaxed text-zinc-300">{dailyVerse.translationMs}</p>

          {audioError && (
            <p className="mt-2 flex items-center gap-1 text-[11px] text-amber-400">
              <AlertTriangle className="h-3 w-3 shrink-0" /> {audioError}
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handlePlayDailyVerse()}
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/10 bg-zinc-950 px-3 text-xs font-medium text-zinc-200 hover:border-[#d4af37]/40 hover:text-[#d4af37] cursor-pointer"
            >
              {isPlayingAudio ? <Pause className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              {isPlayingAudio ? 'Henti' : 'Dengar'}
            </button>
            <button
              type="button"
              onClick={handleBookmarkDailyVerse}
              className={`flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium cursor-pointer ${
                isDailyBookmarked
                  ? 'border-[#d4af37]/50 bg-[#d4af37]/15 text-[#d4af37]'
                  : 'border-white/10 bg-zinc-950 text-zinc-200 hover:border-[#d4af37]/40'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" fill={isDailyBookmarked ? '#d4af37' : 'none'} />
              {isDailyBookmarked ? 'Disimpan' : 'Simpan'}
            </button>
            <button
              type="button"
              onClick={() => setShowDailyPoster(true)}
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/10 px-3 text-xs font-medium text-[#d4af37] hover:bg-[#d4af37]/20 cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" /> Poster
            </button>
            <button
              type="button"
              onClick={() =>
                openUstazWithPrompt(
                  `Terangkan maksud, pengajaran dan tafsir ringkas bagi ${dailyVerse.reference}: "${dailyVerse.translationMs}"`
                )
              }
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/10 bg-zinc-950 px-3 text-xs font-medium text-zinc-200 hover:border-[#d4af37]/40 hover:text-[#d4af37] cursor-pointer"
            >
              <MessageCircleQuestion className="h-3.5 w-3.5 text-[#d4af37]" /> Tanya ayat ini
            </button>
          </div>
        </section>
      )}

      {/* 5. Single Seasonal Context Card (Jumaat / Ramadhan / Syawal / Zulhijjah — MYT) */}
      {isClient && seasonalContext && (
        <section
          aria-label={seasonalContext.badge}
          className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#d4af37]">
              <Sparkles className="h-3 w-3 shrink-0" />
              <span className="truncate">{seasonalContext.badge}</span>
            </span>
            {seasonalContext.isFriday && seasonalContext.kind !== 'friday' && (
              <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                Jumaat
              </span>
            )}
          </div>
          <h2 className="mt-2 text-sm font-bold leading-snug text-zinc-100">
            {seasonalContext.title}
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
            {seasonalContext.subtitle}
          </p>
          {seasonalContext.fridayNote && (
            <p className="mt-2 rounded-xl border border-[#d4af37]/20 bg-black/50 px-2.5 py-1.5 text-[11px] leading-relaxed text-[#d4af37]/90">
              {seasonalContext.fridayNote}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {seasonalContext.actions.map((action) => (
              <button
                key={action.id}
                type="button"
                onClick={() => handleSeasonalAction(action)}
                className="inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-left text-xs font-medium text-zinc-100 transition-colors hover:border-[#d4af37]/50 hover:text-[#d4af37] cursor-pointer"
              >
                <span className="truncate">{action.label}</span>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#d4af37]" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Independent Compliance Footer */}
      <footer className="rounded-2xl border border-white/8 bg-[#0a0a0a] p-3 text-[11px] text-zinc-500">
        <div className="flex items-center gap-1.5 font-semibold text-zinc-300">
          <ShieldCheck className="h-3.5 w-3.5 text-[#d4af37]" />
          QuranPulse Malaysia · 0 Iklan · 0 Penjejakan
        </div>
        <p className="mt-1 leading-relaxed">
          QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM. Hukum fiqh mengikut ASWJ Malaysia (Mazhab Al-Syafi&apos;i).
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px]">
          <a
            href="https://www.e-solat.gov.my"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#d4af37] hover:underline"
          >
            <ExternalLink className="h-3 w-3" /> e-Solat JAKIM
          </a>
          <Link href="/privacy" className="text-zinc-300 hover:text-[#d4af37] hover:underline">
            Polisi Privasi
          </Link>
        </div>
      </footer>

      {dailyVerse && (
        <VersePosterModal
          isOpen={showDailyPoster}
          onClose={() => setShowDailyPoster(false)}
          arabic={dailyVerse.arabic}
          translationMs={dailyVerse.translationMs}
          reference={dailyVerse.reference}
          eyebrow="AYAT HARIAN"
        />
      )}
    </div>
  )
}

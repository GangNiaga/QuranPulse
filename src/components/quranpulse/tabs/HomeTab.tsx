'use client'

import { useState, useEffect, useRef, useMemo, useSyncExternalStore } from 'react'
import Link from 'next/link'
import {
  BookOpen, Compass, Clock, CircleDot, ScrollText,
  Share2, Bookmark, ChevronRight, Volume2, Pause,
  Calendar, CalendarCheck, Sparkles, AlertTriangle, RefreshCw, MapPin,
  MessageCircleQuestion, ShieldCheck, ExternalLink, Settings, X, CheckCircle2,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useQuranReaderStore } from '@/stores/quran-reader-store'
import { computeKhatamAutoAdjust, getMytDateKey } from '@/lib/quran/khatam-plan'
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

  const khatamPlan = useQuranReaderStore((s) => s.khatamPlan)
  const dailyAyahLogs = useQuranReaderStore((s) => s.dailyAyahLogs)

  const sharedPrayer = useSharedPrayerTimes(selectedZone)
  const livePrayers = sharedPrayer.data
  const prayerLoading = sharedPrayer.loading
  const prayerError = sharedPrayer.error
  const fetchPrayers = sharedPrayer.retry

  const [mounted, setMounted] = useState(false)
  const [confirmedSplitZones, setConfirmedSplitZones] = useState<string[]>([])
  const [showZoneSplitPicker, setShowZoneSplitPicker] = useState(false)
  const [countdown, setCountdown] = useState<{
    hours: number
    minutes: number
    seconds: number
    progress: number
  } | null>(null)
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

  const khatamSummary = useMemo(() => {
    if (!mounted || !khatamPlan) return null
    return computeKhatamAutoAdjust(khatamPlan, dailyAyahLogs, getMytDateKey())
  }, [mounted, khatamPlan, dailyAyahLogs])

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
      let nextIdx = 0
      for (let i = 0; i < targets.length; i++) {
        const mins = parseTimeToMinutes(targets[i].time)
        if (mins !== null && currentTotal < mins) {
          nextIdx = i
          break
        }
      }
      const nextSlot = targets[nextIdx]
      const prevSlot = targets[(nextIdx - 1 + targets.length) % targets.length]
      const nextMins = parseTimeToMinutes(nextSlot?.time)
      const prevMins = parseTimeToMinutes(prevSlot?.time)
      if (nextMins === null) return

      let diff = nextMins - currentTotal
      if (diff <= 0) diff += 24 * 60
      const secs = (60 - nowMyt.seconds) % 60
      const adjMinutes = secs > 0 ? Math.max(0, diff - 1) : diff

      let windowDuration = prevMins !== null ? nextMins - prevMins : 240
      if (windowDuration <= 0) windowDuration += 24 * 60
      const remainingTotalSecs = adjMinutes * 60 + secs
      const progress = Math.min(1, Math.max(0.06, 1 - remainingTotalSecs / Math.max(60, windowDuration * 60)))

      setCountdown({
        hours: Math.floor(adjMinutes / 60),
        minutes: adjMinutes % 60,
        seconds: secs,
        progress,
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

  const ringRadius = 33
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringOffset = countdown ? ringCircumference * (1 - countdown.progress) : ringCircumference * 0.72

  // ─── Reusable Above-The-Fold PulseHero Card (Circular Countdown + 6 Waktu + Dhuha) ───
  const prayerHeroCard = (
    <section
      aria-label="Waktu Solat Rasmi"
      className="rounded-[1.75rem] glass-v7 p-4 transition-colors"
      style={{
        borderColor: 'var(--qp-accent-border, rgba(212, 175, 55, 0.35))',
      }}
    >
      {/* Top row: Zone + Next Prayer + Circular SVG Countdown Ring */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setActiveTab('tetapan')}
            className="inline-flex min-h-[34px] max-w-full items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium qp-press cursor-pointer"
            style={{
              background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
              borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
              color: 'var(--qp-text-secondary, #a1a1aa)',
            }}
          >
            <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-accent, #d4af37)' }} />
            <span className="truncate" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              {currentZoneInfo ? currentZoneInfo.nameMs : effectiveSelectedZone}
            </span>
            {currentZoneInfo && (
              <span
                className="shrink-0 font-mono text-[11px]"
                style={{ color: 'var(--qp-text-muted, #71717a)' }}
              >
                ({effectiveSelectedZone})
              </span>
            )}
          </button>

          {prayerLoading ? (
            <div className="mt-2.5 h-7 w-40 qp-skeleton" />
          ) : livePrayers && nextPrayerInfo ? (
            <div className="mt-2">
              <div
                className="text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--qp-text-muted, #71717a)' }}
              >
                Waktu Seterusnya
              </div>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span
                  className={`${effectiveElderlyMode ? 'text-2xl' : 'text-xl'} font-bold tracking-tight`}
                  style={{ color: 'var(--qp-text, #f4f4f5)' }}
                >
                  {nextPrayerInfo.label}
                </span>
                <span
                  className={`${effectiveElderlyMode ? 'text-xl' : 'text-base'} font-mono font-bold qp-tabular`}
                  style={{ color: 'var(--qp-gold, #d4af37)' }}
                >
                  {nextPrayerInfo.time}
                </span>
              </div>
            </div>
          ) : null}
        </div>

        {/* Circular SVG Countdown Ring (V2027 PulseHero — Adaptive High Contrast) */}
        {livePrayers && countdown && (
          <div
            className="relative flex h-[78px] w-[78px] shrink-0 items-center justify-center"
            aria-label={`Akan masuk dalam ${String(countdown.hours).padStart(2, '0')} jam ${String(countdown.minutes).padStart(2, '0')} minit`}
          >
            <svg className="h-full w-full -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
              <circle
                cx="40"
                cy="40"
                r={ringRadius}
                fill="none"
                stroke="var(--qp-border, rgba(255,255,255,0.12))"
                strokeWidth="4.5"
              />
              <circle
                cx="40"
                cy="40"
                r={ringRadius}
                fill="none"
                stroke="var(--qp-gold-bright, #d4af37)"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                style={{ transition: 'stroke-dashoffset 600ms var(--ease-out)' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span
                className="text-[9px] font-semibold uppercase tracking-wide"
                style={{ color: 'var(--qp-text-muted, #71717a)' }}
              >
                Masuk
              </span>
              <span
                className="font-mono text-[11px] font-bold qp-tabular leading-tight"
                style={{ color: 'var(--qp-text, #f4f4f5)' }}
              >
                {String(countdown.hours).padStart(2, '0')}:{String(countdown.minutes).padStart(2, '0')}
              </span>
              <span
                className="font-mono text-[10px] font-semibold qp-tabular leading-none"
                style={{ color: 'var(--qp-gold, #d4af37)' }}
              >
                :{String(countdown.seconds).padStart(2, '0')}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Prayer schedule OR honest error state */}
      {prayerLoading ? (
        <div className="mt-3.5 grid grid-cols-4 gap-1.5 sm:grid-cols-7">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-12 qp-skeleton" />
          ))}
        </div>
      ) : prayerError || !livePrayers ? (
        <div
          className="mt-3.5 rounded-2xl border p-3"
          style={{
            background: 'var(--qp-warn-bg, rgba(245,158,11,0.12))',
            borderColor: 'var(--qp-warn-border, rgba(245,158,11,0.38))',
          }}
        >
          <div className="flex items-start gap-2">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: 'var(--qp-gold-bright, #d4af37)' }}
            />
            <div className="min-w-0 flex-1">
              <p
                className={`${effectiveElderlyMode ? 'text-sm' : 'text-xs'} font-semibold`}
                style={{ color: 'var(--qp-warn-text, #fde68a)' }}
              >
                {prayerError || PRAYER_TIMES_ERROR_MESSAGE_MS}
              </p>
              <p
                className="mt-0.5 text-[11px] leading-snug"
                style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
              >
                Waktu solat rasmi tidak dipaparkan apabila sambungan gagal bagi mengelakkan maklumat tidak tepat.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void fetchPrayers()}
            className="mt-2.5 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold qp-press cursor-pointer"
            style={{
              background: 'var(--qp-accent-soft, rgba(212,175,55,0.15))',
              borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.4))',
              color: 'var(--qp-text, #f4f4f5)',
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" /> Cuba Semula
          </button>
        </div>
      ) : (
        <>
          {/* Compact 6 Prayer Times + Waktu Dhuha Grid (Zero duplicate labels!) */}
          <div className="mt-3.5 grid grid-cols-4 gap-1.5 sm:grid-cols-7">
            {scheduleSlots.map((slot) => {
              const isNext = nextPrayerInfo?.key === slot.key
              const isDhuha = slot.key === 'dhuha'
              return (
                <div
                  key={slot.key}
                  className="flex flex-col items-center justify-center rounded-xl border px-1.5 py-2 text-center transition-colors"
                  style={{
                    background: isNext
                      ? 'var(--qp-accent-soft, rgba(212,175,55,0.15))'
                      : isDhuha
                        ? 'var(--qp-emerald-soft, rgba(16,185,129,0.10))'
                        : 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                    borderColor: isNext
                      ? 'var(--qp-accent-border, rgba(212,175,55,0.55))'
                      : isDhuha
                        ? 'var(--qp-emerald-border, rgba(16,185,129,0.3))'
                        : 'var(--qp-border, rgba(255,255,255,0.08))',
                  }}
                >
                  <span
                    className={`${effectiveElderlyMode ? 'text-xs' : 'text-[11px]'} font-semibold leading-tight`}
                    style={{
                      color: isNext
                        ? 'var(--qp-accent, #d4af37)'
                        : isDhuha
                          ? 'var(--qp-emerald-text, #34d399)'
                          : 'var(--qp-text-secondary, #a1a1aa)',
                    }}
                  >
                    {slot.label}
                  </span>
                  <span
                    className={`mt-0.5 font-mono ${effectiveElderlyMode ? 'text-sm' : 'text-xs'} font-bold qp-tabular`}
                    style={{ color: 'var(--qp-text, #f4f4f5)' }}
                  >
                    {slot.time}
                  </span>
                  {isDhuha && slot.isEstimate && (
                    <span
                      className="mt-0.5 text-[9px] leading-none"
                      style={{ color: 'var(--qp-emerald-text, #34d399)' }}
                    >
                      Anggaran
                    </span>
                  )}
                </div>
              )
            })}
          </div>

          <div
            className="mt-2.5 flex items-center justify-between gap-2 text-[11px]"
            style={{ color: 'var(--qp-text-muted, #71717a)' }}
          >
            <span className="truncate">Sumber: {livePrayers.source || 'JAKIM e-Solat'}</span>
            <button
              type="button"
              onClick={() => navigateToIbadah('prayer')}
              className="inline-flex min-h-[32px] shrink-0 items-center gap-0.5 font-semibold hover:underline cursor-pointer"
              style={{ color: 'var(--qp-accent, #d4af37)' }}
            >
              Jadual &amp; Musafir <ChevronRight className="h-3.5 w-3.5" />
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
            <h1 className="text-2xl font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              {greeting}
            </h1>
            {isClient && (
              <p className="mt-0.5 text-sm font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                {hijriLabel}
              </p>
            )}
          </div>
        </div>

        {prayerHeroCard}

        {/* Large Sambung Bacaan Card */}
        <button
          type="button"
          onClick={handleResumeQuran}
          className="flex min-h-[76px] w-full items-center justify-between gap-3 rounded-2xl glass-v7 p-4 text-left qp-press cursor-pointer"
          style={{ borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.4))' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border"
              style={{
                borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.35))',
                background: 'var(--qp-accent-soft, rgba(212,175,55,0.14))',
                color: 'var(--qp-accent, #d4af37)',
              }}
            >
              <BookOpen className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div
                className="text-xs font-semibold uppercase tracking-wide"
                style={{ color: 'var(--qp-gold, #d4af37)' }}
              >
                Sambung Bacaan Al-Quran
              </div>
              <div className="truncate text-lg font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                {effectiveLastReadSurah ? `${effectiveLastReadSurahName} · Ayat ${effectiveLastReadAyah}` : 'Al-Fatihah · Ayat 1'}
              </div>
            </div>
          </div>
          <ChevronRight className="h-6 w-6 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
        </button>

        {/* Large Simplified Actions */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { label: 'Kiblat', icon: <Compass className="h-6 w-6" />, onClick: () => navigateToIbadah('qibla') },
            { label: 'Tasbih', icon: <CircleDot className="h-6 w-6" />, onClick: () => navigateToIbadah('tasbih') },
            { label: 'Tetapan', icon: <Settings className="h-6 w-6" />, onClick: () => setActiveTab('tetapan') },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="flex min-h-[74px] flex-col items-center justify-center gap-1.5 rounded-2xl glass-v7 p-3 text-sm font-semibold qp-press cursor-pointer"
              style={{ color: 'var(--qp-text, #f4f4f5)' }}
            >
              <span style={{ color: 'var(--qp-accent, #d4af37)' }}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>
      </div>
    )
  }

  // ─── Standard V2027 Editorial-Bento Utama View (Raudhah + Calm OLED Adaptive) ───
  return (
    <div className="qp-scroll flex-1 overflow-y-auto px-4 pt-2.5 pb-6 space-y-3.5">
      {/* Compact Header & MYT Date Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1
            className="truncate text-lg font-bold tracking-tight"
            style={{ color: 'var(--qp-text, #f4f4f5)' }}
          >
            {greeting}
          </h1>
          {isClient && mytParts && (
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
              <span
                className="inline-flex items-center gap-1 font-semibold"
                style={{ color: 'var(--qp-gold, #d4af37)' }}
              >
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                {hijriLabel}
              </span>
              <span style={{ color: 'var(--qp-text-muted, #71717a)' }}>·</span>
              <span className="truncate" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                {mytParts.gregorianLabel}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 1. Above-The-Fold PulseHero: Next Prayer + Circular Countdown + 6 Waktu + Dhuha */}
      {prayerHeroCard}

      {/* 2027 Selangor / Sarawak Zone Split Confirmation Banner (Dismissible & Confirmable) */}
      {zoneSplit2027Notice?.affected && (
        <section
          aria-label="Pengesahan Zon JAKIM 2027"
          className="rounded-2xl border p-3.5 space-y-2.5"
          style={{
            background: 'var(--qp-warn-bg, rgba(245,158,11,0.12))',
            borderColor: 'var(--qp-warn-border, rgba(245,158,11,0.38))',
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0"
                style={{ color: 'var(--qp-gold-bright, #d4af37)' }}
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold" style={{ color: 'var(--qp-warn-text, #fde68a)' }}>
                  {zoneSplit2027Notice.messageMs}
                </p>
                <p
                  className="mt-0.5 text-xs leading-relaxed"
                  style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                >
                  Zon semasa ({zoneSplit2027Notice.currentZone} · {zoneSplit2027Notice.state}) terlibat dengan pecahan daerah baharu 1 Jan 2027. Sahkan daerah anda untuk waktu solat yang tepat.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismiss2027Banner}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg qp-press cursor-pointer"
              style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
              aria-label="Tutup peringatan zon 2027"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowZoneSplitPicker((v) => !v)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold qp-press cursor-pointer"
              style={{
                background: 'var(--qp-accent-soft, rgba(212,175,55,0.16))',
                borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.4))',
                color: 'var(--qp-text, #f4f4f5)',
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {showZoneSplitPicker ? 'Tutup Senarai Daerah' : 'Sahkan Daerah 2027'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tetapan')}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-3 text-xs font-medium qp-press cursor-pointer"
              style={{
                background: 'var(--qp-card-bg, #0a0a0a)',
                borderColor: 'var(--qp-border, rgba(255,255,255,0.12))',
                color: 'var(--qp-text, #f4f4f5)',
              }}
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
                  className="min-h-[44px] flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs qp-press cursor-pointer"
                  style={{
                    background: 'var(--qp-card-bg, #0a0a0a)',
                    borderColor: 'var(--qp-border, rgba(255,255,255,0.12))',
                    color: 'var(--qp-text, #f4f4f5)',
                  }}
                >
                  <span className="truncate">{z.nameMs}</span>
                  <span
                    className="shrink-0 font-mono text-[11px] font-semibold"
                    style={{ color: 'var(--qp-gold, #d4af37)' }}
                  >
                    {z.code}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Non-blocking 3-Step First-Time Onboarding Pill (skippable) */}
      {mounted && !effectiveOnboardingCompleted && onOpenOnboarding && (
        <div
          className="flex items-center justify-between gap-2 rounded-2xl border px-3 py-1.5"
          style={{
            borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.35))',
            background: 'var(--qp-accent-soft, rgba(212,175,55,0.12))',
          }}
        >
          <button
            type="button"
            onClick={onOpenOnboarding}
            className="flex min-h-[44px] flex-1 items-center gap-2 text-left text-xs font-semibold qp-press cursor-pointer"
            style={{ color: 'var(--qp-accent, #d4af37)' }}
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>Sediakan zon &amp; saiz tulisan Arab (3 langkah)</span>
          </button>
          <button
            type="button"
            onClick={() => setOnboardingCompleted(true)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg qp-press cursor-pointer"
            style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
            aria-label="Langkau panduan mula"
            title="Langkau"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 2. RaudhahQuickActions — Single Clean Scrollable Row (6 Exact Sub-View Shortcuts) */}
      <div
        className="flex gap-2 overflow-x-auto pb-0.5 qp-no-scrollbar snap-x"
        aria-label="Aksi Pantas"
      >
        {[
          { label: 'Waktu Solat', icon: <Clock className="h-4 w-4" />, onClick: () => navigateToIbadah('prayer') },
          { label: 'Kiblat', icon: <Compass className="h-4 w-4" />, onClick: () => navigateToIbadah('qibla') },
          { label: 'Tasbih', icon: <CircleDot className="h-4 w-4" />, onClick: () => navigateToIbadah('tasbih') },
          { label: 'Tahlil', icon: <ScrollText className="h-4 w-4" />, onClick: () => navigateToIbadah('tahlil') },
          { label: 'Ustaz AI', icon: <MessageCircleQuestion className="h-4 w-4" />, onClick: () => openUstazWithPrompt(null) },
          { label: 'Qadha', icon: <CalendarCheck className="h-4 w-4" />, onClick: () => navigateToIbadah('qadha') },
        ].map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={action.onClick}
            className="snap-start flex min-h-[60px] min-w-[76px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-2xl glass-v7 px-2.5 py-2 text-center qp-press qp-card-hover cursor-pointer"
          >
            <span
              className="flex h-8 w-8 items-center justify-center rounded-xl border"
              style={{
                borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.28))',
                background: 'var(--qp-accent-soft, rgba(212,175,55,0.12))',
                color: 'var(--qp-accent, #d4af37)',
              }}
            >
              {action.icon}
            </span>
            <span
              className="whitespace-nowrap text-[11px] font-semibold"
              style={{ color: 'var(--qp-text, #f4f4f5)' }}
            >
              {action.label}
            </span>
          </button>
        ))}
      </div>

      {/* 3. V2027 Editorial Bento 2-Column Row (Adaptive min-h-[148px], zero fixed-height clipping) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* 3A. Sambung Bacaan + Ringkasan Khatam */}
        <button
          type="button"
          onClick={handleResumeQuran}
          className="flex min-h-[148px] w-full flex-col justify-between gap-3 rounded-2xl glass-v7 p-4 text-left qp-press qp-card-hover cursor-pointer"
          style={{ borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.30))' }}
        >
          <div className="flex w-full items-start justify-between gap-2">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
              style={{
                borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.30))',
                background: 'var(--qp-accent-soft, rgba(212,175,55,0.12))',
                color: 'var(--qp-accent, #d4af37)',
              }}
            >
              <BookOpen className="h-5 w-5" />
            </div>
            <span
              className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
              style={{
                borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.32))',
                background: 'var(--qp-accent-soft, rgba(212,175,55,0.12))',
                color: 'var(--qp-accent, #d4af37)',
              }}
            >
              Sambung <ChevronRight className="h-3 w-3" />
            </span>
          </div>

          <div className="min-w-0">
            <div
              className="text-[11px] font-semibold uppercase tracking-wide"
              style={{ color: 'var(--qp-gold, #d4af37)' }}
            >
              Sambung Bacaan
            </div>
            <div
              className="mt-0.5 truncate text-base font-bold"
              style={{ color: 'var(--qp-text, #f4f4f5)' }}
            >
              {effectiveLastReadSurah
                ? `${effectiveLastReadSurahName} · Ayat ${effectiveLastReadAyah}`
                : 'Mula Membaca Al-Fatihah'}
            </div>
            {khatamSummary && khatamPlan ? (
              <div className="mt-2 space-y-1">
                <div
                  className="flex items-center justify-between text-[11px] qp-tabular"
                  style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                >
                  <span className="truncate">{khatamPlan.titleMs}</span>
                  <span className="shrink-0 font-semibold" style={{ color: 'var(--qp-accent, #d4af37)' }}>
                    {khatamSummary.percentComplete}% · Sasaran {khatamSummary.todayTargetAyahs} ayat
                  </span>
                </div>
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full"
                  style={{ background: 'var(--qp-surface-subtle, rgba(255,255,255,0.08))' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(4, khatamSummary.percentComplete)}%`,
                      background: 'var(--qp-accent, #d4af37)',
                    }}
                  />
                </div>
              </div>
            ) : (
              <p
                className="mt-1 text-xs leading-snug"
                style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
              >
                114 Surah luar talian (Rasm Uthmani) · Sasaran Khatam fleksibel 1 ayat sehari.
              </p>
            )}
          </div>
        </button>

        {/* 3B. Ayat Harian Card (Rasm Uthmani ONLY — Zero Rumi) */}
        {isClient && dailyVerse ? (
          <section
            aria-label="Ayat Harian"
            className="flex min-h-[148px] flex-col justify-between rounded-2xl glass-v7 p-4"
            style={{
              borderLeftWidth: '3px',
              borderLeftColor: 'var(--qp-gold-bright, #d4af37)',
            }}
          >
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span
                  className="flex items-center gap-1.5 text-xs font-semibold"
                  style={{ color: 'var(--qp-gold, #d4af37)' }}
                >
                  <Sparkles className="h-3.5 w-3.5" /> Ayat Harian
                </span>
                <span
                  className="rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                  style={{
                    borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.3))',
                    background: 'var(--qp-accent-soft, rgba(212,175,55,0.10))',
                    color: 'var(--qp-accent, #d4af37)',
                  }}
                >
                  {dailyVerse.reference}
                </span>
              </div>

              <p
                className={`font-arabic text-right ${getArabicFontClass(arabicFontSize, false)}`}
                style={{ color: 'var(--qp-text, #f4f4f5)' }}
                dir="rtl"
              >
                {dailyVerse.arabic}
              </p>
              <p
                className="mt-2 text-xs leading-relaxed"
                style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
              >
                {dailyVerse.translationMs}
              </p>

              {audioError && (
                <p
                  className="mt-2 flex items-center gap-1 text-[11px]"
                  style={{ color: 'var(--qp-warn-text, #fde68a)' }}
                >
                  <AlertTriangle className="h-3 w-3 shrink-0" /> {audioError}
                </p>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => void handlePlayDailyVerse()}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium qp-press cursor-pointer"
                style={{
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                  color: 'var(--qp-text, #f4f4f5)',
                }}
              >
                {isPlayingAudio ? <Pause className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                {isPlayingAudio ? 'Henti' : 'Dengar'}
              </button>
              <button
                type="button"
                onClick={handleBookmarkDailyVerse}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium qp-press cursor-pointer"
                style={{
                  background: isDailyBookmarked
                    ? 'var(--qp-accent-soft, rgba(212,175,55,0.15))'
                    : 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                  borderColor: isDailyBookmarked
                    ? 'var(--qp-accent-border, rgba(212,175,55,0.5))'
                    : 'var(--qp-border, rgba(255,255,255,0.1))',
                  color: isDailyBookmarked ? 'var(--qp-accent, #d4af37)' : 'var(--qp-text, #f4f4f5)',
                }}
              >
                <Bookmark
                  className="h-3.5 w-3.5"
                  fill={isDailyBookmarked ? 'currentColor' : 'none'}
                />
                {isDailyBookmarked ? 'Disimpan' : 'Simpan'}
              </button>
              <button
                type="button"
                onClick={() => setShowDailyPoster(true)}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold qp-press cursor-pointer"
                style={{
                  background: 'var(--qp-accent-soft, rgba(212,175,55,0.12))',
                  borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.32))',
                  color: 'var(--qp-accent, #d4af37)',
                }}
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
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium qp-press cursor-pointer"
                style={{
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                  color: 'var(--qp-text, #f4f4f5)',
                }}
              >
                <MessageCircleQuestion
                  className="h-3.5 w-3.5"
                  style={{ color: 'var(--qp-gold, #d4af37)' }}
                />{' '}
                Tanya ayat ini
              </button>
            </div>
          </section>
        ) : (
          <div className="min-h-[148px] rounded-2xl glass-v7 p-4 space-y-2.5">
            <div className="h-4 w-28 qp-skeleton" />
            <div className="h-12 w-full qp-skeleton" />
            <div className="h-8 w-3/4 qp-skeleton" />
          </div>
        )}
      </div>

      {/* 4. Single Seasonal Context Card (Jumaat / Ramadhan / Syawal / Zulhijjah — MYT) */}
      {isClient && seasonalContext && (
        <section
          aria-label={seasonalContext.badge}
          className="rounded-2xl glass-v7 p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide"
              style={{
                borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.32))',
                background: 'var(--qp-accent-soft, rgba(212,175,55,0.12))',
                color: 'var(--qp-accent, #d4af37)',
              }}
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              <span className="truncate">{seasonalContext.badge}</span>
            </span>
            {seasonalContext.isFriday && seasonalContext.kind !== 'friday' && (
              <span
                className="shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                style={{
                  borderColor: 'var(--qp-emerald-border, rgba(16,185,129,0.3))',
                  background: 'var(--qp-emerald-soft, rgba(16,185,129,0.1))',
                  color: 'var(--qp-emerald-text, #34d399)',
                }}
              >
                Jumaat
              </span>
            )}
          </div>
          <h2
            className="mt-2 text-sm font-bold leading-snug"
            style={{ color: 'var(--qp-text, #f4f4f5)' }}
          >
            {seasonalContext.title}
          </h2>
          <p
            className="mt-0.5 text-xs leading-relaxed"
            style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
          >
            {seasonalContext.subtitle}
          </p>
          {seasonalContext.fridayNote && (
            <p
              className="mt-2 rounded-xl border px-2.5 py-1.5 text-xs leading-relaxed"
              style={{
                borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.25))',
                background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                color: 'var(--qp-gold, #d4af37)',
              }}
            >
              {seasonalContext.fridayNote}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {seasonalContext.actions.map((action) => (
              <button
                key={action.id}
                type="button"
                onClick={() => handleSeasonalAction(action)}
                className="inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-xl border px-3 py-2 text-left text-xs font-medium qp-press cursor-pointer"
                style={{
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                  color: 'var(--qp-text, #f4f4f5)',
                }}
              >
                <span className="truncate">{action.label}</span>
                <ChevronRight
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: 'var(--qp-accent, #d4af37)' }}
                />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Independent Compliance Footer */}
      <footer
        className="rounded-2xl glass-v7 p-3.5 text-xs"
        style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
      >
        <div
          className="flex items-center gap-1.5 font-semibold"
          style={{ color: 'var(--qp-text, #f4f4f5)' }}
        >
          <ShieldCheck className="h-3.5 w-3.5" style={{ color: 'var(--qp-accent, #d4af37)' }} />
          QuranPulse Malaysia · 0 Iklan · 0 Penjejakan
        </div>
        <p className="mt-1 leading-relaxed">
          QuranPulse ialah inisiatif bebas dan bukan aplikasi rasmi JAKIM. Hukum fiqh mengikut ASWJ Malaysia (Mazhab Al-Syafi&apos;i).
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
          <a
            href="https://www.e-solat.gov.my"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium hover:underline"
            style={{ color: 'var(--qp-accent, #d4af37)' }}
          >
            <ExternalLink className="h-3 w-3" /> e-Solat JAKIM
          </a>
          <Link
            href="/privacy"
            className="font-medium hover:underline"
            style={{ color: 'var(--qp-text, #f4f4f5)' }}
          >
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

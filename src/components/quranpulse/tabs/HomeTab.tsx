'use client'

import { useState, useEffect, useRef, useMemo, useSyncExternalStore } from 'react'
import Link from 'next/link'
import {
  BookOpen, Compass, CircleDot, ChevronRight, Sparkles, MapPin, Settings, X, CheckCircle2,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useQuranReaderStore } from '@/stores/quran-reader-store'
import { computeKhatamAutoAdjust, getMytDateKey } from '@/lib/quran/khatam-plan'
import { getDailyVerse, getIslamicGreeting, SURAH_LIST } from '@/lib/quran-data'
import {
  jakimService, getZoneSplit2027Notice, readConfirmedZoneSplit2027, markZoneSplit2027Confirmed,
} from '@/lib/jakim-service'
import { useSharedPrayerTimes } from '@/lib/prayer-times-client'
import { getMalaysiaSeasonalContext, type SeasonalContextAction } from '@/lib/malaysia-seasonal'
import { toast } from '@/hooks/use-toast'
import { VersePosterModal } from '@/components/quranpulse/VersePosterModal'
import {
  getMalaysiaDateParts, getMalaysiaWallDate, parseTimeToMinutes, resolveDhuhaTime,
} from '@/components/quranpulse/malaysia-time'
import {
  HomePrayerHero, type PrayerCountdown, type PrayerScheduleSlot,
} from './home/HomePrayerHero'
import { HomeQuickCards } from './home/HomeQuickCards'
import { HomeDailyInspiration } from './home/HomeDailyInspiration'

const emptySubscribe = () => () => {}
const useIsClient = () => useSyncExternalStore(emptySubscribe, () => true, () => false)

function getAbsoluteAyahNumber(surahId: number, verseNumber: number): number {
  let total = 0
  for (let i = 0; i < surahId - 1 && i < SURAH_LIST.length; i++) total += SURAH_LIST[i].versesCount
  return total + verseNumber
}

interface HomeTabProps {
  onOpenOnboarding?: () => void
}

export function HomeTab({ onOpenOnboarding }: HomeTabProps) {
  const isClient = useIsClient()
  // Narrow selectors (TUGAS-15): HomeTab re-renders only for the values it shows.
  const lastReadSurah = useQuranPulseStore((s) => s.lastReadSurah)
  const lastReadAyah = useQuranPulseStore((s) => s.lastReadAyah)
  const lastReadSurahName = useQuranPulseStore((s) => s.lastReadSurahName)
  const selectedZone = useQuranPulseStore((s) => s.selectedZone)
  const setSelectedZone = useQuranPulseStore((s) => s.setSelectedZone)
  const arabicFontSize = useQuranPulseStore((s) => s.arabicFontSize)
  const elderlyMode = useQuranPulseStore((s) => s.elderlyMode)
  const onboardingCompleted = useQuranPulseStore((s) => s.onboardingCompleted)
  const setOnboardingCompleted = useQuranPulseStore((s) => s.setOnboardingCompleted)
  const setActiveTab = useQuranPulseStore((s) => s.setActiveTab)
  const navigateToIbadah = useQuranPulseStore((s) => s.navigateToIbadah)
  const setLastRead = useQuranPulseStore((s) => s.setLastRead)
  const toggleVerseBookmark = useQuranPulseStore((s) => s.toggleVerseBookmark)
  const isVerseBookmarked = useQuranPulseStore((s) => s.isVerseBookmarked)
  const openUstazWithPrompt = useQuranPulseStore((s) => s.openUstazWithPrompt)
  const khatamPlan = useQuranReaderStore((s) => s.khatamPlan)
  const dailyAyahLogs = useQuranReaderStore((s) => s.dailyAyahLogs)
  const sharedPrayer = useSharedPrayerTimes(selectedZone)
  const { data: livePrayers, loading: prayerLoading, error: prayerError, retry: fetchPrayers } = sharedPrayer

  const [mounted, setMounted] = useState(false)
  const [confirmedSplitZones, setConfirmedSplitZones] = useState<string[]>([])
  const [showZoneSplitPicker, setShowZoneSplitPicker] = useState(false)
  const [countdown, setCountdown] = useState<PrayerCountdown | null>(null)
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

  const khatamSummary = useMemo(
    () => (mounted && khatamPlan ? computeKhatamAutoAdjust(khatamPlan, dailyAyahLogs, getMytDateKey()) : null),
    [mounted, khatamPlan, dailyAyahLogs]
  )
  const zoneSplit2027Notice = useMemo(
    () => (mounted ? getZoneSplit2027Notice(selectedZone, confirmedSplitZones) : null),
    [mounted, selectedZone, confirmedSplitZones]
  )
  const mytParts = useMemo(() => (isClient ? getMalaysiaDateParts() : null), [isClient])
  const greeting = useMemo(() => (isClient ? getIslamicGreeting() : 'Assalamualaikum'), [isClient])
  const dailyVerse = useMemo(() => (isClient && mytParts ? getDailyVerse(mytParts.day) : null), [isClient, mytParts])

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
    () => (mounted ? jakimService.getZones().find((z) => z.code.toUpperCase() === effectiveSelectedZone.toUpperCase()) : undefined),
    [mounted, effectiveSelectedZone]
  )

  const scheduleSlots = useMemo<PrayerScheduleSlot[]>(() => {
    if (!livePrayers) return []
    const dhuha = resolveDhuhaTime(livePrayers)
    return [
      { key: 'subuh', label: 'Subuh', time: livePrayers.fajr, isCountdownTarget: true },
      { key: 'syuruk', label: 'Syuruk', time: livePrayers.syuruk, isCountdownTarget: true },
      { key: 'dhuha', label: 'Dhuha', time: dhuha.time || '--:--', isEstimate: dhuha.isEstimate, isCountdownTarget: false },
      { key: 'zohor', label: 'Zohor', time: livePrayers.dhuhr, isCountdownTarget: true },
      { key: 'asar', label: 'Asar', time: livePrayers.asr, isCountdownTarget: true },
      { key: 'maghrib', label: 'Maghrib', time: livePrayers.maghrib, isCountdownTarget: true },
      { key: 'isyak', label: 'Isyak', time: livePrayers.isha, isCountdownTarget: true },
    ]
  }, [livePrayers])

  const nextPrayerInfo = useMemo(() => {
    if (!isClient || scheduleSlots.length === 0) return null
    const nowMyt = getMalaysiaDateParts()
    const currentTotal = nowMyt.hours * 60 + nowMyt.minutes
    const targets = scheduleSlots.filter((s) => s.isCountdownTarget)
    return targets.find((s) => {
      const m = parseTimeToMinutes(s.time)
      return m !== null && currentTotal < m
    }) ?? targets[0] ?? null
  }, [isClient, scheduleSlots])

  useEffect(() => {
    if (!isClient || scheduleSlots.length === 0) return
    const targets = scheduleSlots.filter((s) => s.isCountdownTarget)
    const tick = () => {
      const nowMyt = getMalaysiaDateParts()
      const currentTotal = nowMyt.hours * 60 + nowMyt.minutes
      const foundIdx = targets.findIndex((t) => {
        const m = parseTimeToMinutes(t.time)
        return m !== null && currentTotal < m
      })
      const nextIdx = foundIdx >= 0 ? foundIdx : 0
      const nextMins = parseTimeToMinutes(targets[nextIdx]?.time)
      const prevMins = parseTimeToMinutes(targets[(nextIdx - 1 + targets.length) % targets.length]?.time)
      if (nextMins === null) return
      let diff = nextMins - currentTotal
      if (diff <= 0) diff += 24 * 60
      const secs = (60 - nowMyt.seconds) % 60
      const adjMinutes = secs > 0 ? Math.max(0, diff - 1) : diff
      let windowDuration = prevMins !== null ? nextMins - prevMins : 240
      if (windowDuration <= 0) windowDuration += 24 * 60
      const progress = Math.min(1, Math.max(0.06, 1 - (adjMinutes * 60 + secs) / Math.max(60, windowDuration * 60)))
      setCountdown({ hours: Math.floor(adjMinutes / 60), minutes: adjMinutes % 60, seconds: secs, progress })
    }
    const initTimer = window.setTimeout(tick, 0)
    const interval = window.setInterval(tick, 1000)
    return () => { window.clearTimeout(initTimer); window.clearInterval(interval) }
  }, [isClient, scheduleSlots])

  useEffect(() => () => { if (audioRef.current) { audioRef.current.pause(); audioRef.current = null } }, [])

  const handleConfirm2027Zone = (zoneCode: string) => {
    setSelectedZone(zoneCode)
    setConfirmedSplitZones(markZoneSplit2027Confirmed(zoneCode))
    setShowZoneSplitPicker(false)
    toast({ title: 'Zon JAKIM 2027 disahkan', description: `Zon pilihan anda ditetapkan kepada ${zoneCode}.` })
  }

  const handleDismiss2027Banner = () => {
    setConfirmedSplitZones(markZoneSplit2027Confirmed(selectedZone))
    setShowZoneSplitPicker(false)
  }

  const handlePlayDailyVerse = async () => {
    if (!dailyVerse) return
    setAudioError(null)
    if (isPlayingAudio && audioRef.current) {
      audioRef.current.pause(); audioRef.current = null; setIsPlayingAudio(false); return
    }
    setIsPlayingAudio(true)
    const abs = getAbsoluteAyahNumber(dailyVerse.surahId, dailyVerse.verseNumber)
    try {
      const audio = new Audio(`https://cdn.islamic.network/quran/audio/128/ar.alafasy/${abs}.mp3`)
      audioRef.current = audio
      audio.onended = () => { setIsPlayingAudio(false); audioRef.current = null }
      audio.onerror = () => { setIsPlayingAudio(false); setAudioError('Audio ayat tidak tersedia buat masa ini.') }
      await audio.play()
    } catch {
      setIsPlayingAudio(false)
      setAudioError('Audio tidak dapat dimainkan di pelayar ini.')
    }
  }

  const handleBookmarkDailyVerse = () => {
    if (!dailyVerse) return
    const was = isVerseBookmarked(dailyVerse.surahId, dailyVerse.verseNumber)
    toggleVerseBookmark(dailyVerse.surahId, dailyVerse.verseNumber)
    toast({ title: was ? 'Penanda dibuang' : 'Ayat disimpan', description: dailyVerse.reference })
  }

  const handleSeasonalAction = (action: SeasonalContextAction) => {
    if (action.target.type === 'quran') {
      if (typeof action.target.surahId === 'number') setLastRead(action.target.surahId, action.target.ayah ?? 1)
      setActiveTab('quran')
      return
    }
    navigateToIbadah(action.target.view)
  }

  const handleResumeQuran = () => {
    if (!lastReadSurah) setLastRead(1, 1)
    setActiveTab('quran')
  }

  const prayerHero = (
    <HomePrayerHero
      effectiveSelectedZone={effectiveSelectedZone}
      zoneNameMs={currentZoneInfo?.nameMs}
      effectiveElderlyMode={effectiveElderlyMode}
      prayerLoading={prayerLoading}
      prayerError={prayerError}
      livePrayers={livePrayers}
      nextPrayerInfo={nextPrayerInfo}
      scheduleSlots={scheduleSlots}
      countdown={countdown}
      onOpenSettings={() => setActiveTab('tetapan')}
      onRetryPrayers={() => void fetchPrayers()}
      onOpenFullSchedule={() => navigateToIbadah('prayer')}
    />
  )

  if (effectiveElderlyMode) {
    return (
      <div className="qp-scroll flex-1 overflow-y-auto px-4 pt-3 pb-12 space-y-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>{greeting}</h1>
          {isClient && <p className="mt-0.5 text-sm font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>{hijriLabel}</p>}
        </div>
        {prayerHero}
        <button
          type="button"
          onClick={handleResumeQuran}
          className="flex min-h-[76px] w-full items-center justify-between gap-3 rounded-2xl glass-v7 p-4 text-left qp-press cursor-pointer"
          style={{ borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 40%, transparent))' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
              style={{ background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 14%, transparent))', color: 'var(--qp-accent, #d4af37)' }}
            >
              <BookOpen className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                Sambung Bacaan Al-Quran
              </div>
              <div className="truncate text-lg font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                {effectiveLastReadSurah ? `${effectiveLastReadSurahName} · Ayat ${effectiveLastReadAyah}` : 'Al-Fatihah · Ayat 1'}
              </div>
            </div>
          </div>
          <ChevronRight className="h-6 w-6 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
        </button>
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

  return (
    <div className="qp-scroll flex-1 overflow-y-auto px-4 pt-2 pb-12 space-y-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <h1 className="truncate text-base font-bold tracking-tight" style={{ color: 'var(--qp-text, #f4f4f5)' }}>{greeting}</h1>
        {isClient && mytParts && (
          <p className="shrink-0 truncate text-[11px] font-medium">
            <span className="font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>{hijriLabel}</span>
          </p>
        )}
      </div>

      {prayerHero}

      {zoneSplit2027Notice?.affected && (
        <section
          aria-label="Pengesahan Zon JAKIM 2027"
          className="rounded-2xl border p-3 space-y-2"
          style={{ background: 'var(--qp-warn-bg, rgba(245,158,11,0.12))', borderColor: 'var(--qp-warn-border, rgba(245,158,11,0.38))' }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold-bright, #d4af37)' }} />
              <div className="min-w-0">
                <p className="text-xs font-semibold" style={{ color: 'var(--qp-warn-text, #fde68a)' }}>{zoneSplit2027Notice.messageMs}</p>
                <p className="mt-0.5 text-[11px] leading-snug" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                  Zon {zoneSplit2027Notice.currentZone} ({zoneSplit2027Notice.state}) terlibat dengan pecahan daerah 2027.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismiss2027Banner}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg qp-press cursor-pointer"
              style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
              aria-label="Tutup peringatan zon 2027"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowZoneSplitPicker((v) => !v)}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold qp-press cursor-pointer"
            style={{ background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 16%, transparent))', borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 40%, transparent))', color: 'var(--qp-text, #f4f4f5)' }}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {showZoneSplitPicker ? 'Tutup Daerah' : 'Sahkan Daerah 2027'}
          </button>
          {showZoneSplitPicker && (
            <div className="grid grid-cols-1 gap-1.5 pt-1 sm:grid-cols-2">
              {zoneSplit2027Notice.candidateZones.map((z) => (
                <button
                  key={z.code}
                  type="button"
                  onClick={() => handleConfirm2027Zone(z.code)}
                  className="min-h-[44px] flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs qp-press cursor-pointer"
                  style={{ background: 'var(--qp-card-bg, #0a0a0a)', borderColor: 'var(--qp-border, rgba(255,255,255,0.12))', color: 'var(--qp-text, #f4f4f5)' }}
                >
                  <span className="truncate">{z.nameMs}</span>
                  <span className="shrink-0 font-mono text-[11px] font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>{z.code}</span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {mounted && !effectiveOnboardingCompleted && onOpenOnboarding && (
        <div
          className="flex items-center justify-between gap-2 rounded-2xl border px-3 py-1"
          style={{ borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 35%, transparent))', background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 12%, transparent))' }}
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

      <HomeQuickCards
        effectiveLastReadSurah={effectiveLastReadSurah}
        effectiveLastReadSurahName={effectiveLastReadSurahName}
        effectiveLastReadAyah={effectiveLastReadAyah}
        khatamPercentComplete={khatamSummary && khatamPlan ? khatamSummary.percentComplete : null}
        onResumeQuran={handleResumeQuran}
        onOpenQibla={() => navigateToIbadah('qibla')}
        onOpenTasbih={() => navigateToIbadah('tasbih')}
        onOpenUstaz={() => openUstazWithPrompt(null)}
      />

      <HomeDailyInspiration
        isClient={isClient}
        dailyVerse={dailyVerse}
        arabicFontSize={arabicFontSize}
        isPlayingAudio={isPlayingAudio}
        audioError={audioError}
        isDailyBookmarked={dailyVerse ? isVerseBookmarked(dailyVerse.surahId, dailyVerse.verseNumber) : false}
        seasonalContext={seasonalContext}
        onPlayDailyVerse={() => void handlePlayDailyVerse()}
        onBookmarkDailyVerse={handleBookmarkDailyVerse}
        onOpenDailyPoster={() => setShowDailyPoster(true)}
        onAskUstaz={(prompt) => openUstazWithPrompt(prompt)}
        onSeasonalAction={handleSeasonalAction}
      />

      <footer
        className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 px-1 text-center text-[11px]"
        style={{ color: 'var(--qp-text-muted, #71717a)' }}
      >
        <span>Inisiatif bebas · Bukan app rasmi JAKIM · ASWJ Syafi&apos;i</span>
        <span aria-hidden="true">·</span>
        <a
          href="https://www.e-solat.gov.my"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] items-center px-1.5 font-medium hover:underline"
          style={{ color: 'var(--qp-accent, #d4af37)' }}
        >
          e-Solat JAKIM
        </a>
        <span aria-hidden="true">·</span>
        <Link
          href="/privacy"
          className="inline-flex min-h-[40px] items-center px-1.5 font-medium hover:underline"
          style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
        >
          Polisi Privasi
        </Link>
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

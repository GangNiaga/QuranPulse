'use client'

import { useState, useEffect, useRef, useMemo, useSyncExternalStore } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BookOpen, Bot, GraduationCap, CircleDot, Compass, Clock,
  Share2, Bookmark, ChevronRight, Flame, Star, Volume2,
  Pause, Brain, Zap, Target, Shield, ExternalLink, Award,
  Calendar, Sparkles, Check, AlertTriangle, HeartHandshake, ScrollText, ShieldCheck,
} from 'lucide-react'
import { useQuranPulseStore, type ActiveTab } from '@/stores/quranpulse-store'
import {
  getDailyVerse, getIslamicGreeting, getDailyHikmah,
  PRAYER_TIMES_KL, SURAH_LIST,
} from '@/lib/quran-data'
import type { PrayerTimes } from '@/lib/jakim-service'
import { jakimService } from '@/lib/jakim-service'
import {
  getMalaysiaSeasonalContext,
  type SeasonalContextAction,
} from '@/lib/malaysia-seasonal'
import { toast } from '@/hooks/use-toast'
import { VersePosterModal } from '@/components/quranpulse/VersePosterModal'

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

function formatDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const HOME_HADITHS = [
  { text: 'Sesungguhnya amalan itu bergantung kepada niatnya.', source: 'Riwayat Bukhari & Muslim' },
  { text: 'Sebaik-baik manusia adalah yang paling bermanfaat bagi manusia lain.', source: 'Riwayat Ahmad' },
  { text: 'Senyummu kepada saudaramu adalah sedekah.', source: 'Riwayat At-Tirmidzi' },
  { text: 'Harta tidak akan berkurang kerana sedekah.', source: 'Riwayat Muslim' },
  { text: 'Orang mukmin yang paling sempurna imannya ialah yang paling baik akhlaknya.', source: 'Riwayat Abu Daud' },
  { text: 'Sesungguhnya Allah itu indah dan mencintai keindahan.', source: 'Riwayat Muslim' },
  { text: 'Janganlah kamu marah. Janganlah kamu marah.', source: 'Riwayat Bukhari' },
  { text: 'Barangsiapa yang menempuh jalan untuk mencari ilmu, maka Allah akan memudahkan baginya jalan ke syurga.', source: 'Riwayat Muslim' },
  { text: 'Dua nikmat yang kebanyakan manusia tertipu padanya: nikmat sihat dan nikmat waktu lapang.', source: 'Riwayat Bukhari' },
  { text: 'Sesungguhnya Allah tidak melihat kepada rupa dan harta kamu, tetapi Dia melihat kepada hati dan amalan kamu.', source: 'Riwayat Muslim' },
  { text: 'Barangsiapa yang beriman kepada Allah dan hari akhirat, maka hendaklah ia berkata yang baik atau diam.', source: 'Riwayat Bukhari & Muslim' },
  { text: 'Cintailah untuk manusia apa yang kamu cintai untuk dirimu sendiri.', source: 'Riwayat Ibnu Majah' },
  { text: 'Sesungguhnya syurga itu dikelilingi oleh perkara-perkara yang dibenci, dan neraka itu dikelilingi oleh syahwat.', source: 'Riwayat Bukhari & Muslim' },
  { text: 'Tunduklah kamu kepada Allah yang telah memberi nikmat kepadamu, nescaya Dia akan menambah nikmat-Nya kepadamu.', source: 'Riwayat Abu Nu\'aim' },
  { text: 'Perbanyakkan mengingati penghancur kelezatan iaitu kematian.', source: 'Riwayat An-Nasai' },
]

const DAILY_CHALLENGES = [
  { id: 'ch-quran-10', title: 'Baca 10 ayat Al-Quran', xp: 30 },
  { id: 'ch-salam-5', title: 'Sebarkan salam kepada 5 orang', xp: 20 },
  { id: 'ch-dhuha-2', title: 'Solat Dhuha 2 rakaat', xp: 25 },
  { id: 'ch-tasbih-33', title: 'Bertasbih 33 kali selepas solat', xp: 15 },
  { id: 'ch-kahf', title: 'Baca Surah Al-Kahf', xp: 50 },
  { id: 'ch-sedekah', title: 'Bersedekah hari ini', xp: 35 },
  { id: 'ch-hafaz-1', title: 'Hafaz satu ayat baru', xp: 40 },
  { id: 'ch-tahajjud', title: 'Solat tahajjud 2 rakaat', xp: 45 },
  { id: 'ch-asma', title: 'Baca Asmaul Husna', xp: 20 },
  { id: 'ch-bantu', title: 'Bantu seseorang hari ini', xp: 30 },
]

const ISLAMIC_MILESTONES = [
  { id: 'solat-30', label: 'Solat 30 hari', xp: 200 },
  { id: 'quran-juz', label: '1 Juz selesai', xp: 150 },
  { id: 'tasbih-1k', label: 'Tasbih 1,000x', xp: 100 },
  { id: 'hafaz-surah', label: 'Hafaz 1 surah', xp: 250 },
  { id: 'iqra-6', label: 'Iqra 6 selesai', xp: 500 },
  { id: 'dua-morning', label: 'Azkar 7 hari', xp: 75 },
]

function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const [displayValue, setDisplayValue] = useState(value)
  const prevValue = useRef(value)

  useEffect(() => {
    if (prevValue.current === value) return
    const start = prevValue.current
    const end = value
    const duration = 450
    const startTime = Date.now()
    let rafId = 0

    const animate = () => {
      const elapsed = Date.now() - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplayValue(Math.round(start + (end - start) * eased))
      if (progress < 1) {
        rafId = requestAnimationFrame(animate)
      } else {
        prevValue.current = value
      }
    }
    rafId = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(rafId)
  }, [value])

  return <span className={className}>{displayValue.toLocaleString()}</span>
}

function CircularProgressRing({ progress, size, strokeWidth, color }: { progress: number; size: number; strokeWidth: number; color: string }) {
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const offset = circumference - (Math.max(0, Math.min(100, progress)) / 100) * circumference

  return (
    <svg width={size} height={size} className="-rotate-90 transform">
      <circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(255,255,255,0.08)" strokeWidth={strokeWidth} fill="none" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={color}
        strokeWidth={strokeWidth}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
      />
    </svg>
  )
}

function ShimmerBlock({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-white/5 ${className || ''}`} />
}

export function HomeTab() {
  const isClient = useIsClient()
  const {
    streak, xp, level, lastReadSurah, lastReadAyah, lastReadSurahName,
    setActiveTab, setLastRead, selectedZone, prayerLogs, ibadahRecords,
    toggleVerseBookmark, isVerseBookmarked, dailyClaimedIds, claimDailyReward,
  } = useQuranPulseStore()

  const [livePrayers, setLivePrayers] = useState<PrayerTimes | null>(null)
  const [prayerIsFallback, setPrayerIsFallback] = useState(false)
  const [prayerSource, setPrayerSource] = useState('Memuatkan...')
  const [countdown, setCountdown] = useState({ hours: 0, minutes: 0, seconds: 0 })
  const [showLevelUp, setShowLevelUp] = useState(false)
  const [showWordBreakdown, setShowWordBreakdown] = useState(false)
  const [isPlayingAudio, setIsPlayingAudio] = useState(false)
  const [audioError, setAudioError] = useState<string | null>(null)
  const [showDailyPoster, setShowDailyPoster] = useState(false)

  const prevLevel = useRef(level)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const greeting = useMemo(() => (isClient ? getIslamicGreeting() : 'Assalamualaikum'), [isClient])
  const dailyVerse = useMemo(() => (isClient ? getDailyVerse(new Date().getDate()) : null), [isClient])
  const hikmah = useMemo(() => (isClient ? getDailyHikmah() : ''), [isClient])
  const dayOfYear = useMemo(() => {
    if (!isClient) return 0
    return Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24))
  }, [isClient])
  const todayKey = useMemo(() => (isClient ? formatDateKey(new Date()) : ''), [isClient])
  const hadith = HOME_HADITHS[dayOfYear % HOME_HADITHS.length]
  const challenge = DAILY_CHALLENGES[dayOfYear % DAILY_CHALLENGES.length]
  const { hijriDate, seasonalContext } = useMemo(() => {
    if (!isClient) return { hijriDate: '', seasonalContext: null }
    const now = new Date()
    const hijri = jakimService.gregorianToHijri(now)
    return {
      hijriDate: `${hijri.day} ${hijri.monthNameMs} ${hijri.year}H`,
      seasonalContext: getMalaysiaSeasonalContext(now, hijri),
    }
  }, [isClient])
  const gregorianDate = useMemo(
    () => (isClient ? new Date().toLocaleDateString('ms-MY', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : ''),
    [isClient]
  )

  // Real 7-day prayer activity from persisted prayerLogs / ibadahRecords
  const activityData = useMemo(() => {
    if (!isClient) return []
    const dayLabels = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab']
    const result: Array<{ dateKey: string; day: string; count: number }> = []
    const now = new Date()
    for (let offset = 6; offset >= 0; offset--) {
      const dt = new Date(now)
      dt.setDate(now.getDate() - offset)
      const key = formatDateKey(dt)
      const logDay = prayerLogs[key] || {}
      const ibadahDay = ibadahRecords[key]?.solat
      const keys = ['subuh', 'zohor', 'asar', 'maghrib', 'isyak'] as const
      let count = 0
      for (const k of keys) {
        if (logDay[k] || ibadahDay?.[k]) count++
      }
      result.push({ dateKey: key, day: dayLabels[dt.getDay()], count })
    }
    return result
  }, [isClient, prayerLogs, ibadahRecords])

  const totalWeeklyLogged = useMemo(() => activityData.reduce((s, d) => s + d.count, 0), [activityData])

  // Fetch live JAKIM prayer times
  useEffect(() => {
    let cancelled = false
    const fetchPrayers = async () => {
      try {
        const res = await fetch(`/api/jakim/solat?zone=${encodeURIComponent(selectedZone)}`)
        if (!res.ok) throw new Error('HTTP ' + res.status)
        const json = await res.json()
        if (!cancelled && json?.success && json.data) {
          setLivePrayers(json.data)
          const fb = Boolean(json.isFallback || json.data.isFallback)
          setPrayerIsFallback(fb)
          setPrayerSource(fb ? `Data Anggaran Offline (${selectedZone})` : (json.source || `JAKIM e-Solat (${selectedZone})`))
        }
      } catch {
        if (!cancelled) {
          setLivePrayers(null)
          setPrayerIsFallback(true)
          setPrayerSource(`Offline · Rujukan KL (${selectedZone})`)
        }
      }
    }
    fetchPrayers()
    return () => { cancelled = true }
  }, [selectedZone])

  // Level-up toast overlay
  useEffect(() => {
    if (isClient && level > prevLevel.current) {
      const showTimer = window.setTimeout(() => setShowLevelUp(true), 0)
      const hideTimer = window.setTimeout(() => setShowLevelUp(false), 2600)
      prevLevel.current = level
      return () => {
        window.clearTimeout(showTimer)
        window.clearTimeout(hideTimer)
      }
    }
    prevLevel.current = level
  }, [level, isClient])

  // Cleanup audio element on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
    }
  }, [])

  // Countdown to next prayer
  useEffect(() => {
    if (!isClient) return
    const prayerList = livePrayers
      ? [
          { name: 'Subuh', time: livePrayers.fajr },
          { name: 'Syuruk', time: livePrayers.syuruk },
          { name: 'Zohor', time: livePrayers.dhuhr },
          { name: 'Asar', time: livePrayers.asr },
          { name: 'Maghrib', time: livePrayers.maghrib },
          { name: 'Isyak', time: livePrayers.isha },
        ]
      : PRAYER_TIMES_KL.map((p) => ({ name: p.nameMs, time: p.time }))

    const updateCountdown = () => {
      const now = new Date()
      const currentTotal = now.getHours() * 60 + now.getMinutes()
      let nextIdx = 0
      for (let i = 0; i < prayerList.length; i++) {
        const parts = prayerList[i].time.split(':')
        const h = parseInt(parts[0] || '0', 10)
        const m = parseInt(parts[1] || '0', 10)
        if (currentTotal < h * 60 + m) {
          nextIdx = i
          break
        }
        if (i === prayerList.length - 1) nextIdx = 0
      }
      const nextParts = prayerList[nextIdx].time.split(':')
      let diffMinutes = parseInt(nextParts[0] || '0', 10) * 60 + parseInt(nextParts[1] || '0', 10) - currentTotal
      if (diffMinutes < 0) diffMinutes += 24 * 60
      const seconds = 60 - now.getSeconds()
      setCountdown({ hours: Math.floor(diffMinutes / 60), minutes: diffMinutes % 60, seconds: seconds >= 60 ? 0 : seconds })
    }

    updateCountdown()
    const interval = window.setInterval(updateCountdown, 1000)
    return () => window.clearInterval(interval)
  }, [isClient, livePrayers])

  const prayerProgress = countdown.hours * 60 + countdown.minutes > 0
    ? Math.max(0, 100 - ((countdown.hours * 60 + countdown.minutes) / 180) * 100)
    : 0

  const nextPrayerName = useMemo(() => {
    if (!isClient) return 'Subuh'
    const prayerList = livePrayers
      ? [
          { name: 'Subuh', time: livePrayers.fajr },
          { name: 'Syuruk', time: livePrayers.syuruk },
          { name: 'Zohor', time: livePrayers.dhuhr },
          { name: 'Asar', time: livePrayers.asr },
          { name: 'Maghrib', time: livePrayers.maghrib },
          { name: 'Isyak', time: livePrayers.isha },
        ]
      : PRAYER_TIMES_KL.map((p) => ({ name: p.nameMs, time: p.time }))
    const now = new Date()
    const currentTotal = now.getHours() * 60 + now.getMinutes()
    for (const p of prayerList) {
      const parts = p.time.split(':')
      if (currentTotal < parseInt(parts[0] || '0', 10) * 60 + parseInt(parts[1] || '0', 10)) return p.name
    }
    return 'Subuh'
  }, [isClient, livePrayers])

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
      audio.onerror = async () => {
        // Fallback to /api/tts only if CDN audio fails
        try {
          const res = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: dailyVerse.arabic, lang: 'ar' }),
          })
          if (!res.ok) throw new Error('TTS unavailable')
          const blob = await res.blob()
          const blobUrl = URL.createObjectURL(blob)
          const ttsAudio = new Audio(blobUrl)
          audioRef.current = ttsAudio
          ttsAudio.onended = () => {
            URL.revokeObjectURL(blobUrl)
            setIsPlayingAudio(false)
            audioRef.current = null
          }
          ttsAudio.onerror = () => {
            URL.revokeObjectURL(blobUrl)
            setIsPlayingAudio(false)
            setAudioError('Audio ayat tidak tersedia buat masa ini.')
          }
          await ttsAudio.play()
        } catch {
          setIsPlayingAudio(false)
          setAudioError('Audio tidak dapat dimainkan (offline / TTS belum dikonfigurasi).')
        }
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

  const handleShareDailyVerse = () => {
    if (!dailyVerse) return
    setShowDailyPoster(true)
  }

  const handleClaim = (rewardId: string, rewardXp: number, label: string) => {
    const claimed = claimDailyReward(rewardId, rewardXp)
    if (claimed) {
      if (navigator.vibrate) navigator.vibrate(10)
      toast({ title: `+${rewardXp} XP dituntut`, description: label })
    } else {
      toast({ title: 'Sudah dituntut', description: 'Ganjaran ini telah direkodkan.' })
    }
  }

  const isDailyBookmarked = dailyVerse ? isVerseBookmarked(dailyVerse.surahId, dailyVerse.verseNumber) : false
  const dailyChallengeClaimId = `${todayKey}:${challenge.id}`
  const isDailyChallengeClaimed = dailyClaimedIds.includes(dailyChallengeClaimId)
  const hafazDailyClaimId = dailyVerse ? `${todayKey}:hafaz-${dailyVerse.surahId}-${dailyVerse.verseNumber}` : ''
  const isHafazDailyClaimed = hafazDailyClaimId ? dailyClaimedIds.includes(hafazDailyClaimId) : false

  const handleSeasonalAction = (action: SeasonalContextAction) => {
    if (action.target.type === 'quran') {
      if (typeof action.target.surahId === 'number') {
        setLastRead(action.target.surahId, action.target.ayah ?? 1)
      }
      setActiveTab('quran')
      return
    }
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `/?tab=ibadah&view=${action.target.view}`)
    }
    setActiveTab('ibadah')
  }

  const quickActions = [
    { icon: <BookOpen className="h-5 w-5" />, label: 'Baca Quran', tab: 'quran' as ActiveTab },
    { icon: <Bot className="h-5 w-5" />, label: 'Ustaz AI', tab: 'ustaz-ai' as ActiveTab },
    { icon: <Clock className="h-5 w-5" />, label: 'Waktu Solat', tab: 'ibadah' as ActiveTab },
    { icon: <GraduationCap className="h-5 w-5" />, label: 'Iqra Digital', tab: 'iqra' as ActiveTab },
    { icon: <CircleDot className="h-5 w-5" />, label: 'Tasbih', tab: 'ibadah' as ActiveTab },
    { icon: <Compass className="h-5 w-5" />, label: 'Kiblat', tab: 'ibadah' as ActiveTab },
  ]

  return (
    <div className="qp-scroll flex-1 overflow-y-auto px-4 pt-3 pb-6">
      {/* Level Up Overlay */}
      <AnimatePresence>
        {showLevelUp && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="rounded-3xl border border-[#d4af37]/40 bg-[#0a0a0a] px-8 py-6 text-center"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
            >
              <Award className="mx-auto mb-3 h-10 w-10 text-[#d4af37]" />
              <div className="text-2xl font-bold text-[#d4af37]">Level Up</div>
              <div className="mt-1 text-lg font-semibold text-zinc-100">Level {level}</div>
              <div className="mt-1 text-xs text-zinc-400">Istiqamah terus!</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══ Bismillah Header Card ═══ */}
      <motion.div
        className="relative mb-3 overflow-hidden rounded-2xl border border-[#d4af37]/25 p-4"
        style={{ background: 'var(--qp-card-bg, #0a0a0a)' }}
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="pointer-events-none absolute inset-0 opacity-15 mix-blend-screen">
          <img src="/icons/splash-bg.png" alt="" className="h-full w-full object-cover" />
        </div>
        <div className="font-arabic relative z-10 text-center text-2xl text-[#d4af37]" style={{ direction: 'rtl' }}>
          بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ
        </div>
        <div className="relative z-10 mt-1 text-center text-[10px] text-zinc-400">
          Dengan nama Allah Yang Maha Pemurah Lagi Maha Penyayang
        </div>
      </motion.div>

      {/* Date Pills */}
      {isClient && (
        <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
          <div className="flex items-center gap-1.5 rounded-full border border-[#d4af37]/25 bg-[#0a0a0a] px-3 py-1">
            <Calendar className="h-3 w-3 text-[#d4af37]" />
            <span className="text-[10px] font-semibold text-[#d4af37]">{hijriDate}</span>
          </div>
          <div className="rounded-full border border-white/10 bg-[#0a0a0a] px-3 py-1 text-[10px] text-zinc-400">
            {gregorianDate}
          </div>
        </div>
      )}

      {/* Greeting Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>{greeting}</h2>
          <p className="mt-0.5 text-xs text-zinc-400">Perjalanan Al-Quran &amp; ibadah harian</p>
        </div>
        <div className="flex items-center gap-1 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-2.5 py-1">
          <Star className="h-3 w-3 text-[#d4af37]" />
          <span className="text-xs font-semibold text-[#d4af37]">Lv.{level}</span>
        </div>
      </div>

      {/* Automatic Malaysian Seasonal & Friday Context Card */}
      {isClient && seasonalContext && (
        <section
          aria-label={seasonalContext.badge}
          className="mt-3 overflow-hidden rounded-2xl border border-[#d4af37]/30 bg-[#0a0a0a] p-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#d4af37]">
              <Sparkles className="h-3 w-3 shrink-0" />
              <span className="truncate">{seasonalContext.badge}</span>
            </span>
            {seasonalContext.isFriday && seasonalContext.kind !== 'friday' && (
              <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[9px] font-semibold text-emerald-400">
                Jumaat
              </span>
            )}
          </div>
          <h3 className="mt-2 text-sm font-bold leading-snug text-zinc-100">
            {seasonalContext.title}
          </h3>
          <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">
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
                className="inline-flex max-w-full items-center gap-1.5 rounded-xl border border-white/10 bg-zinc-900/90 px-3 py-1.5 text-left text-[11px] font-medium text-zinc-100 transition-colors hover:border-[#d4af37]/50 hover:text-[#d4af37] cursor-pointer"
              >
                <span className="truncate">{action.label}</span>
                <ChevronRight className="h-3 w-3 shrink-0 text-[#d4af37]" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Streak & XP Cards */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="relative overflow-hidden rounded-2xl border border-white/10 p-4" style={{ background: 'var(--qp-card-bg, #0a0a0a)' }}>
          <div className="pointer-events-none absolute inset-0 opacity-20 mix-blend-luminosity">
            <img src="/bento/streak_bento.jpg" alt="" className="h-full w-full object-cover" />
          </div>
          <Flame className="absolute -right-2 -top-2 h-16 w-16 text-[#d4af37]/15" />
          <div className="relative z-10 text-3xl font-bold text-zinc-100">
            <AnimatedNumber value={streak} />
          </div>
          <div className="relative z-10 mt-1 text-xs text-zinc-400">Hari Berturut-turut</div>
          <div className="relative z-10 mt-2 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-[#d4af37]" style={{ width: `${Math.min((streak / 30) * 100, 100)}%` }} />
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-white/10 p-4" style={{ background: 'var(--qp-card-bg, #0a0a0a)' }}>
          <div className="pointer-events-none absolute inset-0 opacity-20 mix-blend-luminosity">
            <img src="/bento/xp_bento.jpg" alt="" className="h-full w-full object-cover" />
          </div>
          <Star className="absolute -right-2 -top-2 h-16 w-16 text-[#d4af37]/15" />
          <div className="relative z-10 text-3xl font-bold text-zinc-100">
            <AnimatedNumber value={xp} />
          </div>
          <div className="relative z-10 mt-1 text-xs text-zinc-400">XP · Level {level}</div>
          <div className="relative z-10 mt-2 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-[#d4af37]" style={{ width: `${Math.min(((xp % 500) / 500) * 100, 100)}%` }} />
          </div>
        </div>
      </div>

      {/* Real Weekly Prayer Activity Heatmap */}
      <div className="mt-4 rounded-2xl border border-white/10 p-4" style={{ background: 'var(--qp-card-bg, #0a0a0a)' }}>
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-zinc-100">Aktiviti Solat 7 Hari</span>
          <span className="text-[10px] text-zinc-500">{totalWeeklyLogged}/35 waktu direkod</span>
        </div>
        {totalWeeklyLogged === 0 ? (
          <div className="rounded-xl border border-white/5 bg-black/50 p-3 text-center">
            <p className="text-xs text-zinc-400">Belum ada rekod solat minggu ini.</p>
            <button
              onClick={() => setActiveTab('ibadah')}
              className="mt-2 text-[11px] font-medium text-[#d4af37] hover:underline"
            >
              Mula log solat di tab Ibadah →
            </button>
          </div>
        ) : (
          <div className="flex items-end justify-between gap-2 pt-1">
            {activityData.map((d) => (
              <div key={d.dateKey} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="flex h-12 w-full items-end justify-center">
                  <div
                    className="w-full max-w-[28px] rounded-md transition-all"
                    style={{
                      height: `${Math.max(12, (d.count / 5) * 100)}%`,
                      background:
                        d.count === 0
                          ? 'rgba(255,255,255,0.06)'
                          : d.count >= 5
                            ? '#d4af37'
                            : `rgba(212,175,55,${0.25 + (d.count / 5) * 0.55})`,
                    }}
                    title={`${d.day}: ${d.count}/5 waktu`}
                  />
                </div>
                <span className="text-[10px] text-zinc-500">{d.day}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Smart Prayer Countdown */}
      {isClient ? (
        <div className="relative mt-4 overflow-hidden rounded-2xl border border-white/10 p-4" style={{ background: 'var(--qp-card-bg, #0a0a0a)' }}>
          <div className="pointer-events-none absolute inset-0 opacity-20 mix-blend-luminosity">
            <img src="/bento/prayer_bento.jpg" alt="" className="h-full w-full object-cover" />
          </div>
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-zinc-400">Solat Seterusnya</span>
                <div className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-semibold ${
                  prayerIsFallback
                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                }`}>
                  {prayerIsFallback ? <AlertTriangle className="h-2.5 w-2.5" /> : <Shield className="h-2.5 w-2.5" />}
                  {prayerSource}
                </div>
              </div>
              <div className="mt-1 text-xl font-bold text-zinc-100">{nextPrayerName}</div>
              <div className="mt-1 font-mono text-2xl font-bold text-[#d4af37]">
                {String(countdown.hours).padStart(2, '0')}:{String(countdown.minutes).padStart(2, '0')}:{String(countdown.seconds).padStart(2, '0')}
              </div>
              <div className="mt-0.5 text-[10px] text-zinc-500">lagi sehingga masuk waktu</div>
            </div>
            <div className="relative flex items-center justify-center">
              <CircularProgressRing progress={prayerProgress} size={76} strokeWidth={4} color="#d4af37" />
              <Clock className="absolute h-5 w-5 text-[#d4af37]" />
            </div>
          </div>
          <button
            className="relative z-10 mt-3 flex items-center gap-1 text-xs font-medium text-[#d4af37] hover:underline"
            onClick={() => setActiveTab('ibadah')}
          >
            Lihat semua waktu solat <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-white/10 bg-[#0a0a0a] p-4">
          <ShimmerBlock className="mb-3 h-3 w-24" />
          <ShimmerBlock className="mb-2 h-6 w-32" />
          <ShimmerBlock className="h-8 w-40" />
        </div>
      )}

      {/* Daily Verse Card */}
      {isClient && dailyVerse ? (
        <div className="relative mt-4 overflow-hidden rounded-2xl border border-white/10 border-l-2 border-l-[#d4af37] p-5" style={{ background: 'var(--qp-card-bg, #0a0a0a)' }}>
          <div className="pointer-events-none absolute inset-0 opacity-15 mix-blend-luminosity">
            <img src="/bento/quran_bento.jpg" alt="" className="h-full w-full object-cover" />
          </div>
          <div className="relative z-10">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#d4af37]">
                <Sparkles className="h-3.5 w-3.5" /> Ayat Hari Ini
              </span>
              <span className="rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-2.5 py-0.5 text-[10px] font-medium text-[#d4af37]">
                {dailyVerse.reference}
              </span>
            </div>
            <p className="font-arabic text-right text-2xl leading-[2.2] text-zinc-100" style={{ direction: 'rtl' }}>
              {dailyVerse.arabic}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-zinc-300">{dailyVerse.translationMs}</p>

            {audioError && (
              <p className="mt-2 flex items-center gap-1 text-[11px] text-amber-400">
                <AlertTriangle className="h-3 w-3 shrink-0" /> {audioError}
              </p>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={handlePlayDailyVerse}
                className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 transition-colors hover:border-[#d4af37]/40 hover:text-[#d4af37]"
              >
                {isPlayingAudio ? <Pause className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                {isPlayingAudio ? 'Henti' : 'Dengar'}
              </button>
              <button
                onClick={() => setShowWordBreakdown((prev) => !prev)}
                className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 transition-colors hover:border-[#d4af37]/40"
              >
                <Brain className="h-3.5 w-3.5" /> {showWordBreakdown ? 'Sembunyi' : 'Pecahan'}
              </button>
              <button
                onClick={handleBookmarkDailyVerse}
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                  isDailyBookmarked
                    ? 'border-[#d4af37]/50 bg-[#d4af37]/15 text-[#d4af37]'
                    : 'border-white/10 bg-zinc-900 text-zinc-200 hover:border-[#d4af37]/40'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" fill={isDailyBookmarked ? '#d4af37' : 'none'} />
                {isDailyBookmarked ? 'Disimpan' : 'Simpan'}
              </button>
              <button
                onClick={handleShareDailyVerse}
                className="flex items-center gap-1.5 rounded-lg border border-[#d4af37]/30 bg-[#d4af37]/10 px-3 py-1.5 text-xs text-[#d4af37] transition-colors hover:bg-[#d4af37]/20 cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" /> Poster
              </button>
            </div>

            <AnimatePresence>
              {showWordBreakdown && (
                <motion.div
                  className="mt-3 border-t border-white/10 pt-3"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <div className="mb-2 text-[10px] font-medium text-zinc-400">
                    Pecahan kalimah Arab (terjemahan harfiah per kata belum dibekalkan secara lokal)
                  </div>
                  <div className="flex flex-wrap justify-end gap-2" style={{ direction: 'rtl' }}>
                    {dailyVerse.arabic.split(/\s+/).filter(Boolean).map((word, i) => (
                      <div key={i} className="rounded-lg border border-white/10 bg-black/60 px-2.5 py-1.5 text-center">
                        <div className="font-arabic text-base text-zinc-100">{word}</div>
                        <div className="font-mono text-[9px] text-zinc-500">#{i + 1}</div>
                      </div>
                    ))}
                  </div>
                  <button
                    disabled={isHafazDailyClaimed}
                    onClick={() => handleClaim(hafazDailyClaimId, 10, `Hafaz ${dailyVerse.reference}`)}
                    className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium transition-colors ${
                      isHafazDailyClaimed
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 cursor-default'
                        : 'border-[#d4af37]/30 bg-[#d4af37]/10 text-[#d4af37] hover:bg-[#d4af37]/20'
                    }`}
                  >
                    {isHafazDailyClaimed ? <Check className="h-3.5 w-3.5" /> : <Target className="h-3.5 w-3.5" />}
                    {isHafazDailyClaimed ? 'Telah ditanda hari ini (+10 XP)' : 'Tandakan Dihafaz (+10 XP)'}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-3 border-t border-white/5 pt-2">
              <a
                href="https://www.islam.gov.my"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-[10px] text-zinc-500 hover:text-zinc-300 hover:underline"
              >
                <ExternalLink className="h-2.5 w-2.5" /> Rujuk islam.gov.my untuk tafsir rasmi
              </a>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-white/10 bg-[#0a0a0a] p-5">
          <ShimmerBlock className="mb-3 h-3 w-24" />
          <ShimmerBlock className="mb-2 h-8 w-3/4" />
          <ShimmerBlock className="h-4 w-full" />
        </div>
      )}

      {/* Quick Actions */}
      <div className="mt-4">
        <h3 className="mb-2.5 text-sm font-semibold text-zinc-100">Aksi Pantas</h3>
        <div className="grid grid-cols-3 gap-2">
          {quickActions.map((action) => (
            <button
              key={action.label}
              onClick={() => {
                setActiveTab(action.tab)
                if (navigator.vibrate) navigator.vibrate(5)
              }}
              className="flex flex-col items-center gap-2 rounded-2xl border border-white/10 p-3 transition-colors hover:border-[#d4af37]/40 active:scale-95"
              style={{ background: 'var(--qp-card-bg, #0a0a0a)' }}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4af37]/25 bg-[#d4af37]/10 text-[#d4af37]">
                {action.icon}
              </div>
              <span className="text-[11px] font-medium text-zinc-300">{action.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Continue Reading + Daily Challenge */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        {lastReadSurah && (
          <button
            onClick={() => setActiveTab('quran')}
            className="rounded-2xl border border-white/10 p-3.5 text-left transition-colors hover:border-[#d4af37]/40"
            style={{ background: 'var(--qp-card-bg, #0a0a0a)' }}
          >
            <div className="mb-2 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#d4af37]" />
              <span className="text-[10px] font-medium text-zinc-400">Sambung Baca</span>
            </div>
            <div className="text-xs font-semibold text-zinc-100">{lastReadSurahName}</div>
            <div className="text-[10px] text-zinc-500">Ayat {lastReadAyah}</div>
          </button>
        )}

        <button
          disabled={isDailyChallengeClaimed}
          onClick={() => handleClaim(dailyChallengeClaimId, challenge.xp, challenge.title)}
          className={`rounded-2xl border p-3.5 text-left transition-colors ${
            isDailyChallengeClaimed
              ? 'border-emerald-500/30 bg-emerald-500/5 cursor-default'
              : 'border-[#d4af37]/25 bg-[#0a0a0a] hover:border-[#d4af37]/60'
          } ${!lastReadSurah ? 'col-span-2' : ''}`}
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[10px] font-medium text-zinc-400">
              {isDailyChallengeClaimed ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Zap className="h-3.5 w-3.5 text-[#d4af37]" />}
              Cabaran Hari Ini
            </span>
            <span className={`text-[10px] font-semibold ${isDailyChallengeClaimed ? 'text-emerald-400' : 'text-[#d4af37]'}`}>
              {isDailyChallengeClaimed ? 'Selesai' : `+${challenge.xp} XP`}
            </span>
          </div>
          <div className="text-xs font-semibold text-zinc-100">{challenge.title}</div>
        </button>
      </div>

      {/* Monthly Milestones (one-time claim per month) */}
      <div className="mt-4 rounded-2xl border border-white/10 p-4" style={{ background: 'var(--qp-card-bg, #0a0a0a)' }}>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Award className="h-3.5 w-3.5 text-[#d4af37]" />
            <span className="text-xs font-semibold text-zinc-100">Sasaran Bulanan</span>
          </div>
          <span className="text-[10px] text-zinc-500">Tuntut sekali sebulan</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {ISLAMIC_MILESTONES.map((milestone) => {
            const monthKey = todayKey ? todayKey.slice(0, 7) : 'current'
            const claimId = `ms-${monthKey}:${milestone.id}`
            const claimed = dailyClaimedIds.includes(claimId)
            return (
              <button
                key={milestone.id}
                disabled={claimed}
                onClick={() => handleClaim(claimId, milestone.xp, milestone.label)}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-center transition-colors ${
                  claimed
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 cursor-default'
                    : 'border-white/10 bg-black/40 text-zinc-300 hover:border-[#d4af37]/40'
                }`}
              >
                {claimed ? <Check className="h-4 w-4 text-emerald-400" /> : <Target className="h-4 w-4 text-[#d4af37]" />}
                <span className="text-[10px] leading-tight">{milestone.label}</span>
                <span className={`text-[9px] font-semibold ${claimed ? 'text-emerald-400' : 'text-[#d4af37]'}`}>
                  {claimed ? 'Dituntut' : `+${milestone.xp} XP`}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Hadith of the Day */}
      {isClient && (
        <div className="mt-4 rounded-2xl border border-white/10 border-l-2 border-l-[#d4af37] p-4" style={{ background: 'var(--qp-card-bg, #0a0a0a)' }}>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#d4af37]">Hadis Hari Ini</span>
            <button
              type="button"
              className="text-[10px] text-zinc-400 hover:text-[#d4af37] cursor-pointer"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.history.replaceState(null, '', '/?tab=ibadah&view=hadith')
                }
                setActiveTab('ibadah')
              }}
            >
              Lihat semua →
            </button>
          </div>
          <p className="text-sm italic leading-relaxed text-zinc-200">&ldquo;{hadith.text}&rdquo;</p>
          <p className="mt-2 text-[10px] text-zinc-500">— {hadith.source}</p>
        </div>
      )}

      {/* Daily Hikmah */}
      {isClient && hikmah && (
        <div className="mt-4 rounded-2xl border border-white/10 p-4" style={{ background: 'var(--qp-card-bg, #0a0a0a)' }}>
          <div className="mb-1.5 text-xs font-semibold text-[#d4af37]">Hikmah Hari Ini</div>
          <p className="text-xs italic leading-relaxed text-zinc-300">{hikmah}</p>
        </div>
      )}

      {/* Semak Hadis & Tabayyun (deep-link to IbadahTab ?view=hadith) */}
      <button
        type="button"
        onClick={() => {
          if (typeof window !== 'undefined') {
            window.history.replaceState(null, '', '/?tab=ibadah&view=hadith')
          }
          setActiveTab('ibadah')
        }}
        className="mt-4 flex w-full items-center justify-between rounded-2xl border border-[#d4af37]/25 bg-[#0a0a0a] p-3.5 text-left transition-colors hover:border-[#d4af37]/50 cursor-pointer"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/25 bg-[#d4af37]/10 text-[#d4af37]">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-zinc-100">Semak Hadis &amp; Tabayyun</div>
            <div className="text-[10px] text-zinc-400">
              Semak status hadis viral, rujukan sahih &amp; panduan tabayyun Malaysia
            </div>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-[#d4af37]" />
      </button>

      {/* Tahlil & Doa Arwah (deep-link to IbadahTab ?view=tahlil) */}
      <button
        type="button"
        onClick={() => {
          if (typeof window !== 'undefined') {
            window.history.replaceState(null, '', '/?tab=ibadah&view=tahlil')
          }
          setActiveTab('ibadah')
        }}
        className="mt-4 flex w-full items-center justify-between rounded-2xl border border-[#d4af37]/25 bg-[#0a0a0a] p-3.5 text-left transition-colors hover:border-[#d4af37]/50 cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/25 bg-[#d4af37]/10 text-[#d4af37]">
            <ScrollText className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-semibold text-zinc-100">Tahlil &amp; Doa Arwah</div>
            <div className="text-[10px] text-zinc-400">
              Susunan ringkas &amp; lengkap, senarai nama arwah &amp; kongsi poster doa
            </div>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-[#d4af37]" />
      </button>

      {/* Wakaf & Dedikasi (Calm OLED deep-link to IbadahTab ?view=wakaf) */}
      <button
        type="button"
        onClick={() => {
          if (typeof window !== 'undefined') {
            window.history.replaceState(null, '', '/?tab=ibadah&view=wakaf')
          }
          setActiveTab('ibadah')
        }}
        className="mt-4 flex w-full items-center justify-between rounded-2xl border border-[#d4af37]/20 bg-[#0a0a0a] p-3.5 text-left transition-colors hover:border-[#d4af37]/50"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/25 bg-[#d4af37]/10 text-[#d4af37]">
            <HeartHandshake className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-semibold text-zinc-100">Wakaf &amp; Dedikasi</div>
            <div className="text-[10px] text-zinc-400">
              Wakaf manfaat digital, templat niat &amp; rujukan dalil
            </div>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-[#d4af37]" />
      </button>

      {/* Compliance Footer */}
      <div className="mt-4 mb-2 rounded-2xl border border-white/10 bg-[#0a0a0a] p-3">
        <div className="mb-1 flex items-center gap-1.5">
          <Shield className="h-3 w-3 text-[#d4af37]" />
          <span className="text-[10px] font-semibold text-zinc-300">Rujukan JAKIM Malaysia</span>
        </div>
        <p className="text-[10px] leading-relaxed text-zinc-500">
          Waktu solat berdasarkan data JAKIM e-Solat. Hukum fiqh mengikut mazhab Syafie. Rujuk mufti negeri untuk hukum rasmi.
        </p>
        <a
          href="https://www.islam.gov.my"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 flex items-center gap-1 text-[10px] text-[#d4af37]/80 hover:underline"
        >
          <ExternalLink className="h-2.5 w-2.5" /> Rujuk islam.gov.my
        </a>
      </div>
      {/* Daily Verse Poster Modal (with mandatory QURANPULSE watermark) */}
      {dailyVerse && (
        <VersePosterModal
          isOpen={showDailyPoster}
          onClose={() => setShowDailyPoster(false)}
          arabic={dailyVerse.arabic}
          translationMs={dailyVerse.translationMs}
          reference={dailyVerse.reference}
          eyebrow="AYAT HARI INI"
        />
      )}
    </div>
  )
}

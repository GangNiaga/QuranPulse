'use client'

import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Bookmark, ChevronLeft, ChevronRight, Mic, Square,
  BookMarked, Loader2, CheckCircle2, AlertCircle,
  Zap, Target, RefreshCw, Brain, Eye, EyeOff, BarChart2, MapPin,
} from 'lucide-react'
import { SURAH_LIST, getSurahVerses, getSurahName } from '@/lib/quran-data'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

// Sub-components and hooks
import { useQuranSearch } from './quran/useQuranSearch'
import { useQuranAudio } from './quran/useQuranAudio'
import { useQuranBookmarks } from './quran/useQuranBookmarks'
import { QuranHeader } from './quran/QuranHeader'
import { QuranSurahList } from './quran/QuranSurahList'
import { QuranVerseView } from './quran/QuranVerseView'
import { QuranSearchResults } from './quran/QuranSearchResults'
import { DigitalMushafView } from './quran/DigitalMushafView'
import { SrsReviewPanel } from './quran/SrsReviewPanel'
import {
  compareArabicRecitation,
  appendReciteHistory,
} from './quran/recitation-utils'
import QuranVoiceSearch from '../QuranVoiceSearch'
import { HafazanAnalytics } from '../HafazanAnalytics'
import { JourneyPlanner } from '../JourneyPlanner'
import RealTimeMistakeDetector from '../RealTimeMistakeDetector'
import {
  HAFAZAN_LEVEL_COLORS,
  type ReadingMode, type HafazanPhase, type VerseData, type ReciteResult,
} from './quran/types'

function getTodayKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function computeHijriDateLabel(): string {
  if (typeof window === 'undefined') return ''
  const now = new Date()
  const jd = Math.floor((now.getTime() / 86400000) + 2440587.5)
  const l = jd - 1948440 + 10632
  const n = Math.floor((l - 1) / 10631)
  const lPrime = l - 10631 * n + 354
  const j =
    Math.floor((10985 - lPrime) / 5316) * Math.floor((50 * lPrime) / 17719) +
    Math.floor(lPrime / 5670) * Math.floor((43 * lPrime) / 15238)
  const lDPrime =
    lPrime -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29
  const m = Math.floor((24 * lDPrime) / 709)
  const d = lDPrime - Math.floor((709 * m) / 24)
  const y = 30 * n + j - 30
  const hijriMonths = [
    'Muharram', 'Safar', "Rabi'ul Awal", "Rabi'ul Akhir", 'Jumadil Awal', 'Jumadil Akhir',
    'Rajab', 'Syaban', 'Ramadan', 'Syawal', 'Zulkaedah', 'Zulhijjah',
  ]
  const monthName = hijriMonths[m - 1] || ''
  return monthName ? `${d} ${monthName} ${y}H` : ''
}

// ─── Main Component ───────────────────────────────────────────
export function QuranTab() {
  const store = useQuranPulseStore()

  // Core state
  const [readingMode, setReadingMode] = useState<ReadingMode>('surah')
  const [view, setView] = useState<'list' | 'reader'>('list')
  const [selectedSurah, setSelectedSurah] = useState(1)

  // Mushaf state
  const [mushafPage, setMushafPage] = useState(1)

  // Juz state
  const [selectedJuz, setSelectedJuz] = useState<number | null>(null)

  // Voice Search Modal
  const [showVoiceSearch, setShowVoiceSearch] = useState(false)

  // Sub-tabs for integrated 2027 modules
  const [hafazanSubTab, setHafazanSubTab] = useState<'overview' | 'analytics' | 'planner'>('overview')
  const [reciteSubTab, setReciteSubTab] = useState<'asr' | 'live'>('asr')

  // Reader display state
  const [showTranslation, setShowTranslation] = useState(true)
  const [showEnTranslation, setShowEnTranslation] = useState(false)
  const [showTajwid, setShowTajwid] = useState(false)
  const [showWordByWord, setShowWordByWord] = useState(false)
  const [selectedWord, setSelectedWord] = useState<{ word: string; verseNum: number; wordIndex: number } | null>(null)

  // Hafazan state
  const [hafazanPhase, setHafazanPhase] = useState<HafazanPhase>('select')
  const [hafazanRevealLevel, setHafazanRevealLevel] = useState(0)
  const [hafazanHidden, setHafazanHidden] = useState<Set<number>>(() => new Set())
  const [blindRevealedWords, setBlindRevealedWords] = useState<Set<number>>(() => new Set())

  // Recite state
  const [isRecording, setIsRecording] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [reciteError, setReciteError] = useState<string | null>(null)
  const [reciteVerseIdx, setReciteVerseIdx] = useState(0)
  const [reciteResult, setReciteResult] = useState<ReciteResult | null>(null)
  const [reciteTranscription, setReciteTranscription] = useState('')

  // Daily goal (persisted daily count lives in store.pagesReadToday + store.pagesReadDate)
  const [dailyGoal, setDailyGoal] = useState<5 | 10 | 20 | 30>(10)
  const pagesReadToday = store.pagesReadDate === getTodayKey() ? store.pagesReadToday : 0
  const dailyGoalProgress = Math.min(pagesReadToday, dailyGoal)

  // API verse cache
  const [verseCache, setVerseCache] = useState<Record<number, VerseData[]>>({})
  const [isLoadingVerses, setIsLoadingVerses] = useState(false)
  const [verseError, setVerseError] = useState(false)

  // Reading history (updated in handlers, not useEffect)
  const [readingHistory, setReadingHistory] = useState<number[]>([])

  // Hijri date computed cleanly
  const hijriDate = useMemo(() => computeHijriDateLabel(), [])

  // Refs
  const ayahRefs = useRef<Record<number, HTMLDivElement | null>>({})
  const readerScrollRef = useRef<HTMLDivElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const reciteStreamRef = useRef<MediaStream | null>(null)
  const reciteTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ─── Hooks ──────────────────────────────────────────────────
  const search = useQuranSearch()

  const localVerses: VerseData[] = useMemo(() => {
    const raw = getSurahVerses(selectedSurah)
    return raw.map(v => ({ ...v, translationEn: '' }))
  }, [selectedSurah])

  const verses: VerseData[] = useMemo(() => {
    const cached = verseCache[selectedSurah]
    if (cached && cached.length > 0) return cached
    return localVerses
  }, [verseCache, selectedSurah, localVerses])

  const bookmarksWithVerses = useQuranBookmarks({ selectedSurah, verses })

  // Fetch surah cleanly without synchronous setState in effect
  const fetchSurahFromApi = useCallback(async (surahId: number, signal?: AbortSignal) => {
    setIsLoadingVerses(true)
    setVerseError(false)
    try {
      const res = await fetch(`/api/quran/surah?number=${surahId}`, { signal })
      const data = await res.json()
      if (data.success && Array.isArray(data.data?.ayahs) && data.data.ayahs.length > 0) {
        const mapped: VerseData[] = data.data.ayahs.map((a: {
          numberInSurah: number
          text: string
          translationMs: string
          translationEn: string
        }) => ({
          verseNumber: a.numberInSurah,
          arabic: a.text,
          translation: a.translationMs || a.translationEn || '',
          translationEn: a.translationEn || '',
        }))
        setVerseCache(prev => ({ ...prev, [surahId]: mapped }))
        setVerseError(false)
      } else {
        setVerseError(true)
      }
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        setVerseError(true)
      }
    } finally {
      setIsLoadingVerses(false)
    }
  }, [])

  useEffect(() => {
    if (verseCache[selectedSurah]?.length) return
    const controller = new AbortController()
    const targetId = selectedSurah
    fetch(`/api/quran/surah?number=${targetId}`, { signal: controller.signal })
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.data?.ayahs) && data.data.ayahs.length > 0) {
          const mapped: VerseData[] = data.data.ayahs.map((a: {
            numberInSurah: number
            text: string
            translationMs: string
            translationEn: string
          }) => ({
            verseNumber: a.numberInSurah,
            arabic: a.text,
            translation: a.translationMs || a.translationEn || '',
            translationEn: a.translationEn || '',
          }))
          setVerseCache(prev => ({ ...prev, [targetId]: mapped }))
          setVerseError(false)
        } else {
          setVerseError(true)
        }
      })
      .catch(err => {
        if ((err as { name?: string })?.name !== 'AbortError') {
          setVerseError(true)
        }
      })
    return () => controller.abort()
  }, [selectedSurah, verseCache])

  const registerAyahRef = useCallback((verseNumber: number, el: HTMLDivElement | null) => {
    ayahRefs.current[verseNumber] = el
  }, [])

  const scrollToReaderTop = useCallback(() => {
    readerScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  // Audio hook
  const audio = useQuranAudio({
    selectedSurah,
    setSelectedSurah,
    verses,
    ayahRefs,
  })

  const surahInfo = getSurahName(selectedSurah)

  // ─── Handlers ───────────────────────────────────────────────
  const recordHistory = useCallback((id: number) => {
    setReadingHistory(prev => [id, ...prev.filter(x => x !== id)].slice(0, 10))
  }, [])

  const openSurah = useCallback((id: number, targetVerse?: number) => {
    setSelectedSurah(id)
    setReadingMode('surah')
    setView('reader')
    setReciteResult(null)
    setReciteError(null)
    setReciteVerseIdx(targetVerse ? Math.max(0, targetVerse - 1) : 0)
    recordHistory(id)
    store.setLastRead(id, targetVerse ?? 1)
    store.incrementPagesRead(1)
    store.addXp(5)
    if (targetVerse) {
      setTimeout(() => {
        ayahRefs.current[targetVerse]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 350)
    }
  }, [recordHistory, store])

  const goBack = useCallback(() => {
    audio.resetAudio()
    setView('list')
    setReciteResult(null)
    setReciteError(null)
  }, [audio])

  const navigateSurah = useCallback((direction: -1 | 1) => {
    const next = selectedSurah + direction
    if (next >= 1 && next <= 114) {
      setSelectedSurah(next)
      recordHistory(next)
      store.setLastRead(next, 1)
      setReciteResult(null)
      setReciteError(null)
      setReciteVerseIdx(0)
      readerScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [selectedSurah, recordHistory, store])

  const juzSurahs = useMemo(() => {
    if (selectedJuz === null) return null
    return SURAH_LIST.filter(s => s.juz.includes(selectedJuz))
  }, [selectedJuz])

  // ─── Recite Mode (honest compareArabicRecitation + Stop button) ─
  const compareRecitation = useCallback((transcribed: string) => {
    if (verses.length === 0) return
    const verse = verses[reciteVerseIdx]
    if (!verse) return

    const cmp = compareArabicRecitation(verse.arabic, transcribed)
    const xpEarned = Math.floor(cmp.accuracy / 10) * 5
    if (xpEarned > 0) store.addXp(xpEarned)
    store.updateHafazanVerse(selectedSurah, verse.verseNumber, cmp.accuracy >= 70)

    appendReciteHistory({
      surahId: selectedSurah,
      verseNumber: verse.verseNumber,
      accuracy: cmp.accuracy,
      correctCount: cmp.correctCount,
      partialCount: cmp.partialCount,
      wrongCount: cmp.wrongCount,
      skippedCount: cmp.skippedCount,
      totalWords: cmp.expectedWords.length,
      source: 'recite',
    })

    setReciteResult({
      accuracy: cmp.accuracy,
      expectedWords: cmp.expectedWords,
      transcribedWords: cmp.transcribedWords,
      matchedWords: cmp.matchedWords,
      wordStatuses: cmp.words,
      correctCount: cmp.correctCount,
      partialCount: cmp.partialCount,
      wrongCount: cmp.wrongCount,
      skippedCount: cmp.skippedCount,
      xpEarned,
    })
  }, [verses, reciteVerseIdx, selectedSurah, store])

  const stopRecording = useCallback(() => {
    if (reciteTimeoutRef.current) {
      clearTimeout(reciteTimeoutRef.current)
      reciteTimeoutRef.current = null
    }
    setIsRecording(false)
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.stop()
      } catch {
        // ignore stop error
      }
    }
  }, [])

  const startRecording = useCallback(async () => {
    setReciteResult(null)
    setReciteTranscription('')
    setReciteError(null)

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setReciteError('Mikrofon atau MediaRecorder tidak disokong pada pelayar ini.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      reciteStreamRef.current = stream
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      const chunks: BlobPart[] = []

      mediaRecorder.ondataavailable = e => {
        if (e.data.size > 0) chunks.push(e.data)
      }

      mediaRecorder.onstop = () => {
        stream.getTracks().forEach(t => t.stop())
        reciteStreamRef.current = null
        setIsRecording(false)
        if (chunks.length === 0) return

        const blob = new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' })
        const reader = new FileReader()
        reader.onloadend = async () => {
          const base64 = (typeof reader.result === 'string' ? reader.result : '').split(',')[1] || ''
          if (!base64) return
          setIsTranscribing(true)
          try {
            const targetVerse = verses[reciteVerseIdx]
            const res = await fetch('/api/asr', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                audioBase64: base64,
                expectedText: targetVerse?.arabic,
              }),
            })
            const data = await res.json().catch(() => ({}))
            if (res.status === 503) {
              setReciteError('Groq ASR belum dikonfigurasi pada pelayan (GROQ_API_KEY tiada). Anda boleh cuba tab "Semak Langsung" menggunakan Web Speech API pelayar.')
              return
            }
            if (!res.ok || !data.success) {
              setReciteError(data.error || 'Transkripsi audio gagal.')
              return
            }
            const transcribedText = (data.transcribedText || data.text || '').trim()
            if (!transcribedText) {
              setReciteError('Tiada sebutan Arab dapat dikenal pasti daripada rakaman.')
              return
            }
            setReciteTranscription(transcribedText)
            compareRecitation(transcribedText)
          } catch {
            setReciteError('Gagal menghubungi perkhidmatan transkripsi (/api/asr).')
          } finally {
            setIsTranscribing(false)
          }
        }
        reader.readAsDataURL(blob)
      }

      mediaRecorder.start()
      setIsRecording(true)
      // Safety auto-stop after 20s
      reciteTimeoutRef.current = setTimeout(() => {
        if (mediaRecorder.state === 'recording') {
          mediaRecorder.stop()
        }
      }, 20000)
    } catch {
      setIsRecording(false)
      setReciteError('Kebenaran mikrofon ditolak atau peranti mikrofon tidak ditemui.')
    }
  }, [verses, reciteVerseIdx, compareRecitation])

  // Cleanup recording resources on unmount
  useEffect(() => {
    return () => {
      if (reciteTimeoutRef.current) clearTimeout(reciteTimeoutRef.current)
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        try { mediaRecorderRef.current.stop() } catch { /* ignore */ }
      }
      if (reciteStreamRef.current) {
        reciteStreamRef.current.getTracks().forEach(t => t.stop())
      }
    }
  }, [])

  // ─── Render: Juz View ───────────────────────────────────────
  const renderJuzView = () => {
    if (selectedJuz !== null && juzSurahs) {
      return (
        <>
          <div className="flex items-center justify-between mb-3">
            <button type="button" className="flex items-center gap-1 text-sm text-amber-400" onClick={() => setSelectedJuz(null)}>
              <ChevronLeft className="h-5 w-5" /> Semua Juz
            </button>
            <div className="text-sm font-semibold text-white">Juz {selectedJuz}</div>
            <div className="w-16" />
          </div>
          <div className="space-y-1.5">
            {juzSurahs.map(surah => (
              <div
                key={surah.id}
                className="flex items-center justify-between rounded-xl p-3 cursor-pointer active:scale-[0.98] transition-transform bg-[#0a0a0a] border border-zinc-800 hover:border-amber-500/40"
                onClick={() => openSurah(surah.id)}
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 flex items-center justify-center rounded-lg text-xs font-bold bg-amber-500/15 text-amber-400">{surah.id}</div>
                  <div>
                    <div className="text-sm font-medium text-white">{surah.nameMs}</div>
                    <span className="text-xs text-zinc-500">{surah.versesCount} ayat</span>
                  </div>
                </div>
                <span className="text-lg font-arabic text-zinc-300">{surah.name}</span>
              </div>
            ))}
          </div>
        </>
      )
    }

    return (
      <div className="grid grid-cols-2 gap-2">
        {Array.from({ length: 30 }, (_, i) => i + 1).map(juz => {
          const surahs = SURAH_LIST.filter(s => s.juz.includes(juz))
          const totalVerses = surahs.reduce((a, s) => a + s.versesCount, 0)
          const progress = bookmarksWithVerses.getJuzProgress(juz)
          return (
            <motion.div
              key={juz}
              className="rounded-xl p-3 cursor-pointer active:scale-[0.97] transition-transform bg-[#0a0a0a] border border-zinc-800 hover:border-amber-500/40"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: Math.min(juz * 0.015, 0.3) }}
              onClick={() => { setSelectedJuz(juz); store.addXp(3) }}
            >
              <div className="flex items-center gap-2 mb-2">
                <div className="h-7 w-7 rounded-lg flex items-center justify-center text-xs font-bold bg-amber-500/15 text-amber-400">{juz}</div>
                <div>
                  <div className="text-xs font-semibold text-white">Juz {juz}</div>
                  <div className="text-[10px] text-zinc-500">{totalVerses} ayat</div>
                </div>
              </div>
              <div className="text-[10px] line-clamp-1 text-zinc-400">
                {surahs.slice(0, 3).map(s => s.nameMs).join(' · ')}
              </div>
              <div className="h-1 rounded-full mt-2 overflow-hidden bg-zinc-900">
                <div className="h-full rounded-full transition-all bg-gradient-to-r from-amber-600 to-amber-400" style={{ width: `${progress}%` }} />
              </div>
            </motion.div>
          )
        })}
      </div>
    )
  }

  // ─── Render: Bookmarks View ─────────────────────────────────
  const renderBookmarksView = () => {
    const bookmarkedSurahs = SURAH_LIST.filter(s => store.isSurahBookmarked(s.id))
    const bookmarkedVersesList = store.bookmarkedVerses

    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-xs font-semibold mb-2 flex items-center gap-1.5 text-amber-400">
            <BookMarked className="h-3.5 w-3.5" /> Surah Ditanda ({bookmarkedSurahs.length})
          </h3>
          {bookmarkedSurahs.length === 0 ? (
            <div className="rounded-xl p-4 text-center bg-[#0a0a0a] border border-zinc-800">
              <p className="text-xs text-zinc-500">Belum ada surah ditanda</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {bookmarkedSurahs.map(surah => (
                <div
                  key={surah.id}
                  className="flex items-center justify-between rounded-xl p-3 cursor-pointer bg-[#0a0a0a] border border-zinc-800"
                  onClick={() => openSurah(surah.id)}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg flex items-center justify-center text-xs font-bold bg-amber-500/15 text-amber-400">{surah.id}</div>
                    <div>
                      <div className="text-sm font-medium text-white">{surah.nameMs}</div>
                      <span className="text-[10px] text-zinc-500">{surah.versesCount} ayat</span>
                    </div>
                  </div>
                  <button type="button" onClick={(e) => { e.stopPropagation(); store.toggleSurahBookmark(surah.id) }}>
                    <Bookmark className="h-4 w-4 text-amber-400" fill="#d4af37" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h3 className="text-xs font-semibold mb-2 flex items-center gap-1.5 text-zinc-300">
            <Bookmark className="h-3.5 w-3.5 text-amber-400" /> Ayat Ditanda ({bookmarkedVersesList.length})
          </h3>
          {bookmarkedVersesList.length === 0 ? (
            <div className="rounded-xl p-4 text-center bg-[#0a0a0a] border border-zinc-800">
              <p className="text-xs text-zinc-500">Belum ada ayat ditanda</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {bookmarkedVersesList.map((bv, i) => {
                const surah = SURAH_LIST.find(s => s.id === bv.surahId)
                return (
                  <div
                    key={`${bv.surahId}-${bv.verseNumber}-${i}`}
                    className="flex items-center justify-between rounded-xl p-3 cursor-pointer bg-[#0a0a0a] border border-zinc-800"
                    onClick={() => openSurah(bv.surahId, bv.verseNumber)}
                  >
                    <div>
                      <div className="text-sm font-medium text-white">{surah?.nameMs} : {bv.verseNumber}</div>
                      <span className="text-[10px] text-zinc-500">Ayat {bv.verseNumber}</span>
                    </div>
                    <button type="button" onClick={(e) => { e.stopPropagation(); store.toggleVerseBookmark(bv.surahId, bv.verseNumber) }}>
                      <Bookmark className="h-4 w-4 text-amber-400" fill="#d4af37" />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    )
  }

  // ─── Render: Hafazan View (includes SRS Sabaq-Sabqi-Manzil, Analytics, Planner) ─
  const renderHafazanView = () => {
    const hafazanSurahs = SURAH_LIST.filter(s => s.versesCount <= 30).slice(0, 20)
    const weakVerses = store.getWeakVerses()
    const dailyReview = store.getDailyReviewVerses()
    const totalProgress = store.hafazanProgress.length
    const masteredCount = store.hafazanProgress.filter(p => p.level === 'mastered').length
    const learningCount = store.hafazanProgress.filter(p => p.level === 'learning').length
    const reviewCount = store.hafazanProgress.filter(p => p.level === 'review').length

    if (view === 'reader' && hafazanPhase === 'practice') {
      const currentVerse = verses[hafazanRevealLevel]
      return (
        <div>
          <div className="flex items-center justify-between mb-3">
            <button type="button" className="flex items-center gap-1 text-sm text-amber-400" onClick={() => { setHafazanPhase('select'); setView('list') }}>
              <ChevronLeft className="h-5 w-5" /> Hafazan
            </button>
            <div className="text-xs font-medium text-amber-400">
              Ayat {hafazanRevealLevel + 1}/{verses.length}
            </div>
            <div className="w-12" />
          </div>

          <div className="rounded-xl p-6 text-center mb-3 bg-[#0a0a0a] border border-zinc-800">
            <div className="text-xs mb-2 text-zinc-500">
              {surahInfo?.nameMs} : {currentVerse?.verseNumber}
            </div>
            {currentVerse && (
              <>
                <div className="text-2xl font-arabic leading-[2.5]" dir="rtl">
                  {currentVerse.arabic.split(/\s+/).filter(Boolean).map((word, wIdx) => {
                    const isHidden = hafazanHidden.has(hafazanRevealLevel) && !blindRevealedWords.has(wIdx)
                    return (
                      <span
                        key={wIdx}
                        className="inline-block mx-1 cursor-pointer transition-all duration-300"
                        style={{
                          color: isHidden ? 'transparent' : '#ffffff',
                          textShadow: isHidden ? '0 0 15px rgba(255,255,255,0.3)' : 'none',
                          borderBottom: isHidden ? '1px dashed rgba(212,175,55,0.4)' : 'none',
                          filter: isHidden ? 'blur(4px)' : 'none',
                        }}
                        onClick={() => {
                          if (isHidden) {
                            setBlindRevealedWords(prev => new Set(prev).add(wIdx))
                          }
                        }}
                      >
                        {word}
                      </span>
                    )
                  })}
                </div>
                {hafazanHidden.has(hafazanRevealLevel) && (
                  <p className="text-[10px] mt-4 flex items-center justify-center gap-1.5 text-amber-400">
                    <EyeOff className="h-3 w-3" /> Ketik perkataan yang kabur untuk mendedahkannya
                  </p>
                )}
              </>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              className={`flex-1 py-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 border ${
                hafazanHidden.has(hafazanRevealLevel)
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  : 'bg-zinc-900 text-zinc-200 border-zinc-800'
              }`}
              onClick={() => {
                setHafazanHidden(prev => {
                  const next = new Set(prev)
                  if (next.has(hafazanRevealLevel)) {
                    next.delete(hafazanRevealLevel)
                  } else {
                    next.add(hafazanRevealLevel)
                    setBlindRevealedWords(new Set())
                  }
                  return next
                })
              }}
            >
              {hafazanHidden.has(hafazanRevealLevel) ? <><Eye className="h-4 w-4" /> Dedahkan</> : <><EyeOff className="h-4 w-4" /> Mod Kabur</>}
            </button>
            <button
              type="button"
              className="flex-1 py-3 rounded-xl text-xs font-medium bg-amber-500/20 text-amber-300 border border-amber-500/40"
              onClick={() => {
                if (hafazanRevealLevel < verses.length - 1) {
                  setHafazanRevealLevel(hafazanRevealLevel + 1)
                  setBlindRevealedWords(new Set())
                } else {
                  setHafazanPhase('complete')
                  store.addXp(50)
                }
              }}
            >
              Seterusnya
            </button>
          </div>

          <div className="mt-4">
            <div className="text-xs font-medium mb-2 text-zinc-400">Kemajuan Ayat</div>
            <div className="flex flex-wrap gap-1">
              {verses.map((v, i) => {
                const hProgress = store.getHafazanVerse(selectedSurah, v.verseNumber)
                const level = hProgress?.level || 'new'
                const isCurrent = i === hafazanRevealLevel
                return (
                  <button
                    key={v.verseNumber}
                    type="button"
                    className="h-7 w-7 rounded flex items-center justify-center text-[10px] font-bold transition-all"
                    style={{
                      background: isCurrent ? 'rgba(212,175,55,0.2)' : `${HAFAZAN_LEVEL_COLORS[level]}20`,
                      border: `1px solid ${isCurrent ? '#d4af37' : `${HAFAZAN_LEVEL_COLORS[level]}40`}`,
                      color: isCurrent ? '#d4af37' : HAFAZAN_LEVEL_COLORS[level],
                    }}
                    onClick={() => { setHafazanRevealLevel(i); setBlindRevealedWords(new Set()) }}
                  >
                    {v.verseNumber}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )
    }

    if (hafazanPhase === 'complete') {
      return (
        <motion.div className="text-center py-8" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
          <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-emerald-400" />
          <h3 className="text-lg font-bold text-amber-400">Masya Allah!</h3>
          <p className="text-sm mt-2 text-zinc-300">Anda telah selesai sesi hafazan {surahInfo?.nameMs}</p>
          <p className="text-xs mt-1 text-zinc-500">+50 XP</p>
          <button
            type="button"
            className="mt-4 px-6 py-2 rounded-xl text-sm font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30"
            onClick={() => { setHafazanPhase('select'); setView('list') }}
          >
            Kembali
          </button>
        </motion.div>
      )
    }

    return (
      <div className="space-y-4">
        {/* Sub-tab Switcher */}
        <div className="flex gap-1.5 bg-[#0a0a0a] p-1 rounded-xl border border-zinc-800">
          {([
            { id: 'overview', label: 'SRS & Hafazan', icon: <Brain className="h-3.5 w-3.5" /> },
            { id: 'analytics', label: 'Analitik', icon: <BarChart2 className="h-3.5 w-3.5" /> },
            { id: 'planner', label: 'Perancang', icon: <MapPin className="h-3.5 w-3.5" /> },
          ] as const).map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setHafazanSubTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-medium transition-colors ${
                hafazanSubTab === tab.id
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {hafazanSubTab === 'analytics' && <HafazanAnalytics />}
        {hafazanSubTab === 'planner' && <JourneyPlanner />}

        {hafazanSubTab === 'overview' && (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: 'Baru', count: Math.max(0, totalProgress - masteredCount - learningCount - reviewCount), color: '#71717a' },
                { label: 'Belajar', count: learningCount, color: '#d4af37' },
                { label: 'Ulang', count: reviewCount, color: '#60a5fa' },
                { label: 'Kuasai', count: masteredCount, color: '#4ade80' },
              ].map(stat => (
                <div key={stat.label} className="rounded-xl p-2.5 text-center bg-[#0a0a0a] border border-zinc-800">
                  <div className="text-lg font-bold" style={{ color: stat.color }}>{stat.count}</div>
                  <div className="text-[9px] text-zinc-500">{stat.label}</div>
                </div>
              ))}
            </div>

            {/* SRS Sabaq-Sabqi-Manzil Review Panel */}
            <SrsReviewPanel
              onPracticeVerse={(sId, vNum) => {
                setSelectedSurah(sId)
                setHafazanPhase('practice')
                setHafazanRevealLevel(Math.max(0, vNum - 1))
                setBlindRevealedWords(new Set())
                setView('reader')
              }}
            />

            {dailyReview.length > 0 && (
              <div className="rounded-xl p-3 bg-emerald-500/5 border border-emerald-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <RefreshCw className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-xs font-semibold text-emerald-400">Cadangan Ulang Hari Ini ({dailyReview.length})</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {dailyReview.slice(0, 8).map(v => {
                    const surah = SURAH_LIST.find(s => s.id === v.surahId)
                    return (
                      <button
                        key={`${v.surahId}-${v.verseNumber}`}
                        type="button"
                        className="px-2 py-1 rounded text-[10px] bg-emerald-500/10 text-emerald-300"
                        onClick={() => { setSelectedSurah(v.surahId); setView('reader'); setHafazanPhase('practice'); setHafazanRevealLevel(Math.max(0, v.verseNumber - 1)) }}
                      >
                        {surah?.nameMs}:{v.verseNumber}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {weakVerses.length > 0 && (
              <div className="rounded-xl p-3 bg-amber-500/5 border border-amber-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="h-3.5 w-3.5 text-amber-400" />
                  <span className="text-xs font-semibold text-amber-400">Ayat Lemah ({weakVerses.length})</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {weakVerses.slice(0, 8).map(v => {
                    const surah = SURAH_LIST.find(s => s.id === v.surahId)
                    return (
                      <button
                        key={`${v.surahId}-${v.verseNumber}`}
                        type="button"
                        className="px-2 py-1 rounded text-[10px] bg-amber-500/10 text-amber-300"
                        onClick={() => { setSelectedSurah(v.surahId); setView('reader'); setHafazanPhase('practice'); setHafazanRevealLevel(Math.max(0, v.verseNumber - 1)) }}
                      >
                        {surah?.nameMs}:{v.verseNumber}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div>
              <h3 className="text-xs font-semibold mb-2 text-amber-400">Surah Pendek untuk Hafazan</h3>
              <div className="space-y-1.5">
                {hafazanSurahs.map(surah => {
                  const surahProgress = store.hafazanProgress.filter(p => p.surahId === surah.id)
                  const mastered = surahProgress.filter(p => p.level === 'mastered').length
                  const progressPct = surah.versesCount > 0 ? Math.round((mastered / surah.versesCount) * 100) : 0

                  return (
                    <div
                      key={surah.id}
                      className="flex items-center justify-between rounded-xl p-3 cursor-pointer active:scale-[0.98] transition-transform bg-[#0a0a0a] border border-zinc-800 hover:border-amber-500/40"
                      onClick={() => {
                        setSelectedSurah(surah.id)
                        setHafazanPhase('practice')
                        setHafazanRevealLevel(0)
                        setBlindRevealedWords(new Set())
                        setView('reader')
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 flex items-center justify-center rounded-lg text-xs font-bold bg-amber-500/15 text-amber-400">
                          {surah.id}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-white">{surah.nameMs}</div>
                          <div className="text-[10px] text-zinc-500">{surah.versesCount} ayat · {mastered}/{surah.versesCount} kuasai</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-12 h-1.5 rounded-full overflow-hidden bg-zinc-900">
                          <div className="h-full rounded-full bg-gradient-to-r from-amber-600 to-emerald-400" style={{ width: `${progressPct}%` }} />
                        </div>
                        <span className="text-lg font-arabic text-zinc-300">{surah.name}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ─── Render: Recite Mode ────────────────────────────────────
  const renderReciteView = () => {
    if (view === 'reader' && reciteSubTab === 'asr') {
      return (
        <div>
          <div className="flex items-center justify-between mb-3">
            <button type="button" className="flex items-center gap-1 text-sm text-amber-400" onClick={goBack}>
              <ChevronLeft className="h-5 w-5" /> Mod Baca
            </button>
            <div className="text-sm font-semibold text-white">{surahInfo?.nameMs}</div>
            <div className="w-12" />
          </div>

          <div className="flex items-center gap-1.5 mb-3 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
            {verses.map((v, i) => (
              <button
                key={v.verseNumber}
                type="button"
                className={`flex-shrink-0 h-8 w-8 rounded-lg flex items-center justify-center text-xs font-bold border transition-all ${
                  i === reciteVerseIdx
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                    : 'bg-[#0a0a0a] border-zinc-800 text-zinc-400'
                }`}
                onClick={() => { setReciteVerseIdx(i); setReciteResult(null); setReciteError(null); setReciteTranscription('') }}
              >
                {v.verseNumber}
              </button>
            ))}
          </div>

          {verses[reciteVerseIdx] && (
            <div className="rounded-xl p-5 mb-4 text-center bg-[#0a0a0a] border border-zinc-800">
              <div className="text-[10px] mb-2 text-zinc-500">Ayat {verses[reciteVerseIdx].verseNumber}</div>
              <p className="text-2xl font-arabic leading-[2.5] text-white" dir="rtl">
                {verses[reciteVerseIdx].arabic}
              </p>
              {verses[reciteVerseIdx].translation && (
                <p className="text-xs mt-3 leading-relaxed text-zinc-400">
                  {verses[reciteVerseIdx].translation}
                </p>
              )}
            </div>
          )}

          {/* Working Start / Stop Recording Control */}
          <div className="flex flex-col items-center mb-4">
            <motion.button
              type="button"
              className={`relative h-24 w-24 rounded-full flex items-center justify-center border-2 transition-colors ${
                isRecording
                  ? 'bg-red-500/15 border-red-500 text-red-400'
                  : 'bg-amber-500/15 border-amber-500/40 text-amber-400 hover:bg-amber-500/25'
              } disabled:opacity-50`}
              disabled={isTranscribing}
              onClick={isRecording ? stopRecording : () => void startRecording()}
              whileTap={{ scale: 0.95 }}
              aria-label={isRecording ? 'Hentikan rakaman dan semak bacaan' : 'Mula rakam bacaan'}
            >
              {isTranscribing ? (
                <Loader2 className="h-8 w-8 animate-spin" />
              ) : isRecording ? (
                <Square className="h-8 w-8 fill-current" />
              ) : (
                <Mic className="h-8 w-8" />
              )}
            </motion.button>
            <span className={`text-xs mt-2 ${isRecording ? 'text-red-400' : 'text-zinc-400'}`}>
              {isTranscribing
                ? 'Menyemak bacaan via /api/asr...'
                : isRecording
                  ? 'Merakam... ketik untuk HENTI & SEMAK'
                  : 'Ketik untuk mula baca (maks. 20s)'}
            </span>
          </div>

          {reciteError && (
            <div className="flex items-start gap-2 rounded-xl p-3 mb-3 bg-red-500/10 border border-red-500/30 text-xs text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{reciteError}</span>
            </div>
          )}

          {reciteTranscription && (
            <div className="rounded-xl p-3 mb-3 bg-[#0a0a0a] border border-zinc-800">
              <div className="text-[10px] mb-1 text-zinc-500">Transkripsi Sebenar (Groq ASR):</div>
              <div className="text-lg font-arabic text-right text-white leading-relaxed" dir="rtl">{reciteTranscription}</div>
            </div>
          )}

          {reciteResult && (
            <motion.div
              className={`rounded-xl p-4 border ${
                reciteResult.accuracy >= 70
                  ? 'bg-emerald-500/5 border-emerald-500/30'
                  : reciteResult.accuracy >= 40
                    ? 'bg-amber-500/5 border-amber-500/30'
                    : 'bg-red-500/5 border-red-500/30'
              }`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  {reciteResult.accuracy >= 70 ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  ) : (
                    <AlertCircle className={`h-5 w-5 ${reciteResult.accuracy >= 40 ? 'text-amber-400' : 'text-red-400'}`} />
                  )}
                  <span className={`text-sm font-semibold ${
                    reciteResult.accuracy >= 70 ? 'text-emerald-400' : reciteResult.accuracy >= 40 ? 'text-amber-400' : 'text-red-400'
                  }`}>
                    {reciteResult.accuracy}% Ketepatan
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Zap className="h-3.5 w-3.5 text-amber-400" />
                  <span className="text-xs font-bold text-amber-400">+{reciteResult.xpEarned} XP</span>
                </div>
              </div>

              <div className="text-right font-arabic leading-[2.5]" dir="rtl">
                {reciteResult.expectedWords.map((word, i) => {
                  const status = reciteResult.wordStatuses?.[i]?.status ?? (reciteResult.matchedWords[i] ? 'correct' : 'wrong')
                  const cls =
                    status === 'correct'
                      ? 'bg-emerald-500/15 text-emerald-300 border-b-2 border-emerald-500'
                      : status === 'partial'
                        ? 'bg-amber-500/15 text-amber-300 border-b-2 border-amber-400'
                        : status === 'wrong'
                          ? 'bg-red-500/15 text-red-300 border-b-2 border-red-500'
                          : 'bg-zinc-800/80 text-zinc-400 border-b-2 border-zinc-600'

                  return (
                    <span
                      key={i}
                      title={
                        reciteResult.wordStatuses?.[i]?.transcribed
                          ? `Didengar: ${reciteResult.wordStatuses[i].transcribed} (${reciteResult.wordStatuses[i].similarity}%)`
                          : 'Tiada padanan (tertinggal)'
                      }
                      className={`inline-block text-lg mx-0.5 px-1.5 rounded ${cls}`}
                    >
                      {word}
                    </span>
                  )
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3 mt-3 text-[10px] text-zinc-400">
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-emerald-500" /> Betul ({reciteResult.correctCount ?? 0})</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-amber-400" /> Separa ({reciteResult.partialCount ?? 0})</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-red-500" /> Salah ({reciteResult.wrongCount ?? 0})</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-zinc-500" /> Tertinggal ({reciteResult.skippedCount ?? 0})</span>
              </div>
            </motion.div>
          )}

          {reciteResult && (
            <div className="mt-3">
              {!audio.aiTajweedFeedback && !audio.isFetchingFeedback && (
                <button
                  type="button"
                  className="w-full py-2.5 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 bg-zinc-900 border border-zinc-800 text-amber-300 hover:border-amber-500/40"
                  onClick={() => {
                    const verse = verses[reciteVerseIdx]
                    if (verse) void audio.fetchAiTajweedFeedback(reciteTranscription || '(tiada transkripsi)', verse.arabic)
                  }}
                >
                  <Brain className="h-3.5 w-3.5" /> Minta Analisis Tajwid AI
                </button>
              )}
              {audio.isFetchingFeedback && (
                <div className="rounded-xl p-3 flex items-center justify-center gap-2 bg-[#0a0a0a] border border-zinc-800">
                  <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                  <span className="text-xs text-zinc-400">Ustaz AI menganalisis tajwid...</span>
                </div>
              )}
              {audio.aiTajweedFeedback && (
                <motion.div
                  className="rounded-xl p-4 bg-[#0a0a0a] border border-amber-500/20"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className="flex items-center gap-1.5 mb-2">
                    <Brain className="h-4 w-4 text-amber-400" />
                    <span className="text-xs font-semibold text-amber-400">Maklum Balas Tajwid AI</span>
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-300">{audio.aiTajweedFeedback}</p>
                </motion.div>
              )}
            </div>
          )}

          <div className="flex justify-between mt-4">
            <button
              type="button"
              className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs bg-[#0a0a0a] border border-zinc-800 text-zinc-300 disabled:opacity-30"
              disabled={reciteVerseIdx <= 0}
              onClick={() => { setReciteVerseIdx(Math.max(0, reciteVerseIdx - 1)); setReciteResult(null); setReciteError(null); setReciteTranscription('') }}
            >
              <ChevronLeft className="h-4 w-4" /> Sebelum
            </button>
            <button
              type="button"
              className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs bg-amber-500/15 border border-amber-500/30 text-amber-300 disabled:opacity-30"
              disabled={reciteVerseIdx >= verses.length - 1}
              onClick={() => { setReciteVerseIdx(Math.min(verses.length - 1, reciteVerseIdx + 1)); setReciteResult(null); setReciteError(null); setReciteTranscription('') }}
            >
              Seterusnya <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )
    }

    return (
      <div className="space-y-4">
        {/* Sub-tab Switcher */}
        <div className="flex gap-1.5 bg-[#0a0a0a] p-1 rounded-xl border border-zinc-800">
          <button
            type="button"
            onClick={() => setReciteSubTab('asr')}
            className={`flex-1 py-2 rounded-lg text-[11px] font-medium border ${
              reciteSubTab === 'asr' ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' : 'text-zinc-400 border-transparent'
            }`}
          >
            Mod Baca (Groq ASR)
          </button>
          <button
            type="button"
            onClick={() => setReciteSubTab('live')}
            className={`flex-1 py-2 rounded-lg text-[11px] font-medium border ${
              reciteSubTab === 'live' ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' : 'text-zinc-400 border-transparent'
            }`}
          >
            Semak Langsung (Pelayar)
          </button>
        </div>

        {reciteSubTab === 'live' ? (
          <RealTimeMistakeDetector />
        ) : (
          <>
            <div className="rounded-xl p-4 text-center bg-[#0a0a0a] border border-zinc-800">
              <Mic className="h-9 w-9 mx-auto mb-2 text-amber-400" />
              <h3 className="text-sm font-semibold text-white">Mod Baca (Recite)</h3>
              <p className="text-xs mt-1 text-zinc-400">
                Rakam bacaan ayat, henti bila selesai, dan dapatkan semakan perkataan-demi-perkataan yang tepat.
              </p>
            </div>

            <h3 className="text-xs font-semibold text-amber-400">Pilih Surah untuk Baca</h3>
            <div className="space-y-1.5">
              {SURAH_LIST.filter(s => s.versesCount <= 30).slice(0, 20).map(surah => (
                <div
                  key={surah.id}
                  className="flex items-center justify-between rounded-xl p-3 cursor-pointer active:scale-[0.98] transition-transform bg-[#0a0a0a] border border-zinc-800 hover:border-amber-500/40"
                  onClick={() => {
                    setSelectedSurah(surah.id)
                    setView('reader')
                    setReciteVerseIdx(0)
                    setReciteResult(null)
                    setReciteError(null)
                    setReciteTranscription('')
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 flex items-center justify-center rounded-lg text-xs font-bold bg-amber-500/15 text-amber-400">{surah.id}</div>
                    <div>
                      <div className="text-sm font-medium text-white">{surah.nameMs}</div>
                      <div className="text-[10px] text-zinc-500">{surah.versesCount} ayat</div>
                    </div>
                  </div>
                  <span className="text-lg font-arabic text-zinc-300">{surah.name}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    )
  }

  // ─── Main Render ────────────────────────────────────────────
  return (
    <div className="flex flex-1 flex-col overflow-hidden px-4 pt-2">
      {!store.focusMode && (
        <QuranHeader
          readingMode={readingMode}
          setReadingMode={setReadingMode}
          setView={setView}
          searchQuery={search.searchQuery}
          setSearchQuery={search.setSearchQuery}
          showSearch={search.showSearch}
          setShowSearch={search.setShowSearch}
          filter={search.filter}
          setFilter={search.setFilter}
          dailyGoal={dailyGoal}
          setDailyGoal={setDailyGoal}
          dailyGoalProgress={dailyGoalProgress}
          pagesReadToday={pagesReadToday}
          versesRead={bookmarksWithVerses.versesRead}
          totalQuranVerses={bookmarksWithVerses.totalQuranVerses}
          khatamJuzCount={bookmarksWithVerses.khatamJuzCount}
          streak={store.streak}
          showStatsBar={readingMode === 'surah' && view === 'list'}
          onOpenVoiceSearch={() => setShowVoiceSearch(true)}
        />
      )}

      <div ref={readerScrollRef} className="qp-scroll flex-1 overflow-y-auto pb-4">
        {readingMode === 'surah' && view === 'list' && (
          <>
            <QuranSearchResults
              showSearch={search.showSearch}
              setShowSearch={search.setShowSearch}
              searchResults={search.searchResults}
              isSearching={search.isSearching}
              searchError={search.searchError}
              openSurah={openSurah}
              setSearchQuery={search.setSearchQuery}
            />
            <QuranSurahList
              filteredSurahs={search.filteredSurahs}
              openSurah={openSurah}
              isSurahBookmarked={(id: number) => store.isSurahBookmarked(id)}
              toggleSurahBookmark={(id: number) => store.toggleSurahBookmark(id)}
            />
          </>
        )}

        {readingMode === 'surah' && view === 'reader' && (
          <QuranVerseView
            selectedSurah={selectedSurah}
            surahInfo={surahInfo}
            verses={verses}
            isLoadingVerses={isLoadingVerses && verses.length === 0}
            verseError={verseError}
            fetchSurahFromApi={(id) => void fetchSurahFromApi(id)}
            showTranslation={showTranslation}
            setShowTranslation={setShowTranslation}
            showEnTranslation={showEnTranslation}
            setShowEnTranslation={setShowEnTranslation}
            showTajwid={showTajwid}
            setShowTajwid={setShowTajwid}
            showWordByWord={showWordByWord}
            setShowWordByWord={setShowWordByWord}
            selectedWord={selectedWord}
            setSelectedWord={setSelectedWord}
            isPlaying={audio.isPlaying}
            currentPlayingAyah={audio.currentPlayingAyah}
            isAudioLoading={audio.isAudioLoading}
            audioError={audio.audioError}
            togglePlay={audio.togglePlay}
            prevAyah={audio.prevAyah}
            nextAyah={audio.nextAyah}
            reciter={audio.reciter}
            setReciter={audio.setReciter}
            playbackSpeed={audio.playbackSpeed}
            setPlaybackSpeed={audio.setPlaybackSpeed}
            repeatMode={audio.repeatMode}
            setRepeatMode={audio.setRepeatMode}
            abRepeatStart={audio.abRepeatStart}
            abRepeatEnd={audio.abRepeatEnd}
            setAbRepeatRange={audio.setAbRepeatRange}
            clearAbRepeat={audio.clearAbRepeat}
            showAudioSettings={audio.showAudioSettings}
            setShowAudioSettings={audio.setShowAudioSettings}
            isVoiceFollowing={audio.isVoiceFollowing}
            voiceFollowAyah={audio.voiceFollowAyah}
            voiceFollowError={audio.voiceFollowError}
            startVoiceFollowing={() => void audio.startVoiceFollowing()}
            stopVoiceFollowing={audio.stopVoiceFollowing}
            currentWordIndex={audio.currentWordIndex}
            goBack={goBack}
            navigateSurah={navigateSurah}
            onSwitchToMushaf={() => setReadingMode('mushaf')}
            isVerseRead={bookmarksWithVerses.isVerseRead}
            toggleVerseRead={bookmarksWithVerses.toggleVerseRead}
            markCurrentViewAsRead={bookmarksWithVerses.markCurrentViewAsRead}
            registerAyahRef={registerAyahRef}
            onScrollToTop={scrollToReaderTop}
            hijriDate={hijriDate}
            readingHistory={readingHistory}
            openSurah={openSurah}
            getJuzProgress={bookmarksWithVerses.getJuzProgress}
          />
        )}

        {readingMode === 'juz' && renderJuzView()}
        {readingMode === 'bookmarks' && renderBookmarksView()}
        {readingMode === 'hafazan' && renderHafazanView()}
        {readingMode === 'recite' && renderReciteView()}

        {readingMode === 'mushaf' && (
          <DigitalMushafView
            mushafPage={mushafPage}
            setMushafPage={setMushafPage}
            selectedSurah={selectedSurah}
            fallbackVerses={verses}
            showTajwid={showTajwid}
            setShowTajwid={setShowTajwid}
            onSwitchToAyatView={(surahId) => {
              setSelectedSurah(surahId)
              setReadingMode('surah')
              setView('reader')
              store.setFocusMode(false)
            }}
            onMarkPageRead={(page) => {
              const alreadyRead = store.isPageRead(page)
              store.markPageRead(page)
              if (!alreadyRead) {
                store.incrementPagesRead(1)
                store.addXp(10)
              }
            }}
          />
        )}
      </div>

      {/* QuranVoiceSearch Modal */}
      <AnimatePresence>
        {showVoiceSearch && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowVoiceSearch(false)} />
            <motion.div
              className="relative w-full max-w-md z-10"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
            >
              <QuranVoiceSearch
                onClose={() => setShowVoiceSearch(false)}
                onSelectResult={(surahId, verseNumber) => {
                  setShowVoiceSearch(false)
                  openSurah(surahId, verseNumber)
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BookOpen, ChevronLeft, ChevronRight, Loader2, AlertCircle, Shield, Target, Sparkles,
} from 'lucide-react'
import { SURAH_LIST, type SurahInfo } from '@/lib/quran-data'
import { buildStudyModeUrl, buildStudyShareText } from '@/lib/quran/study-link'
import { useWakeLock } from '@/hooks/useWakeLock'
import { useQuranReaderStore } from '@/stores/quran-reader-store'
import { apiUrl } from '@/lib/api-client'
import {
  SAJDA_AYAHS,
  type VerseData,
  type Reciter,
  type RepeatMode,
  type TafsirResponse,
} from './types'
import { TAJWID_RULE_LIST } from './tajweed-utils'
import { QuranReaderControls } from './QuranReaderControls'
import { QuranVerseCard } from './QuranVerseCard'
import { QuranVerseModals } from './QuranVerseModals'
import { QuranLandscapeOverlay } from './QuranLandscapeOverlay'
import { QuranAudioBar } from './QuranAudioBar'
import { KuizMiniSurah } from './KuizMiniSurah'

export interface QuranVerseViewProps {
  selectedSurah: number
  surahInfo: SurahInfo | undefined
  verses: VerseData[]
  isLoadingVerses: boolean
  verseError: boolean
  fetchSurahFromApi: (surahId: number) => void
  activeAyah: number
  onActiveAyahChange: (ayahNum: number) => void
  studyModeActive: boolean
  onDismissStudyMode: () => void
  showTranslation: boolean
  setShowTranslation: (v: boolean) => void
  showEnTranslation: boolean
  showTajwid: boolean
  setShowTajwid: (v: boolean) => void
  showWordByWord: boolean
  setShowWordByWord: (v: boolean) => void
  selectedWord: { word: string; verseNum: number; wordIndex: number } | null
  setSelectedWord: (w: { word: string; verseNum: number; wordIndex: number } | null) => void
  isPlaying: boolean
  currentPlayingAyah: number | null
  isAudioLoading: boolean
  audioError: string | null
  isMuallimWaiting: boolean
  muallimRemainingSec: number
  currentAyahRepetition: number
  togglePlay: (ayah?: number) => void
  prevAyah: () => void
  nextAyah: () => void
  reciter: Reciter
  setReciter: (r: Reciter) => void
  playbackSpeed: number
  setPlaybackSpeed: (s: number) => void
  repeatMode: RepeatMode
  setRepeatMode: (m: RepeatMode) => void
  abRepeatStart: number | null
  abRepeatEnd: number | null
  setAbRepeatRange: (start: number | null, end: number | null) => void
  clearAbRepeat: () => void
  showAudioSettings: boolean
  setShowAudioSettings: (v: boolean) => void
  isVoiceFollowing: boolean
  voiceFollowAyah: number | null
  voiceFollowError?: string | null
  startVoiceFollowing: () => void
  stopVoiceFollowing: () => void
  currentWordIndex: number | null
  goBack: () => void
  navigateSurah: (direction: -1 | 1) => void
  onSwitchToMushaf?: () => void
  isVerseRead?: (surahId: number, verseNumber: number) => boolean
  toggleVerseRead?: (surahId: number, verseNumber: number) => void
  markCurrentViewAsRead?: () => void
  registerAyahRef: (verseNumber: number, el: HTMLDivElement | null) => void
  onScrollToTop: () => void
  scrollContainerRef: React.RefObject<HTMLDivElement | null>
  hijriDate: string
  getJuzProgress: (juz: number) => number
}

const AUTO_SCROLL_PX = { perlahan: 0.8, sederhana: 1.8, laju: 3.4 }

export function QuranVerseView(props: QuranVerseViewProps) {
  const {
    selectedSurah, surahInfo, verses, isLoadingVerses, verseError, fetchSurahFromApi,
    activeAyah, onActiveAyahChange, studyModeActive, onDismissStudyMode,
    showTranslation, setShowTranslation, showEnTranslation, showTajwid, setShowTajwid,
    showWordByWord, setShowWordByWord, selectedWord, setSelectedWord,
    isPlaying, currentPlayingAyah, isAudioLoading, audioError,
    isMuallimWaiting, muallimRemainingSec, currentAyahRepetition,
    togglePlay, prevAyah, nextAyah, reciter, setReciter, playbackSpeed, setPlaybackSpeed,
    repeatMode, setRepeatMode, abRepeatStart, abRepeatEnd, setAbRepeatRange, clearAbRepeat,
    showAudioSettings, setShowAudioSettings,
    isVoiceFollowing, voiceFollowAyah, voiceFollowError, startVoiceFollowing, stopVoiceFollowing,
    currentWordIndex, goBack, navigateSurah, onSwitchToMushaf,
    isVerseRead, toggleVerseRead, markCurrentViewAsRead, registerAyahRef,
    onScrollToTop, scrollContainerRef, hijriDate, getJuzProgress,
  } = props

  useWakeLock(true)
  const autoScrollEnabled = useQuranReaderStore((s) => s.autoScrollEnabled)
  const autoScrollSpeed = useQuranReaderStore((s) => s.autoScrollSpeed)
  const setAutoScrollEnabled = useQuranReaderStore((s) => s.setAutoScrollEnabled)
  const landscapeFullscreen = useQuranReaderStore((s) => s.landscapeFullscreen)
  const setLandscapeFullscreen = useQuranReaderStore((s) => s.setLandscapeFullscreen)
  const ayahRepeatCount = useQuranReaderStore((s) => s.ayahRepeatCount)
  const logAyahsRead = useQuranReaderStore((s) => s.logAyahsRead)

  const sajdaData = SAJDA_AYAHS[selectedSurah]
  const [tafsirTarget, setTafsirTarget] = useState<VerseData | null>(null)
  const [tafsirData, setTafsirData] = useState<TafsirResponse | null>(null)
  const [tafsirLoading, setTafsirLoading] = useState(false)
  const [tafsirError, setTafsirError] = useState<string | null>(null)
  const [posterVerse, setPosterVerse] = useState<VerseData | null>(null)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const [showQuiz, setShowQuiz] = useState(false)

  const showToast = useCallback((msg: string) => setToastMsg(msg), [])

  useEffect(() => {
    if (!toastMsg) return
    const t = setTimeout(() => setToastMsg(null), 2800)
    return () => clearTimeout(t)
  }, [toastMsg])

  useEffect(() => {
    if (!autoScrollEnabled || landscapeFullscreen) return
    const step = AUTO_SCROLL_PX[autoScrollSpeed] ?? 1.8
    const timer = setInterval(() => {
      const container = scrollContainerRef.current
      if (!container) return
      if (container.scrollTop + container.clientHeight >= container.scrollHeight - 4) {
        setAutoScrollEnabled(false)
        return
      }
      container.scrollTop += step
    }, 35)
    return () => clearInterval(timer)
  }, [autoScrollEnabled, autoScrollSpeed, landscapeFullscreen, scrollContainerRef, setAutoScrollEnabled])

  const openTafsir = useCallback(async (verse: VerseData) => {
    setTafsirTarget(verse)
    setTafsirData(null)
    setTafsirError(null)
    setTafsirLoading(true)
    try {
      const res = await fetch(apiUrl(`/api/quran/tafsir?surah=${selectedSurah}&ayah=${verse.verseNumber}`))
      const json = await res.json()
      if (!res.ok || !json.success || !json.data) {
        setTafsirError(json.error || 'Tafsir tidak dapat dimuatkan buat masa ini.')
        return
      }
      setTafsirData(json.data as TafsirResponse)
    } catch {
      setTafsirError('Gagal menyambung ke perkhidmatan tafsir.')
    } finally {
      setTafsirLoading(false)
    }
  }, [selectedSurah])

  const handleShareStudyLink = useCallback(async (ayahNumber: number) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    const url = buildStudyModeUrl(selectedSurah, ayahNumber, origin, '/')
    const text = buildStudyShareText(selectedSurah, ayahNumber, url)
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title: 'QuranPulse Study Mode', text, url })
        showToast('Pautan Study Mode dikongsi.')
        return
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url)
        showToast(`Pautan Study Mode disalin (${selectedSurah}:${ayahNumber})`)
        return
      }
    } catch {
      // Fall through to toast notice
    }
    showToast(`Pautan Study Mode: ?tab=quran&surah=${selectedSurah}&ayah=${ayahNumber}&study=1`)
  }, [selectedSurah, showToast])

  const handleToggleVerseRead = useCallback((surahId: number, verseNumber: number) => {
    const alreadyRead = isVerseRead?.(surahId, verseNumber) ?? false
    toggleVerseRead?.(surahId, verseNumber)
    if (!alreadyRead) logAyahsRead(1)
  }, [isVerseRead, toggleVerseRead, logAyahsRead])

  const handleMarkSurahRead = useCallback(() => {
    markCurrentViewAsRead?.()
    if (verses.length > 0) logAyahsRead(verses.length)
    setShowQuiz(true)
    showToast(`Surah ${surahInfo?.nameMs || selectedSurah} ditanda dibaca.`)
  }, [markCurrentViewAsRead, verses.length, logAyahsRead, surahInfo?.nameMs, selectedSurah, showToast])

  const effectiveActiveAyah = currentPlayingAyah ?? voiceFollowAyah ?? activeAyah

  return (
    <>
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[70] max-w-[90vw] px-4 py-2.5 rounded-xl bg-zinc-900 border border-[#d4af37]/45 text-xs text-zinc-100 shadow-xl"
          >
            {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>

      <QuranReaderControls
        selectedSurah={selectedSurah} surahInfo={surahInfo} activeAyah={effectiveActiveAyah}
        studyModeActive={studyModeActive} onDismissStudyMode={onDismissStudyMode}
        showTranslation={showTranslation} setShowTranslation={setShowTranslation}
        showTajwid={showTajwid} setShowTajwid={setShowTajwid}
        showWordByWord={showWordByWord} setShowWordByWord={setShowWordByWord}
        isVoiceFollowing={isVoiceFollowing} startVoiceFollowing={startVoiceFollowing}
        stopVoiceFollowing={stopVoiceFollowing} goBack={goBack} onSwitchToMushaf={onSwitchToMushaf}
        onMarkSurahRead={markCurrentViewAsRead ? handleMarkSurahRead : undefined}
        onShareStudyLink={(a) => void handleShareStudyLink(a)}
        onOpenAudioSettings={() => setShowAudioSettings(true)}
        hijriDate={hijriDate} hasVerses={verses.length > 0}
      />

      {voiceFollowError && (
        <div className="flex items-center gap-2 mb-3 px-3 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{voiceFollowError}</span>
        </div>
      )}

      {showWordByWord && (
        <div className="flex items-center gap-2 mb-3 px-3 py-2.5 rounded-xl bg-[#d4af37]/10 border border-[#d4af37]/25">
          <Sparkles className="h-4 w-4 shrink-0 text-[#d4af37]" />
          <span className="text-xs text-[#d4af37]">
            Mod Kata Demi Kata BM — Ketik perkataan Arab untuk glos Bahasa Melayu (tanpa Rumi).
          </span>
        </div>
      )}

      <div className="rounded-2xl p-4 mb-3 text-center bg-[#0a0a0a] border border-[#d4af37]/25">
        <div className="text-3xl font-arabic mb-1 text-white">{surahInfo?.name}</div>
        <div className="text-xs text-zinc-400">
          {surahInfo?.nameEn} · {surahInfo?.versesCount} Ayat ·{' '}
          {surahInfo?.revelationType === 'Meccan' ? 'Makkiyah' : 'Madaniyyah'} · Juz {surahInfo?.juz.join(', ')}
        </div>
      </div>

      {selectedSurah !== 9 && selectedSurah !== 1 && (
        <div className="text-center mb-3 py-2">
          <p className="text-2xl font-arabic text-[#d4af37]" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</p>
        </div>
      )}

      {showTajwid && (
        <div className="flex flex-wrap gap-x-3 gap-y-1.5 mb-3 p-3 rounded-xl bg-zinc-950 border border-zinc-800">
          {TAJWID_RULE_LIST.map((rule) => (
            <div key={rule.key} className="flex items-center gap-1.5" title={rule.description}>
              <div className="h-2.5 w-2.5 rounded-full" style={{ background: rule.color }} />
              <span className="text-xs text-zinc-300">{rule.label}</span>
            </div>
          ))}
        </div>
      )}

      {isLoadingVerses && (
        <div className="text-center py-8">
          <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#d4af37]" />
          <p className="text-xs mt-2 text-zinc-400">Memuatkan ayat...</p>
        </div>
      )}

      {verseError && !isLoadingVerses && verses.length === 0 && (
        <div className="text-center py-8">
          <AlertCircle className="h-10 w-10 mx-auto mb-3 text-zinc-500" />
          <p className="text-sm text-zinc-400">Gagal memuatkan ayat</p>
          <button type="button" className="mt-3 min-h-[44px] px-4 rounded-xl text-xs bg-[#d4af37]/15 text-[#d4af37] border border-[#d4af37]/30 cursor-pointer" onClick={() => fetchSurahFromApi(selectedSurah)}>
            Cuba Lagi
          </button>
        </div>
      )}

      {!isLoadingVerses && verses.length > 0 && (
        <div className="space-y-3">
          {verses.map((verse) => (
            <QuranVerseCard
              key={verse.verseNumber} selectedSurah={selectedSurah} surahInfo={surahInfo} verse={verse}
              isPlayingAyah={currentPlayingAyah === verse.verseNumber || voiceFollowAyah === verse.verseNumber}
              isHighlightedAyah={studyModeActive && activeAyah === verse.verseNumber}
              isAudioLoading={isAudioLoading} isSajda={Boolean(sajdaData?.ayahs.includes(verse.verseNumber))}
              sajdaType={sajdaData?.types[verse.verseNumber]} showTranslation={showTranslation}
              showEnTranslation={showEnTranslation} showTajwid={showTajwid} showWordByWord={showWordByWord}
              selectedWord={selectedWord} setSelectedWord={setSelectedWord} currentWordIndex={currentWordIndex}
              togglePlay={togglePlay} openTafsir={(v) => void openTafsir(v)} handleShareVerse={setPosterVerse}
              onShareStudyLink={(a) => void handleShareStudyLink(a)} onSelectAyah={onActiveAyahChange}
              isRead={isVerseRead?.(selectedSurah, verse.verseNumber) ?? false}
              onToggleRead={toggleVerseRead ? handleToggleVerseRead : undefined} setAyahRef={registerAyahRef}
            />
          ))}
        </div>
      )}

      {!isLoadingVerses && verses.length === 0 && !verseError && (
        <div className="text-center py-12">
          <BookOpen className="h-12 w-12 mx-auto mb-3 text-zinc-700" />
          <p className="text-sm text-zinc-400">Tiada ayat tempatan untuk {surahInfo?.nameMs}.</p>
        </div>
      )}

      {!isLoadingVerses && verses.length > 0 && (
        <div className="mt-4">
          {showQuiz ? (
            <KuizMiniSurah
              surahId={selectedSurah} mode="surah"
              onComplete={({ score, total }) => showToast(`Kuiz Mini Surah selesai: ${score}/${total}`)}
            />
          ) : (
            <button
              type="button" onClick={() => setShowQuiz(true)}
              className="flex min-h-[48px] w-full items-center justify-between rounded-2xl border border-[#d4af37]/30 bg-[#0a0a0a] px-4 py-3 text-left hover:border-[#d4af37]/60 cursor-pointer"
            >
              <div>
                <div className="text-xs font-semibold text-[#d4af37]">Tamat Membaca Surah?</div>
                <div className="text-xs text-zinc-300">Uji kefahaman dengan Kuiz Mini Surah {surahInfo?.nameMs} (3 soalan)</div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#d4af37]" />
            </button>
          )}
        </div>
      )}

      <div className="flex justify-between gap-2 mt-4">
        <button type="button" className="min-h-[44px] flex items-center gap-1 px-4 rounded-xl text-xs bg-[#0a0a0a] border border-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer" disabled={selectedSurah <= 1} onClick={() => { setShowQuiz(false); navigateSurah(-1); onScrollToTop() }}>
          <ChevronLeft className="h-4 w-4" /> Sebelum
        </button>
        <button type="button" className="min-h-[44px] flex items-center gap-1 px-4 rounded-xl text-xs bg-[#d4af37]/15 border border-[#d4af37]/30 text-[#d4af37] disabled:opacity-30 cursor-pointer" disabled={selectedSurah >= 114} onClick={() => { setShowQuiz(false); navigateSurah(1); onScrollToTop() }}>
          Seterusnya <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {surahInfo && (
        <div className="mt-3 rounded-xl p-3 bg-[#0a0a0a] border border-zinc-800">
          <div className="flex items-center gap-2 mb-1.5">
            <Target className="h-4 w-4 text-[#d4af37]" />
            <span className="text-xs font-semibold text-[#d4af37]">Kemajuan Juz {surahInfo.juz[0]}</span>
          </div>
          <div className="h-2 rounded-full overflow-hidden bg-zinc-900">
            <div className="h-full rounded-full bg-gradient-to-r from-[#b89428] to-[#d4af37]" style={{ width: `${getJuzProgress(surahInfo.juz[0])}%` }} />
          </div>
          <div className="text-xs mt-1 text-zinc-400">{getJuzProgress(surahInfo.juz[0])}% ayat ditanda dibaca</div>
        </div>
      )}

      <div className="mt-3 rounded-xl p-3 text-center bg-zinc-950 border border-zinc-800">
        <div className="flex items-center justify-center gap-1.5 mb-1">
          <Shield className="h-4 w-4 text-emerald-400" />
          <span className="text-xs font-semibold text-emerald-400">Rasm Uthmani &amp; Terjemahan BM (Basmeih) · Tanpa Rumi</span>
        </div>
        <div className="text-xs text-zinc-400">{SURAH_LIST.find((s) => s.id === selectedSurah)?.nameMs} · Offline-First</div>
      </div>

      <QuranAudioBar
        isPlaying={isPlaying} isAudioLoading={isAudioLoading} currentPlayingAyah={currentPlayingAyah}
        versesCount={surahInfo?.versesCount} ayahRepeatCount={ayahRepeatCount}
        currentAyahRepetition={currentAyahRepetition} isMuallimWaiting={isMuallimWaiting}
        muallimRemainingSec={muallimRemainingSec} audioError={audioError} repeatMode={repeatMode}
        prevAyah={prevAyah} nextAyah={nextAyah} togglePlay={() => togglePlay()}
        onOpenSettings={() => setShowAudioSettings(true)}
      />

      <QuranVerseModals
        selectedSurah={selectedSurah} surahInfo={surahInfo} verses={verses}
        tafsirTarget={tafsirTarget} setTafsirTarget={setTafsirTarget} tafsirData={tafsirData}
        tafsirLoading={tafsirLoading} tafsirError={tafsirError} showWordByWord={showWordByWord}
        selectedWord={selectedWord} setSelectedWord={setSelectedWord}
        showAudioSettings={showAudioSettings} setShowAudioSettings={setShowAudioSettings}
        reciter={reciter} setReciter={setReciter} playbackSpeed={playbackSpeed} setPlaybackSpeed={setPlaybackSpeed}
        repeatMode={repeatMode} setRepeatMode={setRepeatMode} abRepeatStart={abRepeatStart}
        abRepeatEnd={abRepeatEnd} setAbRepeatRange={setAbRepeatRange} clearAbRepeat={clearAbRepeat}
        posterVerse={posterVerse} setPosterVerse={setPosterVerse} showToast={showToast}
      />

      <QuranLandscapeOverlay
        open={landscapeFullscreen} onClose={() => setLandscapeFullscreen(false)}
        surahInfo={surahInfo} verses={verses} activeAyah={effectiveActiveAyah}
        onSelectAyah={onActiveAyahChange} isPlaying={isPlaying} isMuallimWaiting={isMuallimWaiting}
        muallimRemainingSec={muallimRemainingSec} togglePlay={togglePlay}
        showTranslation={showTranslation} setShowTranslation={setShowTranslation}
      />
    </>
  )
}

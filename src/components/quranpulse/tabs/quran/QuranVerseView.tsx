'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BookOpen, AlertCircle, Sparkles } from 'lucide-react'
import { AsyncStateView } from '@/components/quranpulse/AsyncStateView'
import type { SurahInfo } from '@/lib/quran-data'
import { buildStudyModeUrl, buildStudyShareText } from '@/lib/quran/study-link'
import { useWakeLock } from '@/hooks/useWakeLock'
import { useQuranReaderStore } from '@/stores/quran-reader-store'
import { apiUrl } from '@/lib/api-client'
import { getAyahSajdahStatus, QF_ATTRIBUTION_TEXT } from '@/lib/malaysia-compliance'
import { type VerseData, type Reciter, type RepeatMode, type TafsirResponse } from './types'
import { TAJWID_RULE_LIST } from './tajweed-utils'
import { QuranReaderControls } from './QuranReaderControls'
import { QuranVerseCard } from './QuranVerseCard'
import { QuranVerseFooter } from './QuranVerseFooter'
import { QuranVerseModals } from './QuranVerseModals'
import { QuranLandscapeOverlay } from './QuranLandscapeOverlay'
import { QuranAudioBar } from './QuranAudioBar'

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
  onActivateStudyMode: () => void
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
  onOpenOfflineAudio?: () => void
  onOpenQuickJump?: () => void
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

interface ExtendedTafsirData extends TafsirResponse {
  text?: string
  resourceName?: string
  tafsirId?: number
  languageNoteMs?: string
  attribution?: string
}

const DEFAULT_TAFSIR_ID = 14 // Tafsir Ibn Kathir (ASWJ bil-ma'thur, legacyV4Available: true)

export function QuranVerseView(props: QuranVerseViewProps) {
  const {
    selectedSurah, surahInfo, verses, isLoadingVerses, verseError, fetchSurahFromApi,
    activeAyah, onActiveAyahChange, studyModeActive, onDismissStudyMode, onActivateStudyMode,
    showTranslation, setShowTranslation, showEnTranslation, showTajwid, setShowTajwid,
    showWordByWord, setShowWordByWord, selectedWord, setSelectedWord,
    isPlaying, currentPlayingAyah, isAudioLoading, audioError,
    isMuallimWaiting, muallimRemainingSec, currentAyahRepetition,
    togglePlay, prevAyah, nextAyah, reciter, setReciter, playbackSpeed, setPlaybackSpeed,
    repeatMode, setRepeatMode, abRepeatStart, abRepeatEnd, setAbRepeatRange, clearAbRepeat,
    showAudioSettings, setShowAudioSettings,
    isVoiceFollowing, voiceFollowAyah, voiceFollowError, startVoiceFollowing, stopVoiceFollowing,
    currentWordIndex, goBack, navigateSurah, onSwitchToMushaf, onOpenOfflineAudio, onOpenQuickJump,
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

  const [tafsirTarget, setTafsirTarget] = useState<VerseData | null>(null)
  const [tafsirData, setTafsirData] = useState<ExtendedTafsirData | null>(null)
  const [tafsirLoading, setTafsirLoading] = useState(false)
  const [tafsirError, setTafsirError] = useState<string | null>(null)
  const [selectedTafsirId, setSelectedTafsirId] = useState<number>(DEFAULT_TAFSIR_ID)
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

  const fetchTafsir = useCallback(async (verse: VerseData, tafsirId: number) => {
    setTafsirTarget(verse)
    setTafsirData(null)
    setTafsirError(null)
    setTafsirLoading(true)
    try {
      const res = await fetch(
        apiUrl(`/api/quran/tafsir?surah=${selectedSurah}&ayah=${verse.verseNumber}&tafsirId=${tafsirId}`)
      )
      const json = await res.json()
      if (!res.ok || !json.success || !json.data) {
        setTafsirError(json.error || 'Tafsir tidak dapat dimuatkan buat masa ini.')
        return
      }
      const payload = json.data as ExtendedTafsirData
      setTafsirData({
        ...payload,
        languageNoteMs:
          typeof json.languageNoteMs === 'string' ? json.languageNoteMs : undefined,
        attribution:
          typeof json.attribution === 'string' ? json.attribution : QF_ATTRIBUTION_TEXT,
      })
    } catch {
      setTafsirError('Gagal menyambung ke perkhidmatan tafsir.')
    } finally {
      setTafsirLoading(false)
    }
  }, [selectedSurah])

  const openTafsir = useCallback((verse: VerseData) => {
    void fetchTafsir(verse, selectedTafsirId)
  }, [fetchTafsir, selectedTafsirId])

  const handleChangeTafsirId = useCallback((nextId: number) => {
    setSelectedTafsirId(nextId)
    if (tafsirTarget) {
      void fetchTafsir(tafsirTarget, nextId)
    }
  }, [tafsirTarget, fetchTafsir])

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
    } catch { /* fall through */ }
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
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[70] max-w-[90vw] px-4 py-2.5 rounded-xl text-xs shadow-xl"
            style={{ background: 'var(--qp-card-bg, #0a0a0a)', border: '1px solid color-mix(in srgb, var(--qp-gold) 45%, transparent)', color: 'var(--qp-text, #f4f4f5)' }}
          >
            {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>

      <QuranReaderControls
        selectedSurah={selectedSurah} surahInfo={surahInfo} activeAyah={effectiveActiveAyah}
        studyModeActive={studyModeActive} onDismissStudyMode={onDismissStudyMode} onActivateStudyMode={onActivateStudyMode}
        showTranslation={showTranslation} setShowTranslation={setShowTranslation}
        showTajwid={showTajwid} setShowTajwid={setShowTajwid}
        showWordByWord={showWordByWord} setShowWordByWord={setShowWordByWord}
        isPlaying={isPlaying} isAudioLoading={isAudioLoading} togglePlay={togglePlay}
        isVoiceFollowing={isVoiceFollowing} startVoiceFollowing={startVoiceFollowing}
        stopVoiceFollowing={stopVoiceFollowing} goBack={goBack} onSwitchToMushaf={onSwitchToMushaf}
        onOpenOfflineAudio={onOpenOfflineAudio} onOpenQuickJump={onOpenQuickJump}
        onMarkSurahRead={markCurrentViewAsRead ? handleMarkSurahRead : undefined}
        onShareStudyLink={(a) => void handleShareStudyLink(a)}
        onOpenAudioSettings={() => setShowAudioSettings(true)}
        hijriDate={hijriDate} hasVerses={verses.length > 0}
      />

      {voiceFollowError && (
        <div className="flex items-center gap-2 mb-3 px-3 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{voiceFollowError}</span>
        </div>
      )}

      {showWordByWord && (
        <div className="flex items-center gap-2 mb-3 px-3 py-2.5 rounded-xl text-xs" style={{ background: 'color-mix(in srgb, var(--qp-gold) 12%, transparent)', border: '1px solid color-mix(in srgb, var(--qp-gold) 30%, transparent)', color: 'var(--qp-gold, #d4af37)' }}>
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>Mod Kata Demi Kata BM — Ketik perkataan Arab untuk glos Bahasa Melayu (tanpa Rumi).</span>
        </div>
      )}

      <div className="glass-v7 rounded-2xl p-4 mb-3 text-center" style={{ background: 'var(--qp-card-bg, #0a0a0a)', border: '1px solid color-mix(in srgb, var(--qp-gold) 30%, transparent)' }}>
        <div className="text-3xl font-arabic mb-1" style={{ color: 'var(--qp-text, #f4f4f5)' }}>{surahInfo?.name}</div>
        <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
          {surahInfo?.nameEn} · {surahInfo?.versesCount} Ayat · {surahInfo?.revelationType === 'Meccan' ? 'Makkiyah' : 'Madaniyyah'} · Juz {surahInfo?.juz.join(', ')}
        </div>
      </div>

      {selectedSurah !== 9 && selectedSurah !== 1 && (
        <div className="text-center mb-3 py-2">
          <p className="text-2xl font-arabic" style={{ color: 'var(--qp-gold, #d4af37)' }} dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</p>
        </div>
      )}

      {showTajwid && (
        <div className="flex flex-wrap gap-x-3 gap-y-1.5 mb-3 p-3 rounded-xl" style={{ background: 'var(--qp-bg-medium, #0a0a0a)', border: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}>
          {TAJWID_RULE_LIST.map((rule) => (
            <div key={rule.key} className="flex items-center gap-1.5" title={rule.description}>
              <div className="h-2.5 w-2.5 rounded-full" style={{ background: rule.color }} />
              <span className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>{rule.label}</span>
            </div>
          ))}
        </div>
      )}

      {isLoadingVerses && (
        <AsyncStateView
          state={{ status: 'loading', label: 'Memuatkan ayat...' }}
          compact
          className="my-4"
        />
      )}

      {verseError && !isLoadingVerses && verses.length === 0 && (
        <AsyncStateView
          state={{
            status: 'error',
            message: 'Gagal memuatkan ayat',
            onRetry: () => fetchSurahFromApi(selectedSurah),
          }}
          compact
          className="my-4"
        />
      )}

      {!isLoadingVerses && verses.length > 0 && (
        <div className="space-y-3">
          {verses.map((verse) => {
            const sajdahStatus = getAyahSajdahStatus(`${selectedSurah}:${verse.verseNumber}`).status
            return (
            <QuranVerseCard
              key={verse.verseNumber} selectedSurah={selectedSurah} surahInfo={surahInfo} verse={verse}
              isPlayingAyah={currentPlayingAyah === verse.verseNumber || voiceFollowAyah === verse.verseNumber}
              isHighlightedAyah={studyModeActive && activeAyah === verse.verseNumber}
              isAudioLoading={isAudioLoading} isSajda={sajdahStatus === 'sunnah_tilawah'}
              sajdaType={sajdahStatus === 'sunnah_tilawah' ? 'sunnah' : undefined} showTranslation={showTranslation}
              showEnTranslation={showEnTranslation} showTajwid={showTajwid} showWordByWord={showWordByWord}
              selectedWord={selectedWord} setSelectedWord={setSelectedWord}
              // Word highlight only applies to the currently playing ayah — passing null
              // to the rest keeps React.memo shallow-compare effective (TUGAS-15).
              currentWordIndex={currentPlayingAyah === verse.verseNumber ? currentWordIndex : null}
              togglePlay={togglePlay} openTafsir={openTafsir} handleShareVerse={setPosterVerse}
              onShareStudyLink={handleShareStudyLink} onSelectAyah={onActiveAyahChange}
              isRead={isVerseRead?.(selectedSurah, verse.verseNumber) ?? false}
              onToggleRead={toggleVerseRead ? handleToggleVerseRead : undefined} setAyahRef={registerAyahRef}
            />
            )
          })}
        </div>
      )}

      {!isLoadingVerses && verses.length === 0 && !verseError && (
        <div className="text-center py-12">
          <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-40" />
          <p className="text-sm" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Tiada ayat tempatan untuk {surahInfo?.nameMs}.</p>
        </div>
      )}

      <QuranVerseFooter
        selectedSurah={selectedSurah} surahInfo={surahInfo} hasVerses={verses.length > 0}
        isLoadingVerses={isLoadingVerses} showQuiz={showQuiz} setShowQuiz={setShowQuiz}
        onQuizComplete={(score, total) => showToast(`Kuiz Mini Surah selesai: ${score}/${total}`)}
        navigateSurah={navigateSurah} onScrollToTop={onScrollToTop} getJuzProgress={getJuzProgress}
      />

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
        tafsirLoading={tafsirLoading} tafsirError={tafsirError}
        selectedTafsirId={selectedTafsirId} onChangeTafsirId={handleChangeTafsirId}
        showWordByWord={showWordByWord}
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

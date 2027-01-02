'use client'

import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import dynamic from 'next/dynamic'
import { getSurahName } from '@/lib/quran-data'
import { jakimService } from '@/lib/jakim-service'
import { parseStudyLinkSearch } from '@/lib/quran/study-link'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useQuranReaderStore } from '@/stores/quran-reader-store'
import { getMalaysiaWallDate } from '../malaysia-time'
import { useQuranSurahLoader } from './quran/useQuranSurahLoader'
import { useQuranSearch } from './quran/useQuranSearch'
import { useQuranAudio } from './quran/useQuranAudio'
import { useQuranBookmarks } from './quran/useQuranBookmarks'
import { QuranHeader } from './quran/QuranHeader'
import { QuranSurahList } from './quran/QuranSurahList'
import { QuranVerseView } from './quran/QuranVerseView'
import { QuranSearchResults } from './quran/QuranSearchResults'
import { QuranJuzView } from './quran/QuranJuzView'
import { QuranBookmarksView } from './quran/QuranBookmarksView'
import { QuranHafazanView } from './quran/QuranHafazanView'
import { QuranReciteView } from './quran/QuranReciteView'
import { QuranModals } from './quran/QuranModals'
import { QuranQuickJumpModal } from './quran/QuranQuickJumpModal'
import { QuranListQuickBar } from './quran/QuranListQuickBar'
import type { ReadingMode, HafazanPhase } from './quran/types'

const DigitalMushafView = dynamic(
  () => import('./quran/DigitalMushafView').then((m) => m.DigitalMushafView),
  { ssr: false }
)
const MushafScannerModal = dynamic(
  () => import('./quran/MushafScannerModal').then((m) => m.MushafScannerModal),
  { ssr: false }
)
const FahamiSolatView = dynamic(
  () => import('./quran/FahamiSolatView').then((m) => m.FahamiSolatView),
  { ssr: false }
)
const KhatamStudioModal = dynamic(
  () => import('./quran/KhatamStudioModal').then((m) => m.KhatamStudioModal),
  { ssr: false }
)

function computeHijriDateLabel(): string {
  if (typeof window === 'undefined') return ''
  const h = jakimService.gregorianToHijri(getMalaysiaWallDate())
  return `${h.day} ${h.monthNameMs} ${h.year}H`
}

export function QuranTab() {
  // Narrow selectors (TUGAS-15): only the values this tab renders + stable actions.
  const lastReadSurah = useQuranPulseStore((s) => s.lastReadSurah)
  const lastReadAyah = useQuranPulseStore((s) => s.lastReadAyah)
  const lastReadSurahName = useQuranPulseStore((s) => s.lastReadSurahName)
  const focusMode = useQuranPulseStore((s) => s.focusMode)
  const setLastReadAction = useQuranPulseStore((s) => s.setLastRead)
  const incrementPagesRead = useQuranPulseStore((s) => s.incrementPagesRead)
  const addXpAction = useQuranPulseStore((s) => s.addXp)
  const openUstazWithPrompt = useQuranPulseStore((s) => s.openUstazWithPrompt)
  const setFocusModeAction = useQuranPulseStore((s) => s.setFocusMode)
  const isPageReadSel = useQuranPulseStore((s) => s.isPageRead)
  const markPageReadAction = useQuranPulseStore((s) => s.markPageRead)
  const isSurahBookmarkedSel = useQuranPulseStore((s) => s.isSurahBookmarked)
  const toggleSurahBookmarkAction = useQuranPulseStore((s) => s.toggleSurahBookmark)
  const readerStore = useQuranReaderStore()

  const [readingMode, setReadingMode] = useState<ReadingMode>('surah')
  const [view, setView] = useState<'list' | 'reader'>('list')
  const [selectedSurah, setSelectedSurah] = useState(() => lastReadSurah ?? readerStore.lastReadSurah ?? 1)
  const [activeAyah, setActiveAyah] = useState(() => lastReadAyah || readerStore.lastReadAyah || 1)
  const [pendingScrollAyah, setPendingScrollAyah] = useState<number | null>(null)
  const [studyModeActive, setStudyModeActive] = useState(false)
  const [mushafPage, setMushafPage] = useState(1)
  const [selectedJuz, setSelectedJuz] = useState<number | null>(null)
  const [showVoiceSearch, setShowVoiceSearch] = useState(false)
  const [showOfflineManager, setShowOfflineManager] = useState(false)
  const [showQuickJump, setShowQuickJump] = useState(false)
  const [showMushafScanner, setShowMushafScanner] = useState(false)
  const [showShazamCard, setShowShazamCard] = useState(false)
  const [showFahamiSolat, setShowFahamiSolat] = useState(false)
  const [showKhatamStudio, setShowKhatamStudio] = useState(false)
  const [showTranslation, setShowTranslation] = useState(true)
  const [showTajwid, setShowTajwid] = useState(false)
  const [showWordByWord, setShowWordByWord] = useState(false)
  const [selectedWord, setSelectedWord] = useState<{ word: string; verseNum: number; wordIndex: number } | null>(null)
  const [hafazanPhase, setHafazanPhase] = useState<HafazanPhase>('select')

  const hijriDate = useMemo(() => computeHijriDateLabel(), [])
  const ayahRefs = useRef<Record<number, HTMLDivElement | null>>({})
  const readerScrollRef = useRef<HTMLDivElement>(null)
  const deepLinkAppliedRef = useRef(false)

  const search = useQuranSearch()
  const { verses, isLoadingVerses, verseError, fetchSurahFromApi } = useQuranSurahLoader(selectedSurah)
  const bookmarksWithVerses = useQuranBookmarks({ selectedSurah, verses })
  const audio = useQuranAudio({ selectedSurah, setSelectedSurah, verses, ayahRefs })
  const surahInfo = getSurahName(selectedSurah)

  const registerAyahRef = useCallback((verseNumber: number, el: HTMLDivElement | null) => {
    ayahRefs.current[verseNumber] = el
  }, [])
  const scrollToReaderTop = useCallback(() => {
    readerScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  // Keyboard shortcut '/' for Quran Quick-Jump Modal (Ctrl+K/Cmd+K owned by AppShell QuickActionsBar)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return
      e.preventDefault()
      setShowQuickJump((prev) => !prev)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // Precise scroll to exact target/last-read ayah once verses are mounted
  useEffect(() => {
    if (view !== 'reader' || readingMode !== 'surah' || pendingScrollAyah === null || verses.length === 0) return
    const targetNode = ayahRefs.current[pendingScrollAyah]
    if (!targetNode) return
    const timer = setTimeout(() => {
      targetNode.scrollIntoView({ behavior: 'smooth', block: 'center' })
      setPendingScrollAyah(null)
    }, 120)
    return () => clearTimeout(timer)
  }, [view, readingMode, pendingScrollAyah, verses])

  // Parse deep-link Study Mode URL (?tab=quran&surah=X&ayah=Y&study=1) on mount
  useEffect(() => {
    if (deepLinkAppliedRef.current || typeof window === 'undefined') return
    const parsed = parseStudyLinkSearch(window.location.search)
    if (!parsed) return
    deepLinkAppliedRef.current = true
    const timer = setTimeout(() => {
      setSelectedSurah(parsed.surah)
      setActiveAyah(parsed.ayah)
      setReadingMode('surah')
      setView('reader')
      setPendingScrollAyah(parsed.ayah)
      if (parsed.studyMode) {
        setStudyModeActive(true)
        setShowTranslation(true)
        setShowWordByWord(true)
      }
      setLastReadAction(parsed.surah, parsed.ayah)
      readerStore.setLastReadPosition(parsed.surah, parsed.ayah)
    }, 0)
    return () => clearTimeout(timer)
  }, [setLastReadAction, readerStore])

  const handleActiveAyahChange = useCallback(
    (ayahNum: number) => {
      setActiveAyah(ayahNum)
      setLastReadAction(selectedSurah, ayahNum)
      readerStore.setLastReadPosition(selectedSurah, ayahNum)
    },
    [selectedSurah, setLastReadAction, readerStore]
  )

  const openSurah = useCallback(
    (id: number, targetVerse?: number) => {
      const resolvedAyah = targetVerse ?? (readerStore.lastReadSurah === id ? readerStore.lastReadAyah : 1)
      setSelectedSurah(id)
      setActiveAyah(resolvedAyah)
      setReadingMode('surah')
      setView('reader')
      setPendingScrollAyah(resolvedAyah > 1 ? resolvedAyah : null)
      setLastReadAction(id, resolvedAyah)
      readerStore.setLastReadPosition(id, resolvedAyah)
      incrementPagesRead(1)
      addXpAction(5)
    },
    [readerStore, setLastReadAction, incrementPagesRead, addXpAction]
  )

  const goBack = useCallback(() => {
    audio.resetAudio()
    readerStore.setAutoScrollEnabled(false)
    setView('list')
  }, [audio, readerStore])

  const navigateSurah = useCallback(
    (direction: -1 | 1) => {
      const next = selectedSurah + direction
      if (next >= 1 && next <= 114) {
        setSelectedSurah(next)
        setActiveAyah(1)
        setPendingScrollAyah(null)
        setLastReadAction(next, 1)
        readerStore.setLastReadPosition(next, 1)
        readerScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      }
    },
    [selectedSurah, setLastReadAction, readerStore]
  )

  const resumeSurahId = readerStore.lastReadUpdatedAt > 0 ? readerStore.lastReadSurah : (lastReadSurah ?? 1)
  const resumeAyahNum = readerStore.lastReadUpdatedAt > 0 ? readerStore.lastReadAyah : (lastReadSurah ? lastReadAyah : 1)
  const resumeSurahName = getSurahName(resumeSurahId)?.nameMs || lastReadSurahName || 'Al-Fatihah'

  return (
    <div className="flex flex-1 flex-col overflow-hidden px-4 pt-2">
      {!focusMode && view === 'list' && readingMode !== 'mushaf' && (
        <QuranListQuickBar
          resumeSurahId={resumeSurahId}
          resumeAyahNum={resumeAyahNum}
          resumeSurahName={resumeSurahName}
          showShazamCard={showShazamCard}
          showFahamiSolat={showFahamiSolat}
          onOpenSurah={openSurah}
          onOpenMushafScanner={() => setShowMushafScanner(true)}
          onToggleShazam={() => setShowShazamCard((prev) => !prev)}
          onToggleFahamiSolat={() => setShowFahamiSolat((prev) => !prev)}
          onOpenKhatamStudio={() => setShowKhatamStudio(true)}
        />
      )}

      {!focusMode && view !== 'reader' && readingMode !== 'mushaf' && (
        <QuranHeader
          readingMode={readingMode} setReadingMode={setReadingMode} setView={setView}
          searchQuery={search.searchQuery} setSearchQuery={search.setSearchQuery}
          showSearch={search.showSearch} setShowSearch={search.setShowSearch}
          filter={search.filter} setFilter={search.setFilter}
          showStatsBar={readingMode === 'surah' && view === 'list'}
          onOpenVoiceSearch={() => setShowVoiceSearch(true)}
          onOpenQuickJump={() => setShowQuickJump(true)}
          onOpenOfflineAudio={() => setShowOfflineManager(true)}
          onOpenUstazAI={() =>
            openUstazWithPrompt(`Saya sedang membaca Surah ${surahInfo?.nameMs || 'Al-Fatihah'}. Boleh terangkan ringkasan tema dan pengajaran utamanya?`)
          }
        />
      )}

      <div ref={readerScrollRef} className="qp-scroll flex-1 overflow-y-auto pb-4 scroll-pt-16">
        {readingMode === 'surah' && view === 'list' && showFahamiSolat && (
          <FahamiSolatView onBack={() => setShowFahamiSolat(false)} />
        )}

        {readingMode === 'surah' && view === 'list' && !showFahamiSolat && (
          <>
            <QuranSearchResults
              showSearch={search.showSearch} setShowSearch={search.setShowSearch}
              searchResults={search.searchResults} isSearching={search.isSearching}
              searchError={search.searchError} openSurah={openSurah} setSearchQuery={search.setSearchQuery}
            />
            <QuranSurahList
              filteredSurahs={search.filteredSurahs} openSurah={openSurah}
              isSurahBookmarked={(id) => isSurahBookmarkedSel(id)}
              toggleSurahBookmark={(id) => toggleSurahBookmarkAction(id)}
            />
          </>
        )}

        {readingMode === 'surah' && view === 'reader' && (
          <QuranVerseView
            selectedSurah={selectedSurah} surahInfo={surahInfo} verses={verses}
            isLoadingVerses={isLoadingVerses} verseError={verseError}
            fetchSurahFromApi={(id) => void fetchSurahFromApi(id)}
            activeAyah={activeAyah} onActiveAyahChange={handleActiveAyahChange}
            studyModeActive={studyModeActive}
            onDismissStudyMode={() => setStudyModeActive(false)}
            onActivateStudyMode={() => setStudyModeActive(true)}
            showTranslation={showTranslation} setShowTranslation={setShowTranslation}
            showEnTranslation={false} showTajwid={showTajwid} setShowTajwid={setShowTajwid}
            showWordByWord={showWordByWord} setShowWordByWord={setShowWordByWord}
            selectedWord={selectedWord} setSelectedWord={setSelectedWord}
            isPlaying={audio.isPlaying} currentPlayingAyah={audio.currentPlayingAyah}
            isAudioLoading={audio.isAudioLoading} audioError={audio.audioError}
            isMuallimWaiting={audio.isMuallimWaiting} muallimRemainingSec={audio.muallimRemainingSec}
            currentAyahRepetition={audio.currentAyahRepetition}
            togglePlay={audio.togglePlay} prevAyah={audio.prevAyah} nextAyah={audio.nextAyah}
            reciter={audio.reciter} setReciter={audio.setReciter}
            playbackSpeed={audio.playbackSpeed} setPlaybackSpeed={audio.setPlaybackSpeed}
            repeatMode={audio.repeatMode} setRepeatMode={audio.setRepeatMode}
            abRepeatStart={audio.abRepeatStart} abRepeatEnd={audio.abRepeatEnd}
            setAbRepeatRange={audio.setAbRepeatRange} clearAbRepeat={audio.clearAbRepeat}
            showAudioSettings={audio.showAudioSettings} setShowAudioSettings={audio.setShowAudioSettings}
            isVoiceFollowing={audio.isVoiceFollowing} voiceFollowAyah={audio.voiceFollowAyah}
            voiceFollowError={audio.voiceFollowError}
            startVoiceFollowing={() => void audio.startVoiceFollowing()}
            stopVoiceFollowing={audio.stopVoiceFollowing} currentWordIndex={audio.currentWordIndex}
            goBack={goBack} navigateSurah={navigateSurah}
            onSwitchToMushaf={() => setReadingMode('mushaf')}
            onOpenOfflineAudio={() => setShowOfflineManager(true)}
            onOpenQuickJump={() => setShowQuickJump(true)}
            isVerseRead={bookmarksWithVerses.isVerseRead}
            toggleVerseRead={bookmarksWithVerses.toggleVerseRead}
            markCurrentViewAsRead={bookmarksWithVerses.markCurrentViewAsRead}
            registerAyahRef={registerAyahRef} onScrollToTop={scrollToReaderTop}
            scrollContainerRef={readerScrollRef} hijriDate={hijriDate}
            getJuzProgress={bookmarksWithVerses.getJuzProgress}
          />
        )}

        {readingMode === 'juz' && (
          <QuranJuzView
            selectedJuz={selectedJuz} setSelectedJuz={setSelectedJuz}
            openSurah={openSurah} getJuzProgress={bookmarksWithVerses.getJuzProgress}
            onSelectJuzXp={() => addXpAction(3)}
          />
        )}

        {readingMode === 'bookmarks' && <QuranBookmarksView openSurah={openSurah} />}

        {readingMode === 'hafazan' && (
          <QuranHafazanView
            view={view} setView={setView} selectedSurah={selectedSurah} setSelectedSurah={setSelectedSurah}
            surahInfo={surahInfo} verses={verses} hafazanPhase={hafazanPhase} setHafazanPhase={setHafazanPhase}
          />
        )}

        {readingMode === 'recite' && (
          <QuranReciteView
            view={view} setView={setView} selectedSurah={selectedSurah} setSelectedSurah={setSelectedSurah}
            surahInfo={surahInfo} verses={verses} goBack={goBack}
            aiTajweedFeedback={audio.aiTajweedFeedback} isFetchingFeedback={audio.isFetchingFeedback}
            fetchAiTajweedFeedback={audio.fetchAiTajweedFeedback}
          />
        )}

        {readingMode === 'mushaf' && (
          <DigitalMushafView
            mushafPage={mushafPage} setMushafPage={setMushafPage}
            selectedSurah={selectedSurah} fallbackVerses={verses}
            showTajwid={showTajwid} setShowTajwid={setShowTajwid}
            onSwitchToAyatView={(surahId) => {
              setSelectedSurah(surahId)
              setReadingMode('surah')
              setView('reader')
              setFocusModeAction(false)
            }}
            onBackToList={() => {
              setReadingMode('surah')
              setView('list')
              setFocusModeAction(false)
            }}
            onMarkPageRead={(page) => {
              const alreadyRead = isPageReadSel(page)
              markPageReadAction(page)
              if (!alreadyRead) {
                incrementPagesRead(1)
                addXpAction(10)
                readerStore.logAyahsRead(15)
              }
            }}
          />
        )}
      </div>

      <QuranModals
        showOfflineManager={showOfflineManager} setShowOfflineManager={setShowOfflineManager}
        showVoiceSearch={showVoiceSearch} setShowVoiceSearch={setShowVoiceSearch}
        reciter={audio.reciter} setReciter={audio.setReciter} openSurah={openSurah}
      />

      <QuranQuickJumpModal
        open={showQuickJump} onClose={() => setShowQuickJump(false)}
        onJumpSurahAyah={(surahId, ayahNum) => openSurah(surahId, ayahNum)}
        onJumpJuz={(juzNum) => { setSelectedJuz(juzNum); setReadingMode('juz'); setView('list') }}
        onJumpMushafPage={(pageNum) => { setMushafPage(pageNum); setReadingMode('mushaf'); setView('list') }}
      />
      {showMushafScanner && (
        <MushafScannerModal
          isOpen={showMushafScanner}
          onClose={() => setShowMushafScanner(false)}
          onOpenMushafPage={(page) => { setMushafPage(page); setReadingMode('mushaf'); setView('list') }}
          onOpenVerse={(surahId, ayahNum) => openSurah(surahId, ayahNum)}
        />
      )}
      {showKhatamStudio && (
        <KhatamStudioModal
          open={showKhatamStudio}
          onClose={() => setShowKhatamStudio(false)}
          onOpenSurah={(surahId, ayahNum) => openSurah(surahId, ayahNum)}
          onOpenOfflineAudio={() => setShowOfflineManager(true)}
        />
      )}
    </div>
  )
}

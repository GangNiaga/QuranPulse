'use client'

import { useState, useCallback, useMemo, useRef, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MessageCircle,
  Link2,
  PenTool,
  Volume2,
  AlertTriangle,
  Loader2,
  Brain,
  GraduationCap,
  ChevronDown,
  Wrench,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { apiUrl } from '@/lib/api-client'
import { resolveHijaiyahAudioUrl } from '@/lib/hijaiyah-audio'
import {
  IQRA_BOOK_THEMES,
  TOTAL_IQRA_PAGES,
  type IqraProgressStatus,
} from '@/lib/iqra-book-data'
import {
  DEFAULT_IQRA_PROFILE_ID,
  getProfileProgress,
  useIqraProgressStore,
} from '@/lib/iqra-progress-store'
import {
  addStudentProfile,
  loadKelasMengajiState,
  recordTasmikSession,
  saveKelasMengajiState,
  type KelasStudent,
  type LearnerProfileType,
} from '@/lib/kelas-mengaji-store'
import {
  type IqraSubTab,
  type PracticeMode,
  type LetterFilter,
  type BadgeCtx,
  ENHANCED_LETTERS,
  TAJWID_CATEGORIES,
  HAFAZAN_SURAHS,
  BADGES,
  MAKHRAJ_DATA,
} from './iqra/types'
import { IqraHeader } from './iqra/IqraHeader'
import { IqraBelajarView } from './iqra/views/IqraBelajarView'
import { IqraProgressCardModal } from './iqra/IqraProgressCardModal'

function IqraSubLoader() {
  return (
    <div
      className="flex items-center justify-center py-10 text-xs"
      style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
    >
      <Loader2
        className="mr-2 h-4 w-4 animate-spin"
        style={{ color: 'var(--qp-gold, #d4af37)' }}
      />
      Memuatkan latihan...
    </div>
  )
}

const LetterDetailModal = dynamic(
  () => import('./iqra/modals/LetterDetailModal').then((m) => m.LetterDetailModal),
  { ssr: false }
)
const IqraAITutorModal = dynamic(
  () => import('./iqra/modals/IqraAITutorModal').then((m) => m.IqraAITutorModal),
  { ssr: false }
)
const IqraLatihanView = dynamic(
  () => import('./iqra/views/IqraLatihanView').then((m) => m.IqraLatihanView),
  { ssr: false, loading: () => <IqraSubLoader /> }
)
const IqraTajwidView = dynamic(
  () => import('./iqra/views/IqraTajwidView').then((m) => m.IqraTajwidView),
  { ssr: false, loading: () => <IqraSubLoader /> }
)
const IqraHafazanView = dynamic(
  () => import('./iqra/views/IqraHafazanView').then((m) => m.IqraHafazanView),
  { ssr: false, loading: () => <IqraSubLoader /> }
)
const IqraKelasMengajiView = dynamic(
  () => import('./iqra/views/IqraKelasMengajiView').then((m) => m.IqraKelasMengajiView),
  { ssr: false, loading: () => <IqraSubLoader /> }
)
const IqraConnectedForms = dynamic(
  () => import('./iqra/IqraConnectedForms').then((m) => m.IqraConnectedForms),
  { ssr: false, loading: () => <IqraSubLoader /> }
)
const IqraStrokeAnimation = dynamic(
  () => import('./iqra/IqraStrokeAnimation').then((m) => m.IqraStrokeAnimation),
  { ssr: false, loading: () => <IqraSubLoader /> }
)
const IqraMakhrajDiagram = dynamic(() => import('./iqra/IqraMakhrajDiagram'), { ssr: false })
const KuizMiniSurah = dynamic(
  () => import('./quran/KuizMiniSurah').then((m) => m.KuizMiniSurah),
  { ssr: false }
)

export function IqraTab() {
  const iqraBook = useQuranPulseStore((s) => s.iqraBook)
  const iqraPage = useQuranPulseStore((s) => s.iqraPage)
  const setIqraBook = useQuranPulseStore((s) => s.setIqraBook)
  const setIqraPage = useQuranPulseStore((s) => s.setIqraPage)
  const xp = useQuranPulseStore((s) => s.xp)
  const streak = useQuranPulseStore((s) => s.streak)
  const addXp = useQuranPulseStore((s) => s.addXp)
  const iqraCompletedPages = useQuranPulseStore((s) => s.iqraCompletedPages)
  const markIqraPageComplete = useQuranPulseStore((s) => s.markIqraPageComplete)
  const iqraTajwidMastered = useQuranPulseStore((s) => s.iqraTajwidMastered)
  const toggleTajwidRuleMastered = useQuranPulseStore((s) => s.toggleTajwidRuleMastered)
  const iqraHafazanProgress = useQuranPulseStore((s) => s.iqraHafazanProgress)
  const updateIqraHafazanProgress = useQuranPulseStore((s) => s.updateIqraHafazanProgress)
  const setLastRead = useQuranPulseStore((s) => s.setLastRead)
  const setActiveTab = useQuranPulseStore((s) => s.setActiveTab)

  // Full Iqra' 1–6 Book Progress Store (scoped to Beta7 Kelas Mengaji student profiles)
  const activeProfileId = useIqraProgressStore((s) => s.activeProfileId)
  const paperTheme = useIqraProgressStore((s) => s.paperTheme)
  const profilesMap = useIqraProgressStore((s) => s.profiles)
  const setActiveProfileId = useIqraProgressStore((s) => s.setActiveProfileId)
  const setPaperTheme = useIqraProgressStore((s) => s.setPaperTheme)
  const setProfilePosition = useIqraProgressStore((s) => s.setProfilePosition)
  const markProfilePageComplete = useIqraProgressStore((s) => s.markPageComplete)
  const toggleProfileStuckCell = useIqraProgressStore((s) => s.toggleStuckCell)
  const clearProfileStuckForPage = useIqraProgressStore((s) => s.clearStuckForPage)
  const clearProfileAllStuckCells = useIqraProgressStore((s) => s.clearAllStuckCells)
  const markProfileEbtaPassed = useIqraProgressStore((s) => s.markEbtaPassed)
  const addProfileProgressRecord = useIqraProgressStore((s) => s.addProgressRecord)
  const deleteProfileProgressRecord = useIqraProgressStore((s) => s.deleteProgressRecord)

  const [kelasStudents, setKelasStudents] = useState<KelasStudent[]>(() =>
    typeof window !== 'undefined' ? loadKelasMengajiState().students : []
  )
  const [progressCardOpen, setProgressCardOpen] = useState(false)
  const [progressCardBook, setProgressCardBook] = useState(iqraBook)
  const [progressCardPage, setProgressCardPage] = useState(iqraPage)
  const [progressCardStuck, setProgressCardStuck] = useState(0)
  const [readerRequestedKey, setReaderRequestedKey] = useState(0)

  const [subTab, setSubTab] = useState<IqraSubTab>('belajar')
  const [letterFilter, setLetterFilter] = useState<LetterFilter>('all')
  const [showToolsTray, setShowToolsTray] = useState(false)
  const [showAITutor, setShowAITutor] = useState(false)
  const [showLetterDetail, setShowLetterDetail] = useState<number | null>(null)
  const [makhrajLetter, setMakhrajLetter] = useState<string | null>(null)
  const [strokeLetterIdx, setStrokeLetterIdx] = useState<number>(0)
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('flashcard')
  const [playingAudio, setPlayingAudio] = useState<string | null>(null)
  const [audioError, setAudioError] = useState<string | null>(null)
  const [audioSpeed, setAudioSpeed] = useState<number>(1.0)
  const [learningMode, setLearningMode] = useState<'kids' | 'adult'>('kids')

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audioUrlRef = useRef<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const requestIdRef = useRef(0)
  const playingAudioRef = useRef<string | null>(null)
  const isMountedRef = useRef(true)

  const stopIqraAudio = useCallback(() => {
    requestIdRef.current += 1
    if (abortRef.current) {
      abortRef.current.abort()
      abortRef.current = null
    }
    if (audioRef.current) {
      audioRef.current.onended = null
      audioRef.current.onerror = null
      audioRef.current.pause()
      audioRef.current = null
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current)
      audioUrlRef.current = null
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // Ignore browser speech cleanup errors
      }
    }
    playingAudioRef.current = null
    if (isMountedRef.current) {
      setPlayingAudio(null)
    }
  }, [])

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      stopIqraAudio()
    }
  }, [stopIqraAudio])

  useEffect(() => {
    if (subTab === 'belajar' && typeof window !== 'undefined') {
      setKelasStudents(loadKelasMengajiState().students)
    }
  }, [subTab])

  const activeStudent = useMemo(
    () => kelasStudents.find((s) => s.id === activeProfileId) ?? null,
    [kelasStudents, activeProfileId]
  )
  const activeProfileName = activeStudent ? activeStudent.name : 'Profil Utama'
  const activeProfileProg = useMemo(
    () => getProfileProgress({ profiles: profilesMap }, activeProfileId),
    [profilesMap, activeProfileId]
  )

  const completedPages = useMemo(() => {
    if (activeProfileId === DEFAULT_IQRA_PROFILE_ID) {
      return new Set([...iqraCompletedPages, ...activeProfileProg.completedPages])
    }
    return new Set(activeProfileProg.completedPages)
  }, [activeProfileId, iqraCompletedPages, activeProfileProg.completedPages])

  const tajwidMastered = useMemo(() => new Set(iqraTajwidMastered), [iqraTajwidMastered])

  const bookProgress = useCallback(
    (bId: number) => {
      const bookMeta = IQRA_BOOK_THEMES.find((b) => b.id === bId)
      const total = bookMeta?.pages || 32
      const done = [...completedPages].filter((p) => p.startsWith(`${bId}-`)).length
      return Math.min(100, Math.round((done / total) * 100))
    },
    [completedPages]
  )

  const totalTajwidRules = TAJWID_CATEGORIES.reduce((s, c) => s + c.rules.length, 0)
  const totalHafazanVerses = HAFAZAN_SURAHS.reduce((s, v) => s + v.verses, 0)
  const hafazanVersesDone = useMemo(
    () => Object.values(iqraHafazanProgress).reduce((s, v) => s + v, 0),
    [iqraHafazanProgress]
  )
  const overallProgress = Math.min(
    100,
    Math.round((completedPages.size / Math.max(1, TOTAL_IQRA_PAGES)) * 100)
  )
  const filteredLetters = useMemo(
    () =>
      letterFilter === 'harakat' || letterFilter === 'tanwin' || letterFilter === 'mad'
        ? []
        : ENHANCED_LETTERS.filter(() => letterFilter === 'all' || letterFilter === 'hijaiyah'),
    [letterFilter]
  )

  const earnedBadges = useMemo(() => {
    const book1DonePages = [...completedPages].filter((p) => p.startsWith('1-')).length
    const completedLetters = Math.min(29, book1DonePages * 3)
    const booksCompleted = IQRA_BOOK_THEMES.filter((b) => bookProgress(b.id) >= 100).length
    const harakaatMastered =
      (bookProgress(2) >= 50 ? 3 : bookProgress(2) >= 20 ? 1 : 0) +
      (bookProgress(4) >= 50 ? 3 : 0)
    const surahsHafaz = HAFAZAN_SURAHS.filter(
      (s) => (iqraHafazanProgress[s.id] || 0) >= s.verses
    ).length

    const ctx: BadgeCtx = {
      completedLetters,
      harakaatMastered,
      tajwidRules: tajwidMastered.size,
      surahsHafaz,
      booksCompleted,
      streak,
    }
    return BADGES.filter((b) => b.condition(ctx)).map((b) => b.id)
  }, [completedPages, bookProgress, tajwidMastered.size, iqraHafazanProgress, streak])

  const handleSelectProfile = useCallback(
    (profileId: string) => {
      setActiveProfileId(profileId)
      const targetProg = getProfileProgress({ profiles: useIqraProgressStore.getState().profiles }, profileId)
      setIqraBook(targetProg.currentBook)
      setIqraPage(targetProg.currentPage)
      if (profileId !== DEFAULT_IQRA_PROFILE_ID) {
        const kelas = loadKelasMengajiState()
        const matched = kelas.students.find((s) => s.id === profileId)
        if (matched) {
          saveKelasMengajiState({ ...kelas, selectedStudentId: profileId, activeProfile: matched.profile })
          setLearningMode(matched.profile)
        }
      }
    },
    [setActiveProfileId, setIqraBook, setIqraPage]
  )

  const handleAddStudent = useCallback(
    (input: { name: string; profile: LearnerProfileType }) => {
      const kelas = loadKelasMengajiState()
      const res = addStudentProfile(kelas, {
        name: input.name,
        profile: input.profile,
        currentIqraBook: 1,
        currentIqraPage: 1,
      })
      setKelasStudents(res.state.students)
      setActiveProfileId(res.student.id)
      setLearningMode(res.student.profile)
      setIqraBook(1)
      setIqraPage(1)
    },
    [setActiveProfileId, setIqraBook, setIqraPage]
  )

  const handleSetBook = useCallback(
    (book: number) => {
      const safeBook = Math.max(1, Math.min(6, Math.round(book)))
      setIqraBook(safeBook)
      setProfilePosition(activeProfileId, safeBook, iqraPage)
    },
    [activeProfileId, iqraPage, setIqraBook, setProfilePosition]
  )

  const handleSetPage = useCallback(
    (page: number) => {
      const safePage = Math.max(1, Math.min(32, Math.round(page)))
      setIqraPage(safePage)
      setProfilePosition(activeProfileId, iqraBook, safePage)
    },
    [activeProfileId, iqraBook, setIqraPage, setProfilePosition]
  )

  const handleMarkPageComplete = useCallback(
    (pageKey: string) => {
      const [bStr, pStr] = pageKey.split('-')
      const b = Number(bStr) || iqraBook
      const p = Number(pStr) || iqraPage
      markProfilePageComplete(activeProfileId, b, p)
      if (activeProfileId === DEFAULT_IQRA_PROFILE_ID) {
        markIqraPageComplete(pageKey)
      }
    },
    [activeProfileId, iqraBook, iqraPage, markProfilePageComplete, markIqraPageComplete]
  )

  const handleAddProgressRecord = useCallback(
    (input: {
      profileId: string
      profileName: string
      book: number
      page: number
      status: IqraProgressStatus
      stuckCount: number
      note: string
    }) => {
      addProfileProgressRecord(input)
      if (input.profileId === DEFAULT_IQRA_PROFILE_ID && (input.status === 'lancar' || input.status === 'lulus-ebta')) {
        markIqraPageComplete(`${input.book}-${input.page}`)
      }
      // Mirror to Kelas Mengaji tasmik log when a student profile is active
      if (input.profileId !== DEFAULT_IQRA_PROFILE_ID) {
        const kelas = loadKelasMengajiState()
        if (kelas.students.some((s) => s.id === input.profileId)) {
          const updated = recordTasmikSession(kelas, input.profileId, {
            iqraBook: input.book,
            iqraPage: input.page,
            grade: input.status === 'ulang' ? 'ulang' : 'lancar',
            notes: input.note || undefined,
          })
          setKelasStudents(updated.state.students)
        }
      }
    },
    [addProfileProgressRecord, markIqraPageComplete]
  )

  const playAudio = useCallback(
    async (text: string, id: string, speed?: number) => {
      if (playingAudioRef.current === id) {
        stopIqraAudio()
        return
      }
      stopIqraAudio()

      const reqId = ++requestIdRef.current
      const playbackRate = Math.min(2.0, Math.max(0.5, speed ?? audioSpeed))
      playingAudioRef.current = id
      setPlayingAudio(id)
      setAudioError(null)

      // NOTE (verified 2 Jan 2027): All 27 local MP3 files in /public/audio/hijaiyah/
      // share an identical placeholder SHA-256 (78804221245ECB8CDF2065238115D014EE9DAC832685C2A9B0FC531EA38CE6DE)
      // and sin.mp3 is absent (resolveHijaiyahAudioUrl returns null). Skip local placeholder MP3s
      // until authentic per-letter Qari/talaqqi recordings are bundled; use /api/tts -> Web Speech ar-SA.
      void resolveHijaiyahAudioUrl(text)

      const controller = new AbortController()
      abortRef.current = controller
      let createdAudio: HTMLAudioElement | null = null
      const tryWebSpeechFallback = (fallbackNotice: string): boolean => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          try {
            window.speechSynthesis.cancel()
            const utter = new SpeechSynthesisUtterance(text)
            utter.lang = 'ar-SA'
            utter.rate = playbackRate
            utter.onend = () => {
              if (reqId === requestIdRef.current) stopIqraAudio()
            }
            utter.onerror = () => {
              if (reqId === requestIdRef.current) {
                stopIqraAudio()
                if (isMountedRef.current) setAudioError(fallbackNotice)
              }
            }
            window.speechSynthesis.speak(utter)
            return true
          } catch {
            return false
          }
        }
        return false
      }
      try {
        const res = await fetch(apiUrl('/api/tts'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, speed: playbackRate }),
          signal: controller.signal,
        })
        if (reqId !== requestIdRef.current) return

        if (!res.ok) {
          const fallbackMsg =
            res.status === 503
              ? 'Rakaman Qari tempatan belum dimuatkan & TTS pelayan belum dikonfigurasi (503). Sila semak bacaan bersama guru.'
              : res.status === 429
                ? 'Had permintaan audio TTS dicapai (429). Sila cuba sebentar lagi.'
                : `Audio TTS gagal (HTTP ${res.status}).`
          if (tryWebSpeechFallback(fallbackMsg)) return
          playingAudioRef.current = null
          if (isMountedRef.current) {
            setPlayingAudio(null)
            setAudioError(fallbackMsg)
          }
          return
        }

        const blob = await res.blob()
        if (reqId !== requestIdRef.current) return

        const url = URL.createObjectURL(blob)
        if (reqId !== requestIdRef.current) {
          URL.revokeObjectURL(url)
          return
        }

        const audio = new Audio(url)
        createdAudio = audio
        audioRef.current = audio
        audioUrlRef.current = url

        audio.onended = () => {
          if (reqId !== requestIdRef.current) return
          stopIqraAudio()
        }
        audio.onerror = () => {
          if (reqId !== requestIdRef.current) return
          stopIqraAudio()
          if (isMountedRef.current) {
            setAudioError('Audio tidak dapat dimainkan oleh pelayar.')
          }
        }

        await audio.play()
      } catch (err: unknown) {
        if (
          reqId !== requestIdRef.current ||
          (err instanceof Error && err.name === 'AbortError')
        ) {
          return
        }
        const failedDuringPlayback = createdAudio !== null
        if (!failedDuringPlayback && tryWebSpeechFallback('Ralat rangkaian audio TTS — guna semakan guru/talaqqi.')) {
          return
        }
        stopIqraAudio()
        if (isMountedRef.current) {
          setAudioError(
            failedDuringPlayback
              ? 'Audio tidak dapat dimainkan oleh pelayar.'
              : 'Ralat rangkaian semasa memuat audio TTS.'
          )
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null
        }
      }
    },
    [audioSpeed, stopIqraAudio]
  )

  const toolButtonStyle = (active: boolean) => ({
    transition: 'all 180ms var(--ease-out, cubic-bezier(0.23, 1, 0.32, 1))',
    background: active
      ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, var(--qp-card-bg, #0a0a0a))'
      : 'var(--qp-bg-medium, #111114)',
    borderColor: active
      ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 52%, transparent)'
      : 'var(--qp-border, rgba(255, 255, 255, 0.08))',
    color: active ? 'var(--qp-gold, #d4af37)' : 'var(--qp-text, #f4f4f5)',
  })

  return (
    <div
      className="flex flex-1 flex-col overflow-hidden"
      style={{ color: 'var(--qp-text, #f4f4f5)' }}
    >
      <IqraHeader
        subTab={subTab}
        setSubTab={setSubTab}
        learningMode={learningMode}
        setLearningMode={setLearningMode}
        streak={streak}
        xp={xp}
        playingAudio={playingAudio}
        audioSpeed={audioSpeed}
        setAudioSpeed={setAudioSpeed}
      />

      {audioError && (
        <div
          className="mx-4 mb-2 rounded-xl px-3 py-2 border flex items-center justify-between gap-2 text-xs"
          style={{
            background: 'color-mix(in srgb, #f59e0b 14%, var(--qp-card-bg, #0a0a0a))',
            borderColor: 'color-mix(in srgb, #f59e0b 40%, transparent)',
            color: 'var(--qp-text, #f4f4f5)',
          }}
        >
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
            {audioError}
          </span>
          <button
            type="button"
            className="text-xs font-semibold underline shrink-0 cursor-pointer"
            style={{ color: 'var(--qp-gold, #d4af37)' }}
            onClick={() => setAudioError(null)}
          >
            Tutup
          </button>
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={subTab}
          className="qp-scroll flex-1 overflow-y-auto px-4 pb-6"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.16 }}
        >
          {subTab === 'belajar' && (
            <div className="space-y-4">
              <IqraBelajarView
                iqraBook={iqraBook}
                iqraPage={iqraPage}
                setIqraBook={handleSetBook}
                setIqraPage={handleSetPage}
                xp={xp}
                streak={streak}
                addXp={addXp}
                completedPages={completedPages}
                markIqraPageComplete={handleMarkPageComplete}
                bookProgress={bookProgress}
                overallProgress={overallProgress}
                totalPagesCompleted={completedPages.size}
                tajwidMasteredSize={tajwidMastered.size}
                totalTajwidRules={totalTajwidRules}
                hafazanVersesDone={hafazanVersesDone}
                totalHafazanVerses={totalHafazanVerses}
                earnedBadges={earnedBadges}
                learningMode={learningMode}
                geniusMode={false}
                letterFilter={letterFilter}
                setLetterFilter={setLetterFilter}
                filteredLetters={filteredLetters}
                playingAudio={playingAudio}
                playAudio={playAudio}
                setShowLetterDetail={setShowLetterDetail}
                setSubTab={setSubTab}
                setShowAITutor={setShowAITutor}
                activeProfileId={activeProfileId}
                activeProfileName={activeProfileName}
                students={kelasStudents}
                progressSnapshot={{ profiles: profilesMap }}
                stuckCells={activeProfileProg.stuckCells}
                ebtaPassed={activeProfileProg.ebtaPassed}
                paperTheme={paperTheme}
                onSelectProfile={handleSelectProfile}
                onAddStudent={handleAddStudent}
                onSetPaperTheme={setPaperTheme}
                onToggleStuck={(cellId) => toggleProfileStuckCell(activeProfileId, cellId)}
                onClearStuckPage={(b, p) => clearProfileStuckForPage(activeProfileId, b, p)}
                onClearAllStuck={() => clearProfileAllStuckCells(activeProfileId)}
                onPassEbta={(b) => markProfileEbtaPassed(activeProfileId, b, activeProfileName)}
                onOpenProgressCard={(b, p, stuckCount) => {
                  setProgressCardBook(b)
                  setProgressCardPage(p)
                  setProgressCardStuck(stuckCount)
                  setProgressCardOpen(true)
                }}
                onOpenJuzAmma={() => setActiveTab('quran')}
                readerRequestedKey={readerRequestedKey}
              />

              {/* Compact collapsible extra tools drawer (keeps header minimal without losing any tool) */}
              <div
                className="glass-v7 rounded-2xl border overflow-hidden"
                style={{
                  background: 'var(--qp-card-bg, #0a0a0a)',
                  borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowToolsTray((v) => !v)}
                  aria-expanded={showToolsTray}
                  className="qp-press flex min-h-[48px] w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs font-semibold cursor-pointer"
                  style={{ color: 'var(--qp-text, #f4f4f5)' }}
                >
                  <span className="flex items-center gap-2">
                    <Wrench className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                    <span>Alatan Latihan Tambahan (Makhraj, Huruf, Strok, Tutor AI)</span>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform ${showToolsTray ? 'rotate-180' : ''}`}
                    style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                  />
                </button>
                {showToolsTray && (
                  <div
                    className="grid grid-cols-2 gap-1.5 border-t p-3"
                    style={{ borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))' }}
                  >
                    <button
                      type="button"
                      className="qp-press inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-medium border cursor-pointer"
                      style={toolButtonStyle(false)}
                      onClick={() => setSubTab('latihan')}
                    >
                      <Brain className="h-3.5 w-3.5" /> Latihan Huruf
                    </button>
                    <button
                      type="button"
                      className="qp-press inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-medium border cursor-pointer"
                      style={toolButtonStyle(false)}
                      onClick={() => setSubTab('hafazan')}
                    >
                      <GraduationCap className="h-3.5 w-3.5" /> Hafazan
                    </button>
                    <button
                      type="button"
                      className="qp-press inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-medium border cursor-pointer"
                      style={toolButtonStyle(Boolean(makhrajLetter))}
                      onClick={() => setMakhrajLetter(MAKHRAJ_DATA[1]?.letter || 'ب')}
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Makhraj
                    </button>
                    <button
                      type="button"
                      className="qp-press inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-medium border cursor-pointer"
                      style={toolButtonStyle(false)}
                      onClick={() => setSubTab('connected')}
                    >
                      <Link2 className="h-3.5 w-3.5" /> Bersambung
                    </button>
                    <button
                      type="button"
                      className="qp-press inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-medium border cursor-pointer"
                      style={toolButtonStyle(false)}
                      onClick={() => setSubTab('stroke')}
                    >
                      <PenTool className="h-3.5 w-3.5" /> Strok
                    </button>
                    <button
                      type="button"
                      className="qp-press inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-semibold border cursor-pointer"
                      style={{
                        background:
                          'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, var(--qp-bg-medium, #111114))',
                        borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 50%, transparent)',
                        color: 'var(--qp-gold, #d4af37)',
                      }}
                      onClick={() => setShowAITutor(true)}
                      aria-label="Tanya Cikgu Iqra AI"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> Tutor AI
                    </button>
                  </div>
                )}
              </div>

              {/* Blok Ulangan Harian: Kuiz Mini Surah */}
              <KuizMiniSurah
                mode="daily-revision"
                compact
                onComplete={({ score }) => {
                  if (score > 0) addXp(score * 5)
                }}
                onOpenSurah={(surahId) => {
                  setLastRead(surahId, 1)
                  setActiveTab('quran')
                }}
              />
            </div>
          )}
          {subTab === 'latihan' && (
            <IqraLatihanView
              iqraBook={iqraBook}
              addXp={addXp}
              learningMode={learningMode}
              filteredLetters={filteredLetters}
              playingAudio={playingAudio}
              playAudio={playAudio}
              practiceMode={practiceMode}
              setPracticeMode={setPracticeMode}
            />
          )}
          {subTab === 'tajwid' && (
            <IqraTajwidView
              iqraBook={iqraBook}
              tajwidMastered={tajwidMastered}
              toggleTajwidRuleMastered={toggleTajwidRuleMastered}
              playingAudio={playingAudio}
              playAudio={playAudio}
              addXp={addXp}
              audioSpeed={audioSpeed}
              completedPages={completedPages}
              hafazanProgress={iqraHafazanProgress}
              bookProgress={bookProgress}
              xp={xp}
              streak={streak}
            />
          )}
          {subTab === 'hafazan' && (
            <IqraHafazanView
              hafazanProgress={iqraHafazanProgress}
              updateIqraHafazanProgress={updateIqraHafazanProgress}
              hafazanVersesDone={hafazanVersesDone}
              totalHafazanVerses={totalHafazanVerses}
              playAudio={playAudio}
              addXp={addXp}
            />
          )}
          {subTab === 'kelas' && (
            <IqraKelasMengajiView
              learningMode={learningMode}
              setLearningMode={setLearningMode}
              onOpenIqraBook={(book, page) => {
                const safeBook = Math.max(1, Math.min(6, Math.round(book)))
                const safePage = Math.max(1, Math.min(32, Math.round(page)))
                setIqraBook(safeBook)
                setIqraPage(safePage)
                setProfilePosition(activeProfileId, safeBook, safePage)
                setReaderRequestedKey((k) => k + 1)
                setSubTab('belajar')
              }}
            />
          )}
          {subTab === 'connected' && (
            <IqraConnectedForms playingAudio={playingAudio} playAudio={playAudio} />
          )}
          {subTab === 'stroke' && (
            <IqraStrokeAnimation
              writingLetter={strokeLetterIdx}
              setWritingLetter={setStrokeLetterIdx}
            />
          )}
        </motion.div>
      </AnimatePresence>

      <IqraAITutorModal
        show={showAITutor}
        onClose={() => setShowAITutor(false)}
        playAudio={playAudio}
      />

      <IqraProgressCardModal
        open={progressCardOpen}
        initialBook={progressCardBook}
        initialPage={progressCardPage}
        initialStuckCount={progressCardStuck}
        activeProfileId={activeProfileId}
        activeProfileName={activeProfileName}
        records={activeProfileProg.records}
        onClose={() => setProgressCardOpen(false)}
        onAddRecord={handleAddProgressRecord}
        onDeleteRecord={(recordId) => deleteProfileProgressRecord(activeProfileId, recordId)}
      />

      <AnimatePresence>
        {showLetterDetail !== null && ENHANCED_LETTERS[showLetterDetail] && (
          <LetterDetailModal
            letter={ENHANCED_LETTERS[showLetterDetail]}
            learningMode={learningMode}
            playingAudio={playingAudio}
            playAudio={playAudio}
            onClose={() => setShowLetterDetail(null)}
            onPrev={
              showLetterDetail > 0 ? () => setShowLetterDetail(showLetterDetail - 1) : undefined
            }
            onNext={
              showLetterDetail < ENHANCED_LETTERS.length - 1
                ? () => setShowLetterDetail(showLetterDetail + 1)
                : undefined
            }
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {makhrajLetter && (
          <IqraMakhrajDiagram
            letter={makhrajLetter}
            onClose={() => setMakhrajLetter(null)}
            playAudio={playAudio}
            playingAudio={playingAudio}
          />
        )}
      </AnimatePresence>
    </div>
  )
}


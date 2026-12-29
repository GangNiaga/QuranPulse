'use client'

import { useState, useCallback, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageCircle, Link2, PenTool, Volume2, AlertTriangle, Loader2, Users } from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { apiUrl } from '@/lib/api-client'
import {
  type IqraSubTab,
  type PracticeMode,
  type LetterFilter,
  type BadgeCtx,
  ENHANCED_LETTERS,
  TAJWID_CATEGORIES,
  HAFAZAN_SURAHS,
  IQRA_BOOKS,
  BADGES,
  MAKHRAJ_DATA,
} from './iqra/types'
import { IqraHeader } from './iqra/IqraHeader'
import { IqraBelajarView } from './iqra/views/IqraBelajarView'

function IqraSubLoader() {
  return (
    <div className="flex items-center justify-center py-10 text-xs text-zinc-400">
      <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#d4af37]" />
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
  const {
    iqraBook, iqraPage, setIqraBook, setIqraPage, xp, streak, addXp,
    iqraCompletedPages, markIqraPageComplete, iqraTajwidMastered,
    toggleTajwidRuleMastered, iqraHafazanProgress, updateIqraHafazanProgress,
    setLastRead, setActiveTab,
  } = useQuranPulseStore()

  const [subTab, setSubTab] = useState<IqraSubTab>('belajar')
  const [letterFilter, setLetterFilter] = useState<LetterFilter>('all')
  const [showAITutor, setShowAITutor] = useState(false)
  const [showLetterDetail, setShowLetterDetail] = useState<number | null>(null)
  const [makhrajLetter, setMakhrajLetter] = useState<string | null>(null)
  const [strokeLetterIdx, setStrokeLetterIdx] = useState<number>(0)
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('flashcard')
  const [playingAudio, setPlayingAudio] = useState<string | null>(null)
  const [audioError, setAudioError] = useState<string | null>(null)
  const [audioSpeed, setAudioSpeed] = useState<number>(1.0)
  const [isAutoPlaying, setIsAutoPlaying] = useState(false)
  const [learningMode, setLearningMode] = useState<'kids' | 'adult'>('kids')

  const completedPages = useMemo(() => new Set(iqraCompletedPages), [iqraCompletedPages])
  const tajwidMastered = useMemo(() => new Set(iqraTajwidMastered), [iqraTajwidMastered])

  const bookProgress = useCallback((bId: number) => {
    const bookMeta = IQRA_BOOKS.find(b => b.id === bId)
    const total = bookMeta?.pages || 28
    const done = [...completedPages].filter(p => p.startsWith(`${bId}-`)).length
    return Math.min(100, Math.round((done / total) * 100))
  }, [completedPages])

  const totalTajwidRules = TAJWID_CATEGORIES.reduce((s, c) => s + c.rules.length, 0)
  const totalHafazanVerses = HAFAZAN_SURAHS.reduce((s, v) => s + v.verses, 0)
  const hafazanVersesDone = useMemo(
    () => Object.values(iqraHafazanProgress).reduce((s, v) => s + v, 0),
    [iqraHafazanProgress]
  )
  const totalBookPages = IQRA_BOOKS.reduce((s, b) => s + b.pages, 0)
  const overallProgress = Math.min(100, Math.round((completedPages.size / Math.max(1, totalBookPages)) * 100))
  const filteredLetters = useMemo(
    () => (letterFilter === 'harakat' || letterFilter === 'tanwin' || letterFilter === 'mad')
      ? []
      : ENHANCED_LETTERS.filter(() => letterFilter === 'all' || letterFilter === 'hijaiyah'),
    [letterFilter]
  )

  const earnedBadges = useMemo(() => {
    const book1DonePages = [...completedPages].filter(p => p.startsWith('1-')).length
    const completedLetters = Math.min(29, book1DonePages * 3)
    const booksCompleted = IQRA_BOOKS.filter(b => bookProgress(b.id) >= 100).length
    const harakaatMastered = (bookProgress(2) >= 50 ? 3 : bookProgress(2) >= 20 ? 1 : 0) + (bookProgress(4) >= 50 ? 3 : 0)
    const surahsHafaz = HAFAZAN_SURAHS.filter(s => (iqraHafazanProgress[s.id] || 0) >= s.verses).length

    const ctx: BadgeCtx = {
      completedLetters,
      harakaatMastered,
      tajwidRules: tajwidMastered.size,
      surahsHafaz,
      booksCompleted,
      streak,
    }
    return BADGES.filter(b => b.condition(ctx)).map(b => b.id)
  }, [completedPages, bookProgress, tajwidMastered.size, iqraHafazanProgress, streak])

  const playAudio = useCallback(async (text: string, id: string, speed?: number) => {
    if (playingAudio === id) return
    setPlayingAudio(id)
    setAudioError(null)
    try {
      const res = await fetch(apiUrl('/api/tts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, speed: speed || audioSpeed }),
      })
      if (res.ok) {
        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        const audio = new Audio(url)
        audio.onended = () => { URL.revokeObjectURL(url); setPlayingAudio(null) }
        audio.onerror = () => {
          URL.revokeObjectURL(url)
          setPlayingAudio(null)
          setAudioError('Audio tidak dapat dimainkan oleh pelayar.')
        }
        await audio.play()
      } else {
        setPlayingAudio(null)
        if (res.status === 503) {
          setAudioError('Servis audio TTS pelayan belum dikonfigurasi (503).')
        } else {
          setAudioError(`Audio TTS gagal (HTTP ${res.status}).`)
        }
      }
    } catch {
      setPlayingAudio(null)
      setAudioError('Ralat rangkaian semasa memuat audio TTS.')
    }
  }, [playingAudio, audioSpeed])

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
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

      {/* Quick Tools Bar integrating Kelas Mengaji, Makhraj, Connected Forms, and Stroke Animation (>= 44px touch targets) */}
      <div className="px-4 pb-2 flex items-center gap-1.5 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
        <button
          type="button"
          className="shrink-0 inline-flex min-h-[44px] items-center gap-1.5 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer"
          style={{
            background: subTab === 'kelas' ? 'rgba(212,175,55,0.2)' : 'rgba(24,24,27,0.85)',
            borderColor: subTab === 'kelas' ? 'rgba(212,175,55,0.5)' : 'rgba(255,255,255,0.1)',
            color: subTab === 'kelas' ? '#d4af37' : '#e4e4e7',
          }}
          onClick={() => setSubTab(subTab === 'kelas' ? 'belajar' : 'kelas')}
        >
          <Users className="h-3.5 w-3.5" /> Kelas Mengaji
        </button>
        <button
          type="button"
          className="shrink-0 inline-flex min-h-[44px] items-center gap-1.5 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer"
          style={{
            background: makhrajLetter ? 'rgba(212,175,55,0.18)' : 'rgba(24,24,27,0.8)',
            borderColor: makhrajLetter ? 'rgba(212,175,55,0.4)' : 'rgba(255,255,255,0.08)',
            color: makhrajLetter ? '#d4af37' : '#d4d4d8',
          }}
          onClick={() => setMakhrajLetter(MAKHRAJ_DATA[1]?.letter || 'ب')}
        >
          <Volume2 className="h-3.5 w-3.5" /> Makhraj
        </button>
        <button
          type="button"
          className="shrink-0 inline-flex min-h-[44px] items-center gap-1.5 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer"
          style={{
            background: subTab === 'connected' ? 'rgba(212,175,55,0.18)' : 'rgba(24,24,27,0.8)',
            borderColor: subTab === 'connected' ? 'rgba(212,175,55,0.4)' : 'rgba(255,255,255,0.08)',
            color: subTab === 'connected' ? '#d4af37' : '#d4d4d8',
          }}
          onClick={() => setSubTab(subTab === 'connected' ? 'belajar' : 'connected')}
        >
          <Link2 className="h-3.5 w-3.5" /> Bersambung
        </button>
        <button
          type="button"
          className="shrink-0 inline-flex min-h-[44px] items-center gap-1.5 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer"
          style={{
            background: subTab === 'stroke' ? 'rgba(212,175,55,0.18)' : 'rgba(24,24,27,0.8)',
            borderColor: subTab === 'stroke' ? 'rgba(212,175,55,0.4)' : 'rgba(255,255,255,0.08)',
            color: subTab === 'stroke' ? '#d4af37' : '#d4d4d8',
          }}
          onClick={() => setSubTab(subTab === 'stroke' ? 'belajar' : 'stroke')}
        >
          <PenTool className="h-3.5 w-3.5" /> Strok
        </button>
        <button
          type="button"
          className="shrink-0 inline-flex min-h-[44px] items-center gap-1.5 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer"
          style={{
            background: 'rgba(212,175,55,0.16)',
            borderColor: 'rgba(212,175,55,0.45)',
            color: '#d4af37',
          }}
          onClick={() => setShowAITutor(true)}
          aria-label="Tanya Cikgu Iqra AI"
        >
          <MessageCircle className="h-3.5 w-3.5" /> Tutor AI
        </button>
      </div>

      {audioError && (
        <div className="mx-4 mb-2 rounded-xl px-3 py-2 bg-amber-950/40 border border-amber-500/30 flex items-center justify-between gap-2 text-xs text-amber-200">
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            {audioError}
          </span>
          <button className="text-amber-300 underline shrink-0" onClick={() => setAudioError(null)}>Tutup</button>
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div key={subTab} className="qp-scroll flex-1 overflow-y-auto px-4 pb-6" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.15 }}>
          {subTab === 'belajar' && (
            <div className="space-y-4">
              <IqraBelajarView
                iqraBook={iqraBook} iqraPage={iqraPage} setIqraBook={setIqraBook} setIqraPage={setIqraPage} xp={xp} streak={streak} addXp={addXp} completedPages={completedPages} markIqraPageComplete={markIqraPageComplete}
                bookProgress={bookProgress} overallProgress={overallProgress} totalPagesCompleted={completedPages.size} tajwidMasteredSize={tajwidMastered.size} totalTajwidRules={totalTajwidRules} hafazanVersesDone={hafazanVersesDone}
                totalHafazanVerses={totalHafazanVerses} earnedBadges={earnedBadges} learningMode={learningMode} geniusMode={false} letterFilter={letterFilter} setLetterFilter={setLetterFilter} filteredLetters={filteredLetters}
                playingAudio={playingAudio} playAudio={playAudio} isAutoPlaying={isAutoPlaying} startAutoPlay={() => setIsAutoPlaying(p => !p)} setShowLetterDetail={setShowLetterDetail} setSubTab={setSubTab} setShowAITutor={setShowAITutor}
              />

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
            <IqraLatihanView iqraBook={iqraBook} addXp={addXp} learningMode={learningMode} filteredLetters={filteredLetters} playingAudio={playingAudio} playAudio={playAudio} practiceMode={practiceMode} setPracticeMode={setPracticeMode} />
          )}
          {subTab === 'tajwid' && (
            <IqraTajwidView iqraBook={iqraBook} tajwidMastered={tajwidMastered} toggleTajwidRuleMastered={toggleTajwidRuleMastered} playingAudio={playingAudio} playAudio={playAudio} addXp={addXp} audioSpeed={audioSpeed} completedPages={completedPages} hafazanProgress={iqraHafazanProgress} bookProgress={bookProgress} xp={xp} streak={streak} />
          )}
          {subTab === 'hafazan' && (
            <IqraHafazanView hafazanProgress={iqraHafazanProgress} updateIqraHafazanProgress={updateIqraHafazanProgress} hafazanVersesDone={hafazanVersesDone} totalHafazanVerses={totalHafazanVerses} playAudio={playAudio} addXp={addXp} />
          )}
          {subTab === 'kelas' && (
            <IqraKelasMengajiView
              learningMode={learningMode}
              setLearningMode={setLearningMode}
              onOpenIqraBook={(book, page) => {
                setIqraBook(book)
                setIqraPage(page)
                setSubTab('belajar')
              }}
            />
          )}
          {subTab === 'connected' && (
            <IqraConnectedForms playingAudio={playingAudio} playAudio={playAudio} />
          )}
          {subTab === 'stroke' && (
            <IqraStrokeAnimation writingLetter={strokeLetterIdx} setWritingLetter={setStrokeLetterIdx} />
          )}
        </motion.div>
      </AnimatePresence>

      <IqraAITutorModal show={showAITutor} onClose={() => setShowAITutor(false)} playAudio={playAudio} />

      <AnimatePresence>
        {showLetterDetail !== null && ENHANCED_LETTERS[showLetterDetail] && (
          <LetterDetailModal letter={ENHANCED_LETTERS[showLetterDetail]} learningMode={learningMode} playingAudio={playingAudio} playAudio={playAudio} onClose={() => setShowLetterDetail(null)} onPrev={showLetterDetail > 0 ? () => setShowLetterDetail(showLetterDetail - 1) : undefined} onNext={showLetterDetail < ENHANCED_LETTERS.length - 1 ? () => setShowLetterDetail(showLetterDetail + 1) : undefined} />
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

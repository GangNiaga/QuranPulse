'use client'

import { useState, useCallback, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  ChevronLeft, ChevronRight, Volume2, Award, Shield,
  Calendar, Lock, BookOpen, Brain, Target, MessageCircle, ClipboardList,
} from 'lucide-react'
import {
  type IqraSubTab,
  type LetterFilter,
  ENHANCED_LETTERS,
  BADGES,
  DAILY_CHALLENGES,
  HARAKAT_COLORS,
  HARAKAT_DATA,
  TANWIN_MAD_DATA,
  MAD_DETAIL,
  TAFSIR_HURUF_FUNGSI,
} from '../types'
import {
  IQRA_TALAQQI_GUIDANCE_MS,
  TOTAL_IQRA_PAGES,
  getIqraBookTheme,
  type IqraPaperTheme,
} from '@/lib/iqra-book-data'
import type { KelasStudent, LearnerProfileType } from '@/lib/kelas-mengaji-store'
import type { IqraProgressSnapshot } from '@/lib/iqra-progress-store'
import { IqraBookNavigator } from '../IqraBookNavigator'
import { IqraBookPageReader } from '../IqraBookPageReader'
import { IqraBookShelf } from '../IqraBookShelf'
import { IqraCbsaQueue } from '../IqraCbsaQueue'
import { IqraFamilyBar } from '../IqraFamilyBar'

interface IqraBelajarViewProps {
  iqraBook: number
  iqraPage: number
  setIqraBook: (book: number) => void
  setIqraPage: (page: number) => void
  xp: number
  streak: number
  addXp: (amount: number) => void
  completedPages: Set<string>
  markIqraPageComplete: (pageKey: string) => void
  bookProgress: (bookId: number) => number
  overallProgress: number
  totalPagesCompleted: number
  tajwidMasteredSize: number
  totalTajwidRules: number
  hafazanVersesDone: number
  totalHafazanVerses: number
  earnedBadges: string[]
  learningMode: 'kids' | 'adult'
  geniusMode: boolean
  letterFilter: LetterFilter
  setLetterFilter: (filter: LetterFilter) => void
  filteredLetters: typeof ENHANCED_LETTERS[number][]
  playingAudio: string | null
  playAudio: (text: string, id: string, speed?: number) => void
  setShowLetterDetail: (idx: number | null) => void
  setSubTab: (tab: IqraSubTab) => void
  setShowAITutor: (show: boolean) => void
  // Full Iqra' 1–6 Book Engine & Multi-Profile Wiring
  activeProfileId: string
  activeProfileName: string
  students: KelasStudent[]
  progressSnapshot: Pick<IqraProgressSnapshot, 'profiles'>
  stuckCells: string[]
  ebtaPassed: number[]
  paperTheme: IqraPaperTheme
  onSelectProfile: (profileId: string) => void
  onAddStudent: (input: { name: string; profile: LearnerProfileType }) => void
  onSetPaperTheme: (theme: IqraPaperTheme) => void
  onToggleStuck: (cellId: string) => void
  onClearStuckPage: (book: number, page: number) => void
  onClearAllStuck: () => void
  onPassEbta: (book: number) => void
  onOpenProgressCard: (book: number, page: number, stuckCount: number) => void
  onOpenJuzAmma?: () => void
  readerRequestedKey?: number
}

export function IqraBelajarView({
  iqraBook, iqraPage, setIqraBook, setIqraPage, addXp,
  completedPages, markIqraPageComplete,
  bookProgress, overallProgress, totalPagesCompleted,
  tajwidMasteredSize, totalTajwidRules, hafazanVersesDone, totalHafazanVerses,
  earnedBadges, learningMode, geniusMode,
  letterFilter, setLetterFilter, filteredLetters,
  playingAudio, playAudio,
  setShowLetterDetail, setSubTab, setShowAITutor,
  activeProfileId, activeProfileName, students, progressSnapshot,
  stuckCells, ebtaPassed, paperTheme,
  onSelectProfile, onAddStudent, onSetPaperTheme,
  onToggleStuck, onClearStuckPage, onClearAllStuck,
  onPassEbta, onOpenProgressCard, onOpenJuzAmma, readerRequestedKey,
}: IqraBelajarViewProps) {
  const [view, setView] = useState<'books' | 'reader' | 'letters' | 'tajwid' | 'combined'>('books')
  const [challengeXp, setChallengeXp] = useState(0)
  const [lastReaderReq, setLastReaderReq] = useState(readerRequestedKey ?? 0)

  if (readerRequestedKey && readerRequestedKey !== lastReaderReq) {
    setLastReaderReq(readerRequestedKey)
    setView('reader')
  }

  const currentTheme = getIqraBookTheme(iqraBook)
  const completedArray = useMemo(() => [...completedPages], [completedPages])
  const pageKey = `${iqraBook}-${iqraPage}`

  const openBookPage = useCallback(
    (bookId: number, page: number) => {
      setIqraBook(bookId)
      setIqraPage(Math.max(1, Math.min(32, page)))
      setView('reader')
    },
    [setIqraBook, setIqraPage]
  )

  const markComplete = useCallback(() => {
    markIqraPageComplete(pageKey)
    addXp(25)
  }, [pageKey, markIqraPageComplete, addXp])

  // Daily challenge
  const dailySeed = Math.floor(Date.now() / 86400000)
  const dailyChallenge = DAILY_CHALLENGES[dailySeed % DAILY_CHALLENGES.length]
  const dailyItem = dailyChallenge.items[dailySeed % dailyChallenge.items.length]

  const handleHarakatChallenge = useCallback(
    (choice: string) => {
      if (choice.includes(dailyItem.charAt(0))) {
        setChallengeXp((prev) => prev + 20)
        addXp(20)
      }
    },
    [dailyItem, addXp]
  )

  const overallMastery = Math.round(
    (overallProgress +
      (tajwidMasteredSize / Math.max(1, totalTajwidRules)) * 100 +
      (hafazanVersesDone / Math.max(1, totalHafazanVerses)) * 100) /
      3
  )
  const jakimLevel =
    overallMastery >= 75
      ? { level: 'Lanjutan', color: 'var(--qp-emerald-text)' }
      : overallMastery >= 40
        ? { level: 'Pertengahan', color: 'var(--qp-gold)' }
        : { level: 'Pemula', color: 'var(--qp-accent-light)' }

  if (view === 'reader') {
    return (
      <IqraBookPageReader
        book={iqraBook}
        page={iqraPage}
        completedPages={completedPages}
        stuckCells={stuckCells}
        ebtaPassed={ebtaPassed}
        paperTheme={paperTheme}
        playingAudio={playingAudio}
        activeProfileName={activeProfileName}
        onBack={() => setView('books')}
        onSelectPage={(p) => setIqraPage(p)}
        onSelectBook={(b, p) => {
          setIqraBook(b)
          setIqraPage(p ?? 1)
        }}
        onPlayAudio={playAudio}
        onMarkComplete={markComplete}
        onToggleStuck={onToggleStuck}
        onClearStuckPage={() => onClearStuckPage(iqraBook, iqraPage)}
        onSetPaperTheme={onSetPaperTheme}
        onPassEbta={onPassEbta}
        onOpenProgressCard={(stuckCount) => onOpenProgressCard(iqraBook, iqraPage, stuckCount)}
        onOpenJuzAmma={onOpenJuzAmma}
      />
    )
  }

  if (view === 'combined') {
    return (
      <div className="space-y-3 pb-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            className="flex min-h-[42px] items-center gap-1 text-xs font-semibold cursor-pointer"
            style={{ color: 'var(--qp-gold)' }}
            onClick={() => setView('books')}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Kembali
          </button>
          <span className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>
            Ringkasan 6 Jilid Iqra&apos;
          </span>
          <div className="w-14" />
        </div>
        <IqraBookNavigator
          bookProgress={bookProgress}
          setIqraBook={setIqraBook}
          setIqraPage={setIqraPage}
          setView={setView}
        />
      </div>
    )
  }

  if (view === 'letters') {
    return (
      <div className="pb-10">
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            className="flex min-h-[40px] items-center gap-1 text-xs font-medium cursor-pointer"
            style={{ color: 'var(--qp-gold)' }}
            onClick={() => setView('books')}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Kembali
          </button>
          <span className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>
            Huruf Hijaiyah
          </span>
          <div className="w-14" />
        </div>
        <div className="flex gap-1.5 mb-3 overflow-x-auto pb-1">
          {(['all', 'hijaiyah', 'harakat', 'tanwin', 'mad'] as LetterFilter[]).map((f) => (
            <button
              key={f}
              type="button"
              className="min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-medium capitalize whitespace-nowrap cursor-pointer"
              style={{
                background: letterFilter === f ? 'var(--qp-accent-soft)' : 'var(--qp-card-bg)',
                color: letterFilter === f ? 'var(--qp-gold)' : 'var(--qp-text-secondary)',
                border: `1px solid ${letterFilter === f ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
              }}
              onClick={() => setLetterFilter(f)}
            >
              {f === 'all' ? 'Semua' : f === 'hijaiyah' ? 'Huruf' : f === 'harakat' ? 'Baris' : f === 'tanwin' ? 'Tanwin' : 'Mad'}
            </button>
          ))}
        </div>
        {(letterFilter === 'all' || letterFilter === 'hijaiyah') && (
          <div className={`grid ${learningMode === 'kids' ? 'grid-cols-3' : 'grid-cols-5'} gap-2`}>
            {filteredLetters.map((letter, i) => {
              const tafsir = TAFSIR_HURUF_FUNGSI.find((t) => t.letter === letter.letter)
              const dotColor = tafsir?.isQalqalah ? '#e11d48' : tafsir?.isThick ? 'var(--qp-gold)' : tafsir?.isMadd ? '#2563eb' : null
              return (
                <motion.button
                  key={letter.id}
                  type="button"
                  className="aspect-square rounded-xl flex flex-col items-center justify-center relative cursor-pointer"
                  style={{
                    background: 'var(--qp-card-bg)',
                    border: playingAudio === `letter-grid-${letter.id}` ? '2px solid var(--qp-gold)' : '1px solid var(--qp-border)',
                  }}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.01 }}
                  onClick={() => {
                    setShowLetterDetail(i)
                    playAudio(letter.name, `letter-grid-${letter.id}`)
                  }}
                >
                  <span dir="rtl" lang="ar" className={learningMode === 'kids' ? 'text-3xl font-arabic' : 'text-lg font-arabic'} style={{ color: 'var(--qp-text)' }}>
                    {letter.letter}
                  </span>
                  <span className="text-xs leading-tight mt-0.5" style={{ color: 'var(--qp-text-secondary)' }}>
                    {letter.name}
                  </span>
                  {dotColor && geniusMode && <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full" style={{ background: dotColor }} />}
                </motion.button>
              )
            })}
          </div>
        )}
        {letterFilter === 'harakat' && (
          <div className="grid grid-cols-2 gap-2.5">
            {[
              ...HARAKAT_DATA,
              { id: 'sukun', name: 'Sukun', nameAr: 'سُكُون', symbol: 'ْ', desc: 'Huruf mati', example: 'بْ', color: HARAKAT_COLORS.sukun },
              { id: 'shaddah', name: 'Syaddah', nameAr: 'شَدَّة', symbol: 'ّ', desc: 'Gandaan bunyi', example: 'بّ', color: HARAKAT_COLORS.shaddah },
            ].map((h) => {
              const hColor =
                h.id === 'fathah' ? HARAKAT_COLORS.fathah : h.id === 'kasrah' ? HARAKAT_COLORS.kasrah : h.id === 'dhammah' ? HARAKAT_COLORS.dhammah : (h as { color?: string }).color || 'var(--qp-gold)'
              return (
                <button
                  key={h.id}
                  type="button"
                  className="rounded-xl p-4 text-center cursor-pointer"
                  style={{ background: 'var(--qp-card-bg)', border: `1px solid ${hColor}45` }}
                  onClick={() => playAudio(h.example, `harakat-${h.id}`, 0.7)}
                >
                  <div dir="rtl" lang="ar" className="text-4xl font-arabic mb-1" style={{ color: hColor }}>{h.symbol}</div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>{h.name}</div>
                  <div dir="rtl" lang="ar" className="text-xl font-arabic my-1" style={{ color: 'var(--qp-text-secondary)' }}>{h.nameAr}</div>
                  <div className="text-xs mb-1" style={{ color: 'var(--qp-text-secondary)' }}>{h.desc}</div>
                  <div dir="rtl" lang="ar" className="text-lg font-arabic" style={{ color: hColor }}>{h.example}</div>
                </button>
              )
            })}
          </div>
        )}
        {letterFilter === 'tanwin' && (
          <div className="space-y-2.5">
            {TANWIN_MAD_DATA.filter((t) => t.id.startsWith('tanwin')).map((t) => {
              const tColor = t.id === 'tanwin-fath' ? HARAKAT_COLORS.tanwinFath : t.id === 'tanwin-kasr' ? HARAKAT_COLORS.tanwinKasr : HARAKAT_COLORS.tanwinDham
              return (
                <div key={t.id} className="rounded-xl p-3.5 flex items-center justify-between gap-3" style={{ background: 'var(--qp-card-bg)', border: `1px solid ${tColor}45` }}>
                  <div dir="rtl" lang="ar" className="text-3xl font-arabic shrink-0" style={{ color: tColor }}>{t.symbol}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>{t.name}</div>
                    <div className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>{t.desc}</div>
                  </div>
                  <button
                    type="button"
                    className="min-h-[42px] px-3 rounded-xl font-arabic text-xl flex items-center gap-1.5 shrink-0 cursor-pointer"
                    style={{ background: `${tColor}15`, border: `1px solid ${tColor}40`, color: tColor }}
                    onClick={() => playAudio(t.example, `tanwin-${t.id}`, 0.7)}
                  >
                    <span dir="rtl" lang="ar">{t.example}</span>
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )
            })}
          </div>
        )}
        {letterFilter === 'mad' && (
          <div className="space-y-2.5">
            {MAD_DETAIL.map((m) => (
              <div key={m.id} className="rounded-xl p-3 space-y-2" style={{ background: 'var(--qp-card-bg)', border: `1px solid ${m.color}40` }}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>{m.name} · {m.length}</span>
                  <span dir="rtl" lang="ar" className="text-xs" style={{ color: 'var(--qp-text-muted)' }}>{m.nameAr}</span>
                </div>
                <div dir="rtl" lang="ar" className="rounded-lg p-2 text-center text-lg font-arabic" style={{ background: 'var(--qp-bg-medium)', color: 'var(--qp-gold)' }}>
                  {m.example}
                </div>
                <button
                  type="button"
                  className="min-h-[40px] flex items-center gap-1.5 px-3 rounded-lg text-xs font-medium cursor-pointer"
                  style={{ background: `${m.color}15`, border: `1px solid ${m.color}35`, color: m.color }}
                  onClick={() => playAudio(m.example, `mad-${m.id}`)}
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> Dengar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  const currentBookPct = bookProgress(iqraBook)

  return (
    <div className="space-y-4 pb-6">
      {/* 1. Family / Multi-Murid Switcher (reuses kelas-mengaji-store.ts) */}
      <IqraFamilyBar
        students={students}
        activeProfileId={activeProfileId}
        snapshot={progressSnapshot}
        onSelectProfile={onSelectProfile}
        onAddStudent={onAddStudent}
        onOpenKelasTab={() => setSubTab('kelas')}
        onOpenJuzAmma={onOpenJuzAmma}
      />

      {/* 2. Upgraded "Teruskan Pembelajaran" Hero Card */}
      <div
        className="rounded-2xl border p-4 space-y-3"
        style={{
          background: 'var(--qp-card-bg)',
          borderColor: 'var(--qp-accent-border)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span
              className="inline-block rounded-full border px-2.5 py-0.5 text-xs leading-tight font-semibold"
              style={{
                borderColor: 'var(--qp-accent-border)',
                background: 'var(--qp-accent-soft)',
                color: 'var(--qp-gold)',
              }}
            >
              Buku Iqra&apos; · {currentTheme.colorNameMs}
            </span>
            <h3 className="mt-1.5 truncate text-base font-bold" style={{ color: 'var(--qp-text)' }}>
              {currentTheme.title} · Ms {iqraPage}/{currentTheme.pages}
            </h3>
            <p className="mt-0.5 text-xs leading-snug" style={{ color: 'var(--qp-text-secondary)' }}>
              {currentTheme.subtitle}
            </p>
          </div>
          <span
            dir="rtl"
            lang="ar"
            className="font-arabic flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-2xl font-bold text-white"
            style={{ background: `linear-gradient(135deg, ${currentTheme.spineHex}, ${currentTheme.coverHex})` }}
          >
            {currentTheme.arabicNumber}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ background: 'var(--qp-surface-subtle)' }}>
            <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(4, currentBookPct)}%`, background: currentTheme.coverHex }} />
          </div>
          <span className="text-xs font-bold tabular-nums shrink-0" style={{ color: 'var(--qp-gold)' }}>
            {currentBookPct}%
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => openBookPage(iqraBook, iqraPage)}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold cursor-pointer"
            style={{ background: 'var(--qp-gold-bright)', color: '#141417' }}
          >
            <span>Buka Iqra&apos; {iqraBook}</span>
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onOpenProgressCard(iqraBook, iqraPage, 0)}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold cursor-pointer"
            style={{
              background: 'var(--qp-bg-medium)',
              borderColor: 'var(--qp-border)',
              color: 'var(--qp-text)',
            }}
          >
            <ClipboardList className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
            <span className="truncate">Kad &amp; Tasmik</span>
          </button>
        </div>
      </div>

      {/* 3. Authentic 6-Jilid Buku Iqra' Shelf (192 ms) */}
      <IqraBookShelf
        completedPages={completedArray}
        ebtaPassed={ebtaPassed}
        currentBook={iqraBook}
        currentPage={iqraPage}
        onOpenBook={openBookPage}
        onOpenCombined={() => setView('combined')}
      />

      {/* 4. CBSA Stuck-Cell Review Queue */}
      <IqraCbsaQueue
        stuckCells={stuckCells}
        playingAudio={playingAudio}
        onPlayAudio={playAudio}
        onOpenPage={openBookPage}
        onClearCell={onToggleStuck}
        onClearAll={onClearAllStuck}
      />

      {/* 5. Makhraj & Tajwid Practice Grid */}
      <div>
        <div className="mb-2 flex items-center gap-1.5">
          <Target className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
          <span className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>
            Latihan Makhraj &amp; Tajwid
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { label: 'Huruf & Baris', desc: 'Hijaiyah, Tanwin, Mad', icon: BookOpen, onClick: () => setView('letters') },
            { label: 'Hukum Tajwid', desc: `${tajwidMasteredSize}/${totalTajwidRules} dikuasai`, icon: Target, onClick: () => setSubTab('tajwid') },
            { label: 'Kuiz & Sebutan', desc: 'Latihan interaktif', icon: Brain, onClick: () => setSubTab('latihan') },
            { label: 'Tanya Cikgu AI', desc: 'Bimbingan makhraj', icon: MessageCircle, onClick: () => setShowAITutor(true) },
          ].map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="flex min-h-[56px] items-center gap-2.5 rounded-2xl border p-3 text-left cursor-pointer"
                style={{ background: 'var(--qp-card-bg)', borderColor: 'var(--qp-border)' }}
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                  style={{ borderColor: 'var(--qp-accent-border)', background: 'var(--qp-accent-soft)', color: 'var(--qp-gold)' }}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>{item.label}</div>
                  <div className="truncate text-xs" style={{ color: 'var(--qp-text-secondary)' }}>{item.desc}</div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* 6. Progress Summary, Badges, Skill Level & Daily Challenge */}
      <div className="space-y-2.5">
        <div className="rounded-xl p-3 border" style={{ background: 'var(--qp-card-bg)', borderColor: 'var(--qp-border)' }}>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium" style={{ color: 'var(--qp-text)' }}>Progres Keseluruhan</span>
            <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--qp-gold)' }}>{overallProgress}%</span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--qp-surface-subtle)' }}>
            <motion.div className="h-full rounded-full" style={{ background: 'var(--qp-gold)' }} animate={{ width: `${overallProgress}%` }} />
          </div>
          <div className="flex justify-between mt-2.5 text-center">
            <div><div className="text-xs font-bold tabular-nums" style={{ color: 'var(--qp-text)' }}>{totalPagesCompleted}/{TOTAL_IQRA_PAGES}</div><div className="text-xs" style={{ color: 'var(--qp-text-muted)' }}>Halaman</div></div>
            <div><div className="text-xs font-bold tabular-nums" style={{ color: 'var(--qp-gold)' }}>{ebtaPassed.length}/6</div><div className="text-xs" style={{ color: 'var(--qp-text-muted)' }}>Lulus EBTA</div></div>
            <div><div className="text-xs font-bold tabular-nums" style={{ color: 'var(--qp-text)' }}>{tajwidMasteredSize}/{totalTajwidRules}</div><div className="text-xs" style={{ color: 'var(--qp-text-muted)' }}>Tajwid</div></div>
            <div><div className="text-xs font-bold tabular-nums" style={{ color: 'var(--qp-text)' }}>{hafazanVersesDone}/{totalHafazanVerses}</div><div className="text-xs" style={{ color: 'var(--qp-text-muted)' }}>Hafazan</div></div>
          </div>
        </div>

        <div className="rounded-xl p-3 border" style={{ background: 'var(--qp-card-bg)', borderColor: 'var(--qp-border)' }}>
          <div className="flex items-center gap-1.5 mb-2">
            <Award className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
            <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>Pencapaian</span>
            <span className="text-xs ml-auto tabular-nums" style={{ color: 'var(--qp-text-muted)' }}>{earnedBadges.length}/{BADGES.length}</span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {BADGES.map((badge) => {
              const earned = earnedBadges.includes(badge.id)
              return (
                <div key={badge.id} className="flex flex-col items-center gap-1 shrink-0">
                  <div
                    className="h-10 w-10 rounded-full flex items-center justify-center"
                    style={{
                      background: earned ? 'var(--qp-accent-soft)' : 'var(--qp-bg-medium)',
                      border: `2px solid ${earned ? 'var(--qp-gold)' : 'var(--qp-border)'}`,
                    }}
                  >
                    {earned ? <Award className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} /> : <Lock className="h-3.5 w-3.5" style={{ color: 'var(--qp-text-muted)' }} />}
                  </div>
                  <span className="text-xs leading-tight text-center max-w-[64px] truncate" style={{ color: earned ? 'var(--qp-gold)' : 'var(--qp-text-muted)' }}>
                    {badge.name}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        <div className="rounded-xl p-3 border flex items-center gap-2.5" style={{ background: 'var(--qp-card-bg)', borderColor: 'var(--qp-border)' }}>
          <Shield className="h-4 w-4 shrink-0" style={{ color: jakimLevel.color }} aria-hidden="true" />
          <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--qp-surface-subtle)' }}>
            <div className="h-full rounded-full" style={{ width: `${overallMastery}%`, background: jakimLevel.color }} />
          </div>
          <span className="text-xs font-semibold shrink-0" style={{ color: jakimLevel.color }}>{jakimLevel.level}</span>
        </div>

        <div className="rounded-xl p-3 border" style={{ background: 'var(--qp-card-bg)', borderColor: 'var(--qp-accent-border)' }}>
          <div className="flex items-center gap-1.5 mb-2">
            <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
            <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>Cabaran Harian</span>
            <span className="text-xs leading-tight ml-auto px-2 py-0.5 rounded-full" style={{ background: 'var(--qp-accent-soft)', color: 'var(--qp-gold)' }}>+20 XP</span>
          </div>
          <div className="rounded-lg p-3 text-center border" style={{ background: 'var(--qp-bg-medium)', borderColor: 'var(--qp-border)' }}>
            <div className="text-xs mb-2" style={{ color: 'var(--qp-text-secondary)' }}>{dailyChallenge.instruction}</div>
            {dailyChallenge.type === 'sebut' ? (
              <>
                <div dir="rtl" lang="ar" className="text-5xl font-arabic mb-2" style={{ color: 'var(--qp-gold)' }}>{dailyItem}</div>
                <button
                  type="button"
                  className="inline-flex min-h-[44px] items-center gap-1.5 mx-auto px-4 rounded-xl text-xs font-medium border cursor-pointer"
                  style={{ background: 'var(--qp-accent-soft)', color: 'var(--qp-gold)', borderColor: 'var(--qp-accent-border)' }}
                  onClick={() => {
                    playAudio(dailyItem, 'daily-challenge')
                    addXp(20)
                  }}
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> Sebut &amp; Dengar
                </button>
              </>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {['فَتْحَة', 'كَسْرَة', 'ضَمَّة'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    dir="rtl"
                    lang="ar"
                    className="min-h-[44px] rounded-xl text-sm font-arabic font-semibold border cursor-pointer"
                    style={{ background: 'var(--qp-card-bg)', borderColor: 'var(--qp-border)', color: 'var(--qp-text)' }}
                    onClick={() => handleHarakatChallenge(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}
          </div>
          {challengeXp > 0 && <div className="text-xs mt-1.5 text-right tabular-nums" style={{ color: 'var(--qp-gold)' }}>+{challengeXp} XP hari ini</div>}
        </div>

        <p className="text-center text-xs leading-relaxed py-2 border-t" style={{ borderColor: 'var(--qp-border)', color: 'var(--qp-text-muted)' }}>
          {IQRA_TALAQQI_GUIDANCE_MS}
        </p>
      </div>
    </div>
  )
}

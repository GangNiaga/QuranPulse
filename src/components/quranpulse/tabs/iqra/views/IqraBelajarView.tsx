'use client'

import { useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  ChevronLeft, ChevronRight, Volume2, Star, CheckCircle,
  Play, Pause, Award, Shield, Calendar, Lock, BookOpen, Brain, Target, MessageCircle,
} from 'lucide-react'
import {
  type IqraSubTab,
  type LetterFilter,
  IQRA_BOOKS,
  ENHANCED_LETTERS,
  BADGES,
  DAILY_CHALLENGES,
  HARAKAT_COLORS,
  HARAKAT_DATA,
  TANWIN_MAD_DATA,
  MAD_DETAIL,
  TAFSIR_HURUF_FUNGSI,
  QURAN_VERSES_PER_BOOK,
} from '../types'
import { IqraBookNavigator } from '../IqraBookNavigator'
import { IQRA_PAGE_CONTENT } from '../iqra-pages'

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
  isAutoPlaying: boolean
  startAutoPlay: () => void
  setShowLetterDetail: (idx: number | null) => void
  setSubTab: (tab: IqraSubTab) => void
  setShowAITutor: (show: boolean) => void
}

function getHarakatColor(type?: string): string {
  if (!type) return '#d4af37'
  const map: Record<string, string> = {
    fathah: HARAKAT_COLORS.fathah,
    kasrah: HARAKAT_COLORS.kasrah,
    dhammah: HARAKAT_COLORS.dhammah,
    sukun: HARAKAT_COLORS.sukun,
    shaddah: HARAKAT_COLORS.shaddah,
    'tanwin-fath': HARAKAT_COLORS.tanwinFath,
    'tanwin-kasr': HARAKAT_COLORS.tanwinKasr,
    'tanwin-dham': HARAKAT_COLORS.tanwinDham,
  }
  return map[type] || '#d4af37'
}

function getIqraAudioText(iqraBook: number, iqraPage: number): string {
  const pageKey = `${iqraBook}-${iqraPage}`
  const pageData = IQRA_PAGE_CONTENT[pageKey]
  if (pageData && pageData.items.length > 0) {
    return pageData.items.map(item => item.audioText || item.transliteration || item.display).join(', ')
  }
  return `Iqra ${iqraBook}, halaman ${iqraPage}`
}

function renderIqraContent(iqraBook: number, iqraPage: number, playAudio: (text: string, id: string, speed?: number) => void) {
  const pageKey = `${iqraBook}-${iqraPage}`
  const pageData = IQRA_PAGE_CONTENT[pageKey]
  const bookInfo = IQRA_BOOKS.find(b => b.id === iqraBook) || IQRA_BOOKS[0]

  if (pageData) {
    const isVerse = pageData.type === 'verses'
    const isRules = pageData.type === 'rules'
    const isLetters = pageData.type === 'letters'
    const isPractice = pageData.type === 'practice' || pageData.type === 'review'

    return (
      <div className="w-full">
        <div className="text-center mb-3">
          <span className="text-xs px-2.5 py-1 rounded-full inline-block mb-1" style={{ background: `${bookInfo.color}15`, color: bookInfo.color, border: `1px solid ${bookInfo.color}25` }}>
            {pageData.titleMs}
          </span>
        </div>

        {pageData.ruleFocus && (
          <div className="text-center mb-2">
            <span className="text-xs px-2.5 py-0.5 rounded-full inline-flex items-center gap-1" style={{ background: 'rgba(212,175,55,0.1)', color: '#d4af37', border: '1px solid rgba(212,175,55,0.2)' }}>
              {pageData.ruleFocus}
            </span>
          </div>
        )}

        <div className="text-center mb-4 px-2">
          <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text-secondary, rgba(204,204,204,0.7))' }}>{pageData.instruction}</p>
        </div>

        {isLetters && (
          <div className="grid grid-cols-3 gap-2.5">
            {pageData.items.map((item, i) => {
              const color = item.color || getHarakatColor(item.harakatType)
              return (
                <motion.button
                  key={i}
                  type="button"
                  className="aspect-square rounded-xl flex flex-col items-center justify-center cursor-pointer"
                  style={{ background: `${color}12`, border: `1px solid ${color}30` }}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.03 }}
                  onClick={() => playAudio(item.audioText || item.transliteration || '', `iqra-item-${pageKey}-${i}`, 0.7)}
                >
                  <span className="text-3xl font-arabic" style={{ color }}>{item.display}</span>
                  {item.transliteration && <span className="text-xs mt-1" style={{ color: 'var(--qp-text-secondary)' }}>{item.transliteration}</span>}
                  {item.rule && <span className="text-xs mt-0.5 px-1 rounded" style={{ background: `${color}15`, color }}>{item.rule}</span>}
                </motion.button>
              )
            })}
          </div>
        )}

        {isRules && (
          <div className="space-y-3">
            {pageData.items.map((item, i) => {
              const color = item.color || getHarakatColor(item.harakatType)
              return (
                <motion.div
                  key={i}
                  className="rounded-xl p-3.5"
                  style={{ background: `${color}10`, border: `1px solid ${color}25` }}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                >
                  <div className="flex items-center gap-3">
                    <div className="text-3xl font-arabic shrink-0" style={{ color, direction: 'rtl' as const }}>{item.display}</div>
                    <div className="flex-1 min-w-0">
                      {item.transliteration && <div className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>{item.transliteration}</div>}
                      {item.rule && <div className="text-xs mt-0.5" style={{ color }}>{item.rule}</div>}
                    </div>
                    <button
                      type="button"
                      className="flex h-10 w-10 items-center justify-center rounded-lg shrink-0 cursor-pointer"
                      style={{ background: `${color}15` }}
                      aria-label="Dengar bacaan"
                      onClick={() => playAudio(item.audioText || item.transliteration || '', `iqra-item-${pageKey}-${i}`, 0.7)}
                    >
                      <Volume2 className="h-4 w-4" style={{ color }} />
                    </button>
                  </div>
                </motion.div>
              )
            })}
          </div>
        )}

        {(pageData.type === 'harakat' || pageData.type === 'words') && (
          <div className={`grid ${pageData.items.length <= 4 ? 'grid-cols-2' : 'grid-cols-3'} gap-2.5`}>
            {pageData.items.map((item, i) => {
              const color = item.color || getHarakatColor(item.harakatType)
              return (
                <motion.button
                  key={i}
                  type="button"
                  className="rounded-xl p-3 text-center cursor-pointer"
                  style={{ background: `${color}10`, border: `1px solid ${color}25` }}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.03 }}
                  onClick={() => playAudio(item.audioText || item.transliteration || '', `iqra-item-${pageKey}-${i}`, 0.7)}
                >
                  <div className="text-2xl font-arabic mb-1" style={{ color, direction: 'rtl' as const }}>{item.display}</div>
                  {item.transliteration && <div className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>{item.transliteration}</div>}
                  {item.rule && <div className="text-xs mt-1 px-1.5 py-0.5 rounded-full inline-block" style={{ background: `${color}12`, color }}>{item.rule}</div>}
                </motion.button>
              )
            })}
          </div>
        )}

        {(isVerse || isPractice) && (
          <div className="space-y-2.5">
            {pageData.items.map((item, i) => {
              const color = item.color || getHarakatColor(item.harakatType)
              return (
                <motion.div
                  key={i}
                  className="rounded-xl p-3 text-center"
                  style={{ background: isVerse ? `${bookInfo.color}06` : `${color}06`, border: `1px solid ${isVerse ? `${bookInfo.color}12` : `${color}15`}` }}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                >
                  <p className={`${isVerse ? 'text-xl' : 'text-2xl'} leading-loose font-arabic`} style={{ color: isVerse ? 'var(--qp-text, #ffffff)' : color, direction: 'rtl' as const }}>{item.display}</p>
                  {item.transliteration && <p className="text-xs mt-1.5" style={{ color: 'var(--qp-text-secondary, rgba(204,204,204,0.5))' }}>{item.transliteration}</p>}
                  {item.rule && <p className="text-xs mt-1" style={{ color: `${color}90` }}>{item.rule}</p>}
                </motion.div>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  const verses = QURAN_VERSES_PER_BOOK[iqraBook] || [
    { verse: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ', translation: 'Dengan nama Allah Yang Maha Pemurah Lagi Maha Penyayang', surah: 'Al-Fatihah 1:1' },
    { verse: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ', translation: 'Katakanlah: Dialah Allah Yang Maha Esa', surah: 'Al-Ikhlas 112:1' },
  ]
  const labels: Record<number, string> = { 1: 'Huruf Hijaiyah + Fathah', 2: 'Huruf Bersambung + Mad Asli', 3: 'Kasrah, Dhammah & Mad', 4: 'Tanwin, Qalqalah & Izhar', 5: 'Qamariyyah, Syamsiyyah & Idgham', 6: 'Tajwid Lengkap & Bacaan Quran' }
  return (
    <div className="w-full">
      <div className="text-center mb-3"><span className="text-xs px-2.5 py-1 rounded-full" style={{ background: `${bookInfo.color}12`, color: bookInfo.color }}>{labels[iqraBook] || 'Latihan'}</span></div>
      <div className="space-y-2">
        {verses.map((v, i) => (
          <div key={i} className="rounded-xl p-3 text-center" style={{ background: `${bookInfo.color}06`, border: `1px solid ${bookInfo.color}12` }}>
            <p className="text-xl leading-loose font-arabic" style={{ color: 'var(--qp-text, #ffffff)', direction: 'rtl' }}>{v.verse}</p>
            <p className="text-xs mt-1.5" style={{ color: 'var(--qp-text-secondary, rgba(204,204,204,0.5))' }}>{v.translation}</p>
            <p className="text-xs" style={{ color: 'var(--qp-text-muted, rgba(204,204,204,0.3))' }}>{v.surah}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

export function IqraBelajarView({
  iqraBook, iqraPage, setIqraBook, setIqraPage, addXp,
  completedPages, markIqraPageComplete,
  bookProgress, overallProgress, totalPagesCompleted,
  tajwidMasteredSize, totalTajwidRules, hafazanVersesDone, totalHafazanVerses,
  earnedBadges, learningMode, geniusMode,
  letterFilter, setLetterFilter, filteredLetters,
  playingAudio, playAudio, isAutoPlaying, startAutoPlay,
  setShowLetterDetail, setSubTab, setShowAITutor,
}: IqraBelajarViewProps) {
  const [view, setView] = useState<'books' | 'reader' | 'letters' | 'tajwid' | 'combined'>('books')
  const [challengeXp, setChallengeXp] = useState(0)

  const currentBook = IQRA_BOOKS.find(b => b.id === iqraBook) || IQRA_BOOKS[0]
  const pageKey = `${iqraBook}-${iqraPage}`

  const navigatePage = useCallback((delta: number) => {
    const newPage = Math.max(1, Math.min(currentBook.pages, iqraPage + delta))
    setIqraPage(newPage)
  }, [currentBook.pages, iqraPage, setIqraPage])

  const markComplete = useCallback(() => {
    markIqraPageComplete(pageKey)
    addXp(25)
  }, [pageKey, markIqraPageComplete, addXp])

  // Daily challenge
  const dailySeed = Math.floor(Date.now() / 86400000)
  const dailyChallengeIdx = dailySeed % DAILY_CHALLENGES.length
  const dailyChallenge = DAILY_CHALLENGES[dailyChallengeIdx]
  const dailyItem = dailyChallenge.items[dailySeed % dailyChallenge.items.length]

  const handleHarakatChallenge = useCallback((choice: string) => {
    if (choice.includes(dailyItem.charAt(0))) {
      setChallengeXp(prev => prev + 20)
      addXp(20)
    }
  }, [dailyItem, addXp])

  // JAKIM skill level
  const overallMastery = Math.round((overallProgress + (tajwidMasteredSize / totalTajwidRules) * 100 + (hafazanVersesDone / totalHafazanVerses) * 100) / 3)
  const jakimLevel: { level: string; color: string } = overallMastery >= 75 ? { level: 'Lanjutan (Advanced)', color: '#d4af37' } : overallMastery >= 40 ? { level: 'Pertengahan (Intermediate)', color: '#d4af37' } : { level: 'Pemula (Beginner)', color: '#6a6ab6' }

  if (view === 'reader') {
    return (
      <div className="pb-10">
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            className="flex min-h-[40px] items-center gap-1 text-xs font-medium cursor-pointer"
            style={{ color: 'var(--qp-gold)' }}
            onClick={() => setView('books')}
          >
            <ChevronLeft className="h-4 w-4" /> Kembali
          </button>
          <div className="text-center">
            <div className="text-xs font-semibold" style={{ color: currentBook.color }}>Iqra {iqraBook}</div>
            <div className="text-xs" style={{ color: 'var(--qp-text-muted)' }}>Halaman {iqraPage}/{currentBook.pages}</div>
          </div>
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-xl cursor-pointer"
            style={{ background: 'var(--qp-accent-soft)', border: '1px solid var(--qp-accent-border)' }}
            onClick={markComplete}
            aria-label="Tandakan halaman selesai"
          >
            {completedPages.has(pageKey) ? <CheckCircle className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} /> : <Star className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} />}
          </button>
        </div>
        <div className="h-1.5 rounded-full mb-3 overflow-hidden" style={{ background: 'var(--qp-surface-subtle)' }}>
          <motion.div className="h-full rounded-full" style={{ background: currentBook.color }} animate={{ width: `${(iqraPage / currentBook.pages) * 100}%` }} />
        </div>
        <motion.div
          className="rounded-xl p-5 min-h-[350px] flex flex-col items-center justify-center"
          style={{ background: 'var(--qp-card-bg)', border: `1px solid ${currentBook.color}30` }}
          key={pageKey}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          {renderIqraContent(iqraBook, iqraPage, playAudio)}
          <button
            type="button"
            className="mt-5 flex min-h-[44px] items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer"
            style={{ background: `${currentBook.color}18`, color: currentBook.color, border: `1px solid ${currentBook.color}35` }}
            onClick={() => playAudio(getIqraAudioText(iqraBook, iqraPage), `iqra-${pageKey}`)}
          >
            {playingAudio === `iqra-${pageKey}` ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            Dengar Bacaan
          </button>
        </motion.div>
        <div className="flex justify-between mt-3">
          <button
            type="button"
            className="flex min-h-[44px] items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-40"
            style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)', color: iqraPage > 1 ? 'var(--qp-gold)' : 'var(--qp-text-muted)' }}
            disabled={iqraPage <= 1}
            onClick={() => navigatePage(-1)}
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Sebelum
          </button>
          {completedPages.has(pageKey) && <span className="text-xs font-medium self-center" style={{ color: 'var(--qp-gold)' }}>Selesai</span>}
          <button
            type="button"
            className="flex min-h-[44px] items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-40"
            style={{ background: `${currentBook.color}18`, border: `1px solid ${currentBook.color}35`, color: currentBook.color }}
            disabled={iqraPage >= currentBook.pages}
            onClick={() => navigatePage(1)}
          >
            Seterusnya <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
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
            <ChevronLeft className="h-4 w-4" /> Kembali
          </button>
          <span className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>Huruf Hijaiyah</span>
          <div style={{ width: 60 }} />
        </div>
        <div className="flex gap-1.5 mb-3 overflow-x-auto pb-1">
          {(['all', 'hijaiyah', 'harakat', 'tanwin', 'mad'] as LetterFilter[]).map(f => (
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
          {(letterFilter === 'all' || letterFilter === 'hijaiyah') && filteredLetters.length > 0 && (
            <button
              type="button"
              className="min-h-[40px] px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap flex items-center gap-1 cursor-pointer"
              style={{
                background: isAutoPlaying ? 'var(--qp-accent-soft)' : 'var(--qp-card-bg)',
                border: `1px solid ${isAutoPlaying ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
                color: isAutoPlaying ? 'var(--qp-gold)' : 'var(--qp-text-secondary)',
              }}
              onClick={startAutoPlay}
            >
              {isAutoPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {isAutoPlaying ? 'Henti' : 'Auto'}
            </button>
          )}
        </div>
        {(letterFilter === 'all' || letterFilter === 'hijaiyah') && (
          <div className={`grid ${learningMode === 'kids' ? 'grid-cols-3' : 'grid-cols-5'} gap-2`}>
            {filteredLetters.map((letter, i) => {
              const tafsir = TAFSIR_HURUF_FUNGSI.find(t => t.letter === letter.letter)
              const isQalqalah = tafsir?.isQalqalah ?? false
              const isThick = tafsir?.isThick ?? false
              const isMadd = tafsir?.isMadd ?? false
              const dotColor = isQalqalah ? '#e11d48' : isThick ? 'var(--qp-gold)' : isMadd ? '#2563eb' : null
              return (
                <motion.button
                  key={letter.id}
                  type="button"
                  className="aspect-square rounded-xl flex flex-col items-center justify-center relative cursor-pointer"
                  style={{
                    background: 'var(--qp-card-bg)',
                    border: playingAudio === `letter-grid-${letter.id}`
                      ? '2px solid var(--qp-gold)'
                      : isThick && geniusMode
                        ? '1px solid var(--qp-accent-border)'
                        : '1px solid var(--qp-border)',
                  }}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.015 }}
                  onClick={() => { setShowLetterDetail(i); playAudio(letter.name, `letter-grid-${letter.id}`) }}
                >
                  <span className={`${learningMode === 'kids' ? 'text-3xl' : 'text-lg'}`} style={{ color: isThick && geniusMode ? 'var(--qp-gold)' : 'var(--qp-text)' }}>{letter.letter}</span>
                  <span className="text-xs mt-0.5" style={{ color: 'var(--qp-text-secondary)' }}>{letter.name}</span>
                  {dotColor && geniusMode && <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full" style={{ background: dotColor }} />}
                  {geniusMode && tafsir && tafsir.categories.length > 0 && <span className="absolute bottom-0.5 left-0.5 text-xs px-0.5 rounded" style={{ background: 'rgba(139,92,246,0.18)', color: '#7c3aed' }}>{tafsir.categories[0]}</span>}
                </motion.button>
              )
            })}
          </div>
        )}
        {letterFilter === 'harakat' && (
          <div className="grid grid-cols-2 gap-2.5">
            {[...HARAKAT_DATA, { id: 'sukun', name: 'Sukun', nameAr: 'سُكُون', symbol: 'ْ', desc: 'Tanpa baris — huruf mati', example: 'بْ (b)', color: HARAKAT_COLORS.sukun }, { id: 'shaddah', name: 'Syaddah', nameAr: 'شَدَّة', symbol: 'ّ', desc: 'Gandaan — bunyi berulang', example: 'بّ (bb)', color: HARAKAT_COLORS.shaddah }].map(h => {
              const hColor = h.id === 'fathah' ? HARAKAT_COLORS.fathah : h.id === 'kasrah' ? HARAKAT_COLORS.kasrah : h.id === 'dhammah' ? HARAKAT_COLORS.dhammah : (h as { color?: string }).color || '#d4af37'
              return (
                <motion.button
                  key={h.id}
                  type="button"
                  className="rounded-xl p-4 text-center cursor-pointer"
                  style={{ background: 'var(--qp-card-bg)', border: `1px solid ${hColor}35` }}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  onClick={() => playAudio(h.example.replace(/[()]/g, '').trim(), `harakat-${h.id}`, 0.7)}
                >
                  <div className="text-4xl font-arabic mb-1" style={{ color: hColor }}>{h.symbol}</div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>{h.name}</div>
                  <div className="text-2xl font-arabic my-1" style={{ color: 'var(--qp-text-secondary)' }}>{h.nameAr}</div>
                  <div className="text-xs mb-1.5" style={{ color: 'var(--qp-text-secondary)' }}>{h.desc}</div>
                  <div className="text-lg font-arabic" style={{ color: hColor }}>{h.example}</div>
                  <Volume2 className="h-3 w-3 mx-auto mt-1.5" style={{ color: hColor }} />
                </motion.button>
              )
            })}
          </div>
        )}
        {letterFilter === 'tanwin' && (
          <div className="space-y-2.5">
            {TANWIN_MAD_DATA.filter(t => t.id.startsWith('tanwin')).map((t, i) => {
              const tColor = t.id === 'tanwin-fath' ? HARAKAT_COLORS.tanwinFath : t.id === 'tanwin-kasr' ? HARAKAT_COLORS.tanwinKasr : HARAKAT_COLORS.tanwinDham
              return (
                <motion.div key={t.id} className="rounded-xl p-4" style={{ background: 'var(--qp-card-bg)', border: `1px solid ${tColor}35` }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                  <div className="flex items-center gap-3">
                    <div className="text-4xl font-arabic" style={{ color: tColor }}>{t.symbol}</div>
                    <div className="flex-1">
                      <div className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>{t.name}</div>
                      <div className="text-xl font-arabic" style={{ color: 'var(--qp-text-secondary)' }}>{t.nameAr}</div>
                      <div className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>{t.desc}</div>
                    </div>
                    <div className="text-2xl font-arabic" style={{ color: tColor }}>{t.example}</div>
                  </div>
                  <button
                    type="button"
                    className="mt-2 min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                    style={{ background: `${tColor}15`, border: `1px solid ${tColor}35`, color: tColor }}
                    onClick={() => playAudio(t.example.replace(/[()]/g, '').trim(), `tanwin-${t.id}`, 0.7)}
                  >
                    <Volume2 className="h-3.5 w-3.5" /> Dengar
                  </button>
                </motion.div>
              )
            })}
          </div>
        )}
        {letterFilter === 'mad' && (
          <div className="space-y-2.5">
            {MAD_DETAIL.map((m, i) => (
              <motion.div key={m.id} className="rounded-xl p-3" style={{ background: 'var(--qp-card-bg)', border: `1px solid ${m.color}30` }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: m.color }} />
                  <div className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>{m.name}</div>
                  <div className="text-xs" style={{ color: 'var(--qp-text-muted)', direction: 'rtl' as const }}>{m.nameAr}</div>
                </div>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="rounded-lg p-2" style={{ background: 'var(--qp-bg-medium)', border: '1px solid var(--qp-border)' }}>
                    <div className="text-xs uppercase tracking-wide" style={{ color: 'var(--qp-text-muted)' }}>Panjang</div>
                    <div className="text-xs font-semibold" style={{ color: m.color }}>{m.length}</div>
                  </div>
                  <div className="rounded-lg p-2" style={{ background: 'var(--qp-bg-medium)', border: '1px solid var(--qp-border)' }}>
                    <div className="text-xs uppercase tracking-wide" style={{ color: 'var(--qp-text-muted)' }}>Iqra&apos; Buku</div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>{m.book}</div>
                  </div>
                </div>
                <div className="rounded-lg p-2 text-center" style={{ background: 'var(--qp-bg-medium)', border: '1px solid var(--qp-border)' }}>
                  <div className="text-lg font-arabic" style={{ color: 'var(--qp-gold)', direction: 'rtl' as const }}>{m.example}</div>
                </div>
                <button
                  type="button"
                  className="mt-2 min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                  style={{ background: `${m.color}15`, border: `1px solid ${m.color}35`, color: m.color }}
                  onClick={() => playAudio(m.example, `mad-${m.id}`)}
                >
                  <Volume2 className="h-3.5 w-3.5" /> Dengar
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-10">
      {/* 1. Single "Teruskan" Card at Top */}
      <div className="rounded-2xl border border-[var(--qp-accent-border)] bg-[var(--qp-card-bg)] p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-block rounded-full border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--qp-gold)]">
              Teruskan Pembelajaran
            </span>
            <h3 className="mt-1.5 truncate text-base font-bold text-[var(--qp-text)]">
              {currentBook.title} · Halaman {iqraPage}/{currentBook.pages}
            </h3>
            <p className="mt-0.5 truncate text-xs text-[var(--qp-text-secondary)]">{currentBook.desc}</p>
          </div>
          <button
            type="button"
            onClick={() => setView('reader')}
            className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[var(--qp-gold-bright)] px-4 text-xs font-bold text-[#141417] hover:opacity-90 cursor-pointer"
          >
            Teruskan <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--qp-surface-subtle)]">
            <div
              className="h-full rounded-full bg-[var(--qp-gold)] transition-all"
              style={{ width: `${Math.max(4, bookProgress(iqraBook))}%` }}
            />
          </div>
          <span className="text-xs font-semibold text-[var(--qp-gold)]">{bookProgress(iqraBook)}%</span>
        </div>
      </div>

      {/* 2. Compact 6-Book Iqra Path */}
      <IqraBookNavigator bookProgress={bookProgress} setIqraBook={setIqraBook} setIqraPage={setIqraPage} setView={setView} />

      {/* 3. Makhraj & Tajwid Practice Grid (>= 44px touch targets, Lucide SVG icons) */}
      <div>
        <div className="mb-2 flex items-center gap-1.5">
          <Target className="h-4 w-4 text-[var(--qp-gold)]" />
          <span className="text-xs font-semibold text-[var(--qp-text)]">Latihan Makhraj &amp; Tajwid</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            className="flex min-h-[56px] items-center gap-2.5 rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-3 text-left transition-colors hover:border-[var(--qp-accent-border)] cursor-pointer"
            onClick={() => setView('letters')}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]">
              <BookOpen className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[var(--qp-text)]">Huruf &amp; Baris</div>
              <div className="truncate text-xs text-[var(--qp-text-secondary)]">Hijaiyah, Tanwin, Mad</div>
            </div>
          </button>
          <button
            type="button"
            className="flex min-h-[56px] items-center gap-2.5 rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-3 text-left transition-colors hover:border-[var(--qp-accent-border)] cursor-pointer"
            onClick={() => setSubTab('tajwid')}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]">
              <Target className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[var(--qp-text)]">Hukum Tajwid</div>
              <div className="truncate text-xs text-[var(--qp-text-secondary)]">{tajwidMasteredSize}/{totalTajwidRules} dikuasai</div>
            </div>
          </button>
          <button
            type="button"
            className="flex min-h-[56px] items-center gap-2.5 rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-3 text-left transition-colors hover:border-[var(--qp-accent-border)] cursor-pointer"
            onClick={() => setSubTab('latihan')}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]">
              <Brain className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[var(--qp-text)]">Kuiz &amp; Sebutan</div>
              <div className="truncate text-xs text-[var(--qp-text-secondary)]">Latihan interaktif</div>
            </div>
          </button>
          <button
            type="button"
            className="flex min-h-[56px] items-center gap-2.5 rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-3 text-left transition-colors hover:border-[var(--qp-accent-border)] cursor-pointer"
            onClick={() => setShowAITutor(true)}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]">
              <MessageCircle className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[var(--qp-text)]">Tanya Cikgu AI</div>
              <div className="truncate text-xs text-[var(--qp-text-secondary)]">Bimbingan makhraj</div>
            </div>
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="rounded-xl p-3 bg-[var(--qp-card-bg)] border border-[var(--qp-border)]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium text-[var(--qp-text)]">Progres Keseluruhan</span>
            <span className="text-xs font-semibold text-[var(--qp-gold)]">{overallProgress}%</span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden bg-[var(--qp-surface-subtle)]">
            <motion.div className="h-full rounded-full bg-[var(--qp-gold)]" animate={{ width: `${overallProgress}%` }} />
          </div>
          <div className="flex justify-between mt-2.5">
            <div className="text-center"><div className="text-xs font-bold text-[var(--qp-text)]">{totalPagesCompleted}</div><div className="text-xs text-[var(--qp-text-muted)]">Halaman</div></div>
            <div className="text-center"><div className="text-xs font-bold text-[var(--qp-gold)]">{tajwidMasteredSize}/{totalTajwidRules}</div><div className="text-xs text-[var(--qp-text-muted)]">Tajwid</div></div>
            <div className="text-center"><div className="text-xs font-bold text-[var(--qp-text)]">{hafazanVersesDone}/{totalHafazanVerses}</div><div className="text-xs text-[var(--qp-text-muted)]">Hafazan</div></div>
          </div>
        </div>

        <div className="rounded-xl p-3 bg-[var(--qp-card-bg)] border border-[var(--qp-border)]">
          <div className="flex items-center gap-1.5 mb-2">
            <Award className="h-3.5 w-3.5 text-[var(--qp-gold)]" />
            <span className="text-xs font-semibold text-[var(--qp-gold)]">Pencapaian</span>
            <span className="text-xs ml-auto text-[var(--qp-text-muted)]">{earnedBadges.length}/{BADGES.length}</span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {BADGES.map(badge => {
              const earned = earnedBadges.includes(badge.id)
              return (
                <div key={badge.id} className="flex flex-col items-center gap-1 flex-shrink-0">
                  <div
                    className="h-10 w-10 rounded-full flex items-center justify-center text-sm"
                    style={{
                      background: earned ? 'var(--qp-accent-soft)' : 'var(--qp-bg-medium)',
                      border: `2px solid ${earned ? 'var(--qp-gold)' : 'var(--qp-border)'}`,
                    }}
                  >
                    {earned ? <Award className="h-4 w-4 text-[var(--qp-gold)]" /> : <Lock className="h-3.5 w-3.5 text-[var(--qp-text-muted)]" />}
                  </div>
                  <span
                    className="text-xs text-center max-w-[64px]"
                    style={{ color: earned ? 'var(--qp-gold)' : 'var(--qp-text-muted)' }}
                  >
                    {badge.name}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        <div className="rounded-xl p-3 bg-[var(--qp-card-bg)] border border-[var(--qp-border)]">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Shield className="h-3.5 w-3.5" style={{ color: jakimLevel.color }} />
            <span className="text-xs font-semibold text-[var(--qp-text)]">Tahap Kemahiran Bacaan</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-1.5 flex-1 rounded-full overflow-hidden bg-[var(--qp-surface-subtle)]">
              <div className="h-full rounded-full" style={{ width: `${overallMastery}%`, background: jakimLevel.color }} />
            </div>
            <span className="text-xs font-semibold" style={{ color: jakimLevel.color }}>{jakimLevel.level}</span>
          </div>
        </div>

        <div className="rounded-xl p-3 bg-[var(--qp-card-bg)] border border-[var(--qp-accent-border)]">
          <div className="flex items-center gap-1.5 mb-2">
            <Calendar className="h-3.5 w-3.5 text-[var(--qp-gold)]" />
            <span className="text-xs font-semibold text-[var(--qp-gold)]">Cabaran Harian</span>
            <span className="text-xs ml-auto px-2 py-0.5 rounded-full bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]">+20 XP</span>
          </div>
          <div className="rounded-lg p-3 text-center bg-[var(--qp-bg-medium)] border border-[var(--qp-border)]">
            <div className="text-xs mb-2 text-[var(--qp-text-secondary)]">{dailyChallenge.instruction}</div>
            {dailyChallenge.type === 'sebut' ? (
              <>
                <div className="text-5xl font-arabic mb-2 text-[var(--qp-gold)]">{dailyItem}</div>
                <button
                  type="button"
                  className="inline-flex min-h-[44px] items-center gap-1.5 mx-auto px-4 rounded-xl text-xs font-medium bg-[var(--qp-accent-soft)] text-[var(--qp-gold)] border border-[var(--qp-accent-border)] cursor-pointer"
                  onClick={() => { playAudio(dailyItem, 'daily-challenge'); addXp(20) }}
                >
                  <Volume2 className="h-3.5 w-3.5" /> Sebut &amp; Dengar
                </button>
              </>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {['فَتْحَة (a)', 'كَسْرَة (i)', 'ضَمَّة (u)'].map((opt, i) => (
                  <button
                    key={i}
                    type="button"
                    className="min-h-[44px] rounded-xl text-xs font-medium bg-[var(--qp-card-bg)] border border-[var(--qp-border)] text-[var(--qp-text)] cursor-pointer"
                    onClick={() => handleHarakatChallenge(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}
          </div>
          {challengeXp > 0 && <div className="text-xs mt-1.5 text-right text-[var(--qp-gold)]">+{challengeXp} XP hari ini</div>}
        </div>

        <div className="text-center py-2 border-t border-[var(--qp-border)]">
          <span className="text-xs text-[var(--qp-text-muted)]">Modul latihan kendiri QuranPulse Malaysia — rujuk guru Al-Quran bertauliah untuk talaqqi musyafahah.</span>
        </div>
      </div>
    </div>
  )
}

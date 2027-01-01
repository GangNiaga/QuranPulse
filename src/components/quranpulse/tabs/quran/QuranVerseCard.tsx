'use client'

import { Fragment, memo, useCallback, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Bookmark, CheckCircle2, Loader2, MessageCircle,
  MessageCircleQuestion, MoreHorizontal, Pause, Play, Share2, StickyNote, Link2,
} from 'lucide-react'
import type { SurahInfo } from '@/lib/quran-data'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useQuranReaderStore, makeAyahNoteKey } from '@/stores/quran-reader-store'
import { segmentTajweedText, TAJWID_COLOR_MAP } from './tajweed-utils'
import { getArabicFontClass } from '@/components/quranpulse/malaysia-time'
import { QuranAyahNoteBox } from './QuranAyahNoteBox'
import { shareAyahText, buildAyahShareText } from '@/lib/ayah-share'
import type { VerseData } from './types'

interface QuranVerseCardProps {
  selectedSurah: number
  surahInfo: SurahInfo | undefined
  verse: VerseData
  isPlayingAyah: boolean
  isHighlightedAyah: boolean
  isAudioLoading: boolean
  isSajda: boolean
  sajdaType?: 'sunnah' | 'wajib'
  showTranslation: boolean
  showEnTranslation: boolean
  showTajwid: boolean
  showWordByWord: boolean
  selectedWord: { word: string; verseNum: number; wordIndex: number } | null
  setSelectedWord: (w: { word: string; verseNum: number; wordIndex: number } | null) => void
  currentWordIndex: number | null
  togglePlay: (ayah?: number) => void
  openTafsir: (verse: VerseData) => void
  handleShareVerse: (verse: VerseData) => void
  onShareStudyLink: (ayahNumber: number) => void
  onSelectAyah: (ayahNumber: number) => void
  isRead: boolean
  onToggleRead?: (surahId: number, verseNumber: number) => void
  setAyahRef: (verseNumber: number, el: HTMLDivElement | null) => void
}

export const QuranVerseCard = memo(function QuranVerseCard({
  selectedSurah, surahInfo, verse, isPlayingAyah, isHighlightedAyah, isAudioLoading,
  isSajda, sajdaType, showTranslation, showEnTranslation, showTajwid, showWordByWord,
  selectedWord, setSelectedWord, currentWordIndex, togglePlay, openTafsir,
  handleShareVerse, onShareStudyLink, onSelectAyah, isRead, onToggleRead, setAyahRef,
}: QuranVerseCardProps) {
  // Narrow selectors (TUGAS-15): each card subscribes only to the two values it
  // renders, so a store change elsewhere cannot re-render every ayah card.
  const isBookmarked = useQuranPulseStore((s) =>
    s.isVerseBookmarked(selectedSurah, verse.verseNumber)
  )
  const arabicSizeClass = getArabicFontClass(
    useQuranPulseStore((s) => s.arabicFontSize),
    useQuranPulseStore((s) => s.elderlyMode)
  )
  const toggleVerseBookmark = useQuranPulseStore((s) => s.toggleVerseBookmark)
  const openUstazWithPrompt = useQuranPulseStore((s) => s.openUstazWithPrompt)
  const hasNote = useQuranReaderStore((s) => Boolean(s.ayahNotes[makeAyahNoteKey(selectedSurah, verse.verseNumber)]))
  const [editingNote, setEditingNote] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [shareToast, setShareToast] = useState<string | null>(null)

  const handleShareAyah = useCallback(async () => {
    const reference = `${surahInfo?.nameMs || selectedSurah}:${verse.verseNumber}`
    const result = await shareAyahText(buildAyahShareText(verse.arabic, reference))
    setShareToast(result.message)
    setTimeout(() => setShareToast(null), 2000)
  }, [verse.arabic, verse.verseNumber, surahInfo?.nameMs, selectedSurah])

  const renderTajwidWord = (word: string) =>
    segmentTajweedText(word).map((tok, ti) => (
      <span key={ti} style={tok.rule ? { color: TAJWID_COLOR_MAP[tok.rule] } : undefined}>
        {tok.text}
      </span>
    ))

  const renderArabicText = () => {
    const baseStyle = { color: 'var(--qp-text, #f4f4f5)' }
    if (showWordByWord) {
      return (
        <p className={`text-right font-arabic ${arabicSizeClass}`} style={baseStyle} dir="rtl">
          {verse.arabic.split(/\s+/).filter(Boolean).map((word, wi) => {
            const isSelected = selectedWord?.verseNum === verse.verseNumber && selectedWord?.wordIndex === wi
            const isCurrentAudioWord = isPlayingAyah && currentWordIndex === wi
            return (
              <Fragment key={wi}>
                <button
                  type="button"
                  className="inline rounded px-1 py-0.5 transition-colors border-b-2 cursor-pointer"
                  style={
                    isSelected
                      ? { background: 'color-mix(in srgb, var(--qp-gold) 22%, transparent)', borderColor: 'var(--qp-gold, #d4af37)' }
                      : isCurrentAudioWord
                        ? { background: 'color-mix(in srgb, var(--qp-gold) 18%, transparent)', borderColor: 'color-mix(in srgb, var(--qp-gold) 65%, transparent)', color: 'var(--qp-gold, #d4af37)' }
                        : { borderColor: 'transparent' }
                  }
                  onClick={() => {
                    onSelectAyah(verse.verseNumber)
                    setSelectedWord({ word, verseNum: verse.verseNumber, wordIndex: wi })
                  }}
                >
                  {showTajwid ? renderTajwidWord(word) : word}
                </button>{' '}
              </Fragment>
            )
          })}
        </p>
      )
    }

    if (isPlayingAyah && currentWordIndex !== null) {
      return (
        <p className={`text-right font-arabic ${arabicSizeClass}`} style={baseStyle} dir="rtl">
          {verse.arabic.split(/\s+/).filter(Boolean).map((word, wi) => (
            <Fragment key={wi}>
              <span
                className="inline transition-colors"
                style={
                  wi === currentWordIndex
                    ? {
                        background: 'color-mix(in srgb, var(--qp-gold) 22%, transparent)',
                        color: 'var(--qp-gold, #d4af37)',
                        borderRadius: '6px',
                        padding: '0 4px',
                      }
                    : undefined
                }
              >
                {showTajwid && wi !== currentWordIndex ? renderTajwidWord(word) : word}
              </span>{' '}
            </Fragment>
          ))}
        </p>
      )
    }

    return (
      <p className={`text-right font-arabic ${arabicSizeClass}`} style={baseStyle} dir="rtl">
        {showTajwid ? renderTajwidWord(verse.arabic) : verse.arabic}
      </p>
    )
  }

  const highlighted = isPlayingAyah || isHighlightedAyah
  const btnStyle = {
    background: 'var(--qp-bg-light, #141417)',
    border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
    color: 'var(--qp-text, #f4f4f5)',
  }

  return (
    <motion.div
      ref={(el) => setAyahRef(verse.verseNumber, el)}
      onClick={() => onSelectAyah(verse.verseNumber)}
      className="glass-v7 rounded-2xl p-4 transition-all relative"
      style={{
        background: highlighted ? 'color-mix(in srgb, var(--qp-gold) 12%, transparent)' : 'var(--qp-card-bg, #0a0a0a)',
        border: highlighted
          ? '1px solid color-mix(in srgb, var(--qp-gold) 55%, transparent)'
          : '1px solid var(--qp-border, rgba(255,255,255,0.1))',
      }}
      initial={verse.verseNumber <= 8 ? { opacity: 0, y: 6 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={
        verse.verseNumber <= 8
          ? { duration: 0.18, delay: (verse.verseNumber - 1) * 0.03, ease: [0.23, 1, 0.32, 1] }
          : { duration: 0 }
      }
    >
      {shareToast && (
        <div
          className="absolute top-2 right-2 z-50 rounded-lg px-3 py-1 text-xs font-medium"
          style={{
            background: 'color-mix(in srgb, var(--qp-gold) 14%, transparent)',
            border: '1px solid color-mix(in srgb, var(--qp-gold) 40%, transparent)',
            color: 'var(--qp-gold, #d4af37)',
          }}
        >
          {shareToast}
        </div>
      )}
      <div className="flex items-start gap-3">
        <div className="flex flex-col items-center gap-1.5">
          <div
            className="qp-tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
            style={{ background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)', color: 'var(--qp-gold, #d4af37)' }}
          >
            {verse.verseNumber}
          </div>
          {isSajda && (
            <span
              className="rounded px-1.5 py-0.5 text-xs font-medium"
              style={
                sajdaType === 'wajib'
                  ? { background: 'rgba(239,68,68,0.18)', color: '#ef4444' }
                  : { background: 'rgba(27,107,90,0.18)', color: 'var(--qp-accent, #10b981)' }
              }
            >
              Sajda
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0">
          {renderArabicText()}

          {showTranslation && verse.translation && (
            <p className="mt-2.5 text-sm leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              {verse.translation}
            </p>
          )}

          {showEnTranslation && verse.translationEn && (
            <p className="mt-1 text-xs leading-relaxed italic" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
              {verse.translationEn}
            </p>
          )}

          <QuranAyahNoteBox
            surahId={selectedSurah}
            ayahNumber={verse.verseNumber}
            editing={editingNote}
            setEditing={setEditingNote}
          />
        </div>
      </div>

      <div
        className="mt-3 pt-2"
        style={{ borderTop: '1px solid var(--qp-border, rgba(255,255,255,0.08))' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="qp-press min-h-[44px] px-3 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              style={btnStyle}
              onClick={() => togglePlay(verse.verseNumber)}
            >
              {isPlayingAyah && isAudioLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" style={{ color: 'var(--qp-gold, #d4af37)' }} />
              ) : isPlayingAyah ? (
                <Pause className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
              ) : (
                <Play className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
              )}
              <span>{isPlayingAyah && isAudioLoading ? 'Memuat...' : 'Dengar'}</span>
            </button>

            <button
              type="button"
              className="qp-press min-h-[44px] px-3 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              style={{ ...btnStyle, color: 'var(--qp-gold, #d4af37)' }}
              onClick={() => openTafsir(verse)}
              aria-label={`Baca tafsir ayat ${verse.verseNumber}`}
            >
              <MessageCircle className="h-4 w-4" />
              <span>Tafsir</span>
            </button>

            <button
              type="button"
              className="qp-press min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl cursor-pointer"
              style={btnStyle}
              onClick={() => toggleVerseBookmark(selectedSurah, verse.verseNumber)}
              aria-label={`Tanda ayat ${verse.verseNumber}`}
            >
              <Bookmark
                className="h-4 w-4"
                style={{ color: isBookmarked ? 'var(--qp-gold, #d4af37)' : 'var(--qp-text-muted, #71717a)' }}
                fill={isBookmarked ? 'var(--qp-gold, #d4af37)' : 'none'}
              />
            </button>

            <button
              type="button"
              className="qp-press min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl cursor-pointer"
              style={
                moreOpen || hasNote || isRead
                  ? { background: 'color-mix(in srgb, var(--qp-gold) 14%, transparent)', border: '1px solid color-mix(in srgb, var(--qp-gold) 40%, transparent)', color: 'var(--qp-gold, #d4af37)' }
                  : btnStyle
              }
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              aria-label={`Tindakan lain ayat ${verse.verseNumber}`}
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>

          <span className="shrink-0 text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Juz {surahInfo?.juz[0] || '?'}
          </span>
        </div>

        {moreOpen && (
          <div
            className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl p-2"
            style={{
              background: 'var(--qp-bg-medium, #0a0a0a)',
              border: '1px solid var(--qp-border, rgba(255,255,255,0.08))',
            }}
          >
            <button
              type="button"
              className="qp-press min-h-[44px] px-3 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              style={{ background: 'color-mix(in srgb, var(--qp-gold) 12%, transparent)', border: '1px solid color-mix(in srgb, var(--qp-gold) 35%, transparent)', color: 'var(--qp-gold, #d4af37)' }}
              onClick={() => {
                setMoreOpen(false)
                openUstazWithPrompt(
                  `Terangkan maksud, pengajaran dan tafsir ringkas Surah ${surahInfo?.nameMs || selectedSurah} (${selectedSurah}:${verse.verseNumber}): "${verse.translation || ''}"`
                )
              }}
              aria-label={`Tanya tentang ayat ${verse.verseNumber}`}
            >
              <MessageCircleQuestion className="h-4 w-4" />
              <span className="font-medium">Tanya tentang ayat ini</span>
            </button>

            <button
              type="button"
              className="qp-press min-h-[44px] px-3 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              style={hasNote ? { background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)', border: '1px solid color-mix(in srgb, var(--qp-gold) 45%, transparent)', color: 'var(--qp-gold, #d4af37)' } : btnStyle}
              onClick={() => { setEditingNote((v) => !v); setMoreOpen(false) }}
              aria-label={`Nota tadabbur ayat ${verse.verseNumber}`}
            >
              <StickyNote className="h-4 w-4" />
              <span>Nota</span>
            </button>

            {onToggleRead && (
              <button
                type="button"
                className="qp-press min-h-[44px] px-3 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
                style={isRead ? { background: 'rgba(27,107,90,0.18)', border: '1px solid rgba(27,107,90,0.45)', color: 'var(--qp-accent, #10b981)' } : btnStyle}
                onClick={() => onToggleRead(selectedSurah, verse.verseNumber)}
                aria-label={isRead ? 'Telah dibaca' : 'Tanda telah dibaca'}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{isRead ? 'Dibaca' : 'Tanda Dibaca'}</span>
              </button>
            )}

            <button
              type="button"
              className="qp-press min-h-[44px] px-3 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              style={btnStyle}
              onClick={() => { onShareStudyLink(verse.verseNumber); setMoreOpen(false) }}
              aria-label={`Kongsi pautan Study Mode ayat ${verse.verseNumber}`}
            >
              <Link2 className="h-4 w-4" />
              <span>Pautan Study</span>
            </button>

            <button
              type="button"
              className="qp-press min-h-[44px] px-3 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              style={btnStyle}
              onClick={() => { handleShareVerse(verse); setMoreOpen(false) }}
              aria-label={`Kongsi poster ayat ${verse.verseNumber}`}
            >
              <Share2 className="h-4 w-4" />
              <span>Poster</span>
            </button>

            <button
              type="button"
              className="qp-press min-h-[44px] px-3 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              style={btnStyle}
              onClick={() => { handleShareAyah(); setMoreOpen(false) }}
              aria-label={`Kongsi ayat ${verse.verseNumber}`}
            >
              <Share2 className="h-4 w-4" />
              <span>Kongsi</span>
            </button>
          </div>
        )}
      </div>
    </motion.div>
  )
})

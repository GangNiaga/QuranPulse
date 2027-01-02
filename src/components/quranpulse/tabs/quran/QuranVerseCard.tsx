'use client'

import { Fragment, memo, useCallback, useState } from 'react'
import { motion } from 'framer-motion'
import type { SurahInfo } from '@/lib/quran-data'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useQuranReaderStore, makeAyahNoteKey } from '@/stores/quran-reader-store'
import { segmentTajweedText, TAJWID_COLOR_MAP } from './tajweed-utils'
import { getArabicFontClass } from '@/components/quranpulse/malaysia-time'
import { QuranAyahNoteBox } from './QuranAyahNoteBox'
import { QuranVerseActions } from './QuranVerseActions'
import { getAyahSajdahStatus } from '@/lib/malaysia-compliance'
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
  const sajdahInfo = getAyahSajdahStatus(`${selectedSurah}:${verse.verseNumber}`)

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
        <div className="flex flex-col items-center gap-1.5 max-w-[68px]">
          <div
            className="qp-tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
            style={{ background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)', color: 'var(--qp-gold, #d4af37)' }}
          >
            {verse.verseNumber}
          </div>
          {sajdahInfo.status === 'sunnah_tilawah' ? (
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-center leading-tight"
              style={{
                background: 'var(--qp-emerald-soft, rgba(16,185,129,0.16))',
                color: 'var(--qp-emerald-text, #34d399)',
                border: '1px solid var(--qp-emerald-border, rgba(16,185,129,0.35))',
              }}
              title={sajdahInfo.rulingMs}
            >
              Sujud Tilawah
            </span>
          ) : sajdahInfo.status === 'sujud_syukur' ? (
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-center leading-tight"
              style={{
                background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 15%, transparent))',
                color: 'var(--qp-gold, #d4af37)',
                border: '1px solid var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 40%, transparent))',
              }}
              title={sajdahInfo.rulingMs}
            >
              Sujud Syukur
            </span>
          ) : isSajda ? (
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
          ) : null}
        </div>

        <div className="flex-1 min-w-0">
          {renderArabicText()}

          {sajdahInfo.status === 'sujud_syukur' && (
            <p
              className="mt-2 rounded-lg border px-2.5 py-1.5 text-[11px] leading-relaxed"
              style={{
                background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 10%, transparent))',
                borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 30%, transparent))',
                color: 'var(--qp-gold, #d4af37)',
              }}
            >
              Nota Mazhab Syafi&apos;i: Ayat 38:24 ialah Sujud Syukur (di luar solat sahaja — bukan sujud tilawah di dalam solat).
            </p>
          )}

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

      <QuranVerseActions
        selectedSurah={selectedSurah}
        surahInfo={surahInfo}
        verse={verse}
        isPlayingAyah={isPlayingAyah}
        isAudioLoading={isAudioLoading}
        isBookmarked={isBookmarked}
        hasNote={hasNote}
        isRead={isRead}
        moreOpen={moreOpen}
        setMoreOpen={setMoreOpen}
        togglePlay={togglePlay}
        openTafsir={openTafsir}
        toggleVerseBookmark={toggleVerseBookmark}
        openUstazWithPrompt={openUstazWithPrompt}
        onToggleEditNote={() => setEditingNote((v) => !v)}
        onToggleRead={onToggleRead}
        onShareStudyLink={onShareStudyLink}
        handleShareVerse={handleShareVerse}
        handleShareAyah={() => void handleShareAyah()}
      />
    </motion.div>
  )
})

'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Bookmark, CheckCircle2, Loader2, MessageCircle,
  MessageCircleQuestion, Pause, Play, Share2, StickyNote, Link2, Save, Trash2,
} from 'lucide-react'
import type { SurahInfo } from '@/lib/quran-data'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useQuranReaderStore, makeAyahNoteKey } from '@/stores/quran-reader-store'
import { segmentTajweedText, TAJWID_COLOR_MAP } from './tajweed-utils'
import { getArabicFontClass } from '@/components/quranpulse/malaysia-time'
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

export function QuranVerseCard({
  selectedSurah,
  surahInfo,
  verse,
  isPlayingAyah,
  isHighlightedAyah,
  isAudioLoading,
  isSajda,
  sajdaType,
  showTranslation,
  showEnTranslation,
  showTajwid,
  showWordByWord,
  selectedWord,
  setSelectedWord,
  currentWordIndex,
  togglePlay,
  openTafsir,
  handleShareVerse,
  onShareStudyLink,
  onSelectAyah,
  isRead,
  onToggleRead,
  setAyahRef,
}: QuranVerseCardProps) {
  const store = useQuranPulseStore()
  const noteKey = makeAyahNoteKey(selectedSurah, verse.verseNumber)
  const savedNote = useQuranReaderStore((s) => s.ayahNotes[noteKey])
  const saveAyahNote = useQuranReaderStore((s) => s.saveAyahNote)
  const deleteAyahNote = useQuranReaderStore((s) => s.deleteAyahNote)

  const [editingNote, setEditingNote] = useState(false)
  const [noteDraft, setNoteDraft] = useState(savedNote?.text ?? '')

  const isBookmarked = store.isVerseBookmarked(selectedSurah, verse.verseNumber)
  const arabicSizeClass = getArabicFontClass(store.arabicFontSize, store.elderlyMode)

  const renderArabicText = () => {
    if (showWordByWord) {
      return (
        <p className={`text-right font-arabic text-zinc-100 ${arabicSizeClass}`} dir="rtl">
          {verse.arabic.split(/\s+/).filter(Boolean).map((word, wi) => {
            const isSelected =
              selectedWord?.verseNum === verse.verseNumber && selectedWord?.wordIndex === wi
            const isCurrentAudioWord = isPlayingAyah && currentWordIndex === wi
            return (
              <button
                key={wi}
                type="button"
                className={`inline-block rounded px-1.5 py-0.5 transition-colors border-b-2 cursor-pointer ${
                  isSelected
                    ? 'bg-[#d4af37]/20 border-[#d4af37]'
                    : isCurrentAudioWord
                      ? 'bg-[#d4af37]/15 border-[#d4af37]/70'
                      : 'border-transparent hover:bg-zinc-800/70'
                }`}
                onClick={() => {
                  onSelectAyah(verse.verseNumber)
                  setSelectedWord({ word, verseNum: verse.verseNumber, wordIndex: wi })
                }}
              >
                {showTajwid
                  ? segmentTajweedText(word).map((tok, ti) => (
                      <span key={ti} style={tok.rule ? { color: TAJWID_COLOR_MAP[tok.rule] } : undefined}>
                        {tok.text}
                      </span>
                    ))
                  : word}
              </button>
            )
          })}
        </p>
      )
    }

    if (isPlayingAyah && currentWordIndex !== null) {
      return (
        <p className={`text-right font-arabic text-zinc-100 ${arabicSizeClass}`} dir="rtl">
          {verse.arabic.split(/\s+/).filter(Boolean).map((word, wi) => (
            <span
              key={wi}
              className={`inline-block transition-colors ${wi === currentWordIndex ? 'text-[#d4af37] font-bold' : ''}`}
            >
              {showTajwid && wi !== currentWordIndex
                ? segmentTajweedText(word).map((tok, ti) => (
                    <span key={ti} style={tok.rule ? { color: TAJWID_COLOR_MAP[tok.rule] } : undefined}>
                      {tok.text}
                    </span>
                  ))
                : word}{' '}
            </span>
          ))}
        </p>
      )
    }

    if (showTajwid) {
      return (
        <p className={`text-right font-arabic text-zinc-100 ${arabicSizeClass}`} dir="rtl">
          {segmentTajweedText(verse.arabic).map((tok, ti) => (
            <span key={ti} style={tok.rule ? { color: TAJWID_COLOR_MAP[tok.rule] } : undefined}>
              {tok.text}
            </span>
          ))}
        </p>
      )
    }

    return (
      <p className={`text-right font-arabic text-zinc-100 ${arabicSizeClass}`} dir="rtl">
        {verse.arabic}
      </p>
    )
  }

  return (
    <motion.div
      ref={(el) => setAyahRef(verse.verseNumber, el)}
      onClick={() => onSelectAyah(verse.verseNumber)}
      className={`rounded-2xl p-4 transition-all border ${
        isPlayingAyah || isHighlightedAyah
          ? 'bg-[#d4af37]/10 border-[#d4af37]/50'
          : 'bg-[#0a0a0a] border-zinc-800'
      }`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(verse.verseNumber * 0.01, 0.25) }}
    >
      <div className="flex items-start gap-3">
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold bg-[#d4af37]/15 text-[#d4af37]">
            {verse.verseNumber}
          </div>
          {isSajda && (
            <span
              className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                sajdaType === 'wajib' ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'
              }`}
              title={`Sajda ${sajdaType}`}
            >
              Sajda
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0">
          {renderArabicText()}

          {showTranslation && verse.translation && (
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-300">{verse.translation}</p>
          )}

          {showEnTranslation && verse.translationEn && (
            <p className="mt-1 text-xs leading-relaxed italic text-zinc-400">{verse.translationEn}</p>
          )}

          {/* Local Tadabbur Note Preview */}
          {savedNote && !editingNote && (
            <div className="mt-2.5 rounded-xl border border-[#d4af37]/25 bg-zinc-950 p-2.5">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#d4af37]">
                  <StickyNote className="h-3.5 w-3.5" /> Nota Tadabbur Lokal
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setNoteDraft(savedNote.text)
                    setEditingNote(true)
                  }}
                  className="text-xs text-zinc-400 hover:text-zinc-100 underline cursor-pointer"
                >
                  Sunting
                </button>
              </div>
              <p className="text-xs leading-relaxed text-zinc-200 whitespace-pre-wrap">
                {savedNote.text}
              </p>
            </div>
          )}

          {/* Local Tadabbur Note Editor */}
          {editingNote && (
            <div
              className="mt-2.5 space-y-2 rounded-xl border border-[#d4af37]/35 bg-zinc-950 p-3"
              onClick={(e) => e.stopPropagation()}
            >
              <label className="block text-xs font-semibold text-[#d4af37]">
                Nota / Tadabbur Ayat {selectedSurah}:{verse.verseNumber} (100% Lokal)
              </label>
              <textarea
                rows={3}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Tulis pengajaran atau catatan tadabbur anda..."
                className="w-full rounded-xl border border-zinc-800 bg-black p-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-[#d4af37]/50"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    saveAyahNote(selectedSurah, verse.verseNumber, noteDraft)
                    setEditingNote(false)
                  }}
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#d4af37] px-3 text-xs font-bold text-black cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" /> Simpan Nota
                </button>
                {savedNote && (
                  <button
                    type="button"
                    onClick={() => {
                      deleteAyahNote(selectedSurah, verse.verseNumber)
                      setNoteDraft('')
                      setEditingNote(false)
                    }}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 cursor-pointer"
                    aria-label="Padam nota ayat"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditingNote(false)}
                  className="min-h-[44px] rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-300 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Action buttons (>=44px height for mobile accessibility, >=12px text) */}
      <div
        className="flex flex-wrap items-center justify-between gap-1.5 mt-3 pt-2.5 border-t border-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex gap-1.5 flex-wrap">
          <button
            type="button"
            className="min-h-[44px] px-3 rounded-xl text-xs flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 text-zinc-200 hover:border-[#d4af37]/40 cursor-pointer"
            onClick={() => togglePlay(verse.verseNumber)}
          >
            {isPlayingAyah && isAudioLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#d4af37]" />
            ) : isPlayingAyah ? (
              <Pause className="h-4 w-4 text-[#d4af37]" />
            ) : (
              <Play className="h-4 w-4 text-[#d4af37]" />
            )}
            <span>{isPlayingAyah && isAudioLoading ? 'Memuat...' : 'Dengar'}</span>
          </button>

          <button
            type="button"
            className="min-h-[44px] px-3 rounded-xl text-xs flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 text-[#d4af37] hover:border-[#d4af37]/40 cursor-pointer"
            onClick={() => openTafsir(verse)}
            aria-label={`Baca tafsir ayat ${verse.verseNumber}`}
          >
            <MessageCircle className="h-4 w-4" />
            <span>Tafsir</span>
          </button>

          <button
            type="button"
            className="min-h-[44px] px-3 rounded-xl text-xs flex items-center gap-1.5 bg-[#d4af37]/10 border border-[#d4af37]/30 text-[#d4af37] hover:bg-[#d4af37]/20 cursor-pointer"
            onClick={() =>
              store.openUstazWithPrompt(
                `Terangkan maksud, pengajaran dan tafsir ringkas Surah ${surahInfo?.nameMs || selectedSurah} (${selectedSurah}:${verse.verseNumber}): "${verse.translation || ''}"`
              )
            }
            aria-label={`Tanya tentang ayat ${verse.verseNumber}`}
          >
            <MessageCircleQuestion className="h-4 w-4" />
            <span className="font-medium">Tanya tentang ayat ini</span>
          </button>

          <button
            type="button"
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border cursor-pointer ${
              savedNote
                ? 'bg-[#d4af37]/15 border-[#d4af37]/40 text-[#d4af37]'
                : 'bg-zinc-900 border-zinc-800 text-zinc-300'
            }`}
            onClick={() => {
              setNoteDraft(savedNote?.text ?? '')
              setEditingNote((v) => !v)
            }}
            title="Nota Tadabbur Lokal"
            aria-label={`Nota tadabbur ayat ${verse.verseNumber}`}
          >
            <StickyNote className="h-4 w-4" />
          </button>

          <button
            type="button"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-zinc-900 border border-zinc-800 hover:border-[#d4af37]/40 cursor-pointer"
            onClick={() => store.toggleVerseBookmark(selectedSurah, verse.verseNumber)}
            aria-label={`Tanda ayat ${verse.verseNumber}`}
          >
            <Bookmark
              className="h-4 w-4"
              style={{ color: isBookmarked ? '#d4af37' : '#a1a1aa' }}
              fill={isBookmarked ? '#d4af37' : 'none'}
            />
          </button>

          {onToggleRead && (
            <button
              type="button"
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border cursor-pointer ${
                isRead
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
              onClick={() => onToggleRead(selectedSurah, verse.verseNumber)}
              aria-label={isRead ? 'Telah dibaca' : 'Tanda telah dibaca'}
            >
              <CheckCircle2 className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-[#d4af37] cursor-pointer"
            onClick={() => onShareStudyLink(verse.verseNumber)}
            title="Kongsi Pautan Study Mode"
            aria-label={`Kongsi pautan Study Mode ayat ${verse.verseNumber}`}
          >
            <Link2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-[#d4af37] cursor-pointer"
            onClick={() => handleShareVerse(verse)}
            title="Kongsi Poster Ayat"
            aria-label={`Kongsi poster ayat ${verse.verseNumber}`}
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>

        <span className="text-xs text-zinc-400">Juz {surahInfo?.juz[0] || '?'}</span>
      </div>
    </motion.div>
  )
}

'use client'

import {
  Bookmark,
  CheckCircle2,
  Link2,
  Loader2,
  MessageCircle,
  MessageCircleQuestion,
  MoreHorizontal,
  Pause,
  Play,
  Share2,
  StickyNote,
} from 'lucide-react'
import type { SurahInfo } from '@/lib/quran-data'
import type { VerseData } from './types'

interface QuranVerseActionsProps {
  selectedSurah: number
  surahInfo: SurahInfo | undefined
  verse: VerseData
  isPlayingAyah: boolean
  isAudioLoading: boolean
  isBookmarked: boolean
  hasNote: boolean
  isRead: boolean
  moreOpen: boolean
  setMoreOpen: React.Dispatch<React.SetStateAction<boolean>>
  togglePlay: (ayah?: number) => void
  openTafsir: (verse: VerseData) => void
  toggleVerseBookmark: (surahId: number, verseNumber: number) => void
  openUstazWithPrompt: (prompt: string) => void
  onToggleEditNote: () => void
  onToggleRead?: (surahId: number, verseNumber: number) => void
  onShareStudyLink: (ayahNumber: number) => void
  handleShareVerse: (verse: VerseData) => void
  handleShareAyah: () => void
}

const BTN_STYLE = {
  background: 'var(--qp-bg-light, #141417)',
  border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
  color: 'var(--qp-text, #f4f4f5)',
}

export function QuranVerseActions({
  selectedSurah,
  surahInfo,
  verse,
  isPlayingAyah,
  isAudioLoading,
  isBookmarked,
  hasNote,
  isRead,
  moreOpen,
  setMoreOpen,
  togglePlay,
  openTafsir,
  toggleVerseBookmark,
  openUstazWithPrompt,
  onToggleEditNote,
  onToggleRead,
  onShareStudyLink,
  handleShareVerse,
  handleShareAyah,
}: QuranVerseActionsProps) {
  return (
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
            style={BTN_STYLE}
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
            style={{ ...BTN_STYLE, color: 'var(--qp-gold, #d4af37)' }}
            onClick={() => openTafsir(verse)}
            aria-label={`Baca tafsir ayat ${verse.verseNumber}`}
          >
            <MessageCircle className="h-4 w-4" />
            <span>Tafsir</span>
          </button>

          <button
            type="button"
            className="qp-press min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl cursor-pointer"
            style={BTN_STYLE}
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
                ? {
                    background: 'color-mix(in srgb, var(--qp-gold) 14%, transparent)',
                    border: '1px solid color-mix(in srgb, var(--qp-gold) 40%, transparent)',
                    color: 'var(--qp-gold, #d4af37)',
                  }
                : BTN_STYLE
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
            style={{
              background: 'color-mix(in srgb, var(--qp-gold) 12%, transparent)',
              border: '1px solid color-mix(in srgb, var(--qp-gold) 35%, transparent)',
              color: 'var(--qp-gold, #d4af37)',
            }}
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
            style={
              hasNote
                ? {
                    background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)',
                    border: '1px solid color-mix(in srgb, var(--qp-gold) 45%, transparent)',
                    color: 'var(--qp-gold, #d4af37)',
                  }
                : BTN_STYLE
            }
            onClick={() => {
              onToggleEditNote()
              setMoreOpen(false)
            }}
            aria-label={`Nota tadabbur ayat ${verse.verseNumber}`}
          >
            <StickyNote className="h-4 w-4" />
            <span>Nota</span>
          </button>

          {onToggleRead && (
            <button
              type="button"
              className="qp-press min-h-[44px] px-3 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              style={
                isRead
                  ? {
                      background: 'rgba(27,107,90,0.18)',
                      border: '1px solid rgba(27,107,90,0.45)',
                      color: 'var(--qp-accent, #10b981)',
                    }
                  : BTN_STYLE
              }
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
            style={BTN_STYLE}
            onClick={() => {
              onShareStudyLink(verse.verseNumber)
              setMoreOpen(false)
            }}
            aria-label={`Kongsi pautan Study Mode ayat ${verse.verseNumber}`}
          >
            <Link2 className="h-4 w-4" />
            <span>Pautan Study</span>
          </button>

          <button
            type="button"
            className="qp-press min-h-[44px] px-3 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
            style={BTN_STYLE}
            onClick={() => {
              handleShareVerse(verse)
              setMoreOpen(false)
            }}
            aria-label={`Kongsi poster ayat ${verse.verseNumber}`}
          >
            <Share2 className="h-4 w-4" />
            <span>Poster</span>
          </button>

          <button
            type="button"
            className="qp-press min-h-[44px] px-3 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
            style={BTN_STYLE}
            onClick={() => {
              handleShareAyah()
              setMoreOpen(false)
            }}
            aria-label={`Kongsi ayat ${verse.verseNumber}`}
          >
            <Share2 className="h-4 w-4" />
            <span>Kongsi</span>
          </button>
        </div>
      )}
    </div>
  )
}

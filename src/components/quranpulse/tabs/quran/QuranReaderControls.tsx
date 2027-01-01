'use client'

import { useState } from 'react'
import {
  Bookmark, ChevronLeft, Play, Pause, Loader2,
  Type, Sparkles, SlidersHorizontal, Command,
} from 'lucide-react'
import type { SurahInfo } from '@/lib/quran-data'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useQuranReaderStore } from '@/stores/quran-reader-store'
import { QuranAdvancedToolsDrawer } from './QuranAdvancedToolsDrawer'

interface QuranReaderControlsProps {
  selectedSurah: number
  surahInfo: SurahInfo | undefined
  activeAyah: number
  studyModeActive: boolean
  onDismissStudyMode: () => void
  onActivateStudyMode: () => void
  showTranslation: boolean
  setShowTranslation: (v: boolean) => void
  showTajwid: boolean
  setShowTajwid: (v: boolean) => void
  showWordByWord: boolean
  setShowWordByWord: (v: boolean) => void
  isPlaying: boolean
  isAudioLoading: boolean
  togglePlay: (ayah?: number) => void
  isVoiceFollowing: boolean
  startVoiceFollowing: () => void
  stopVoiceFollowing: () => void
  goBack: () => void
  onSwitchToMushaf?: () => void
  onMarkSurahRead?: () => void
  onShareStudyLink: (ayahNumber: number) => void
  onOpenAudioSettings: () => void
  onOpenOfflineAudio?: () => void
  onOpenQuickJump?: () => void
  hijriDate: string
  hasVerses: boolean
}

const FONT_CYCLE: Array<'small' | 'medium' | 'large' | 'x-large'> = [
  'small', 'medium', 'large', 'x-large',
]
const FONT_LABELS: Record<'small' | 'medium' | 'large' | 'x-large', string> = {
  small: 'Kecil',
  medium: 'Sederhana',
  large: 'Besar',
  'x-large': 'XL',
}

export function QuranReaderControls({
  selectedSurah,
  surahInfo,
  activeAyah,
  studyModeActive,
  onDismissStudyMode,
  onActivateStudyMode,
  showTranslation,
  setShowTranslation,
  showTajwid,
  setShowTajwid,
  showWordByWord,
  setShowWordByWord,
  isPlaying,
  isAudioLoading,
  togglePlay,
  isVoiceFollowing,
  startVoiceFollowing,
  stopVoiceFollowing,
  goBack,
  onSwitchToMushaf,
  onMarkSurahRead,
  onShareStudyLink,
  onOpenAudioSettings,
  onOpenOfflineAudio,
  onOpenQuickJump,
  hijriDate,
  hasVerses,
}: QuranReaderControlsProps) {
  const arabicFontSize = useQuranPulseStore((s) => s.arabicFontSize)
  const setArabicFontSize = useQuranPulseStore((s) => s.setArabicFontSize)
  const toggleSurahBookmark = useQuranPulseStore((s) => s.toggleSurahBookmark)
  const bookmarked = useQuranPulseStore((s) =>
    s.bookmarkedSurahs.some((b) => b.surahId === selectedSurah)
  )
  const autoScrollEnabled = useQuranReaderStore((s) => s.autoScrollEnabled)
  const muallimEnabled = useQuranReaderStore((s) => s.muallimEnabled)
  const ayahRepeatCount = useQuranReaderStore((s) => s.ayahRepeatCount)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const cycleFontSize = () => {
    const idx = FONT_CYCLE.indexOf(arabicFontSize)
    const next = FONT_CYCLE[(idx + 1) % FONT_CYCLE.length]
    setArabicFontSize(next)
  }

  const activeAdvancedCount =
    (autoScrollEnabled ? 1 : 0) +
    (muallimEnabled ? 1 : 0) +
    (ayahRepeatCount > 1 ? 1 : 0) +
    (showTajwid ? 1 : 0) +
    (isVoiceFollowing ? 1 : 0)

  return (
    <>
      {/* Sticky Top Bar (direct child of scroll container so it stays visible while scrolling) */}
      <div
        className="sticky top-0 z-20 mb-2 flex items-center justify-between gap-1.5 rounded-2xl px-2 py-1 backdrop-blur-md"
        style={{
          background: 'color-mix(in srgb, var(--qp-bg-deep, #050505) 92%, transparent)',
          border: '1px solid var(--qp-border, rgba(255,255,255,0.08))',
        }}
      >
        <button
          type="button"
          className="qp-press flex min-h-[44px] items-center gap-1 rounded-xl px-2 text-sm font-semibold cursor-pointer"
          style={{ color: 'var(--qp-gold, #d4af37)' }}
          onClick={goBack}
        >
          <ChevronLeft className="h-5 w-5" /> Kembali
        </button>

        <div className="min-w-0 text-center">
          <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Surah {selectedSurah} {hijriDate ? `· ${hijriDate}` : ''}
          </div>
          <div className="truncate text-sm font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            {surahInfo?.nameMs}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {onOpenQuickJump && (
            <button
              type="button"
              onClick={onOpenQuickJump}
              className="qp-press flex h-11 w-11 items-center justify-center rounded-xl cursor-pointer"
              style={{
                background: 'var(--qp-card-bg, #0a0a0a)',
                border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
                color: 'var(--qp-gold, #d4af37)',
              }}
              title="Lompat Pantas (Ctrl+K)"
              aria-label="Lompat Pantas"
            >
              <Command className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            className="qp-press flex h-11 w-11 items-center justify-center rounded-xl cursor-pointer"
            style={{
              background: 'var(--qp-card-bg, #0a0a0a)',
              border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
            }}
            onClick={() => toggleSurahBookmark(selectedSurah)}
            title="Tanda Surah"
            aria-label="Tanda Surah"
          >
            <Bookmark
              className="h-4 w-4"
              style={{ color: bookmarked ? 'var(--qp-gold, #d4af37)' : 'var(--qp-text-muted, #71717a)' }}
              fill={bookmarked ? 'var(--qp-gold, #d4af37)' : 'none'}
            />
          </button>
        </div>
      </div>

      <div className="space-y-2.5 mb-3">
        {/* Study Mode Deep-Link Active Banner */}
      {studyModeActive && (
        <div
          className="flex items-center justify-between gap-2 rounded-2xl px-3 py-2"
          style={{
            border: '1px solid color-mix(in srgb, var(--qp-gold) 45%, transparent)',
            background: 'color-mix(in srgb, var(--qp-gold) 12%, transparent)',
          }}
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
              Mod Study Aktif · {surahInfo?.nameMs} Ayat {activeAyah}
            </div>
            <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              Terjemahan BM &amp; kata-demi-kata diaktifkan untuk tadabbur.
            </p>
          </div>
          <button
            type="button"
            onClick={onDismissStudyMode}
            className="qp-press min-h-[44px] shrink-0 rounded-xl px-3 text-xs font-semibold cursor-pointer"
            style={{
              border: '1px solid color-mix(in srgb, var(--qp-gold) 40%, transparent)',
              color: 'var(--qp-gold, #d4af37)',
            }}
          >
            Tutup
          </button>
        </div>
      )}

      {/* Clean 1-Click Primary Reader Bar: Play/Pause + Font Size + Study Mode + Advanced Tools Drawer */}
      <div
        className="glass-v7 grid grid-cols-4 gap-1.5 rounded-2xl p-1.5"
        style={{
          background: 'var(--qp-card-bg, #0a0a0a)',
          border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
        }}
      >
        <button
          type="button"
          onClick={() => togglePlay(activeAyah)}
          className="qp-press flex min-h-[44px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-semibold cursor-pointer"
          style={
            isPlaying
              ? { background: 'color-mix(in srgb, var(--qp-gold) 20%, transparent)', border: '1px solid color-mix(in srgb, var(--qp-gold) 50%, transparent)', color: 'var(--qp-gold, #d4af37)' }
              : { background: 'var(--qp-bg-medium, #0a0a0a)', border: '1px solid var(--qp-border, rgba(255,255,255,0.08))', color: 'var(--qp-text, #f4f4f5)' }
          }
          aria-label={isPlaying ? 'Jeda audio' : 'Main audio'}
        >
          {isAudioLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          ) : isPlaying ? (
            <Pause className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          ) : (
            <Play className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          )}
          <span className="truncate">{isPlaying ? 'Jeda' : 'Main'}</span>
        </button>

        <button
          type="button"
          onClick={cycleFontSize}
          className="qp-press flex min-h-[44px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-medium cursor-pointer"
          style={{
            background: 'var(--qp-bg-medium, #0a0a0a)',
            border: '1px solid var(--qp-border, rgba(255,255,255,0.08))',
            color: 'var(--qp-text, #f4f4f5)',
          }}
          aria-label={`Tukar saiz fon Arab (semasa: ${FONT_LABELS[arabicFontSize]})`}
        >
          <Type className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          <span className="truncate">{FONT_LABELS[arabicFontSize]}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (studyModeActive && showWordByWord) {
              onDismissStudyMode()
              setShowWordByWord(false)
            } else {
              onActivateStudyMode()
              setShowTranslation(true)
              setShowWordByWord(true)
            }
          }}
          className="qp-press flex min-h-[44px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-semibold cursor-pointer"
          style={
            studyModeActive || showWordByWord
              ? { background: 'color-mix(in srgb, var(--qp-gold) 18%, transparent)', border: '1px solid color-mix(in srgb, var(--qp-gold) 45%, transparent)', color: 'var(--qp-gold, #d4af37)' }
              : { background: 'var(--qp-bg-medium, #0a0a0a)', border: '1px solid var(--qp-border, rgba(255,255,255,0.08))', color: 'var(--qp-text, #f4f4f5)' }
          }
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span className="truncate">Study</span>
        </button>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="qp-press relative flex min-h-[44px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-semibold cursor-pointer"
          style={
            activeAdvancedCount > 0
              ? { background: 'rgba(27,107,90,0.16)', border: '1px solid rgba(27,107,90,0.45)', color: 'var(--qp-accent, #10b981)' }
              : { background: 'var(--qp-bg-medium, #0a0a0a)', border: '1px solid var(--qp-border, rgba(255,255,255,0.08))', color: 'var(--qp-text, #f4f4f5)' }
          }
          aria-label="Buka alat bacaan lanjutan"
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0" />
          <span className="truncate">
            Alat{activeAdvancedCount > 0 ? ` (${activeAdvancedCount})` : ''}
          </span>
        </button>
      </div>

      <QuranAdvancedToolsDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeAyah={activeAyah}
        showTranslation={showTranslation}
        setShowTranslation={setShowTranslation}
        showTajwid={showTajwid}
        setShowTajwid={setShowTajwid}
        showWordByWord={showWordByWord}
        setShowWordByWord={setShowWordByWord}
        isVoiceFollowing={isVoiceFollowing}
        startVoiceFollowing={startVoiceFollowing}
        stopVoiceFollowing={stopVoiceFollowing}
        onSwitchToMushaf={onSwitchToMushaf}
        onMarkSurahRead={onMarkSurahRead}
        onShareStudyLink={onShareStudyLink}
        onOpenAudioSettings={onOpenAudioSettings}
        onOpenOfflineAudio={onOpenOfflineAudio}
        hasVerses={hasVerses}
      />
      </div>
    </>
  )
}

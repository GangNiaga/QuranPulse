'use client'

import { motion } from 'framer-motion'
import {
  BookOpen, Bookmark, ChevronLeft, Eye, EyeOff, CheckCircle2,
  Sparkles, Calendar, FileText, Radio, Headphones, Link2,
  Maximize2, ChevronsDown, Repeat,
} from 'lucide-react'
import type { SurahInfo } from '@/lib/quran-data'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import {
  useQuranReaderStore,
  type AutoScrollSpeed,
} from '@/stores/quran-reader-store'

interface QuranReaderControlsProps {
  selectedSurah: number
  surahInfo: SurahInfo | undefined
  activeAyah: number
  studyModeActive: boolean
  onDismissStudyMode: () => void
  showTranslation: boolean
  setShowTranslation: (v: boolean) => void
  showTajwid: boolean
  setShowTajwid: (v: boolean) => void
  showWordByWord: boolean
  setShowWordByWord: (v: boolean) => void
  isVoiceFollowing: boolean
  startVoiceFollowing: () => void
  stopVoiceFollowing: () => void
  goBack: () => void
  onSwitchToMushaf?: () => void
  onMarkSurahRead?: () => void
  onShareStudyLink: (ayahNumber: number) => void
  onOpenAudioSettings: () => void
  hijriDate: string
  hasVerses: boolean
}

const SCROLL_SPEEDS: Array<{ id: AutoScrollSpeed; label: string }> = [
  { id: 'perlahan', label: 'Perlahan' },
  { id: 'sederhana', label: 'Sederhana' },
  { id: 'laju', label: 'Laju' },
]

export function QuranReaderControls({
  selectedSurah,
  surahInfo,
  activeAyah,
  studyModeActive,
  onDismissStudyMode,
  showTranslation,
  setShowTranslation,
  showTajwid,
  setShowTajwid,
  showWordByWord,
  setShowWordByWord,
  isVoiceFollowing,
  startVoiceFollowing,
  stopVoiceFollowing,
  goBack,
  onSwitchToMushaf,
  onMarkSurahRead,
  onShareStudyLink,
  onOpenAudioSettings,
  hijriDate,
  hasVerses,
}: QuranReaderControlsProps) {
  const store = useQuranPulseStore()
  const autoScrollEnabled = useQuranReaderStore((s) => s.autoScrollEnabled)
  const autoScrollSpeed = useQuranReaderStore((s) => s.autoScrollSpeed)
  const setAutoScrollEnabled = useQuranReaderStore((s) => s.setAutoScrollEnabled)
  const setAutoScrollSpeed = useQuranReaderStore((s) => s.setAutoScrollSpeed)
  const setLandscapeFullscreen = useQuranReaderStore((s) => s.setLandscapeFullscreen)
  const muallimEnabled = useQuranReaderStore((s) => s.muallimEnabled)
  const ayahRepeatCount = useQuranReaderStore((s) => s.ayahRepeatCount)

  return (
    <div className="space-y-2.5 mb-3">
      {/* Reader Header */}
      <div className="flex items-center justify-between gap-1">
        <button
          type="button"
          className="flex min-h-[44px] items-center gap-1 rounded-xl px-2 text-sm font-medium text-[#d4af37] cursor-pointer"
          onClick={goBack}
        >
          <ChevronLeft className="h-5 w-5" /> Kembali
        </button>

        <div className="min-w-0 text-center">
          <div className="text-xs text-zinc-400">Surah {selectedSurah}</div>
          <div className="truncate text-sm font-semibold text-white">{surahInfo?.nameMs}</div>
        </div>

        <button
          type="button"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-zinc-900 border border-zinc-800 cursor-pointer"
          onClick={() => store.toggleSurahBookmark(selectedSurah)}
          title="Tanda Surah"
          aria-label="Tanda Surah"
        >
          <Bookmark
            className="h-4 w-4"
            style={{ color: store.isSurahBookmarked(selectedSurah) ? '#d4af37' : '#a1a1aa' }}
            fill={store.isSurahBookmarked(selectedSurah) ? '#d4af37' : 'none'}
          />
        </button>
      </div>

      {/* Study Mode Deep-Link Active Banner */}
      {studyModeActive && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/10 px-3 py-2">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#d4af37]">
              Mod Study Aktif · {surahInfo?.nameMs} Ayat {activeAyah}
            </div>
            <p className="text-xs text-zinc-300">
              Terjemahan BM &amp; mod kata-demi-kata diaktifkan untuk tadabbur.
            </p>
          </div>
          <button
            type="button"
            onClick={onDismissStudyMode}
            className="min-h-[44px] shrink-0 rounded-lg border border-[#d4af37]/30 px-2.5 text-xs font-medium text-[#d4af37] cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Primary Reader Tool Strip (Scrollable horizontally, >=44px targets, >=12px text) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'none' }}>
        <button
          type="button"
          className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium cursor-pointer ${
            showWordByWord
              ? 'bg-[#d4af37]/15 border-[#d4af37]/45 text-[#d4af37]'
              : 'bg-zinc-900 border-zinc-800 text-zinc-300'
          }`}
          onClick={() => setShowWordByWord(!showWordByWord)}
        >
          <Sparkles className="h-3.5 w-3.5" /> Kata BM
        </button>

        <button
          type="button"
          className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium cursor-pointer ${
            showTajwid
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : 'bg-zinc-900 border-zinc-800 text-zinc-300'
          }`}
          onClick={() => setShowTajwid(!showTajwid)}
        >
          <BookOpen className="h-3.5 w-3.5" /> Tajwid
        </button>

        <button
          type="button"
          className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs font-medium text-zinc-300 cursor-pointer"
          onClick={() => setShowTranslation(!showTranslation)}
        >
          {showTranslation ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          {showTranslation ? 'Sembunyi BM' : 'Tunjuk BM'}
        </button>

        <button
          type="button"
          onClick={() => setAutoScrollEnabled(!autoScrollEnabled)}
          className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium cursor-pointer ${
            autoScrollEnabled
              ? 'bg-[#d4af37]/15 border-[#d4af37]/45 text-[#d4af37]'
              : 'bg-zinc-900 border-zinc-800 text-zinc-300'
          }`}
        >
          <ChevronsDown className="h-3.5 w-3.5" /> Auto-Scroll
        </button>

        <button
          type="button"
          onClick={() => setLandscapeFullscreen(true)}
          className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs font-medium text-zinc-300 hover:border-[#d4af37]/40 cursor-pointer"
        >
          <Maximize2 className="h-3.5 w-3.5 text-[#d4af37]" /> Landskap
        </button>

        <button
          type="button"
          onClick={onOpenAudioSettings}
          className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium cursor-pointer ${
            muallimEnabled || ayahRepeatCount > 1
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : 'bg-zinc-900 border-zinc-800 text-zinc-300'
          }`}
        >
          <Repeat className="h-3.5 w-3.5" />
          {muallimEnabled ? "Mu'allim" : ayahRepeatCount > 1 ? `Ulang ${ayahRepeatCount}x` : "Mu'allim / Ulang"}
        </button>

        <button
          type="button"
          onClick={() => onShareStudyLink(activeAyah)}
          className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/10 px-3 text-xs font-semibold text-[#d4af37] cursor-pointer"
        >
          <Link2 className="h-3.5 w-3.5" /> Kongsi Pautan Study Mode
        </button>

        {onSwitchToMushaf && (
          <button
            type="button"
            className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-xs font-medium text-zinc-300 cursor-pointer"
            onClick={onSwitchToMushaf}
          >
            <FileText className="h-3.5 w-3.5 text-[#d4af37]" /> Mushaf
          </button>
        )}
      </div>

      {/* Auto-Scroll Speed Selector */}
      {autoScrollEnabled && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#d4af37]/30 bg-[#0a0a0a] px-3 py-2">
          <span className="text-xs font-medium text-[#d4af37]">Kelajuan Auto-Scroll:</span>
          <div className="flex gap-1.5">
            {SCROLL_SPEEDS.map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => setAutoScrollSpeed(sp.id)}
                className={`min-h-[36px] rounded-lg border px-2.5 text-xs font-medium cursor-pointer ${
                  autoScrollSpeed === sp.id
                    ? 'border-[#d4af37]/50 bg-[#d4af37]/20 text-[#d4af37]'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                }`}
              >
                {sp.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Secondary Row: Voice Follow + Mark Surah Read + Hijri */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <motion.button
            type="button"
            className={`min-h-[44px] flex items-center gap-1.5 px-3 rounded-xl text-xs font-medium border cursor-pointer ${
              isVoiceFollowing
                ? 'bg-[#d4af37]/20 border-[#d4af37]/40 text-[#d4af37]'
                : 'bg-zinc-900 border-zinc-800 text-zinc-300'
            }`}
            onClick={isVoiceFollowing ? stopVoiceFollowing : startVoiceFollowing}
            whileTap={{ scale: 0.96 }}
          >
            {isVoiceFollowing ? <Radio className="h-4 w-4 animate-pulse" /> : <Headphones className="h-4 w-4" />}
            {isVoiceFollowing ? 'Mendengar...' : 'Ikut Suara'}
          </motion.button>

          {onMarkSurahRead && hasVerses && (
            <button
              type="button"
              onClick={onMarkSurahRead}
              className="min-h-[44px] flex items-center gap-1.5 px-3 rounded-xl text-xs font-medium border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-300 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" /> Tanda Dibaca
            </button>
          )}
        </div>

        {hijriDate && (
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#d4af37]/10 border border-[#d4af37]/25">
            <Calendar className="h-3.5 w-3.5 text-[#d4af37]" />
            <span className="text-xs text-[#d4af37]">{hijriDate}</span>
          </div>
        )}
      </div>
    </div>
  )
}

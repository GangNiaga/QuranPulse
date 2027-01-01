'use client'

import {
  AlertTriangle,
  Bookmark,
  ChevronRight,
  MessageCircleQuestion,
  Pause,
  Share2,
  Sparkles,
  Volume2,
} from 'lucide-react'
import { getArabicFontClass } from '@/components/quranpulse/malaysia-time'
import type { SeasonalContextAction } from '@/lib/malaysia-seasonal'

interface DailyVerseItem {
  surahId: number
  verseNumber: number
  arabic: string
  translationMs: string
  reference: string
}

interface SeasonalContextSummary {
  kind: string
  badge: string
  actions: SeasonalContextAction[]
}

interface HomeDailyInspirationProps {
  isClient: boolean
  dailyVerse: DailyVerseItem | null
  arabicFontSize: 'small' | 'medium' | 'large' | 'x-large'
  isPlayingAudio: boolean
  audioError: string | null
  isDailyBookmarked: boolean
  seasonalContext: SeasonalContextSummary | null
  onPlayDailyVerse: () => void
  onBookmarkDailyVerse: () => void
  onOpenDailyPoster: () => void
  onAskUstaz: (prompt: string) => void
  onSeasonalAction: (action: SeasonalContextAction) => void
}

export function HomeDailyInspiration({
  isClient,
  dailyVerse,
  arabicFontSize,
  isPlayingAudio,
  audioError,
  isDailyBookmarked,
  seasonalContext,
  onPlayDailyVerse,
  onBookmarkDailyVerse,
  onOpenDailyPoster,
  onAskUstaz,
  onSeasonalAction,
}: HomeDailyInspirationProps) {
  return (
    <>
      {isClient && dailyVerse ? (
        <section
          aria-label="Ayat Harian"
          className="rounded-2xl glass-v7 px-4 py-3.5"
          style={{
            borderLeftWidth: '3px',
            borderLeftColor: 'var(--qp-gold-bright, #d4af37)',
          }}
        >
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span
              className="flex items-center gap-1 text-xs font-semibold"
              style={{ color: 'var(--qp-gold, #d4af37)' }}
            >
              <Sparkles className="h-3.5 w-3.5" /> Ayat Harian
            </span>
            <span
              className="text-[11px] font-semibold"
              style={{ color: 'var(--qp-text-muted, #71717a)' }}
            >
              {dailyVerse.reference}
            </span>
          </div>

          <p
            className={`font-arabic text-right ${getArabicFontClass(arabicFontSize, false)}`}
            style={{ color: 'var(--qp-text, #f4f4f5)' }}
            dir="rtl"
          >
            {dailyVerse.arabic}
          </p>
          <p
            className="mt-1.5 text-xs leading-relaxed"
            style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
          >
            {dailyVerse.translationMs}
          </p>

          {audioError && (
            <p
              className="mt-1.5 flex items-center gap-1 text-[11px]"
              style={{ color: 'var(--qp-warn-text, #fde68a)' }}
            >
              <AlertTriangle className="h-3 w-3 shrink-0" /> {audioError}
            </p>
          )}

          {/* 4 Subtle Ghost Icon Actions — Single Row, Zero Heavy Boxes */}
          <div
            className="mt-2.5 grid grid-cols-4 border-t pt-1.5"
            style={{ borderColor: 'var(--qp-border, rgba(255,255,255,0.08))' }}
          >
            <button
              type="button"
              onClick={onPlayDailyVerse}
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl text-[11px] font-medium qp-press cursor-pointer"
              style={{ color: isPlayingAudio ? 'var(--qp-accent, #d4af37)' : 'var(--qp-text-secondary, #a1a1aa)' }}
            >
              {isPlayingAudio ? <Pause className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span>{isPlayingAudio ? 'Henti' : 'Dengar'}</span>
            </button>
            <button
              type="button"
              onClick={onBookmarkDailyVerse}
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl text-[11px] font-medium qp-press cursor-pointer"
              style={{ color: isDailyBookmarked ? 'var(--qp-accent, #d4af37)' : 'var(--qp-text-secondary, #a1a1aa)' }}
            >
              <Bookmark className="h-3.5 w-3.5" fill={isDailyBookmarked ? 'currentColor' : 'none'} />
              <span>{isDailyBookmarked ? 'Disimpan' : 'Simpan'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenDailyPoster}
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl text-[11px] font-medium qp-press cursor-pointer"
              style={{ color: 'var(--qp-accent, #d4af37)' }}
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Poster</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onAskUstaz(
                  `Terangkan maksud, pengajaran dan tafsir ringkas bagi ${dailyVerse.reference}: "${dailyVerse.translationMs}"`
                )
              }
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl text-[11px] font-medium qp-press cursor-pointer"
              style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
            >
              <MessageCircleQuestion className="h-3.5 w-3.5" />
              <span>Tanya</span>
            </button>
          </div>
        </section>
      ) : (
        <div className="rounded-2xl glass-v7 p-4 space-y-2">
          <div className="h-4 w-28 qp-skeleton" />
          <div className="h-10 w-full qp-skeleton" />
          <div className="h-6 w-3/4 qp-skeleton" />
        </div>
      )}

      {/* Slim 1-Row Seasonal Strip (Only on Jumaat / Ramadhan / Syawal / Zulhijjah MYT) */}
      {isClient && seasonalContext && seasonalContext.kind !== 'daily' && seasonalContext.actions[0] && (
        <button
          type="button"
          onClick={() => onSeasonalAction(seasonalContext.actions[0])}
          className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-left text-xs qp-press cursor-pointer"
          style={{
            borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 28%, transparent))',
            background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 10%, transparent))',
            color: 'var(--qp-text, #f4f4f5)',
          }}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-accent, #d4af37)' }} />
            <span className="truncate font-semibold">{seasonalContext.badge}:</span>
            <span className="truncate" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              {seasonalContext.actions[0].label}
            </span>
          </span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-accent, #d4af37)' }} />
        </button>
      )}
    </>
  )
}

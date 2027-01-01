'use client'

import { motion } from 'framer-motion'
import { Bookmark } from 'lucide-react'
import { type SurahInfo } from '@/lib/quran-data'

interface QuranSurahListProps {
  filteredSurahs: SurahInfo[]
  openSurah: (id: number) => void
  isSurahBookmarked: (id: number) => boolean
  toggleSurahBookmark: (id: number) => void
}

const MAX_STAGGER_ITEMS = 8

function HexagonSurahBadge({ surahId }: { surahId: number }) {
  return (
    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
      <svg
        viewBox="0 0 40 40"
        className="h-10 w-10"
        aria-hidden="true"
        fill="none"
      >
        <polygon
          points="20,2 35.5,11 35.5,29 20,38 4.5,29 4.5,11"
          fill="color-mix(in srgb, var(--qp-gold) 14%, transparent)"
          stroke="var(--qp-gold, #d4af37)"
          strokeWidth="1.4"
          strokeOpacity="0.65"
        />
      </svg>
      <span
        className="qp-tabular absolute text-xs font-bold"
        style={{ color: 'var(--qp-gold, #d4af37)' }}
      >
        {surahId}
      </span>
    </div>
  )
}

export function QuranSurahList({
  filteredSurahs,
  openSurah,
  isSurahBookmarked,
  toggleSurahBookmark,
}: QuranSurahListProps) {
  return (
    <div className="space-y-2">
      {filteredSurahs.map((surah, i) => {
        const bookmarked = isSurahBookmarked(surah.id)
        const shouldAnimate = i < MAX_STAGGER_ITEMS
        return (
          <motion.div
            key={surah.id}
            className="glass-v7 relative flex min-h-[64px] items-center justify-between gap-2 overflow-hidden rounded-2xl px-3 py-2.5 transition-colors"
            style={{
              background: 'var(--qp-card-bg, #0a0a0a)',
              border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
            }}
            initial={shouldAnimate ? { opacity: 0, y: 6 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={
              shouldAnimate
                ? { duration: 0.18, delay: i * 0.035, ease: [0.23, 1, 0.32, 1] }
                : { duration: 0 }
            }
          >
            {/* Subtle Arabic Calligraphy Watermark */}
            <span
              aria-hidden="true"
              className="pointer-events-none select-none font-arabic absolute right-14 top-1/2 -translate-y-1/2 text-5xl opacity-[0.04]"
              style={{ color: 'var(--qp-text, #f4f4f5)' }}
            >
              {surah.name}
            </span>

            <button
              type="button"
              onClick={() => openSurah(surah.id)}
              className="qp-press relative z-10 flex min-h-[48px] flex-1 items-center gap-3 text-left cursor-pointer min-w-0"
            >
              <HexagonSurahBadge surahId={surah.id} />
              <div className="min-w-0">
                <div
                  className="truncate text-sm font-semibold"
                  style={{ color: 'var(--qp-text, #f4f4f5)' }}
                >
                  {surah.nameMs}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <span
                    className="qp-tabular text-xs"
                    style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                  >
                    {surah.versesCount} ayat
                  </span>
                  <span
                    className="rounded-md px-1.5 py-0.5 text-xs font-medium"
                    style={
                      surah.revelationType === 'Meccan'
                        ? {
                            background: 'color-mix(in srgb, var(--qp-gold) 14%, transparent)',
                            color: 'var(--qp-gold, #d4af37)',
                          }
                        : {
                            background: 'rgba(27, 107, 90, 0.16)',
                            color: 'var(--qp-accent, #10b981)',
                          }
                    }
                  >
                    {surah.revelationType === 'Meccan' ? 'Makkiyah' : 'Madaniyyah'}
                  </span>
                </div>
              </div>
            </button>

            <div className="relative z-10 flex shrink-0 items-center gap-1.5">
              <span
                className="text-lg font-arabic"
                style={{ color: 'var(--qp-text, #f4f4f5)' }}
              >
                {surah.name}
              </span>
              <button
                type="button"
                className="qp-press flex h-11 w-11 items-center justify-center rounded-xl transition-colors cursor-pointer"
                onClick={() => toggleSurahBookmark(surah.id)}
                aria-label={
                  bookmarked
                    ? `Buang tanda Surah ${surah.nameMs}`
                    : `Tanda Surah ${surah.nameMs}`
                }
              >
                <Bookmark
                  className="h-4 w-4"
                  style={{
                    color: bookmarked
                      ? 'var(--qp-gold, #d4af37)'
                      : 'var(--qp-text-muted, #71717a)',
                  }}
                  fill={bookmarked ? 'var(--qp-gold, #d4af37)' : 'none'}
                />
              </button>
            </div>
          </motion.div>
        )
      })}
      {filteredSurahs.length === 0 && (
        <div className="py-8 text-center">
          <p className="text-sm" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Tiada surah ditemui
          </p>
        </div>
      )}
    </div>
  )
}

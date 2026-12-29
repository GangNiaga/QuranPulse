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

export function QuranSurahList({
  filteredSurahs,
  openSurah,
  isSurahBookmarked,
  toggleSurahBookmark,
}: QuranSurahListProps) {
  return (
    <div className="space-y-1.5">
      {filteredSurahs.map((surah, i) => {
        const bookmarked = isSurahBookmarked(surah.id)
        return (
          <motion.div
            key={surah.id}
            className="flex min-h-[60px] items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-[#0a0a0a] px-3 py-2.5 transition-colors hover:border-[#d4af37]/40"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: Math.min(i * 0.01, 0.25) }}
          >
            <button
              type="button"
              onClick={() => openSurah(surah.id)}
              className="flex min-h-[44px] flex-1 items-center gap-3 text-left cursor-pointer min-w-0"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#d4af37]/15 text-xs font-bold text-[#d4af37]">
                {surah.id}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-zinc-100">{surah.nameMs}</div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-zinc-400">{surah.versesCount} ayat</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-xs font-medium ${
                      surah.revelationType === 'Meccan'
                        ? 'bg-[#d4af37]/15 text-[#d4af37]'
                        : 'bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {surah.revelationType === 'Meccan' ? 'Makkiyah' : 'Madaniyyah'}
                  </span>
                </div>
              </div>
            </button>

            <div className="flex shrink-0 items-center gap-1.5">
              <span className="text-lg font-arabic text-zinc-200">{surah.name}</span>
              <button
                type="button"
                className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-zinc-900 cursor-pointer"
                onClick={() => toggleSurahBookmark(surah.id)}
                aria-label={bookmarked ? `Buang tanda Surah ${surah.nameMs}` : `Tanda Surah ${surah.nameMs}`}
              >
                <Bookmark
                  className="h-4 w-4"
                  style={{ color: bookmarked ? '#d4af37' : '#71717a' }}
                  fill={bookmarked ? '#d4af37' : 'none'}
                />
              </button>
            </div>
          </motion.div>
        )
      })}
      {filteredSurahs.length === 0 && (
        <div className="text-center py-8">
          <p className="text-sm text-zinc-400">Tiada surah ditemui</p>
        </div>
      )}
    </div>
  )
}

'use client'

import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { ChevronLeft } from 'lucide-react'
import { SURAH_LIST } from '@/lib/quran-data'

interface QuranJuzViewProps {
  selectedJuz: number | null
  setSelectedJuz: (juz: number | null) => void
  openSurah: (id: number) => void
  getJuzProgress: (juz: number) => number
  onSelectJuzXp: () => void
}

export function QuranJuzView({
  selectedJuz,
  setSelectedJuz,
  openSurah,
  getJuzProgress,
  onSelectJuzXp,
}: QuranJuzViewProps) {
  const juzSurahs = useMemo(() => {
    if (selectedJuz === null) return null
    return SURAH_LIST.filter((s) => s.juz.includes(selectedJuz))
  }, [selectedJuz])

  if (selectedJuz !== null && juzSurahs) {
    return (
      <>
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            className="flex min-h-[44px] items-center gap-1 rounded-xl px-2 text-sm font-medium text-[#d4af37] cursor-pointer"
            onClick={() => setSelectedJuz(null)}
          >
            <ChevronLeft className="h-5 w-5" /> Semua Juz
          </button>
          <div className="text-sm font-semibold text-white">Juz {selectedJuz}</div>
          <div className="w-16" />
        </div>
        <div className="space-y-1.5">
          {juzSurahs.map((surah) => (
            <button
              key={surah.id}
              type="button"
              className="flex min-h-[56px] w-full items-center justify-between rounded-xl p-3 text-left cursor-pointer active:scale-[0.98] transition-transform bg-[#0a0a0a] border border-zinc-800 hover:border-[#d4af37]/40"
              onClick={() => openSurah(surah.id)}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 shrink-0 flex items-center justify-center rounded-lg text-xs font-bold bg-[#d4af37]/15 text-[#d4af37]">
                  {surah.id}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-white">{surah.nameMs}</div>
                  <span className="text-xs text-zinc-400">{surah.versesCount} ayat</span>
                </div>
              </div>
              <span className="text-lg font-arabic text-zinc-300 shrink-0">{surah.name}</span>
            </button>
          ))}
        </div>
      </>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      {Array.from({ length: 30 }, (_, i) => i + 1).map((juz) => {
        const surahs = SURAH_LIST.filter((s) => s.juz.includes(juz))
        const totalVerses = surahs.reduce((a, s) => a + s.versesCount, 0)
        const progress = getJuzProgress(juz)
        return (
          <motion.button
            key={juz}
            type="button"
            className="min-h-[96px] text-left rounded-xl p-3 cursor-pointer active:scale-[0.97] transition-transform bg-[#0a0a0a] border border-zinc-800 hover:border-[#d4af37]/40"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: Math.min(juz * 0.012, 0.25) }}
            onClick={() => {
              setSelectedJuz(juz)
              onSelectJuzXp()
            }}
          >
            <div className="flex items-center gap-2 mb-2">
              <div className="h-7 w-7 rounded-lg flex items-center justify-center text-xs font-bold bg-[#d4af37]/15 text-[#d4af37]">
                {juz}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white">Juz {juz}</div>
                <div className="text-xs text-zinc-400">{totalVerses} ayat</div>
              </div>
            </div>
            <div className="text-xs line-clamp-1 text-zinc-400">
              {surahs.slice(0, 3).map((s) => s.nameMs).join(' · ')}
            </div>
            <div className="h-1.5 rounded-full mt-2 overflow-hidden bg-zinc-900">
              <div
                className="h-full rounded-full transition-all bg-gradient-to-r from-[#b89428] to-[#d4af37]"
                style={{ width: `${progress}%` }}
              />
            </div>
          </motion.button>
        )
      })}
    </div>
  )
}

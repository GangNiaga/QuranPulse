'use client'

import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { ChevronLeft } from 'lucide-react'
import { SURAH_LIST } from '@/lib/quran-data'
import { JUZ_BOUNDARIES } from '@/lib/quran/audio-download-manager'

interface QuranJuzViewProps {
  selectedJuz: number | null
  setSelectedJuz: (juz: number | null) => void
  openSurah: (id: number) => void
  getJuzProgress: (juz: number) => number
  onSelectJuzXp: () => void
}

const CARD_STYLE = {
  background: 'var(--qp-card-bg, #0a0a0a)',
  border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
}

// Exact ayah count per juz from the canonical JUZ_BOUNDARIES table
// (Juz 1 = 148, Juz 30 = 564, total 30 juz = 6,236 — TUGAS-12).
// Summing full surah verse counts is wrong for boundary surahs (e.g. Al-Baqarah).
function getJuzAyahCount(juz: number): number {
  const b = JUZ_BOUNDARIES.find((x) => x.number === juz)
  if (!b) return 0
  const versesOf = (surahId: number) =>
    SURAH_LIST.find((s) => s.id === surahId)?.versesCount ?? 0
  if (b.startSurah === b.endSurah) {
    return b.endAyah - b.startAyah + 1
  }
  let count = versesOf(b.startSurah) - b.startAyah + 1
  for (let s = b.startSurah + 1; s < b.endSurah; s++) {
    count += versesOf(s)
  }
  count += b.endAyah
  return count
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
      <div className="pb-12">
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            className="qp-press flex min-h-[44px] items-center gap-1 rounded-xl px-2 text-sm font-medium cursor-pointer"
            style={{ color: 'var(--qp-gold, #d4af37)' }}
            onClick={() => setSelectedJuz(null)}
          >
            <ChevronLeft className="h-5 w-5" /> Semua Juz
          </button>
          <div className="text-sm font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            Juz {selectedJuz}
          </div>
          <div className="w-16" />
        </div>
        <div className="space-y-1.5">
          {juzSurahs.map((surah) => (
            <button
              key={surah.id}
              type="button"
              className="flex min-h-[56px] w-full items-center justify-between rounded-xl p-3 text-left cursor-pointer active:scale-[0.98] transition-transform"
              style={CARD_STYLE}
              onClick={() => openSurah(surah.id)}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="h-9 w-9 shrink-0 flex items-center justify-center rounded-lg text-xs font-bold"
                  style={{ background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)', color: 'var(--qp-gold, #d4af37)' }}
                >
                  {surah.id}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                    {surah.nameMs}
                  </div>
                  <span className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                    {surah.versesCount} ayat
                  </span>
                </div>
              </div>
              <span className="text-lg font-arabic shrink-0" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                {surah.name}
              </span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-2 pb-12">
      {Array.from({ length: 30 }, (_, i) => i + 1).map((juz) => {
        const surahs = SURAH_LIST.filter((s) => s.juz.includes(juz))
        const totalVerses = getJuzAyahCount(juz)
        const progress = getJuzProgress(juz)
        return (
          <motion.button
            key={juz}
            type="button"
            className="min-h-[96px] text-left rounded-xl p-3 cursor-pointer active:scale-[0.97] transition-transform"
            style={CARD_STYLE}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: Math.min(juz * 0.012, 0.25) }}
            onClick={() => {
              setSelectedJuz(juz)
              onSelectJuzXp()
            }}
          >
            <div className="flex items-center gap-2 mb-2">
              <div
                className="h-7 w-7 rounded-lg flex items-center justify-center text-xs font-bold"
                style={{ background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)', color: 'var(--qp-gold, #d4af37)' }}
              >
                {juz}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                  Juz {juz}
                </div>
                <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                  {totalVerses} ayat
                </div>
              </div>
            </div>
            <div className="text-xs line-clamp-1" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              {surahs.slice(0, 3).map((s) => s.nameMs).join(' · ')}
            </div>
            <div
              className="h-1.5 rounded-full mt-2 overflow-hidden"
              style={{ background: 'var(--qp-surface-subtle, rgba(255,255,255,0.08))' }}
            >
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${progress}%`,
                  background: 'linear-gradient(90deg, #b89428, var(--qp-gold, #d4af37))',
                }}
              />
            </div>
          </motion.button>
        )
      })}
    </div>
  )
}

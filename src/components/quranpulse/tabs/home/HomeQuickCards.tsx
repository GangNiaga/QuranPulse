'use client'

import {
  BookOpen,
  ChevronRight,
  CircleDot,
  Compass,
  MessageCircleQuestion,
} from 'lucide-react'

interface HomeQuickCardsProps {
  effectiveLastReadSurah: number | null
  effectiveLastReadSurahName: string
  effectiveLastReadAyah: number
  khatamPercentComplete: number | null
  onResumeQuran: () => void
  onOpenQibla: () => void
  onOpenTasbih: () => void
  onOpenUstaz: () => void
}

export function HomeQuickCards({
  effectiveLastReadSurah,
  effectiveLastReadSurahName,
  effectiveLastReadAyah,
  khatamPercentComplete,
  onResumeQuran,
  onOpenQibla,
  onOpenTasbih,
  onOpenUstaz,
}: HomeQuickCardsProps) {
  const quickActions = [
    { label: 'Al-Quran', icon: <BookOpen className="h-[18px] w-[18px]" />, onClick: onResumeQuran },
    { label: 'Kiblat', icon: <Compass className="h-[18px] w-[18px]" />, onClick: onOpenQibla },
    { label: 'Tasbih', icon: <CircleDot className="h-[18px] w-[18px]" />, onClick: onOpenTasbih },
    { label: 'Ustaz AI', icon: <MessageCircleQuestion className="h-[18px] w-[18px]" />, onClick: onOpenUstaz },
  ]

  return (
    <>
      {/* 4 Flat Quick Access Icons (TheNoor Favourite Style — clean 360x800 spacing) */}
      <div className="grid grid-cols-4 gap-2 py-0.5" aria-label="Aksi Pantas">
        {quickActions.map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={action.onClick}
            className="flex min-h-[58px] flex-col items-center justify-center gap-1.5 rounded-2xl py-1 text-center qp-press cursor-pointer"
          >
            <span
              className="flex h-10 w-10 items-center justify-center rounded-2xl"
              style={{
                background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 12%, transparent))',
                color: 'var(--qp-accent, #d4af37)',
              }}
            >
              {action.icon}
            </span>
            <span
              className="truncate text-[11px] font-semibold"
              style={{ color: 'var(--qp-text, #f4f4f5)' }}
            >
              {action.label}
            </span>
          </button>
        ))}
      </div>

      {/* Compact 1-Row Sambung Bacaan Strip (~60px, with Khatam % when active) */}
      <button
        type="button"
        onClick={onResumeQuran}
        className="flex min-h-[58px] w-full items-center justify-between gap-3 rounded-2xl glass-v7 px-3.5 py-2.5 text-left qp-press cursor-pointer"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{
              background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 12%, transparent))',
              color: 'var(--qp-accent, #d4af37)',
            }}
          >
            <BookOpen className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className="text-[11px] font-semibold"
                style={{ color: 'var(--qp-gold, #d4af37)' }}
              >
                Sambung Bacaan
              </span>
              {khatamPercentComplete !== null && (
                <span
                  className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold qp-tabular"
                  style={{
                    background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 12%, transparent))',
                    color: 'var(--qp-accent, #d4af37)',
                  }}
                >
                  Khatam {khatamPercentComplete}%
                </span>
              )}
            </div>
            <div
              className="truncate text-sm font-bold"
              style={{ color: 'var(--qp-text, #f4f4f5)' }}
            >
              {effectiveLastReadSurah
                ? `${effectiveLastReadSurahName} · Ayat ${effectiveLastReadAyah}`
                : 'Al-Fatihah · Ayat 1'}
            </div>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-accent, #d4af37)' }} />
      </button>
    </>
  )
}

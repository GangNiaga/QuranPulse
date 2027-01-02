'use client'

import dynamic from 'next/dynamic'
import { AudioLines, BookOpen, Brain, Camera, ChevronRight, Target } from 'lucide-react'
import { KhatamPlanCard } from './KhatamPlanCard'

const ShazamQuranCard = dynamic(() => import('./ShazamQuranCard'), { ssr: false })

interface QuranListQuickBarProps {
  resumeSurahId: number
  resumeAyahNum: number
  resumeSurahName: string
  showShazamCard: boolean
  showFahamiSolat: boolean
  onOpenSurah: (surahId: number, ayahNum?: number) => void
  onOpenMushafScanner: () => void
  onToggleShazam: () => void
  onToggleFahamiSolat: () => void
  onOpenKhatamStudio: () => void
}

export function QuranListQuickBar({
  resumeSurahId,
  resumeAyahNum,
  resumeSurahName,
  showShazamCard,
  showFahamiSolat,
  onOpenSurah,
  onOpenMushafScanner,
  onToggleShazam,
  onToggleFahamiSolat,
  onOpenKhatamStudio,
}: QuranListQuickBarProps) {
  return (
    <>
      <button
        type="button"
        onClick={() => onOpenSurah(resumeSurahId, resumeAyahNum)}
        className="qp-press mb-2 flex min-h-[48px] w-full items-center justify-between gap-2.5 rounded-2xl px-3 py-2 text-left transition-colors cursor-pointer"
        style={{
          background: 'var(--qp-card-bg, #0a0a0a)',
          border: '1px solid var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 35%, transparent))',
        }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <BookOpen className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          <div className="min-w-0 flex items-center gap-1.5">
            <span className="shrink-0 text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
              Sambung:
            </span>
            <span className="truncate text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              {`${resumeSurahName} · Ayat ${resumeAyahNum}`}
            </span>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
      </button>

      <KhatamPlanCard onOpenSurah={(sId) => onOpenSurah(sId)} />

      <div className="mb-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onOpenMushafScanner}
          className="qp-press flex min-h-[40px] min-w-0 items-center justify-center gap-1.5 overflow-hidden rounded-xl border px-2.5 py-2 text-xs font-medium cursor-pointer"
          style={{
            background: 'var(--qp-surface, var(--qp-card-bg, #0a0a0a))',
            borderColor: 'var(--qp-border, rgba(255,255,255,0.12))',
            color: 'var(--qp-text, #f4f4f5)',
          }}
        >
          <Camera className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          <span className="truncate">Imbas Mushaf</span>
        </button>

        <button
          type="button"
          onClick={onToggleShazam}
          aria-expanded={showShazamCard}
          className="qp-press flex min-h-[40px] min-w-0 items-center justify-center gap-1.5 overflow-hidden rounded-xl border px-2.5 py-2 text-xs font-medium cursor-pointer"
          style={{
            background: showShazamCard
              ? 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 14%, transparent))'
              : 'var(--qp-surface, var(--qp-card-bg, #0a0a0a))',
            borderColor: showShazamCard
              ? 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 50%, transparent))'
              : 'var(--qp-border, rgba(255,255,255,0.12))',
            color: 'var(--qp-text, #f4f4f5)',
          }}
        >
          <AudioLines className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          <span className="truncate">Shazam Ayat</span>
        </button>

        <button
          type="button"
          onClick={onToggleFahamiSolat}
          aria-pressed={showFahamiSolat}
          className="qp-press flex min-h-[40px] min-w-0 items-center justify-center gap-1.5 overflow-hidden rounded-xl border px-2.5 py-2 text-xs font-medium cursor-pointer"
          style={{
            background: showFahamiSolat
              ? 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 14%, transparent))'
              : 'var(--qp-surface, var(--qp-card-bg, #0a0a0a))',
            borderColor: showFahamiSolat
              ? 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 50%, transparent))'
              : 'var(--qp-border, rgba(255,255,255,0.12))',
            color: 'var(--qp-text, #f4f4f5)',
          }}
        >
          <Brain className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          <span className="truncate">Fahami Solat</span>
        </button>

        <button
          type="button"
          onClick={onOpenKhatamStudio}
          className="qp-press flex min-h-[40px] min-w-0 items-center justify-center gap-1.5 overflow-hidden rounded-xl border px-2.5 py-2 text-xs font-medium cursor-pointer"
          style={{
            background: 'var(--qp-surface, var(--qp-card-bg, #0a0a0a))',
            borderColor: 'var(--qp-border, rgba(255,255,255,0.12))',
            color: 'var(--qp-text, #f4f4f5)',
          }}
        >
          <Target className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          <span className="truncate">Studio Khatam</span>
        </button>
      </div>

      {showShazamCard && (
        <div className="mb-2">
          <ShazamQuranCard onOpenVerse={(surahId, ayahNum) => onOpenSurah(surahId, ayahNum)} />
        </div>
      )}
    </>
  )
}

'use client'

import { ChevronLeft, ChevronRight, Shield, Target } from 'lucide-react'
import { SURAH_LIST, type SurahInfo } from '@/lib/quran-data'
import { KuizMiniSurah } from './KuizMiniSurah'

interface QuranVerseFooterProps {
  selectedSurah: number
  surahInfo: SurahInfo | undefined
  hasVerses: boolean
  isLoadingVerses: boolean
  showQuiz: boolean
  setShowQuiz: (v: boolean) => void
  onQuizComplete: (score: number, total: number) => void
  navigateSurah: (dir: -1 | 1) => void
  onScrollToTop: () => void
  getJuzProgress: (juz: number) => number
}

export function QuranVerseFooter({
  selectedSurah,
  surahInfo,
  hasVerses,
  isLoadingVerses,
  showQuiz,
  setShowQuiz,
  onQuizComplete,
  navigateSurah,
  onScrollToTop,
  getJuzProgress,
}: QuranVerseFooterProps) {
  return (
    <>
      {!isLoadingVerses && hasVerses && (
        <div className="mt-4">
          {showQuiz ? (
            <KuizMiniSurah
              surahId={selectedSurah}
              mode="surah"
              onComplete={({ score, total }) => onQuizComplete(score, total)}
            />
          ) : (
            <button
              type="button"
              onClick={() => setShowQuiz(true)}
              className="qp-press glass-v7 flex min-h-[48px] w-full items-center justify-between rounded-2xl px-4 py-3 text-left cursor-pointer"
              style={{
                background: 'var(--qp-card-bg, #0a0a0a)',
                border: '1px solid color-mix(in srgb, var(--qp-gold) 35%, transparent)',
              }}
            >
              <div>
                <div className="text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                  Tamat Membaca Surah?
                </div>
                <div className="text-xs" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                  Uji kefahaman dengan Kuiz Mini Surah {surahInfo?.nameMs} (3 soalan)
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
            </button>
          )}
        </div>
      )}

      <div className="flex justify-between gap-2 mt-4">
        <button
          type="button"
          className="qp-press min-h-[44px] flex items-center gap-1 px-4 rounded-xl text-xs disabled:opacity-30 cursor-pointer"
          style={{
            background: 'var(--qp-card-bg, #0a0a0a)',
            border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
            color: 'var(--qp-text, #f4f4f5)',
          }}
          disabled={selectedSurah <= 1}
          onClick={() => {
            setShowQuiz(false)
            navigateSurah(-1)
            onScrollToTop()
          }}
        >
          <ChevronLeft className="h-4 w-4" /> Sebelum
        </button>
        <button
          type="button"
          className="qp-press min-h-[44px] flex items-center gap-1 px-4 rounded-xl text-xs font-semibold disabled:opacity-30 cursor-pointer"
          style={{
            background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)',
            border: '1px solid color-mix(in srgb, var(--qp-gold) 35%, transparent)',
            color: 'var(--qp-gold, #d4af37)',
          }}
          disabled={selectedSurah >= 114}
          onClick={() => {
            setShowQuiz(false)
            navigateSurah(1)
            onScrollToTop()
          }}
        >
          Seterusnya <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {surahInfo && (
        <div
          className="mt-3 rounded-xl p-3"
          style={{
            background: 'var(--qp-card-bg, #0a0a0a)',
            border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
          }}
        >
          <div className="flex items-center gap-2 mb-1.5">
            <Target className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
            <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
              Kemajuan Juz{surahInfo.juz.length > 1 ? ` (${surahInfo.juz.length} juzuk)` : ` ${surahInfo.juz[0]}`}
            </span>
          </div>
          {surahInfo.juz.map((juzNumber) => (
            <div key={juzNumber} className="mb-2 last:mb-0">
              {surahInfo.juz.length > 1 && (
                <div className="text-[11px] mb-1" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                  Juz {juzNumber}
                </div>
              )}
              <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--qp-bg-light, #141417)' }}>
                <div
                  className="h-full rounded-full"
                  style={{ width: `${getJuzProgress(juzNumber)}%`, background: 'var(--qp-gold, #d4af37)' }}
                />
              </div>
              <div className="qp-tabular text-xs mt-1" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                {getJuzProgress(juzNumber)}% ayat ditanda dibaca
              </div>
            </div>
          ))}
        </div>
      )}

      <div
        className="mt-3 rounded-xl p-3 text-center"
        style={{
          background: 'var(--qp-bg-medium, #0a0a0a)',
          border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
        }}
      >
        <div className="flex items-center justify-center gap-1.5 mb-1">
          <Shield className="h-4 w-4" style={{ color: 'var(--qp-accent, #10b981)' }} />
          <span className="text-xs font-semibold" style={{ color: 'var(--qp-accent, #10b981)' }}>
            Rasm Uthmani &amp; Terjemahan BM (Basmeih) · Tanpa Rumi
          </span>
        </div>
        <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
          {SURAH_LIST.find((s) => s.id === selectedSurah)?.nameMs} · Offline-First
        </div>
      </div>
    </>
  )
}

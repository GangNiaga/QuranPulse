'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { motion } from 'framer-motion'
import {
  ChevronLeft, ChevronRight, Mic, Square, Loader2,
  CheckCircle2, AlertCircle, Zap, Brain,
} from 'lucide-react'
import { SURAH_LIST, type SurahInfo } from '@/lib/quran-data'
import { useQuranRecite } from './useQuranRecite'
import type { VerseData } from './types'

const RealTimeMistakeDetector = dynamic(() => import('../../RealTimeMistakeDetector'), { ssr: false })

interface QuranReciteViewProps {
  view: 'list' | 'reader'
  setView: (v: 'list' | 'reader') => void
  selectedSurah: number
  setSelectedSurah: (id: number) => void
  surahInfo: SurahInfo | undefined
  verses: VerseData[]
  goBack: () => void
  aiTajweedFeedback: string | null
  isFetchingFeedback: boolean
  fetchAiTajweedFeedback: (transcription: string, expectedText: string) => Promise<void>
}

const CARD_STYLE = {
  background: 'var(--qp-card-bg, #0a0a0a)',
  border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
}

const GOLD_CHIP = {
  background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)',
  border: '1px solid color-mix(in srgb, var(--qp-gold) 40%, transparent)',
  color: 'var(--qp-gold, #d4af37)',
}

export function QuranReciteView({
  view,
  setView,
  selectedSurah,
  setSelectedSurah,
  surahInfo,
  verses,
  goBack,
  aiTajweedFeedback,
  isFetchingFeedback,
  fetchAiTajweedFeedback,
}: QuranReciteViewProps) {
  const [reciteSubTab, setReciteSubTab] = useState<'asr' | 'live'>('asr')
  const recite = useQuranRecite(selectedSurah, verses)

  if (view === 'reader' && reciteSubTab === 'asr') {
    const activeVerse = verses[recite.reciteVerseIdx]
    return (
      <div className="pb-10">
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            className="flex min-h-[44px] items-center gap-1 text-sm cursor-pointer"
            style={{ color: 'var(--qp-gold, #d4af37)' }}
            onClick={goBack}
          >
            <ChevronLeft className="h-5 w-5" /> Mod Baca
          </button>
          <div className="text-sm font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            {surahInfo?.nameMs}
          </div>
          <div className="w-12" />
        </div>

        <div
          className="mb-3 rounded-xl px-3 py-2 text-xs"
          style={{ ...CARD_STYLE, color: 'var(--qp-text-secondary, #a1a1aa)' }}
        >
          Semakan Padanan Teks Bacaan (Bukan Penilaian Tajwid Akustik) — sila bertalaqqi dengan guru bertauliah untuk pengesahan makhraj dan tajwid.
        </div>

        <div className="flex items-center gap-1.5 mb-3 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
          {verses.map((v, i) => (
            <button
              key={v.verseNumber}
              type="button"
              className="flex-shrink-0 h-11 w-11 rounded-lg flex items-center justify-center text-xs font-bold transition-all cursor-pointer"
              style={
                i === recite.reciteVerseIdx
                  ? GOLD_CHIP
                  : { ...CARD_STYLE, color: 'var(--qp-text-secondary, #a1a1aa)' }
              }
              onClick={() => {
                recite.setReciteVerseIdx(i)
                recite.resetReciteFeedback()
              }}
            >
              {v.verseNumber}
            </button>
          ))}
        </div>

        {activeVerse && (
          <div className="rounded-xl p-5 mb-4 text-center" style={CARD_STYLE}>
            <div className="text-xs mb-2" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              Ayat {activeVerse.verseNumber}
            </div>
            <p className="text-2xl font-arabic leading-[2.5]" style={{ color: 'var(--qp-text, #f4f4f5)' }} dir="rtl">
              {activeVerse.arabic}
            </p>
            {activeVerse.translation && (
              <p className="text-xs mt-3 leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                {activeVerse.translation}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col items-center mb-4">
          <motion.button
            type="button"
            className={`relative h-24 w-24 rounded-full flex items-center justify-center border-2 transition-colors cursor-pointer disabled:opacity-50 ${
              recite.isRecording ? 'bg-red-500/15 border-red-500 text-red-500' : ''
            }`}
            style={
              recite.isRecording
                ? undefined
                : {
                    background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)',
                    borderColor: 'color-mix(in srgb, var(--qp-gold) 50%, transparent)',
                    color: 'var(--qp-gold, #d4af37)',
                  }
            }
            disabled={recite.isTranscribing}
            onClick={recite.isRecording ? recite.stopRecording : () => void recite.startRecording()}
            whileTap={{ scale: 0.95 }}
            aria-label={recite.isRecording ? 'Hentikan rakaman dan semak bacaan' : 'Mula rakam bacaan'}
          >
            {recite.isTranscribing ? (
              <Loader2 className="h-8 w-8 animate-spin" />
            ) : recite.isRecording ? (
              <Square className="h-8 w-8 fill-current" />
            ) : (
              <Mic className="h-8 w-8" />
            )}
          </motion.button>
          <span
            className="text-xs mt-2"
            style={{ color: recite.isRecording ? '#ef4444' : 'var(--qp-text-secondary, #a1a1aa)' }}
          >
            {recite.isTranscribing
              ? 'Menyemak padanan teks bacaan...'
              : recite.isRecording
                ? 'Merakam... ketik untuk HENTI & SEMAK'
                : 'Ketik untuk mula baca (maks. 20s)'}
          </span>
        </div>

        {recite.reciteError && (
          <div className="flex items-start gap-2 rounded-xl p-3 mb-3 bg-red-500/10 border border-red-500/35 text-xs text-red-500">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{recite.reciteError}</span>
          </div>
        )}

        {recite.reciteTranscription && (
          <div className="rounded-xl p-3 mb-3" style={CARD_STYLE}>
            <div className="text-xs mb-1" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              Transkripsi Bacaan (ASR):
            </div>
            <div className="text-lg font-arabic text-right leading-relaxed" style={{ color: 'var(--qp-text, #f4f4f5)' }} dir="rtl">
              {recite.reciteTranscription}
            </div>
          </div>
        )}

        {recite.reciteResult && (
          <div className="space-y-3">
            <motion.div
              className="rounded-xl p-4"
              style={
                recite.reciteResult.accuracy >= 70
                  ? { background: 'rgba(27,107,90,0.08)', border: '1px solid rgba(27,107,90,0.35)' }
                  : recite.reciteResult.accuracy >= 40
                    ? { background: 'color-mix(in srgb, var(--qp-gold) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--qp-gold) 35%, transparent)' }
                    : { background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.35)' }
              }
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  {recite.reciteResult.accuracy >= 70 ? (
                    <CheckCircle2 className="h-5 w-5" style={{ color: 'var(--qp-accent, #10b981)' }} />
                  ) : (
                    <AlertCircle
                      className="h-5 w-5"
                      style={{ color: recite.reciteResult.accuracy >= 40 ? 'var(--qp-gold, #d4af37)' : '#ef4444' }}
                    />
                  )}
                  <span className="text-sm font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                    {recite.reciteResult.accuracy}% Padanan Teks
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Zap className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                  <span className="text-xs font-bold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                    +{recite.reciteResult.xpEarned} XP
                  </span>
                </div>
              </div>

              <div className="text-right font-arabic leading-[2.5]" dir="rtl">
                {recite.reciteResult.expectedWords.map((word, i) => {
                  const status =
                    recite.reciteResult?.wordStatuses?.[i]?.status ??
                    (recite.reciteResult?.matchedWords[i] ? 'correct' : 'wrong')
                  const style: React.CSSProperties =
                    status === 'correct'
                      ? { background: 'rgba(27,107,90,0.16)', color: 'var(--qp-accent, #10b981)', borderBottom: '2px solid var(--qp-accent, #10b981)' }
                      : status === 'partial'
                        ? { background: 'color-mix(in srgb, var(--qp-gold) 18%, transparent)', color: 'var(--qp-gold, #d4af37)', borderBottom: '2px solid var(--qp-gold, #d4af37)' }
                        : status === 'wrong'
                          ? { background: 'rgba(239,68,68,0.16)', color: '#ef4444', borderBottom: '2px solid #ef4444' }
                          : { background: 'var(--qp-surface-subtle, rgba(255,255,255,0.08))', color: 'var(--qp-text-secondary, #a1a1aa)', borderBottom: '2px solid var(--qp-border)' }
                  return (
                    <span key={i} className="inline-block text-lg mx-0.5 px-1.5 rounded" style={style}>
                      {word}
                    </span>
                  )
                })}
              </div>
            </motion.div>

            {!aiTajweedFeedback && !isFetchingFeedback && activeVerse && (
              <button
                type="button"
                className="min-h-[44px] w-full py-2.5 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ ...CARD_STYLE, color: 'var(--qp-gold, #d4af37)' }}
                onClick={() => void fetchAiTajweedFeedback(recite.reciteTranscription || '(tiada transkripsi)', activeVerse.arabic)}
              >
                <Brain className="h-4 w-4" /> Minta Panduan Ustaz AI
              </button>
            )}
            {isFetchingFeedback && (
              <div className="rounded-xl p-3 flex items-center justify-center gap-2" style={CARD_STYLE}>
                <Loader2 className="h-4 w-4 animate-spin" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                <span className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                  Menyediakan panduan ringkas...
                </span>
              </div>
            )}
            {aiTajweedFeedback && (
              <div
                className="rounded-xl p-4"
                style={{ background: 'var(--qp-card-bg, #0a0a0a)', border: '1px solid color-mix(in srgb, var(--qp-gold) 35%, transparent)' }}
              >
                <div className="flex items-center gap-1.5 mb-2">
                  <Brain className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                  <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                    Panduan Semakan Bacaan AI
                  </span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text, #f4f4f5)' }}>{aiTajweedFeedback}</p>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-between mt-4 gap-2">
          <button
            type="button"
            className="min-h-[44px] flex items-center gap-1 px-4 rounded-xl text-xs disabled:opacity-30 cursor-pointer"
            style={{ ...CARD_STYLE, color: 'var(--qp-text, #f4f4f5)' }}
            disabled={recite.reciteVerseIdx <= 0}
            onClick={() => { recite.setReciteVerseIdx(Math.max(0, recite.reciteVerseIdx - 1)); recite.resetReciteFeedback() }}
          >
            <ChevronLeft className="h-4 w-4" /> Sebelum
          </button>
          <button
            type="button"
            className="min-h-[44px] flex items-center gap-1 px-4 rounded-xl text-xs disabled:opacity-30 cursor-pointer"
            style={GOLD_CHIP}
            disabled={recite.reciteVerseIdx >= verses.length - 1}
            onClick={() => { recite.setReciteVerseIdx(Math.min(verses.length - 1, recite.reciteVerseIdx + 1)); recite.resetReciteFeedback() }}
          >
            Seterusnya <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-10">
      <div className="flex gap-1.5 p-1 rounded-xl" style={CARD_STYLE}>
        <button
          type="button"
          onClick={() => setReciteSubTab('asr')}
          className="min-h-[44px] flex-1 py-2 rounded-lg text-xs font-medium cursor-pointer"
          style={reciteSubTab === 'asr' ? GOLD_CHIP : { border: '1px solid transparent', color: 'var(--qp-text-secondary, #a1a1aa)' }}
        >
          Semakan Teks (ASR)
        </button>
        <button
          type="button"
          onClick={() => setReciteSubTab('live')}
          className="min-h-[44px] flex-1 py-2 rounded-lg text-xs font-medium cursor-pointer"
          style={reciteSubTab === 'live' ? GOLD_CHIP : { border: '1px solid transparent', color: 'var(--qp-text-secondary, #a1a1aa)' }}
        >
          Semak Langsung
        </button>
      </div>

      {reciteSubTab === 'live' ? (
        <RealTimeMistakeDetector />
      ) : (
        <>
          <div className="rounded-xl p-4 text-center" style={CARD_STYLE}>
            <Mic className="h-9 w-9 mx-auto mb-2" style={{ color: 'var(--qp-gold, #d4af37)' }} />
            <h3 className="text-sm font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              Semakan Padanan Teks Bacaan
            </h3>
            <p className="text-xs mt-1" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              Rakam bacaan untuk semakan padanan teks perkataan (bukan penilaian tajwid akustik).
            </p>
          </div>
          <h3 className="text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
            Pilih Surah untuk Semakan
          </h3>
          <div className="space-y-1.5">
            {SURAH_LIST.filter((s) => s.versesCount <= 30).slice(0, 20).map((surah) => (
              <button
                key={surah.id}
                type="button"
                className="flex min-h-[56px] w-full items-center justify-between rounded-xl p-3 text-left cursor-pointer active:scale-[0.98] transition-transform"
                style={CARD_STYLE}
                onClick={() => {
                  setSelectedSurah(surah.id)
                  setView('reader')
                  recite.setReciteVerseIdx(0)
                  recite.resetReciteFeedback()
                }}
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
                    <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                      {surah.versesCount} ayat
                    </div>
                  </div>
                </div>
                <span className="text-lg font-arabic shrink-0" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                  {surah.name}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

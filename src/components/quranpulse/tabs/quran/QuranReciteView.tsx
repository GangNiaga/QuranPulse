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
      <div>
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            className="flex min-h-[44px] items-center gap-1 text-sm text-[#d4af37] cursor-pointer"
            onClick={goBack}
          >
            <ChevronLeft className="h-5 w-5" /> Mod Baca
          </button>
          <div className="text-sm font-semibold text-white">{surahInfo?.nameMs}</div>
          <div className="w-12" />
        </div>

        <div className="mb-3 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-400">
          Semakan Padanan Teks Bacaan (Bukan Penilaian Tajwid Akustik) — sila bertalaqqi dengan guru bertauliah untuk pengesahan makhraj dan tajwid.
        </div>

        <div className="flex items-center gap-1.5 mb-3 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
          {verses.map((v, i) => (
            <button
              key={v.verseNumber}
              type="button"
              className={`flex-shrink-0 h-11 w-11 rounded-lg flex items-center justify-center text-xs font-bold border transition-all cursor-pointer ${
                i === recite.reciteVerseIdx
                  ? 'bg-[#d4af37]/20 border-[#d4af37]/40 text-[#d4af37]'
                  : 'bg-[#0a0a0a] border-zinc-800 text-zinc-400'
              }`}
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
          <div className="rounded-xl p-5 mb-4 text-center bg-[#0a0a0a] border border-zinc-800">
            <div className="text-xs mb-2 text-zinc-400">Ayat {activeVerse.verseNumber}</div>
            <p className="text-2xl font-arabic leading-[2.5] text-white" dir="rtl">
              {activeVerse.arabic}
            </p>
            {activeVerse.translation && (
              <p className="text-xs mt-3 leading-relaxed text-zinc-400">{activeVerse.translation}</p>
            )}
          </div>
        )}

        <div className="flex flex-col items-center mb-4">
          <motion.button
            type="button"
            className={`relative h-24 w-24 rounded-full flex items-center justify-center border-2 transition-colors cursor-pointer ${
              recite.isRecording
                ? 'bg-red-500/15 border-red-500 text-red-400'
                : 'bg-[#d4af37]/15 border-[#d4af37]/40 text-[#d4af37] hover:bg-[#d4af37]/25'
            } disabled:opacity-50`}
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
          <span className={`text-xs mt-2 ${recite.isRecording ? 'text-red-400' : 'text-zinc-400'}`}>
            {recite.isTranscribing
              ? 'Menyemak padanan teks bacaan...'
              : recite.isRecording
                ? 'Merakam... ketik untuk HENTI & SEMAK'
                : 'Ketik untuk mula baca (maks. 20s)'}
          </span>
        </div>

        {recite.reciteError && (
          <div className="flex items-start gap-2 rounded-xl p-3 mb-3 bg-red-500/10 border border-red-500/30 text-xs text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{recite.reciteError}</span>
          </div>
        )}

        {recite.reciteTranscription && (
          <div className="rounded-xl p-3 mb-3 bg-[#0a0a0a] border border-zinc-800">
            <div className="text-xs mb-1 text-zinc-400">Transkripsi Bacaan (ASR):</div>
            <div className="text-lg font-arabic text-right text-white leading-relaxed" dir="rtl">
              {recite.reciteTranscription}
            </div>
          </div>
        )}

        {recite.reciteResult && (
          <div className="space-y-3">
            <motion.div
              className={`rounded-xl p-4 border ${
                recite.reciteResult.accuracy >= 70
                  ? 'bg-emerald-500/5 border-emerald-500/30'
                  : recite.reciteResult.accuracy >= 40
                    ? 'bg-amber-500/5 border-amber-500/30'
                    : 'bg-red-500/5 border-red-500/30'
              }`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  {recite.reciteResult.accuracy >= 70 ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  ) : (
                    <AlertCircle className={`h-5 w-5 ${recite.reciteResult.accuracy >= 40 ? 'text-[#d4af37]' : 'text-red-400'}`} />
                  )}
                  <span className="text-sm font-semibold text-zinc-100">
                    {recite.reciteResult.accuracy}% Padanan Teks
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Zap className="h-4 w-4 text-[#d4af37]" />
                  <span className="text-xs font-bold text-[#d4af37]">+{recite.reciteResult.xpEarned} XP</span>
                </div>
              </div>

              <div className="text-right font-arabic leading-[2.5]" dir="rtl">
                {recite.reciteResult.expectedWords.map((word, i) => {
                  const status =
                    recite.reciteResult?.wordStatuses?.[i]?.status ??
                    (recite.reciteResult?.matchedWords[i] ? 'correct' : 'wrong')
                  const cls =
                    status === 'correct'
                      ? 'bg-emerald-500/15 text-emerald-300 border-b-2 border-emerald-500'
                      : status === 'partial'
                        ? 'bg-amber-500/15 text-amber-300 border-b-2 border-amber-400'
                        : status === 'wrong'
                          ? 'bg-red-500/15 text-red-300 border-b-2 border-red-500'
                          : 'bg-zinc-800/80 text-zinc-400 border-b-2 border-zinc-600'
                  return (
                    <span key={i} className={`inline-block text-lg mx-0.5 px-1.5 rounded ${cls}`}>
                      {word}
                    </span>
                  )
                })}
              </div>
            </motion.div>

            {!aiTajweedFeedback && !isFetchingFeedback && activeVerse && (
              <button
                type="button"
                className="min-h-[44px] w-full py-2.5 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 bg-zinc-900 border border-zinc-800 text-[#d4af37] hover:border-[#d4af37]/40 cursor-pointer"
                onClick={() => void fetchAiTajweedFeedback(recite.reciteTranscription || '(tiada transkripsi)', activeVerse.arabic)}
              >
                <Brain className="h-4 w-4" /> Minta Panduan Ustaz AI
              </button>
            )}
            {isFetchingFeedback && (
              <div className="rounded-xl p-3 flex items-center justify-center gap-2 bg-[#0a0a0a] border border-zinc-800">
                <Loader2 className="h-4 w-4 animate-spin text-[#d4af37]" />
                <span className="text-xs text-zinc-400">Menyediakan panduan ringkas...</span>
              </div>
            )}
            {aiTajweedFeedback && (
              <div className="rounded-xl p-4 bg-[#0a0a0a] border border-[#d4af37]/25">
                <div className="flex items-center gap-1.5 mb-2">
                  <Brain className="h-4 w-4 text-[#d4af37]" />
                  <span className="text-xs font-semibold text-[#d4af37]">Panduan Semakan Bacaan AI</span>
                </div>
                <p className="text-xs leading-relaxed text-zinc-300">{aiTajweedFeedback}</p>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-between mt-4 gap-2">
          <button
            type="button"
            className="min-h-[44px] flex items-center gap-1 px-4 rounded-xl text-xs bg-[#0a0a0a] border border-zinc-800 text-zinc-300 disabled:opacity-30 cursor-pointer"
            disabled={recite.reciteVerseIdx <= 0}
            onClick={() => { recite.setReciteVerseIdx(Math.max(0, recite.reciteVerseIdx - 1)); recite.resetReciteFeedback() }}
          >
            <ChevronLeft className="h-4 w-4" /> Sebelum
          </button>
          <button
            type="button"
            className="min-h-[44px] flex items-center gap-1 px-4 rounded-xl text-xs bg-[#d4af37]/15 border border-[#d4af37]/30 text-[#d4af37] disabled:opacity-30 cursor-pointer"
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
    <div className="space-y-4">
      <div className="flex gap-1.5 bg-[#0a0a0a] p-1 rounded-xl border border-zinc-800">
        <button
          type="button"
          onClick={() => setReciteSubTab('asr')}
          className={`min-h-[44px] flex-1 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
            reciteSubTab === 'asr' ? 'bg-[#d4af37]/15 text-[#d4af37] border-[#d4af37]/30' : 'text-zinc-400 border-transparent'
          }`}
        >
          Semakan Teks (ASR)
        </button>
        <button
          type="button"
          onClick={() => setReciteSubTab('live')}
          className={`min-h-[44px] flex-1 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
            reciteSubTab === 'live' ? 'bg-[#d4af37]/15 text-[#d4af37] border-[#d4af37]/30' : 'text-zinc-400 border-transparent'
          }`}
        >
          Semak Langsung
        </button>
      </div>

      {reciteSubTab === 'live' ? (
        <RealTimeMistakeDetector />
      ) : (
        <>
          <div className="rounded-xl p-4 text-center bg-[#0a0a0a] border border-zinc-800">
            <Mic className="h-9 w-9 mx-auto mb-2 text-[#d4af37]" />
            <h3 className="text-sm font-semibold text-white">Semakan Padanan Teks Bacaan</h3>
            <p className="text-xs mt-1 text-zinc-400">
              Rakam bacaan untuk semakan padanan teks perkataan (bukan penilaian tajwid akustik).
            </p>
          </div>
          <h3 className="text-xs font-semibold text-[#d4af37]">Pilih Surah untuk Semakan</h3>
          <div className="space-y-1.5">
            {SURAH_LIST.filter((s) => s.versesCount <= 30).slice(0, 20).map((surah) => (
              <button
                key={surah.id}
                type="button"
                className="flex min-h-[56px] w-full items-center justify-between rounded-xl p-3 text-left cursor-pointer active:scale-[0.98] transition-transform bg-[#0a0a0a] border border-zinc-800 hover:border-[#d4af37]/40"
                onClick={() => {
                  setSelectedSurah(surah.id)
                  setView('reader')
                  recite.setReciteVerseIdx(0)
                  recite.resetReciteFeedback()
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 shrink-0 flex items-center justify-center rounded-lg text-xs font-bold bg-[#d4af37]/15 text-[#d4af37]">
                    {surah.id}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-white">{surah.nameMs}</div>
                    <div className="text-xs text-zinc-400">{surah.versesCount} ayat</div>
                  </div>
                </div>
                <span className="text-lg font-arabic text-zinc-300 shrink-0">{surah.name}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

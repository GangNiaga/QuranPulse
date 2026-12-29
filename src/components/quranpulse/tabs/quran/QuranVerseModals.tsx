'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { AlertCircle, Loader2, X } from 'lucide-react'
import type { SurahInfo } from '@/lib/quran-data'
import { lookupMalayWordGloss } from '@/lib/quran/word-by-word'
import { VersePosterModal } from '@/components/quranpulse/VersePosterModal'
import { QuranAudioSettingsModal } from './QuranAudioSettingsModal'
import {
  containsArabic,
  type Reciter,
  type RepeatMode,
  type TafsirResponse,
  type VerseData,
} from './types'

interface QuranVerseModalsProps {
  selectedSurah: number
  surahInfo: SurahInfo | undefined
  verses: VerseData[]
  tafsirTarget: VerseData | null
  setTafsirTarget: (v: VerseData | null) => void
  tafsirData: TafsirResponse | null
  tafsirLoading: boolean
  tafsirError: string | null
  showWordByWord: boolean
  selectedWord: { word: string; verseNum: number; wordIndex: number } | null
  setSelectedWord: (w: { word: string; verseNum: number; wordIndex: number } | null) => void
  showAudioSettings: boolean
  setShowAudioSettings: (v: boolean) => void
  reciter: Reciter
  setReciter: (r: Reciter) => void
  playbackSpeed: number
  setPlaybackSpeed: (s: number) => void
  repeatMode: RepeatMode
  setRepeatMode: (m: RepeatMode) => void
  abRepeatStart: number | null
  abRepeatEnd: number | null
  setAbRepeatRange: (s: number | null, e: number | null) => void
  clearAbRepeat: () => void
  posterVerse: VerseData | null
  setPosterVerse: (v: VerseData | null) => void
  showToast: (msg: string) => void
}

export function QuranVerseModals(props: QuranVerseModalsProps) {
  const {
    selectedSurah, surahInfo, verses, tafsirTarget, setTafsirTarget, tafsirData,
    tafsirLoading, tafsirError, showWordByWord, selectedWord, setSelectedWord,
    showAudioSettings, setShowAudioSettings, reciter, setReciter, playbackSpeed,
    setPlaybackSpeed, repeatMode, setRepeatMode, abRepeatStart, abRepeatEnd,
    setAbRepeatRange, clearAbRepeat, posterVerse, setPosterVerse, showToast,
  } = props

  const resolvedTafsir = (() => {
    if (!tafsirData) return null
    const rawAr = tafsirData.textAr?.trim() || ''
    const rawMs = tafsirData.textMs?.trim() || ''
    const hasExplicitAr = rawAr.length > 0
    const msLooksArabic = rawMs.length > 0 && (tafsirData.language === 'ar' || containsArabic(rawMs))
    if (hasExplicitAr) {
      return {
        arabicText: rawAr,
        malayText: rawMs && !containsArabic(rawMs) ? rawMs : null,
        source: tafsirData.source || 'Tafsir Al-Muyassar (Arab)',
      }
    }
    if (msLooksArabic) {
      return { arabicText: rawMs, malayText: null, source: tafsirData.source || 'Tafsir Al-Muyassar (Arab)' }
    }
    return { arabicText: null, malayText: rawMs || null, source: tafsirData.source || 'Tafsir' }
  })()

  return (
    <>
      <AnimatePresence>
        {tafsirTarget && (
          <motion.div className="fixed inset-0 z-50 flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/75" onClick={() => setTafsirTarget(null)} />
            <motion.div
              className="relative w-full max-w-lg sm:max-w-xl md:max-w-2xl max-h-[82vh] flex flex-col rounded-t-2xl p-5 bg-[#0a0a0a] border-t border-x border-zinc-800"
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-[#d4af37]">
                    Tafsir {surahInfo?.nameMs || `Surah ${selectedSurah}`} : {tafsirTarget.verseNumber}
                  </h4>
                  <p className="text-xs text-zinc-400">{resolvedTafsir?.source || 'Memuatkan sumber tafsir...'}</p>
                </div>
                <button type="button" onClick={() => setTafsirTarget(null)} className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-900 text-zinc-300 cursor-pointer" aria-label="Tutup tafsir">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="overflow-y-auto space-y-4 pr-1">
                <div className="rounded-xl p-3 bg-zinc-950 border border-zinc-800">
                  <p className="font-arabic text-xl text-right leading-[2.2] text-white" dir="rtl">{tafsirTarget.arabic}</p>
                  {tafsirTarget.translation && <p className="text-xs text-zinc-300 mt-2">{tafsirTarget.translation}</p>}
                </div>
                {tafsirLoading && (
                  <div className="flex items-center justify-center py-8 gap-2 text-zinc-400 text-xs">
                    <Loader2 className="h-4 w-4 animate-spin text-[#d4af37]" /> Memuatkan tafsir...
                  </div>
                )}
                {tafsirError && (
                  <div className="flex items-center gap-2 rounded-xl p-3 bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{tafsirError}</span>
                  </div>
                )}
                {!tafsirLoading && !tafsirError && resolvedTafsir && (
                  <div className="space-y-3">
                    {tafsirData?.isFallback && (
                      <div className="flex items-center gap-2 rounded-xl px-3 py-2 bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>Sumber tafsir dalam talian tidak dapat dicapai (mod fallback/offline).</span>
                      </div>
                    )}
                    {resolvedTafsir.malayText && (
                      <div className="rounded-xl p-4 bg-zinc-950 border border-zinc-800">
                        <div className="text-xs uppercase tracking-wider text-[#d4af37] mb-1.5">Tafsir (Bahasa Melayu)</div>
                        <p className="text-sm text-zinc-200 leading-relaxed">{resolvedTafsir.malayText}</p>
                      </div>
                    )}
                    {resolvedTafsir.arabicText && (
                      <div className="rounded-xl p-4 bg-zinc-950 border border-zinc-800">
                        <div className="text-xs uppercase tracking-wider text-[#d4af37] mb-1.5">Teks Tafsir Asal (Bahasa Arab)</div>
                        <p className="font-arabic text-lg text-right leading-[2.2] text-zinc-100" dir="rtl">{resolvedTafsir.arabicText}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Word-by-Word BM Gloss Popup (STRICT KDN Akta 326: ZERO Rumi) */}
      <AnimatePresence>
        {selectedWord && showWordByWord && (
          <motion.div className="fixed inset-0 z-50 flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/70" onClick={() => setSelectedWord(null)} />
            <motion.div
              className="relative w-full max-w-lg sm:max-w-xl md:max-w-2xl rounded-t-2xl p-5 bg-[#0a0a0a] border-t border-x border-zinc-800"
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            >
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-[#d4af37]">Terjemahan Kata Demi Kata (BM)</h4>
                <button type="button" onClick={() => setSelectedWord(null)} className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-900 text-zinc-300 cursor-pointer" aria-label="Tutup analisis perkataan">
                  <X className="h-4 w-4" />
                </button>
              </div>
              {(() => {
                const gloss = lookupMalayWordGloss(selectedWord.word)
                return (
                  <div className="space-y-3">
                    <div className="text-center py-1">
                      <p className="text-3xl font-arabic text-white" dir="rtl">{gloss.word}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="rounded-xl p-3 bg-zinc-950 border border-zinc-800">
                        <div className="text-xs mb-1 text-zinc-400">Bentuk Tanpa Baris</div>
                        <div className="text-lg font-arabic text-white text-right" dir="rtl">{gloss.normalized || gloss.word}</div>
                      </div>
                      <div className="rounded-xl p-3 bg-zinc-950 border border-zinc-800">
                        <div className="text-xs mb-1 text-zinc-400">Glos Bahasa Melayu</div>
                        {gloss.hasGloss && gloss.glossMs ? (
                          <div className="text-sm font-semibold text-[#d4af37]">{gloss.glossMs}</div>
                        ) : (
                          <div className="text-xs font-medium text-zinc-300 leading-relaxed">{gloss.unavailableMessageMs}</div>
                        )}
                      </div>
                    </div>
                    <div className="rounded-xl p-3 bg-zinc-950 border border-zinc-800">
                      <div className="text-xs text-zinc-400">Kategori / Pematuhan</div>
                      <div className="text-xs font-medium text-zinc-200 mt-0.5">{gloss.categoryMs}</div>
                    </div>
                    <p className="text-xs text-zinc-400 text-center">
                      Patuh KDN Akta 326 &amp; Muzakarah MKI: tiada transliterasi Rumi bacaan ayat dipaparkan.
                    </p>
                  </div>
                )
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <QuranAudioSettingsModal
        open={showAudioSettings}
        onClose={() => setShowAudioSettings(false)}
        surahInfo={surahInfo}
        reciter={reciter}
        setReciter={setReciter}
        playbackSpeed={playbackSpeed}
        setPlaybackSpeed={setPlaybackSpeed}
        repeatMode={repeatMode}
        setRepeatMode={setRepeatMode}
        abRepeatStart={abRepeatStart}
        abRepeatEnd={abRepeatEnd}
        setAbRepeatRange={setAbRepeatRange}
        clearAbRepeat={clearAbRepeat}
        showToast={showToast}
      />

      <VersePosterModal
        isOpen={Boolean(posterVerse)}
        onClose={() => setPosterVerse(null)}
        arabic={posterVerse?.arabic || ''}
        translationMs={posterVerse?.translation || ''}
        translationEn={posterVerse?.translationEn || ''}
        reference={`${surahInfo?.nameMs || `Surah ${selectedSurah}`} (${selectedSurah}:${posterVerse?.verseNumber || 1})`}
        eyebrow="AYAT AL-QURAN"
        surahName={surahInfo?.nameMs || `Surah ${selectedSurah}`}
        surahNumber={selectedSurah}
        surahVerses={verses}
        initialVerseNumber={posterVerse?.verseNumber}
      />
    </>
  )
}

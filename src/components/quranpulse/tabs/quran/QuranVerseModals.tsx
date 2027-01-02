'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { AlertCircle, Loader2, X } from 'lucide-react'
import type { SurahInfo } from '@/lib/quran-data'
import { lookupMalayWordGloss } from '@/lib/quran/word-by-word'
import { QF_ATTRIBUTION_TEXT, TAFSIR_CATALOG } from '@/lib/malaysia-compliance'
import { VersePosterModal } from '@/components/quranpulse/VersePosterModal'
import { QuranAudioSettingsModal } from './QuranAudioSettingsModal'
import {
  containsArabic,
  type Reciter,
  type RepeatMode,
  type TafsirResponse,
  type VerseData,
} from './types'

interface ExtendedTafsirResponse extends TafsirResponse {
  text?: string
  resourceName?: string
  tafsirId?: number
  languageNoteMs?: string
  attribution?: string
}

const ALLOWED_TAFSIRS = TAFSIR_CATALOG.filter((entry) => entry.status === 'allow')

function stripHtmlTags(raw: string): string {
  return raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

interface QuranVerseModalsProps {
  selectedSurah: number
  surahInfo: SurahInfo | undefined
  verses: VerseData[]
  tafsirTarget: VerseData | null
  setTafsirTarget: (v: VerseData | null) => void
  tafsirData: ExtendedTafsirResponse | null
  tafsirLoading: boolean
  tafsirError: string | null
  selectedTafsirId: number
  onChangeTafsirId: (id: number) => void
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

const SHEET_STYLE = {
  background: 'var(--qp-card-bg, #0a0a0a)',
  borderTop: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
  borderLeft: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
  borderRight: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
}

const PANEL_STYLE = {
  background: 'var(--qp-bg-medium, #0e0e11)',
  border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
}

const CLOSE_BTN_STYLE = {
  background: 'var(--qp-bg-light, #141417)',
  border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
  color: 'var(--qp-text-secondary, #a1a1aa)',
}

export function QuranVerseModals(props: QuranVerseModalsProps) {
  const {
    selectedSurah, surahInfo, verses, tafsirTarget, setTafsirTarget, tafsirData,
    tafsirLoading, tafsirError, selectedTafsirId, onChangeTafsirId,
    showWordByWord, selectedWord, setSelectedWord,
    showAudioSettings, setShowAudioSettings, reciter, setReciter, playbackSpeed,
    setPlaybackSpeed, repeatMode, setRepeatMode, abRepeatStart, abRepeatEnd,
    setAbRepeatRange, clearAbRepeat, posterVerse, setPosterVerse, showToast,
  } = props

  const resolvedTafsir = (() => {
    if (!tafsirData) return null
    const rawQf = typeof tafsirData.text === 'string' ? stripHtmlTags(tafsirData.text) : ''
    const rawAr = tafsirData.textAr?.trim() || ''
    const rawMs = tafsirData.textMs?.trim() || ''
    const qfLabel = tafsirData.resourceName || tafsirData.source || 'Tafsir ASWJ'

    if (rawQf) {
      const qfIsArabic = tafsirData.language === 'ar' || tafsirData.language === 'arabic' || containsArabic(rawQf)
      return {
        arabicText: qfIsArabic ? rawQf : null,
        malayText: null,
        englishText: !qfIsArabic ? rawQf : null,
        source: qfLabel,
      }
    }

    const hasExplicitAr = rawAr.length > 0
    const msLooksArabic = rawMs.length > 0 && (tafsirData.language === 'ar' || containsArabic(rawMs))
    if (hasExplicitAr) {
      return {
        arabicText: rawAr,
        malayText: rawMs && !containsArabic(rawMs) ? rawMs : null,
        englishText: null,
        source: tafsirData.source || 'Tafsir Al-Muyassar (Arab)',
      }
    }
    if (msLooksArabic) {
      return {
        arabicText: rawMs,
        malayText: null,
        englishText: null,
        source: tafsirData.source || 'Tafsir Al-Muyassar (Arab)',
      }
    }
    return {
      arabicText: null,
      malayText: rawMs || null,
      englishText: null,
      source: tafsirData.source || 'Tafsir',
    }
  })()

  return (
    <>
      <AnimatePresence>
        {tafsirTarget && (
          <motion.div className="fixed inset-0 z-[60] flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/70" onClick={() => setTafsirTarget(null)} />
            <motion.div
              className="relative w-full max-w-lg sm:max-w-xl md:max-w-2xl max-h-[82vh] flex flex-col rounded-t-2xl p-5 pb-8"
              style={SHEET_STYLE}
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                    Tafsir {surahInfo?.nameMs || `Surah ${selectedSurah}`} : {tafsirTarget.verseNumber}
                  </h4>
                  <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                    {resolvedTafsir?.source || 'Memuatkan sumber tafsir...'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTafsirTarget(null)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl cursor-pointer"
                  style={CLOSE_BTN_STYLE}
                  aria-label="Tutup tafsir"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="overflow-y-auto space-y-3 pr-1">
                {/* ASWJ Allowlist Tafsir Selector */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="tafsir-allowlist-select"
                    className="block text-[11px] font-semibold"
                    style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                  >
                    Pilih Sumber Tafsir ASWJ (Allowlist)
                  </label>
                  <select
                    id="tafsir-allowlist-select"
                    value={selectedTafsirId}
                    onChange={(e) => onChangeTafsirId(Number(e.target.value))}
                    className="min-h-[42px] w-full rounded-xl border px-3 text-xs outline-none"
                    style={{
                      background: 'var(--qp-bg-medium, #0e0e11)',
                      borderColor: 'var(--qp-border, rgba(255,255,255,0.12))',
                      color: 'var(--qp-text, #f4f4f5)',
                    }}
                  >
                    {ALLOWED_TAFSIRS.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {entry.name} ({entry.language.toUpperCase()})
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] leading-relaxed" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
                    {tafsirData?.languageNoteMs ||
                      'Nota: API Quran.com / Quran Foundation tidak menyediakan tafsir Bahasa Melayu buat masa ini. Pilihan di atas ialah tafsir muktabar ASWJ (Arab/Inggeris).'}
                  </p>
                </div>

                <div className="rounded-xl p-3" style={PANEL_STYLE}>
                  <p className="font-arabic text-xl text-right leading-[2.2]" style={{ color: 'var(--qp-text, #f4f4f5)' }} dir="rtl">
                    {tafsirTarget.arabic}
                  </p>
                  {tafsirTarget.translation && (
                    <p className="text-xs mt-2" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                      {tafsirTarget.translation}
                    </p>
                  )}
                </div>
                {tafsirLoading && (
                  <div className="flex items-center justify-center py-8 gap-2 text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                    <Loader2 className="h-4 w-4 animate-spin" style={{ color: 'var(--qp-gold, #d4af37)' }} /> Memuatkan tafsir...
                  </div>
                )}
                {tafsirError && (
                  <div className="flex items-center gap-2 rounded-xl p-3 bg-red-500/10 border border-red-500/35 text-xs text-red-500">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{tafsirError}</span>
                  </div>
                )}
                {!tafsirLoading && !tafsirError && resolvedTafsir && (
                  <div className="space-y-3">
                    {tafsirData?.isFallback && (
                      <div
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs"
                        style={{
                          background: 'color-mix(in srgb, var(--qp-gold) 12%, transparent)',
                          border: '1px solid color-mix(in srgb, var(--qp-gold) 35%, transparent)',
                          color: 'var(--qp-gold, #d4af37)',
                        }}
                      >
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>Sumber tafsir dalam talian tidak dapat dicapai (mod fallback/offline).</span>
                      </div>
                    )}
                    {resolvedTafsir.malayText && (
                      <div className="rounded-xl p-4" style={PANEL_STYLE}>
                        <div className="text-xs uppercase tracking-wider mb-1.5" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                          Tafsir (Bahasa Melayu)
                        </div>
                        <p className="text-sm leading-relaxed" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                          {resolvedTafsir.malayText}
                        </p>
                      </div>
                    )}
                    {resolvedTafsir.englishText && (
                      <div className="rounded-xl p-4" style={PANEL_STYLE}>
                        <div className="text-xs uppercase tracking-wider mb-1.5" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                          Tafsir ({resolvedTafsir.source})
                        </div>
                        <p className="text-sm leading-relaxed" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                          {resolvedTafsir.englishText}
                        </p>
                      </div>
                    )}
                    {resolvedTafsir.arabicText && (
                      <div className="rounded-xl p-4" style={PANEL_STYLE}>
                        <div className="text-xs uppercase tracking-wider mb-1.5" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                          Teks Tafsir Asal (Bahasa Arab)
                        </div>
                        <p className="font-arabic text-lg text-right leading-[2.2]" style={{ color: 'var(--qp-text, #f4f4f5)' }} dir="rtl">
                          {resolvedTafsir.arabicText}
                        </p>
                      </div>
                    )}
                    <p className="text-[10px] leading-relaxed pt-1" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
                      {tafsirData?.attribution || QF_ATTRIBUTION_TEXT}
                    </p>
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
          <motion.div className="fixed inset-0 z-[60] flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/70" onClick={() => setSelectedWord(null)} />
            <motion.div
              className="relative w-full max-w-lg sm:max-w-xl md:max-w-2xl rounded-t-2xl p-5 pb-8"
              style={SHEET_STYLE}
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            >
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                  Terjemahan Kata Demi Kata (BM)
                </h4>
                <button
                  type="button"
                  onClick={() => setSelectedWord(null)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl cursor-pointer"
                  style={CLOSE_BTN_STYLE}
                  aria-label="Tutup analisis perkataan"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {(() => {
                const gloss = lookupMalayWordGloss(selectedWord.word)
                return (
                  <div className="space-y-3">
                    <div className="text-center py-1">
                      <p className="text-3xl font-arabic" style={{ color: 'var(--qp-text, #f4f4f5)' }} dir="rtl">{gloss.word}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="rounded-xl p-3" style={PANEL_STYLE}>
                        <div className="text-xs mb-1" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Bentuk Tanpa Baris</div>
                        <div className="text-lg font-arabic text-right" style={{ color: 'var(--qp-text, #f4f4f5)' }} dir="rtl">
                          {gloss.normalized || gloss.word}
                        </div>
                      </div>
                      <div className="rounded-xl p-3" style={PANEL_STYLE}>
                        <div className="text-xs mb-1" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Glos Bahasa Melayu</div>
                        {gloss.hasGloss && gloss.glossMs ? (
                          <div className="text-sm font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>{gloss.glossMs}</div>
                        ) : (
                          <div className="text-xs font-medium leading-relaxed" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                            {gloss.unavailableMessageMs}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="rounded-xl p-3" style={PANEL_STYLE}>
                      <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Kategori / Pematuhan</div>
                      <div className="text-xs font-medium mt-0.5" style={{ color: 'var(--qp-text, #f4f4f5)' }}>{gloss.categoryMs}</div>
                    </div>
                    <p className="text-xs text-center" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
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

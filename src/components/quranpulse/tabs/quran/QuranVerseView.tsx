'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BookOpen, Bookmark, ChevronLeft, ChevronRight, Share2,
  Eye, EyeOff, Loader2, AlertCircle, CheckCircle2,
  MessageCircle, Sparkles, Shield, Calendar, Target, Star,
  Play, Pause, SkipForward, Volume2, Repeat, FileText, X,
  Radio, Headphones,
} from 'lucide-react'
import { SURAH_LIST, type SurahInfo } from '@/lib/quran-data'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useWakeLock } from '@/hooks/useWakeLock'
import {
  SAJDA_AYAHS, TRANSLIT_MAP, RECITERS, containsArabic,
  type VerseData, type WordAnalysis, type Reciter, type RepeatMode, type TafsirResponse,
} from './types'
import { segmentTajweedText, TAJWID_COLOR_MAP, TAJWID_RULE_LIST } from './tajweed-utils'

interface QuranVerseViewProps {
  selectedSurah: number
  surahInfo: SurahInfo | undefined
  verses: VerseData[]
  isLoadingVerses: boolean
  verseError: boolean
  fetchSurahFromApi: (surahId: number) => void
  showTranslation: boolean
  setShowTranslation: (v: boolean) => void
  showEnTranslation: boolean
  setShowEnTranslation?: (v: boolean) => void
  showTajwid: boolean
  setShowTajwid: (v: boolean) => void
  showWordByWord: boolean
  setShowWordByWord: (v: boolean) => void
  selectedWord: { word: string; verseNum: number; wordIndex: number } | null
  setSelectedWord: (w: { word: string; verseNum: number; wordIndex: number } | null) => void
  // Audio
  isPlaying: boolean
  currentPlayingAyah: number | null
  isAudioLoading: boolean
  audioError: string | null
  togglePlay: (ayah?: number) => void
  prevAyah: () => void
  nextAyah: () => void
  reciter: Reciter
  setReciter: (r: Reciter) => void
  playbackSpeed: number
  setPlaybackSpeed: (s: number) => void
  repeatMode: RepeatMode
  setRepeatMode: (m: RepeatMode) => void
  abRepeatStart: number | null
  abRepeatEnd: number | null
  setAbRepeatRange: (start: number | null, end: number | null) => void
  clearAbRepeat: () => void
  showAudioSettings: boolean
  setShowAudioSettings: (v: boolean) => void
  // Voice follow
  isVoiceFollowing: boolean
  voiceFollowAyah: number | null
  voiceFollowError?: string | null
  startVoiceFollowing: () => void
  stopVoiceFollowing: () => void
  currentWordIndex: number | null
  // Navigation
  goBack: () => void
  navigateSurah: (direction: -1 | 1) => void
  onSwitchToMushaf?: () => void
  // Read progress
  isVerseRead?: (surahId: number, verseNumber: number) => boolean
  toggleVerseRead?: (surahId: number, verseNumber: number) => void
  markCurrentViewAsRead?: () => void
  // Ref callbacks (avoid passing mutable RefObjects directly into child render/mutations)
  registerAyahRef: (verseNumber: number, el: HTMLDivElement | null) => void
  onScrollToTop: () => void
  // Other
  hijriDate: string
  readingHistory: number[]
  openSurah: (id: number) => void
  getJuzProgress: (juz: number) => number
}

export function QuranVerseView({
  selectedSurah,
  surahInfo,
  verses,
  isLoadingVerses,
  verseError,
  fetchSurahFromApi,
  showTranslation,
  setShowTranslation,
  showEnTranslation,
  showTajwid,
  setShowTajwid,
  showWordByWord,
  setShowWordByWord,
  selectedWord,
  setSelectedWord,
  isPlaying,
  currentPlayingAyah,
  isAudioLoading,
  audioError,
  togglePlay,
  prevAyah,
  nextAyah,
  reciter,
  setReciter,
  playbackSpeed,
  setPlaybackSpeed,
  repeatMode,
  setRepeatMode,
  abRepeatStart,
  abRepeatEnd,
  setAbRepeatRange,
  clearAbRepeat,
  showAudioSettings,
  setShowAudioSettings,
  isVoiceFollowing,
  voiceFollowAyah,
  voiceFollowError,
  startVoiceFollowing,
  stopVoiceFollowing,
  currentWordIndex,
  goBack,
  navigateSurah,
  onSwitchToMushaf,
  isVerseRead,
  toggleVerseRead,
  markCurrentViewAsRead,
  registerAyahRef,
  onScrollToTop,
  hijriDate,
  readingHistory,
  openSurah,
  getJuzProgress,
}: QuranVerseViewProps) {
  const store = useQuranPulseStore()
  useWakeLock(true)
  const sajdaData = SAJDA_AYAHS[selectedSurah]

  // Tafsir sheet state
  const [tafsirTarget, setTafsirTarget] = useState<VerseData | null>(null)
  const [tafsirData, setTafsirData] = useState<TafsirResponse | null>(null)
  const [tafsirLoading, setTafsirLoading] = useState(false)
  const [tafsirError, setTafsirError] = useState<string | null>(null)

  // Local toast state
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  // Draft A-B repeat inputs
  const [abStartDraft, setAbStartDraft] = useState(abRepeatStart ?? 1)
  const [abEndDraft, setAbEndDraft] = useState(abRepeatEnd ?? Math.min(3, surahInfo?.versesCount || 1))

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg)
  }, [])

  useEffect(() => {
    if (!toastMsg) return
    const t = setTimeout(() => setToastMsg(null), 2600)
    return () => clearTimeout(t)
  }, [toastMsg])

  // Register ayah DOM node via parent callback (no prop ref mutation)
  const setAyahRef = useCallback((verseNumber: number, el: HTMLDivElement | null) => {
    registerAyahRef(verseNumber, el)
  }, [registerAyahRef])

  // Honest word analysis — never fabricate kalimah_N / Perkataan N
  const getWordAnalysis = (word: string): WordAnalysis => {
    const transliteration = TRANSLIT_MAP[word]
    const cleanRoot = word.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    if (transliteration) {
      return {
        word,
        transliteration,
        translation: 'Lihat terjemahan ayat penuh di bawah',
        root: cleanRoot,
        grammar: 'Glos terhad (kamus ringkas terbina)',
        hasLexiconData: true,
      }
    }
    return {
      word,
      transliteration: 'Tiada dalam kamus ringkas',
      translation: 'Glos perkataan belum tersedia — rujuk terjemahan ayat penuh.',
      root: cleanRoot,
      grammar: 'Tidak dinyatakan',
      hasLexiconData: false,
    }
  }

  // Real Tafsir fetch from /api/quran/tafsir (handles textAr vs textMs honestly)
  const openTafsir = useCallback(async (verse: VerseData) => {
    setTafsirTarget(verse)
    setTafsirData(null)
    setTafsirError(null)
    setTafsirLoading(true)
    try {
      const res = await fetch(`/api/quran/tafsir?surah=${selectedSurah}&ayah=${verse.verseNumber}`)
      const json = await res.json()
      if (!res.ok || !json.success || !json.data) {
        setTafsirError(json.error || 'Tafsir tidak dapat dimuatkan buat masa ini.')
        return
      }
      setTafsirData(json.data as TafsirResponse)
    } catch {
      setTafsirError('Gagal menyambung ke perkhidmatan tafsir.')
    } finally {
      setTafsirLoading(false)
    }
  }, [selectedSurah])

  // Real Share via Web Share API / Clipboard fallback
  const handleShareVerse = useCallback(async (verse: VerseData) => {
    const refLabel = `${surahInfo?.nameMs || `Surah ${selectedSurah}`} (${selectedSurah}:${verse.verseNumber})`
    const text = `${verse.arabic}\n\n"${verse.translation}"\n— ${refLabel} (QuranPulse)`
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title: refLabel, text })
        showToast('Ayat dikongsi.')
        return
      }
    } catch (err) {
      // User canceled share dialog
      if ((err as { name?: string })?.name === 'AbortError') return
    }
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        showToast(`Disalin ke papan keratan (${refLabel})`)
        return
      }
    } catch {
      // clipboard denied
    }
    showToast('Tidak dapat berkongsi atau menyalin pada pelayar ini.')
  }, [selectedSurah, surahInfo?.nameMs, showToast])

  // Render inline Arabic text with optional Tajweed color-coding & audio word highlight
  const renderArabicText = (verse: VerseData, isPlayingAyah: boolean) => {
    if (showWordByWord) {
      return (
        <p className="text-right text-xl leading-[2.5] font-arabic text-zinc-100" dir="rtl">
          {verse.arabic.split(/\s+/).filter(Boolean).map((word, wi) => {
            const isSelected = selectedWord?.verseNum === verse.verseNumber && selectedWord?.wordIndex === wi
            const isCurrentAudioWord = isPlayingAyah && currentWordIndex === wi
            return (
              <button
                key={wi}
                type="button"
                className={`inline-block rounded px-1 transition-colors border-b-2 ${
                  isSelected
                    ? 'bg-amber-500/20 border-amber-400'
                    : isCurrentAudioWord
                      ? 'bg-amber-500/15 border-amber-400/70'
                      : 'border-transparent hover:bg-zinc-800/70'
                }`}
                onClick={() => setSelectedWord({ word, verseNum: verse.verseNumber, wordIndex: wi })}
              >
                {showTajwid
                  ? segmentTajweedText(word).map((tok, ti) => (
                    <span key={ti} style={tok.rule ? { color: TAJWID_COLOR_MAP[tok.rule] } : undefined}>
                      {tok.text}
                    </span>
                  ))
                  : word}
              </button>
            )
          })}
        </p>
      )
    }

    if (isPlayingAyah && currentWordIndex !== null) {
      return (
        <p className="text-right text-xl leading-[2.35] font-arabic text-zinc-100" dir="rtl">
          {verse.arabic.split(/\s+/).filter(Boolean).map((word, wi) => (
            <span
              key={wi}
              className={`inline-block transition-colors ${wi === currentWordIndex ? 'text-amber-300 font-bold' : ''}`}
            >
              {showTajwid && wi !== currentWordIndex
                ? segmentTajweedText(word).map((tok, ti) => (
                  <span key={ti} style={tok.rule ? { color: TAJWID_COLOR_MAP[tok.rule] } : undefined}>
                    {tok.text}
                  </span>
                ))
                : word}{' '}
            </span>
          ))}
        </p>
      )
    }

    if (showTajwid) {
      return (
        <p className="text-right text-xl leading-[2.35] font-arabic text-zinc-100" dir="rtl">
          {segmentTajweedText(verse.arabic).map((tok, ti) => (
            <span key={ti} style={tok.rule ? { color: TAJWID_COLOR_MAP[tok.rule] } : undefined}>
              {tok.text}
            </span>
          ))}
        </p>
      )
    }

    return (
      <p className="text-right text-xl leading-[2.35] font-arabic text-zinc-100" dir="rtl">
        {verse.arabic}
      </p>
    )
  }

  // Decide honestly whether tafsir text is Arabic or Malay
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
      return {
        arabicText: rawMs,
        malayText: null,
        source: tafsirData.source || 'Tafsir Al-Muyassar (Bahasa Arab)',
      }
    }
    return {
      arabicText: null,
      malayText: rawMs || null,
      source: tafsirData.source || 'Tafsir',
    }
  })()

  return (
    <>
      {/* Inline Toast */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-xl bg-zinc-900 border border-amber-500/40 text-xs text-amber-200 shadow-xl"
          >
            {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reader Header */}
      <div className="flex items-center justify-between mb-2">
        <button type="button" className="flex items-center gap-1 text-sm text-amber-400" onClick={goBack}>
          <ChevronLeft className="h-5 w-5" /> Kembali
        </button>
        <div className="text-center">
          <div className="text-[10px] text-zinc-500">Surah {selectedSurah}</div>
          <div className="text-sm font-semibold text-white">{surahInfo?.nameMs}</div>
        </div>
        <div className="flex gap-1">
          {onSwitchToMushaf && (
            <button
              type="button"
              className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-amber-500/40"
              onClick={onSwitchToMushaf}
              title="Tukar ke Mod Mushaf"
              aria-label="Tukar ke Mod Mushaf"
            >
              <FileText className="h-4 w-4 text-amber-400" />
            </button>
          )}
          <button
            type="button"
            className={`p-2 rounded-lg border ${showWordByWord ? 'bg-amber-500/15 border-amber-500/40 text-amber-300' : 'bg-zinc-900 border-zinc-800 text-zinc-400'}`}
            onClick={() => setShowWordByWord(!showWordByWord)}
            title="Mod Perkataan demi Perkataan"
          >
            <Sparkles className="h-4 w-4" />
          </button>
          <button
            type="button"
            className={`p-2 rounded-lg border ${showTajwid ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-zinc-900 border-zinc-800 text-zinc-400'}`}
            onClick={() => setShowTajwid(!showTajwid)}
            title="Pewarnaan Tajwid"
          >
            <BookOpen className="h-4 w-4" />
          </button>
          <button
            type="button"
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400"
            onClick={() => setShowTranslation(!showTranslation)}
            title="Tunjuk/Sembunyi Terjemahan"
          >
            {showTranslation ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
          <button
            type="button"
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800"
            onClick={() => store.toggleSurahBookmark(selectedSurah)}
            title="Tanda Surah"
          >
            <Bookmark
              className="h-4 w-4"
              style={{ color: store.isSurahBookmarked(selectedSurah) ? '#d4af37' : '#71717a' }}
              fill={store.isSurahBookmarked(selectedSurah) ? '#d4af37' : 'none'}
            />
          </button>
        </div>
      </div>

      {/* Voice Follow + Read Complete + Hijri Badge Row */}
      <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
        <div className="flex items-center gap-1.5">
          <motion.button
            type="button"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${
              isVoiceFollowing
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                : 'bg-zinc-900 border-zinc-800 text-zinc-300'
            }`}
            onClick={isVoiceFollowing ? stopVoiceFollowing : startVoiceFollowing}
            whileTap={{ scale: 0.96 }}
          >
            {isVoiceFollowing ? <Radio className="h-3.5 w-3.5 animate-pulse" /> : <Headphones className="h-3.5 w-3.5" />}
            {isVoiceFollowing ? 'Mendengar...' : 'Ikut Suara'}
          </motion.button>
          {markCurrentViewAsRead && verses.length > 0 && (
            <button
              type="button"
              onClick={() => {
                markCurrentViewAsRead()
                showToast(`Surah ${surahInfo?.nameMs || selectedSurah} ditanda dibaca.`)
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-300"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Tanda Dibaca
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          {hijriDate && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500/10 border border-amber-500/20">
              <Calendar className="h-3 w-3 text-amber-400" />
              <span className="text-[9px] text-amber-300">{hijriDate}</span>
            </div>
          )}
        </div>
      </div>

      {/* Voice Follow Error */}
      {voiceFollowError && (
        <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{voiceFollowError}</span>
        </div>
      )}

      {/* Word-by-word indicator */}
      {showWordByWord && (
        <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25">
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          <span className="text-[11px] text-amber-300">Mod Perkataan — Ketik mana-mana perkataan untuk maklumat yang tersedia</span>
        </div>
      )}

      {/* Surah Info Banner */}
      <div className="rounded-xl p-4 mb-3 text-center bg-[#0a0a0a] border border-amber-500/20">
        <div className="text-3xl font-arabic mb-1 text-white">{surahInfo?.name}</div>
        <div className="text-xs text-zinc-400">
          {surahInfo?.nameEn} · {surahInfo?.versesCount} Ayat · {surahInfo?.revelationType === 'Meccan' ? 'Makkiyah' : 'Madaniyyah'} · Juz {surahInfo?.juz.join(', ')}
        </div>
      </div>

      {/* Bismillah */}
      {selectedSurah !== 9 && selectedSurah !== 1 && (
        <div className="text-center mb-3 py-2">
          <p className="text-2xl font-arabic text-amber-400" dir="rtl">
            بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
          </p>
        </div>
      )}

      {/* Tajwid Legend */}
      {showTajwid && (
        <div className="flex flex-wrap gap-x-3 gap-y-1.5 mb-3 p-3 rounded-xl bg-zinc-950 border border-zinc-800">
          {TAJWID_RULE_LIST.map(rule => (
            <div key={rule.key} className="flex items-center gap-1.5" title={rule.description}>
              <div className="h-2.5 w-2.5 rounded-full" style={{ background: rule.color }} />
              <span className="text-[10px] text-zinc-300">{rule.label}</span>
            </div>
          ))}
          <span className="w-full text-[9px] text-zinc-500 mt-1">
            Pewarnaan heuristik corak teks Uthmani (bukan pengganti semakan mushaf bertajwid atau guru bertauliah).
          </span>
        </div>
      )}

      {/* Loading skeleton */}
      {isLoadingVerses && (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-xl p-4 bg-[#0a0a0a] border border-zinc-800">
              <div className="flex items-start gap-3">
                <div className="h-7 w-7 rounded-full animate-pulse bg-zinc-800" />
                <div className="flex-1 space-y-2">
                  <div className="h-6 w-3/4 animate-pulse rounded bg-zinc-800 ml-auto" />
                  <div className="h-4 w-full animate-pulse rounded bg-zinc-900" />
                </div>
              </div>
            </div>
          ))}
          <div className="text-center py-2">
            <Loader2 className="h-5 w-5 animate-spin mx-auto text-amber-400" />
            <p className="text-xs mt-2 text-zinc-500">Memuatkan ayat...</p>
          </div>
        </div>
      )}

      {/* Error state */}
      {verseError && !isLoadingVerses && verses.length === 0 && (
        <div className="text-center py-8">
          <AlertCircle className="h-10 w-10 mx-auto mb-3 text-zinc-600" />
          <p className="text-sm text-zinc-400">Gagal memuatkan ayat</p>
          <button
            type="button"
            className="mt-3 px-4 py-2 rounded-xl text-xs bg-amber-500/15 text-amber-300 border border-amber-500/30"
            onClick={() => fetchSurahFromApi(selectedSurah)}
          >
            Cuba Lagi
          </button>
        </div>
      )}

      {/* Verses */}
      {!isLoadingVerses && verses.length > 0 && (
        <div className="space-y-3">
          {verses.map((verse) => {
            const isPlayingAyah = currentPlayingAyah === verse.verseNumber || voiceFollowAyah === verse.verseNumber
            const isSajda = sajdaData?.ayahs.includes(verse.verseNumber)
            const sajdaType = sajdaData?.types[verse.verseNumber]
            const isBookmarked = store.isVerseBookmarked(selectedSurah, verse.verseNumber)
            const readDone = isVerseRead?.(selectedSurah, verse.verseNumber) ?? false

            return (
              <motion.div
                key={verse.verseNumber}
                ref={el => setAyahRef(verse.verseNumber, el)}
                className={`rounded-xl p-4 transition-all border ${
                  isPlayingAyah
                    ? 'bg-amber-500/10 border-amber-500/40'
                    : 'bg-[#0a0a0a] border-zinc-800'
                }`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(verse.verseNumber * 0.015, 0.35) }}
              >
                <div className="flex items-start gap-3">
                  {/* Verse number badge */}
                  <div className="flex flex-col items-center gap-1">
                    <div className="flex-shrink-0 h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold bg-amber-500/15 text-amber-400">
                      {verse.verseNumber}
                    </div>
                    {isSajda && (
                      <span
                        className={`text-[9px] px-1 rounded ${sajdaType === 'wajib' ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'}`}
                        title={`Sajda ${sajdaType}`}
                      >
                        Sajda
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    {renderArabicText(verse, isPlayingAyah)}

                    {showTranslation && verse.translation && (
                      <p className="mt-2.5 text-sm leading-relaxed text-zinc-300">
                        {verse.translation}
                      </p>
                    )}

                    {showEnTranslation && verse.translationEn && (
                      <p className="mt-1 text-xs leading-relaxed italic text-zinc-500">
                        {verse.translationEn}
                      </p>
                    )}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex justify-between items-center mt-3 pt-2 border-t border-zinc-900">
                  <div className="flex gap-1.5 flex-wrap">
                    <button
                      type="button"
                      className="px-2 py-1.5 rounded-lg text-xs flex items-center gap-1 bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-amber-500/40"
                      onClick={() => togglePlay(verse.verseNumber)}
                    >
                      {isPlayingAyah && isAudioLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
                      ) : isPlayingAyah ? (
                        <Pause className="h-3.5 w-3.5 text-amber-400" />
                      ) : (
                        <Play className="h-3.5 w-3.5 text-amber-400" />
                      )}
                      <span className="text-[10px]">{isPlayingAyah && isAudioLoading ? 'Memuat...' : 'Dengar'}</span>
                    </button>
                    <button
                      type="button"
                      className="px-2 py-1.5 rounded-lg text-xs flex items-center gap-1 bg-zinc-900 border border-zinc-800 text-amber-300 hover:border-amber-500/40"
                      onClick={() => void openTafsir(verse)}
                      title="Baca Tafsir"
                      aria-label={`Baca tafsir ayat ${verse.verseNumber}`}
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span className="text-[10px]">Tafsir</span>
                    </button>
                    <button
                      type="button"
                      className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-amber-500/40"
                      onClick={() => store.toggleVerseBookmark(selectedSurah, verse.verseNumber)}
                      title="Tanda Ayat"
                    >
                      <Bookmark
                        className="h-3.5 w-3.5"
                        style={{ color: isBookmarked ? '#d4af37' : '#a1a1aa' }}
                        fill={isBookmarked ? '#d4af37' : 'none'}
                      />
                    </button>
                    {toggleVerseRead && (
                      <button
                        type="button"
                        className={`p-1.5 rounded-lg border ${readDone ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400' : 'bg-zinc-900 border-zinc-800 text-zinc-400'}`}
                        onClick={() => toggleVerseRead(selectedSurah, verse.verseNumber)}
                        title={readDone ? 'Telah dibaca' : 'Tanda telah dibaca'}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-amber-300 hover:border-amber-500/40"
                      onClick={() => void handleShareVerse(verse)}
                      title="Kongsi Ayat"
                      aria-label={`Kongsi ayat ${verse.verseNumber}`}
                    >
                      <Share2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    Juz {surahInfo?.juz[0] || '?'}
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Empty state */}
      {!isLoadingVerses && verses.length === 0 && !verseError && (
        <div className="text-center py-12">
          <BookOpen className="h-12 w-12 mx-auto mb-3 text-zinc-700" />
          <p className="text-sm text-zinc-400">
            Tiada ayat tempatan untuk {surahInfo?.nameMs}. Cuba muat semula.
          </p>
        </div>
      )}

      {/* Tafsir Bottom Sheet Modal */}
      <AnimatePresence>
        {tafsirTarget && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-black/70" onClick={() => setTafsirTarget(null)} />
            <motion.div
              className="relative w-full max-w-lg sm:max-w-xl md:max-w-2xl max-h-[80vh] flex flex-col rounded-t-2xl p-5 bg-[#0a0a0a] border-t border-x border-zinc-800"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h4 className="text-sm font-semibold text-amber-400">
                    Tafsir {surahInfo?.nameMs || `Surah ${selectedSurah}`} : {tafsirTarget.verseNumber}
                  </h4>
                  <p className="text-[10px] text-zinc-500">
                    {resolvedTafsir?.source || 'Memuatkan sumber tafsir...'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTafsirTarget(null)}
                  className="p-1.5 rounded-lg bg-zinc-900 text-zinc-400 hover:text-white"
                  aria-label="Tutup tafsir"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="overflow-y-auto space-y-4 pr-1">
                <div className="rounded-xl p-3 bg-zinc-950 border border-zinc-800">
                  <p className="font-arabic text-xl text-right leading-[2.2] text-white" dir="rtl">
                    {tafsirTarget.arabic}
                  </p>
                  {tafsirTarget.translation && (
                    <p className="text-xs text-zinc-400 mt-2">{tafsirTarget.translation}</p>
                  )}
                </div>

                {tafsirLoading && (
                  <div className="flex items-center justify-center py-8 gap-2 text-zinc-400 text-xs">
                    <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                    Memuatkan tafsir...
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
                      <div className="flex items-center gap-2 rounded-xl px-3 py-2 bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>Sumber tafsir dalam talian tidak dapat dicapai (mod fallback/offline).</span>
                      </div>
                    )}
                    {resolvedTafsir.malayText && (
                      <div className="rounded-xl p-4 bg-zinc-950 border border-zinc-800">
                        <div className="text-[10px] uppercase tracking-wider text-amber-400 mb-1.5">
                          Tafsir (Bahasa Melayu)
                        </div>
                        <p className="text-sm text-zinc-200 leading-relaxed">{resolvedTafsir.malayText}</p>
                      </div>
                    )}
                    {resolvedTafsir.arabicText && (
                      <div className="rounded-xl p-4 bg-zinc-950 border border-zinc-800">
                        <div className="text-[10px] uppercase tracking-wider text-amber-400 mb-1.5">
                          Teks Tafsir Asal (Bahasa Arab)
                        </div>
                        <p className="font-arabic text-lg text-right leading-[2.2] text-zinc-100" dir="rtl">
                          {resolvedTafsir.arabicText}
                        </p>
                        {!resolvedTafsir.malayText && (
                          <p className="text-[10px] text-zinc-500 mt-2">
                            Nota: Sumber API hanya membekalkan tafsir dalam Bahasa Arab (Al-Muyassar). Terjemahan Bahasa Melayu ayat penuh dipaparkan di atas.
                          </p>
                        )}
                      </div>
                    )}
                    {!resolvedTafsir.malayText && !resolvedTafsir.arabicText && (
                      <p className="text-xs text-zinc-400 text-center py-4">
                        Tiada kandungan tafsir ditemui untuk ayat ini.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Word Analysis Popup */}
      <AnimatePresence>
        {selectedWord && showWordByWord && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-black/60" onClick={() => setSelectedWord(null)} />
            <motion.div
              className="relative w-full max-w-lg sm:max-w-xl md:max-w-2xl rounded-t-2xl p-4 bg-[#0a0a0a] border-t border-x border-zinc-800"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
            >
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-amber-400">Analisis Perkataan</h4>
                <button type="button" onClick={() => setSelectedWord(null)} aria-label="Tutup analisis perkataan">
                  <X className="h-4 w-4 text-zinc-400" />
                </button>
              </div>
              {(() => {
                const analysis = getWordAnalysis(selectedWord.word)
                return (
                  <div className="space-y-3">
                    <div className="text-center">
                      <p className="text-3xl font-arabic text-white" dir="rtl">{analysis.word}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-lg p-2.5 bg-zinc-950 border border-zinc-800">
                        <div className="text-[10px] mb-0.5 text-zinc-500">Transliterasi</div>
                        <div className="text-xs font-medium text-zinc-200">{analysis.transliteration}</div>
                      </div>
                      <div className="rounded-lg p-2.5 bg-zinc-950 border border-zinc-800">
                        <div className="text-[10px] mb-0.5 text-zinc-500">Glos / Terjemahan</div>
                        <div className="text-xs font-medium text-amber-300">{analysis.translation}</div>
                      </div>
                      <div className="rounded-lg p-2.5 bg-zinc-950 border border-zinc-800">
                        <div className="text-[10px] mb-0.5 text-zinc-500">Bentuk Tanpa Baris</div>
                        <div className="text-sm font-arabic text-white" dir="rtl">{analysis.root}</div>
                      </div>
                      <div className="rounded-lg p-2.5 bg-zinc-950 border border-zinc-800">
                        <div className="text-[10px] mb-0.5 text-zinc-500">Sumber Data</div>
                        <div className="text-xs font-medium text-zinc-300">{analysis.grammar}</div>
                      </div>
                    </div>
                    {!analysis.hasLexiconData && (
                      <p className="text-[10px] text-zinc-500 text-center">
                        Kamus perkataan-demi-perkataan penuh belum disertakan untuk ayat ini. Tiada transliterasi rekaan dipaparkan.
                      </p>
                    )}
                  </div>
                )
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Surah Navigation */}
      <div className="flex justify-between mt-4">
        <button
          type="button"
          className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs bg-[#0a0a0a] border border-zinc-800 text-zinc-300 disabled:opacity-30"
          disabled={selectedSurah <= 1}
          onClick={() => navigateSurah(-1)}
        >
          <ChevronLeft className="h-4 w-4" /> Sebelum
        </button>
        <button
          type="button"
          className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs bg-amber-500/15 border border-amber-500/30 text-amber-300 disabled:opacity-30"
          disabled={selectedSurah >= 114}
          onClick={() => navigateSurah(1)}
        >
          Seterusnya <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Smart Reading Suggestions */}
      <div className="mt-4 space-y-3">
        {selectedSurah < 114 && (() => {
          const nextSurah = SURAH_LIST.find(s => s.id === selectedSurah + 1)
          if (!nextSurah) return null
          return (
            <motion.div
              className="rounded-xl p-3 cursor-pointer active:scale-[0.98] transition-transform bg-[#0a0a0a] border border-zinc-800 hover:border-amber-500/40"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => { navigateSurah(1); onScrollToTop() }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ChevronRight className="h-4 w-4 text-amber-400" />
                  <div>
                    <div className="text-xs font-semibold text-amber-400">Surah Seterusnya</div>
                    <div className="text-sm font-medium text-white">{nextSurah.nameMs} · {nextSurah.versesCount} Ayat</div>
                  </div>
                </div>
                <span className="text-lg font-arabic text-zinc-400">{nextSurah.name}</span>
              </div>
            </motion.div>
          )
        })()}

        {surahInfo && (
          <div className="rounded-xl p-3 bg-[#0a0a0a] border border-zinc-800">
            <div className="flex items-center gap-2 mb-1.5">
              <Target className="h-3.5 w-3.5 text-amber-400" />
              <span className="text-xs font-semibold text-amber-400">Kemajuan Juz {surahInfo.juz[0]}</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden bg-zinc-900">
              <div className="h-full rounded-full bg-gradient-to-r from-amber-600 to-amber-400" style={{ width: `${getJuzProgress(surahInfo.juz[0])}%` }} />
            </div>
            <div className="text-[10px] mt-1 text-zinc-500">{getJuzProgress(surahInfo.juz[0])}% ayat ditanda dibaca</div>
          </div>
        )}

        {readingHistory.length > 1 && (
          <div>
            <div className="text-xs font-semibold mb-2 flex items-center gap-1.5 text-amber-400">
              <Star className="h-3.5 w-3.5" /> Disyorkan Untuk Anda
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
              {SURAH_LIST.filter(s => !readingHistory.includes(s.id) && s.versesCount <= 50).slice(0, 5).map(surah => (
                <button
                  key={surah.id}
                  type="button"
                  className="flex-shrink-0 rounded-xl p-2.5 text-center bg-[#0a0a0a] border border-zinc-800 min-w-[90px] hover:border-amber-500/40"
                  onClick={() => { openSurah(surah.id); onScrollToTop() }}
                >
                  <div className="text-lg font-arabic text-white">{surah.name}</div>
                  <div className="text-[10px] font-medium mt-1 text-zinc-300">{surah.nameMs}</div>
                  <div className="text-[9px] text-zinc-500">{surah.versesCount} ayat</div>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-xl p-3 text-center bg-zinc-950 border border-zinc-800">
          <div className="flex items-center justify-center gap-1.5 mb-1">
            <Shield className="h-3.5 w-3.5 text-emerald-400" />
            <span className="text-[10px] font-semibold text-emerald-400">Rujukan Teks: alquran.cloud (quran-uthmani &amp; ms.basmeih)</span>
          </div>
          <div className="text-[9px] text-zinc-500">Terjemahan: Abdullah Muhammad Basmeih</div>
        </div>
      </div>

      {/* Audio controls bar */}
      {isPlaying && (
        <div className="flex items-center justify-between px-3 py-2.5 rounded-xl mt-3 bg-zinc-950/95 backdrop-blur border border-amber-500/30">
          <button
            type="button"
            className="p-1.5 text-amber-400 hover:bg-zinc-900 rounded-lg"
            onClick={prevAyah}
            aria-label="Ayat sebelumnya"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            className="p-2 rounded-full bg-amber-500/20 text-amber-400"
            onClick={() => togglePlay()}
            aria-label="Jeda/Main audio"
          >
            {isAudioLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-5 w-5" />
            ) : (
              <Play className="h-5 w-5" />
            )}
          </button>
          <button
            type="button"
            className="p-1.5 text-amber-400 hover:bg-zinc-900 rounded-lg"
            onClick={nextAyah}
            aria-label="Ayat seterusnya"
          >
            <SkipForward className="h-4 w-4" />
          </button>
          <div className="flex flex-col items-center gap-0.5">
            <div className="flex items-center gap-1.5">
              <Volume2 className={`h-3 w-3 ${audioError ? 'text-red-400' : isAudioLoading ? 'text-amber-400' : 'text-zinc-400'}`} />
              <span className="text-[11px] font-mono text-zinc-200">{currentPlayingAyah}/{surahInfo?.versesCount || '?'}</span>
              {repeatMode !== 'none' && (
                <span className="flex items-center gap-0.5 text-[9px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">
                  <Repeat className="h-2.5 w-2.5" />
                  {repeatMode === 'ab-repeat' && abRepeatStart && abRepeatEnd ? `${abRepeatStart}-${abRepeatEnd}` : repeatMode}
                </span>
              )}
            </div>
            {isAudioLoading && <span className="text-[9px] text-amber-400">Memuatkan...</span>}
            {audioError && <span className="text-[9px] text-red-400">{audioError}</span>}
          </div>
          <button
            type="button"
            className="p-1.5 rounded-lg bg-zinc-900 text-zinc-300 hover:text-amber-300"
            onClick={() => setShowAudioSettings(true)}
            aria-label="Tetapan audio"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Audio Settings Modal (includes A-B Ayah Repeat Loop) */}
      <AnimatePresence>
        {showAudioSettings && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-black/70" onClick={() => setShowAudioSettings(false)} />
            <motion.div
              className="relative w-full max-w-lg sm:max-w-xl md:max-w-2xl rounded-t-2xl p-5 bg-[#0a0a0a] border-t border-x border-zinc-800 space-y-4"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-white">Tetapan Audio</h4>
                <button type="button" onClick={() => setShowAudioSettings(false)} className="text-zinc-400 hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div>
                <div className="text-xs mb-1.5 text-zinc-400">Qari</div>
                <div className="grid grid-cols-2 gap-2">
                  {RECITERS.map(r => (
                    <button
                      key={r.id}
                      type="button"
                      className={`py-2 px-3 rounded-lg text-xs text-left flex items-center gap-2 border ${
                        reciter === r.id
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                          : 'bg-zinc-950 text-zinc-400 border-zinc-800'
                      }`}
                      onClick={() => setReciter(r.id)}
                    >
                      <Volume2 className="h-3.5 w-3.5 shrink-0" />
                      <div className="flex flex-col">
                        <span className="font-medium">{r.nameMs}</span>
                        <span className="text-[9px] text-zinc-500">{r.name}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs mb-1.5 text-zinc-400">Kelajuan: {playbackSpeed}x</div>
                <input
                  type="range"
                  min={0}
                  max={5}
                  value={Math.max(0, [0.5, 0.75, 1.0, 1.25, 1.5, 2.0].indexOf(playbackSpeed))}
                  onChange={e => setPlaybackSpeed([0.5, 0.75, 1.0, 1.25, 1.5, 2.0][parseInt(e.target.value, 10)] || 1.0)}
                  className="w-full accent-amber-400"
                />
              </div>

              <div>
                <div className="text-xs mb-1.5 text-zinc-400">Mod Ulangan</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['none', 'single', 'surah', 'continuous'] as RepeatMode[]).map(mode => (
                    <button
                      key={mode}
                      type="button"
                      className={`py-2 rounded-lg text-[11px] border ${
                        repeatMode === mode
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                          : 'bg-zinc-950 text-zinc-400 border-zinc-800'
                      }`}
                      onClick={() => setRepeatMode(mode)}
                    >
                      {mode === 'none' ? 'Tiada' : mode === 'single' ? 'Satu' : mode === 'surah' ? 'Surah' : 'Terus'}
                    </button>
                  ))}
                </div>
              </div>

              {/* A-B Ayah Repeat Loop */}
              <div className="rounded-xl p-3 bg-zinc-950 border border-zinc-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-amber-300">Ulangan Gelung Ayat A–B</span>
                  {repeatMode === 'ab-repeat' && abRepeatStart !== null && abRepeatEnd !== null && (
                    <button
                      type="button"
                      onClick={clearAbRepeat}
                      className="text-[10px] text-red-400 hover:underline"
                    >
                      Padam Gelung
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex-1 text-[10px] text-zinc-400">
                    Mula (A)
                    <input
                      type="number"
                      min={1}
                      max={surahInfo?.versesCount || 286}
                      value={abStartDraft}
                      onChange={e => setAbStartDraft(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="mt-1 w-full rounded-lg border border-zinc-800 bg-black px-2 py-1.5 text-xs text-white"
                    />
                  </label>
                  <label className="flex-1 text-[10px] text-zinc-400">
                    Tamat (B)
                    <input
                      type="number"
                      min={1}
                      max={surahInfo?.versesCount || 286}
                      value={abEndDraft}
                      onChange={e => setAbEndDraft(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="mt-1 w-full rounded-lg border border-zinc-800 bg-black px-2 py-1.5 text-xs text-white"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const maxV = surahInfo?.versesCount || 286
                      const s = Math.max(1, Math.min(abStartDraft, maxV))
                      const e = Math.max(1, Math.min(abEndDraft, maxV))
                      setAbRepeatRange(Math.min(s, e), Math.max(s, e))
                      showToast(`Gelung A–B aktif: Ayat ${Math.min(s, e)}–${Math.max(s, e)}`)
                    }}
                    className="self-end px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-xs font-medium text-amber-300"
                  >
                    Aktifkan
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

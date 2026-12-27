'use client'

import { logger } from '@/lib/logger'
import { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Mic, Volume2, Play, Pause, ChevronLeft, ChevronRight,
  Check, X, RotateCcw, AlertTriangle,
} from 'lucide-react'
import {
  ENHANCED_LETTERS,
  QURAN_VERSES_PER_BOOK,
  MAKHRAJ_DATA,
  IQRA_BOOKS,
} from './types'

interface IqraRecitationPracticeProps {
  iqraBook: number
  playingAudio: string | null
  playAudio: (text: string, id: string, speed?: number) => void
  audioSpeed: number
  addXp: (amount: number) => void
  learningMode: 'kids' | 'adult'
}

interface PracticeItem {
  text: string
  label: string
  letters: string[]
}

interface LetterResult {
  letter: string
  correct: boolean
}

interface SpeechRecognitionInstance {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  continuous: boolean
  onstart: (() => void) | null
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((event: { error?: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  abort: () => void
}

function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, '')
    .trim()
}

function getPracticeItems(iqraBook: number): PracticeItem[] {
  if (iqraBook === 1) {
    return ENHANCED_LETTERS.map(l => ({
      text: l.harakat.fathah,
      label: l.nameMs,
      letters: [l.letter],
    }))
  }

  if (iqraBook === 2) {
    return ENHANCED_LETTERS.slice(0, 14).map(l => ({
      text: `${l.harakat.fathah}ا`,
      label: `${l.nameMs} + Alif`,
      letters: [l.letter, 'ا'],
    }))
  }

  if (iqraBook === 3) {
    return ENHANCED_LETTERS.slice(0, 10).flatMap(l => [
      { text: l.harakat.fathah, label: `${l.nameMs} Fathah`, letters: [l.letter] },
      { text: l.harakat.kasrah, label: `${l.nameMs} Kasrah`, letters: [l.letter] },
      { text: l.harakat.dhammah, label: `${l.nameMs} Dhammah`, letters: [l.letter] },
    ])
  }

  const verses = QURAN_VERSES_PER_BOOK[iqraBook] || []
  if (verses.length > 0) {
    return verses.map(v => ({
      text: v.verse,
      label: v.surah,
      letters: normalizeArabic(v.verse).split(''),
    }))
  }

  return [{ text: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ', label: 'Al-Ikhlas 112:1', letters: normalizeArabic('قُلْ هُوَ ٱللَّهُ أَحَدٌ').split('') }]
}

function getMakhrajTip(letter: string): string | null {
  const entry = MAKHRAJ_DATA.find(m => m.letter === letter)
  if (!entry) return null
  return `${entry.name}: ${entry.makhraj} (${entry.group})`
}

function compareNormalizedText(expected: string, spoken: string): { score: number; results: LetterResult[] } {
  const expNorm = normalizeArabic(expected)
  const gotNorm = normalizeArabic(spoken)
  if (!expNorm || !gotNorm) return { score: 0, results: [] }

  const expChars = expNorm.split('')
  const gotCounts = new Map<string, number>()
  for (const ch of gotNorm) {
    gotCounts.set(ch, (gotCounts.get(ch) || 0) + 1)
  }

  let matched = 0
  const results: LetterResult[] = expChars.map(letter => {
    const count = gotCounts.get(letter) || 0
    if (count > 0) {
      gotCounts.set(letter, count - 1)
      matched++
      return { letter, correct: true }
    }
    return { letter, correct: false }
  })

  const score = Math.round((matched / expChars.length) * 100)
  return { score, results }
}

export function IqraRecitationPractice({
  iqraBook,
  playingAudio,
  playAudio,
  audioSpeed,
  addXp,
  learningMode,
}: IqraRecitationPracticeProps) {
  const practiceItems = useMemo(() => getPracticeItems(iqraBook), [iqraBook])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState<string | null>(null)
  const [score, setScore] = useState<number | null>(null)
  const [letterResults, setLetterResults] = useState<LetterResult[]>([])
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [awardedIndices, setAwardedIndices] = useState<Set<string>>(() => new Set())
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)

  const currentItem = practiceItems[currentIndex % practiceItems.length] || practiceItems[0]
  const currentBook = IQRA_BOOKS.find(b => b.id === iqraBook) || IQRA_BOOKS[0]

  const speechSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort() } catch (error) {
          logger.error(error instanceof Error ? error.message : String(error))
        }
      }
    }
  }, [])

  const resetCurrent = useCallback(() => {
    setScore(null)
    setTranscript(null)
    setLetterResults([])
    setErrorMsg(null)
  }, [])

  const handleMicPress = useCallback(() => {
    if (isListening) {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort() } catch { /* ignore */ }
        recognitionRef.current = null
      }
      setIsListening(false)
      return
    }

    resetCurrent()

    if (!speechSupported) {
      setErrorMsg('Pengecaman suara pelayar (Web Speech API) tidak disokong pada peranti ini. Tiada skor simulasi dijana.')
      return
    }

    try {
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstance
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance
      }
      const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition
      if (!Recognition) {
        setErrorMsg('Pengecaman suara pelayar tidak tersedia.')
        return
      }

      const recognition = new Recognition()
      recognition.lang = 'ar-SA'
      recognition.interimResults = false
      recognition.maxAlternatives = 1
      recognition.continuous = false

      recognition.onstart = () => setIsListening(true)
      recognition.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript?.trim() || ''
        setTranscript(spoken)
        setIsListening(false)

        if (!spoken) {
          setErrorMsg('Tiada sebutan dikesan. Sila cuba baca lebih dekat ke mikrofon.')
          return
        }

        const { score: computedScore, results } = compareNormalizedText(currentItem.text, spoken)
        setScore(computedScore)
        setLetterResults(results)

        const key = `${iqraBook}-${currentIndex}`
        if (computedScore >= 60 && !awardedIndices.has(key)) {
          addXp(computedScore >= 80 ? 15 : 5)
          setAwardedIndices(prev => {
            const next = new Set(prev)
            next.add(key)
            return next
          })
        }
      }

      recognition.onerror = (event) => {
        setIsListening(false)
        setErrorMsg(
          event.error === 'not-allowed'
            ? 'Kebenaran mikrofon ditolak. Sila benarkan mikrofon dalam tetapan pelayar.'
            : `Pengecaman suara gagal (${event.error || 'tidak diketahui'}). Tiada skor anggaran digunakan.`
        )
      }

      recognition.onend = () => setIsListening(false)

      recognitionRef.current = recognition
      recognition.start()
    } catch (error) {
      logger.error(error instanceof Error ? error.message : String(error))
      setIsListening(false)
      setErrorMsg('Gagal memulakan pengecaman suara pelayar.')
    }
  }, [isListening, speechSupported, currentItem, iqraBook, currentIndex, awardedIndices, addXp, resetCurrent])

  const goToNext = useCallback(() => {
    setCurrentIndex(prev => (prev + 1) % practiceItems.length)
    resetCurrent()
  }, [practiceItems.length, resetCurrent])

  const goToPrev = useCallback(() => {
    setCurrentIndex(prev => (prev - 1 + practiceItems.length) % practiceItems.length)
    resetCurrent()
  }, [practiceItems.length, resetCurrent])

  const playCorrectPronunciation = useCallback(() => {
    if (currentItem) {
      playAudio(currentItem.text, `recite-${currentIndex}`, audioSpeed)
    }
  }, [currentItem, playAudio, currentIndex, audioSpeed])

  const getScoreColor = (s: number) => (s >= 80 ? '#22c55e' : s >= 60 ? '#d4af37' : '#ef4444')
  const getScoreLabel = (s: number) => (s >= 80 ? 'Tepat' : s >= 60 ? 'Hampir' : 'Cuba Lagi')

  const circumference = 2 * Math.PI * 40
  const scoreOffset = score !== null ? circumference - (score / 100) * circumference : circumference

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="text-lg">{currentBook.icon}</span>
          <div>
            <div className="text-xs font-semibold text-[#d4af37]">{currentBook.title}</div>
            <div className="text-[9px] text-zinc-400">Perbandingan huruf ternormal (Web Speech API)</div>
          </div>
        </div>
        <span className="text-[10px] text-zinc-400 tabular-nums">
          {(currentIndex % practiceItems.length) + 1}/{practiceItems.length}
        </span>
      </div>

      <motion.div
        className="rounded-2xl p-6 text-center bg-zinc-900/70 border border-white/10"
        key={`${iqraBook}-${currentIndex}`}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <div className="text-[10px] mb-2 text-zinc-400">Baca teks ini:</div>
        <div
          className={`${learningMode === 'kids' ? 'text-5xl' : 'text-4xl'} font-arabic leading-loose text-white`}
          style={{ direction: 'rtl' }}
        >
          {currentItem?.text}
        </div>
        <div className="text-[10px] mt-2 text-[#d4af37]">{currentItem?.label}</div>
      </motion.div>

      <div className="flex items-center justify-center gap-4">
        <button
          className="h-11 w-11 rounded-full flex items-center justify-center bg-zinc-900 border border-white/10 text-[#d4af37]"
          onClick={playCorrectPronunciation}
          title="Dengar sebutan"
        >
          {playingAudio === `recite-${currentIndex}` ? <Pause className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>

        <motion.button
          className={`h-16 w-16 rounded-full flex items-center justify-center ${
            isListening ? 'bg-rose-600' : 'bg-[#d4af37] text-black'
          }`}
          onClick={handleMicPress}
          whileTap={{ scale: 0.92 }}
        >
          <Mic className="h-6 w-6" />
        </motion.button>

        <button
          className="h-11 w-11 rounded-full flex items-center justify-center bg-zinc-900 border border-white/10 text-zinc-300"
          onClick={score !== null ? goToNext : resetCurrent}
          title={score !== null ? 'Seterusnya' : 'Set semula'}
        >
          {score !== null ? <ChevronRight className="h-4 w-4 text-[#d4af37]" /> : <RotateCcw className="h-4 w-4" />}
        </button>
      </div>

      {isListening && (
        <div className="text-center text-xs text-rose-400 animate-pulse">
          Mendengar sebutan Arab (ar-SA)...
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl p-3 bg-amber-950/40 border border-amber-500/30 flex items-start gap-2 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <AnimatePresence>
        {score !== null && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="rounded-2xl p-5 bg-zinc-900/80 border border-white/10 space-y-4"
          >
            <div className="flex items-center justify-center gap-5">
              <div className="relative">
                <svg width="96" height="96" viewBox="0 0 96 96">
                  <circle cx="48" cy="48" r="40" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="6" />
                  <motion.circle
                    cx="48"
                    cy="48"
                    r="40"
                    fill="none"
                    stroke={getScoreColor(score)}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset: scoreOffset }}
                    transition={{ duration: 0.7 }}
                    transform="rotate(-90 48 48)"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold" style={{ color: getScoreColor(score) }}>{score}%</span>
                  <span className="text-[8px] text-zinc-400">padanan</span>
                </div>
              </div>

              <div className="text-left space-y-1">
                <div className="text-lg font-bold" style={{ color: getScoreColor(score) }}>
                  {getScoreLabel(score)}
                </div>
                {transcript && (
                  <p className="text-[11px] text-zinc-300">
                    Dikesan: <span className="font-arabic text-base text-white" dir="rtl">{transcript}</span>
                  </p>
                )}
                <p className="text-[9px] text-zinc-500">
                  Skor berdasarkan padanan huruf tanpa baris, bukan penilaian tajwid fonetik.
                </p>
              </div>
            </div>

            {letterResults.length > 0 && letterResults.length <= 16 && (
              <div className="flex flex-wrap gap-1.5 justify-center pt-2 border-t border-white/10">
                {letterResults.map((res, i) => (
                  <div
                    key={`${res.letter}-${i}`}
                    className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-xs ${
                      res.correct
                        ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                        : 'bg-rose-950/40 border-rose-500/30 text-rose-300'
                    }`}
                  >
                    <span className="font-arabic text-base">{res.letter}</span>
                    {res.correct ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                  </div>
                ))}
              </div>
            )}

            {letterResults.some(r => !r.correct) && (
              <div className="rounded-xl p-3 bg-zinc-950 border border-white/10 space-y-1">
                <div className="text-[10px] font-semibold text-[#d4af37]">Panduan Makhraj</div>
                {Array.from(new Set(letterResults.filter(r => !r.correct).map(r => r.letter))).map(ch => {
                  const tip = getMakhrajTip(ch)
                  return tip ? (
                    <div key={ch} className="text-[10px] text-zinc-300">
                      <span className="font-arabic text-sm text-white">{ch}</span> — {tip}
                    </div>
                  ) : null
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between">
        <button
          className="flex items-center gap-1 px-3 py-2 rounded-xl text-[11px] bg-zinc-900 border border-white/10 text-zinc-300"
          onClick={goToPrev}
        >
          <ChevronLeft className="h-3.5 w-3.5" /> Sebelum
        </button>
        <span className="flex items-center gap-1 text-[10px] text-zinc-500">
          <Play className="h-3 w-3" /> {audioSpeed}x
        </span>
        <button
          className="flex items-center gap-1 px-3 py-2 rounded-xl text-[11px] bg-[#d4af37]/15 border border-[#d4af37]/30 text-[#d4af37]"
          onClick={goToNext}
        >
          Seterusnya <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {!speechSupported && !errorMsg && (
        <div className="rounded-lg p-2.5 text-center bg-zinc-900 border border-white/10 text-[10px] text-zinc-400">
          Pelayar ini tidak menyokong Web Speech API. Gunakan butang Dengar untuk rujukan audio.
        </div>
      )}
    </div>
  )
}

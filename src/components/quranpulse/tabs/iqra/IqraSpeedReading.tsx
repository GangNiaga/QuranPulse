'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Timer, Play, Pause, SkipForward, RotateCcw, Trophy, Zap, ChevronRight } from 'lucide-react'
import { ENHANCED_LETTERS, QURAN_VERSES_PER_BOOK } from './types'

interface IqraSpeedReadingProps {
  iqraBook: number
  playAudio: (text: string, id: string) => void
  addXp: (amount: number) => void
}

type Difficulty = 'perlahan' | 'biasa' | 'pantas'

const DIFFICULTY_CONFIG: Record<Difficulty, { label: string; labelMs: string; time: number; icon: string; desc: string }> = {
  perlahan: { label: 'Slow', labelMs: 'Perlahan', time: 60, icon: '🐢', desc: 'Huruf sahaja' },
  biasa: { label: 'Medium', labelMs: 'Biasa', time: 45, icon: '🚶', desc: 'Perkataan' },
  pantas: { label: 'Fast', labelMs: 'Pantas', time: 30, icon: '🚀', desc: 'Ayat Al-Quran' },
}

const LETTER_ITEMS = ENHANCED_LETTERS.slice(0, 15).map(l => l.letter)

const WORD_ITEMS = [
  'كِتَابٌ', 'بِسْمِ', 'ٱللَّهِ', 'رَبِّ', 'حَمْدُ', 'نَعْبُدُ', 'إِيَّاكَ', 'صِرَٰطَ',
  'مُسْتَقِيمَ', 'رَحْمَـٰنِ', 'رَحِيمِ', 'مَـٰلِكِ', 'دِينِ', 'نَسْتَعِينُ', 'أَعُوذُ',
  'أَحَدٌ', 'صَمَدُ', 'يَلِدْ', 'كُفُوًا', 'نَاسِ', 'خَلَقَ', 'عَلَّمَ',
]

function getVersesForBook(book: number): string[] {
  const bookVerses = QURAN_VERSES_PER_BOOK[book]
  if (bookVerses && bookVerses.length > 0) {
    return bookVerses.map(v => v.verse)
  }
  return QURAN_VERSES_PER_BOOK[1]?.map(v => v.verse) || []
}

function shuffleArray(arr: string[]): string[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function IqraSpeedReading({ iqraBook, playAudio, addXp }: IqraSpeedReadingProps) {
  const [difficulty, setDifficulty] = useState<Difficulty>('biasa')
  const [isRunning, setIsRunning] = useState(false)
  const [timeLeft, setTimeLeft] = useState(45)
  const [sessionItems, setSessionItems] = useState<string[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [wordsRead, setWordsRead] = useState(0)
  const [showResults, setShowResults] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [hasStarted, setHasStarted] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const baseItems = difficulty === 'perlahan'
    ? LETTER_ITEMS
    : difficulty === 'biasa'
      ? WORD_ITEMS
      : getVersesForBook(iqraBook)

  const activeItems = sessionItems.length > 0 ? sessionItems : baseItems
  const totalTime = DIFFICULTY_CONFIG[difficulty].time

  const endSession = useCallback((finalWordsRead: number) => {
    setIsRunning(false)
    if (timerRef.current) clearTimeout(timerRef.current)
    setShowResults(true)

    const earnedXp = finalWordsRead * 5 + (finalWordsRead > 10 ? 20 : 0)
    if (earnedXp > 0) addXp(earnedXp)
  }, [addXp])

  useEffect(() => {
    if (!isRunning) return
    if (timeLeft <= 0) {
      const t = setTimeout(() => endSession(wordsRead), 0)
      return () => clearTimeout(t)
    }
    timerRef.current = setTimeout(() => {
      setTimeLeft(prev => prev - 1)
      setElapsedSeconds(prev => prev + 1)
    }, 1000)
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [isRunning, timeLeft, wordsRead, endSession])

  const startSession = useCallback(() => {
    const shuffled = shuffleArray(baseItems)
    setSessionItems(shuffled)
    setIsRunning(true)
    setHasStarted(true)
    setTimeLeft(totalTime)
    setElapsedSeconds(0)
    setCurrentIndex(0)
    setWordsRead(0)
    setShowResults(false)

    if (shuffled.length > 0) {
      playAudio(shuffled[0], 'speed-reading-0')
    }
  }, [totalTime, baseItems, playAudio])

  const handleNext = useCallback(() => {
    if (activeItems.length === 0) return
    const nextIdx = currentIndex + 1
    setWordsRead(prev => prev + 1)
    setCurrentIndex(nextIdx)

    if (isRunning) {
      playAudio(activeItems[nextIdx % activeItems.length], `speed-reading-${nextIdx}`)
    }
  }, [currentIndex, activeItems, isRunning, playAudio])

  const resetSession = useCallback(() => {
    setIsRunning(false)
    setHasStarted(false)
    setSessionItems([])
    setTimeLeft(totalTime)
    setElapsedSeconds(0)
    setCurrentIndex(0)
    setWordsRead(0)
    setShowResults(false)
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [totalTime])

  const currentWord = activeItems[currentIndex % Math.max(1, activeItems.length)] || ''
  const wpm = elapsedSeconds > 0 ? Math.round((wordsRead / elapsedSeconds) * 60) : 0
  const progressPercent = totalTime > 0 ? ((totalTime - timeLeft) / totalTime) * 100 : 0
  const earnedXp = wordsRead * 5 + (wordsRead > 10 ? 20 : 0)

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <div className="h-8 w-8 rounded-lg flex items-center justify-center bg-[#d4af37]/15">
          <Timer className="h-4 w-4 text-[#d4af37]" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-white">Bacaan Pantas</h3>
          <p className="text-[10px] text-zinc-400">Latihan kelancaran membaca Arab (turutan rawak sepadan dengan audio)</p>
        </div>
      </div>

      {!isRunning && !showResults && !hasStarted && (
        <div className="grid grid-cols-3 gap-2">
          {(Object.entries(DIFFICULTY_CONFIG) as [Difficulty, typeof DIFFICULTY_CONFIG[Difficulty]][]).map(([key, config]) => (
            <button
              key={key}
              className="rounded-xl p-3 text-center transition-all"
              style={{
                background: difficulty === key ? 'rgba(212,175,55,0.15)' : 'rgba(17,17,24,0.85)',
                border: difficulty === key ? '1px solid rgba(212,175,55,0.4)' : '1px solid rgba(255,255,255,0.08)',
              }}
              onClick={() => setDifficulty(key)}
            >
              <div className="text-lg">{config.icon}</div>
              <div className="text-[10px] font-semibold" style={{ color: difficulty === key ? '#ffffff' : '#a1a1aa' }}>{config.labelMs}</div>
              <div className="text-[8px] text-zinc-400">{config.desc}</div>
              <div className="text-[9px] mt-1 text-[#d4af37]">{config.time}s</div>
            </button>
          ))}
        </div>
      )}

      {isRunning && (
        <div className="space-y-3">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-1.5">
              <Timer className="h-3.5 w-3.5" style={{ color: timeLeft <= 10 ? '#ef4444' : '#d4af37' }} />
              <span className="text-sm font-bold tabular-nums" style={{ color: timeLeft <= 10 ? '#ef4444' : '#ffffff' }}>
                {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-900 border border-white/10 text-zinc-300">
                {wordsRead} dibaca
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#d4af37]/15 text-[#d4af37]">
                ~{wpm} wpm
              </span>
            </div>
          </div>

          <div className="h-1.5 rounded-full overflow-hidden bg-white/10">
            <motion.div
              className="h-full rounded-full"
              style={{ background: timeLeft <= 10 ? '#ef4444' : '#d4af37' }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>

          <motion.div
            className="rounded-xl p-6 text-center min-h-[160px] flex flex-col items-center justify-center bg-zinc-900/70 border border-white/10"
            key={currentIndex}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="text-[9px] uppercase tracking-wide mb-2 text-zinc-400">
              {difficulty === 'perlahan' ? 'Huruf' : difficulty === 'biasa' ? 'Perkataan' : 'Ayat'}
            </div>
            <div
              className={`${difficulty === 'pantas' ? 'text-xl' : 'text-4xl'} font-arabic leading-relaxed text-[#d4af37]`}
              style={{ direction: 'rtl' }}
            >
              {currentWord}
            </div>
            <div className="text-[9px] mt-2 text-zinc-500">
              #{(currentIndex % activeItems.length) + 1} daripada {activeItems.length}
            </div>
          </motion.div>

          <div className="flex gap-2">
            <button
              className="flex-1 py-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 bg-zinc-900 border border-white/10 text-zinc-200"
              onClick={() => setIsRunning(false)}
            >
              <Pause className="h-4 w-4" />
              Jeda
            </button>
            <button
              className="flex-[2] py-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 bg-[#d4af37]/15 border border-[#d4af37]/30 text-[#d4af37]"
              onClick={handleNext}
            >
              <SkipForward className="h-4 w-4" />
              Seterusnya
            </button>
          </div>
        </div>
      )}

      {!isRunning && !showResults && hasStarted && timeLeft > 0 && (
        <div className="space-y-3">
          <div className="rounded-xl p-4 text-center bg-zinc-900/70 border border-white/10">
            <div className="text-sm text-zinc-400">Dijeda</div>
            <div className="text-lg font-bold text-white">{wordsRead} item dibaca</div>
          </div>
          <div className="flex gap-2">
            <button
              className="flex-1 py-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 bg-[#d4af37]/15 border border-[#d4af37]/30 text-[#d4af37]"
              onClick={() => setIsRunning(true)}
            >
              <Play className="h-4 w-4" />
              Sambung
            </button>
            <button
              className="py-3 px-4 rounded-xl text-xs font-semibold bg-rose-500/10 border border-rose-500/25 text-rose-400"
              onClick={() => endSession(wordsRead)}
            >
              Tamat
            </button>
          </div>
        </div>
      )}

      {showResults && (
        <motion.div
          className="space-y-3"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="rounded-xl p-5 text-center bg-zinc-900/80 border border-[#d4af37]/25">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Trophy className="h-6 w-6 text-[#d4af37]" />
              <span className="text-sm font-bold text-[#d4af37]">Keputusan</span>
            </div>

            <div className="grid grid-cols-3 gap-3 mt-3">
              <div className="rounded-lg p-2 bg-zinc-950 border border-white/5">
                <div className="text-[8px] uppercase tracking-wide text-zinc-400">WPM</div>
                <div className="text-lg font-bold text-[#d4af37]">{wpm}</div>
              </div>
              <div className="rounded-lg p-2 bg-zinc-950 border border-white/5">
                <div className="text-[8px] uppercase tracking-wide text-zinc-400">Dibaca</div>
                <div className="text-lg font-bold text-white">{wordsRead}</div>
              </div>
              <div className="rounded-lg p-2 bg-zinc-950 border border-white/5">
                <div className="text-[8px] uppercase tracking-wide text-zinc-400">Masa</div>
                <div className="text-lg font-bold text-zinc-300">{elapsedSeconds}s</div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-center gap-2">
              <Zap className="h-4 w-4 text-[#d4af37]" />
              <span className="text-sm font-bold text-[#d4af37]">+{earnedXp} XP</span>
              {wordsRead > 10 && (
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#d4af37]/15 text-[#d4af37]">
                  +20 Bonus
                </span>
              )}
            </div>
          </div>

          <button
            className="w-full py-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 bg-zinc-900 border border-white/10 text-zinc-200"
            onClick={resetSession}
          >
            <RotateCcw className="h-4 w-4" />
            Cuba Lagi
          </button>
        </motion.div>
      )}

      {!isRunning && !showResults && !hasStarted && (
        <button
          className="w-full py-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 bg-[#d4af37]/15 border border-[#d4af37]/30 text-[#d4af37]"
          onClick={startSession}
        >
          <Play className="h-4 w-4" />
          Mula Bacaan Pantas
          <ChevronRight className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}

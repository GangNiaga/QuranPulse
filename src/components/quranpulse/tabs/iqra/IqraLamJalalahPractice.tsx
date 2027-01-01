'use client'

import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Volume2, CheckCircle, XCircle, RotateCcw, Zap, Star } from 'lucide-react'

interface IqraLamJalalahPracticeProps {
  playAudio: (text: string, id: string) => void
  addXp: (amount: number) => void
  playingAudio: string | null
}

type LamJalalahType = 'tebal' | 'nipis'

interface LamJalalahExample {
  text: string
  type: LamJalalahType
  reason: string
  color: string
}

const LAM_JALALAH_EXAMPLES: LamJalalahExample[] = [
  { text: 'اَللَّهُ', type: 'tebal', reason: 'Selepas Fathah', color: 'var(--qp-gold)' },
  { text: 'اَللَّهِ', type: 'nipis', reason: 'Selepas Kasrah', color: '#4a4aa6' },
  { text: 'اَللَّهُمَ', type: 'tebal', reason: 'Selepas Dhammah', color: 'var(--qp-gold)' },
]

const QUIZ_QUESTIONS = [
  { word: 'بِسْمِ ٱللَّهِ', answer: 'nipis' as LamJalalahType, explanation: 'Kasrah sebelum Lam Jalalah → nipis' },
  { word: 'قُلْ هُوَ ٱللَّهُ', answer: 'tebal' as LamJalalahType, explanation: 'Dhammah sebelum Lam Jalalah → tebal' },
  { word: 'وَلِلَّهِ', answer: 'nipis' as LamJalalahType, explanation: 'Kasrah sebelum Lam Jalalah → nipis' },
  { word: 'ٱللَّهُ لَآ إِلَـٰهَ', answer: 'tebal' as LamJalalahType, explanation: 'Fathah sebelum Lam Jalalah → tebal' },
  { word: 'رَبِّ ٱللَّهِ', answer: 'nipis' as LamJalalahType, explanation: 'Kasrah sebelum Lam Jalalah → nipis' },
  { word: 'أَلَا بِذِكْرِ ٱللَّهِ', answer: 'nipis' as LamJalalahType, explanation: 'Kasrah sebelum Lam Jalalah → nipis' },
  { word: 'اَللَّهُمَ', answer: 'tebal' as LamJalalahType, explanation: 'Dhammah sebelum Mim → tebal' },
  { word: 'لِلَّهِ ٱلْحَمْدُ', answer: 'nipis' as LamJalalahType, explanation: 'Kasrah sebelum Lam Jalalah → nipis' },
  { word: 'حَبْلُ ٱللَّهِ', answer: 'nipis' as LamJalalahType, explanation: 'Kasrah sebelum Lam Jalalah → nipis' },
  { word: 'وَٱللَّهُ غَفُورٌ', answer: 'tebal' as LamJalalahType, explanation: 'Dhammah sebelum Lam Jalalah → tebal' },
]

export function IqraLamJalalahPractice({ playAudio, addXp, playingAudio }: IqraLamJalalahPracticeProps) {
  const [quizMode, setQuizMode] = useState(false)
  const [quizQuestion, setQuizQuestion] = useState<typeof QUIZ_QUESTIONS[number] | null>(null)
  const [quizAnswered, setQuizAnswered] = useState<LamJalalahType | null>(null)
  const [quizScore, setQuizScore] = useState(0)
  const [quizTotal, setQuizTotal] = useState(0)
  const [showStar, setShowStar] = useState(false)
  const [questionNumber, setQuestionNumber] = useState(0)
  const QUESTIONS_PER_ROUND = 5

  const generateQuizQuestion = useCallback(() => {
    const item = QUIZ_QUESTIONS[Math.floor(Math.random() * QUIZ_QUESTIONS.length)]
    setQuizQuestion(item)
    setQuizAnswered(null)
  }, [])

  const startQuiz = useCallback(() => {
    setQuizMode(true)
    setQuizScore(0)
    setQuizTotal(0)
    setQuestionNumber(0)
    generateQuizQuestion()
  }, [generateQuizQuestion])

  const handleQuizAnswer = useCallback((answer: LamJalalahType) => {
    if (quizAnswered || !quizQuestion) return
    setQuizTotal(prev => prev + 1)
    setQuestionNumber(prev => prev + 1)
    setQuizAnswered(answer)

    if (answer === quizQuestion.answer) {
      setQuizScore(prev => prev + 1)
      addXp(10)
      setShowStar(true)
      setTimeout(() => setShowStar(false), 1000)
    }
  }, [quizAnswered, quizQuestion, addXp])

  const nextQuizQuestion = useCallback(() => {
    if (questionNumber >= QUESTIONS_PER_ROUND) {
      setQuizMode(false)
      return
    }
    generateQuizQuestion()
  }, [questionNumber, generateQuizQuestion])

  const TEBAL_COLOR = 'var(--qp-gold)'
  const NIPIS_COLOR = '#4a4aa6'

  return (
    <div className="space-y-4 pb-10">
      {/* Title */}
      <div className="flex items-center gap-2 mb-2">
        <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(139,92,246,0.15)' }}>
          <Star className="h-4 w-4" style={{ color: '#7c3aed' }} />
        </div>
        <div>
          <h3 className="text-sm font-bold" style={{ color: 'var(--qp-text)' }}>Lam Jalalah</h3>
          <p className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>Sebutan &quot;Allah&quot; — Tebal atau Nipis</p>
        </div>
      </div>

      {/* Large "Allah" Display with Color Coding */}
      {!quizMode && (
        <>
          <div className="space-y-2">
            {LAM_JALALAH_EXAMPLES.map((ex, i) => (
              <motion.button
                key={i}
                type="button"
                className="w-full rounded-xl p-4 text-center cursor-pointer"
                style={{
                  background: 'var(--qp-card-bg)',
                  border: `1px solid ${ex.color}35`,
                }}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                onClick={() => playAudio(ex.text, `lam-jalalah-ex-${i}`)}
              >
                <div className="text-4xl font-arabic mb-1" style={{ color: ex.color, direction: 'rtl' as const }}>
                  {ex.text}
                </div>
                <div className="flex items-center justify-center gap-2">
                  <span
                    className="text-xs px-2 py-0.5 rounded-full font-semibold"
                    style={{
                      background: ex.type === 'tebal' ? `${TEBAL_COLOR}15` : `${NIPIS_COLOR}15`,
                      color: ex.color,
                      border: `1px solid ${ex.color}30`,
                    }}
                  >
                    {ex.type === 'tebal' ? 'Tebal (Thick)' : 'Nipis (Thin)'}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>{ex.reason}</span>
                </div>
                <div className="flex items-center justify-center gap-1 mt-2">
                  <Volume2 className="h-3.5 w-3.5" style={{ color: ex.color }} />
                  <span className="text-xs" style={{ color: ex.color }}>Dengar</span>
                  {playingAudio === `lam-jalalah-ex-${i}` && (
                    <motion.span
                      className="text-xs"
                      style={{ color: ex.color }}
                      animate={{ opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 1, repeat: Infinity }}
                    >
                      Bermain...
                    </motion.span>
                  )}
                </div>
              </motion.button>
            ))}
          </div>

          {/* Explanation Cards */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl p-3" style={{ background: 'var(--qp-card-bg)', border: `1px solid ${TEBAL_COLOR}30` }}>
              <div className="flex items-center gap-1.5 mb-1.5">
                <div className="h-2.5 w-2.5 rounded-full" style={{ background: TEBAL_COLOR }} />
                <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>Tebal (Thick)</span>
              </div>
              <p className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>
                Selepas Fathah atau Dhammah
              </p>
              <div className="text-lg font-arabic mt-1" style={{ color: 'var(--qp-gold)', direction: 'rtl' as const }}>اَللَّهُ</div>
            </div>
            <div className="rounded-xl p-3" style={{ background: 'var(--qp-card-bg)', border: `1px solid ${NIPIS_COLOR}30` }}>
              <div className="flex items-center gap-1.5 mb-1.5">
                <div className="h-2.5 w-2.5 rounded-full" style={{ background: NIPIS_COLOR }} />
                <span className="text-xs font-semibold" style={{ color: NIPIS_COLOR }}>Nipis (Thin)</span>
              </div>
              <p className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>
                Selepas Kasrah
              </p>
              <div className="text-lg font-arabic mt-1" style={{ color: NIPIS_COLOR, direction: 'rtl' as const }}>اَللَّهِ</div>
            </div>
          </div>

          {/* Rule Summary */}
          <div className="rounded-xl p-3" style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}>
            <div className="text-xs uppercase tracking-wide mb-1.5" style={{ color: 'var(--qp-text-muted)' }}>Peraturan Ringkas</div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full" style={{ background: TEBAL_COLOR }} />
                <span className="text-xs" style={{ color: 'var(--qp-text)' }}>Fathah/Dhammah sebelum &quot;Allah&quot; → <strong style={{ color: 'var(--qp-gold)' }}>Tebal</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full" style={{ background: NIPIS_COLOR }} />
                <span className="text-xs" style={{ color: 'var(--qp-text)' }}>Kasrah sebelum &quot;Allah&quot; → <strong style={{ color: NIPIS_COLOR }}>Nipis</strong></span>
              </div>
            </div>
          </div>

          {/* Start Quiz */}
          <button
            type="button"
            className="w-full min-h-[44px] py-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            style={{ background: 'rgba(139,92,246,0.14)', border: '1px solid rgba(139,92,246,0.35)', color: '#7c3aed' }}
            onClick={startQuiz}
          >
            <Zap className="h-4 w-4" />
            Mula Kuiz Lam Jalalah ({QUESTIONS_PER_ROUND} soalan)
          </button>
        </>
      )}

      {/* Quiz Mode */}
      {quizMode && quizQuestion && (
        <div className="space-y-3">
          {/* Quiz Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4" style={{ color: '#7c3aed' }} />
              <span className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>Kuiz Lam Jalalah</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--qp-emerald-soft)', color: 'var(--qp-emerald-text)' }}>
                {quizScore}/{quizTotal}
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(139,92,246,0.12)', color: '#7c3aed' }}>
                {questionNumber}/{QUESTIONS_PER_ROUND}
              </span>
              <button
                type="button"
                className="flex h-10 w-10 items-center justify-center rounded-lg cursor-pointer"
                style={{ background: 'var(--qp-bg-medium)', border: '1px solid var(--qp-border)' }}
                aria-label="Tutup kuiz"
                onClick={() => { setQuizMode(false); setQuizQuestion(null) }}
              >
                <XIcon className="h-4 w-4" style={{ color: 'var(--qp-text-secondary)' }} />
              </button>
            </div>
          </div>

          {/* Progress bar */}
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--qp-surface-subtle)' }}>
            <motion.div
              className="h-full rounded-full"
              style={{ background: '#7c3aed' }}
              animate={{ width: `${(questionNumber / QUESTIONS_PER_ROUND) * 100}%` }}
            />
          </div>

          {/* Question */}
          <motion.div
            className="rounded-xl p-5 text-center"
            style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}
            key={quizQuestion.word}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div className="text-xs mb-2" style={{ color: 'var(--qp-text-secondary)' }}>
              Apakah sebutan Lam Jalalah di sini?
            </div>
            <div className="text-3xl font-arabic mb-2" style={{ color: 'var(--qp-gold)', direction: 'rtl' as const }}>
              {quizQuestion.word}
            </div>
            <button
              type="button"
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 mx-auto cursor-pointer"
              style={{ background: 'var(--qp-accent-soft)', border: '1px solid var(--qp-accent-border)', color: 'var(--qp-gold)' }}
              onClick={() => playAudio(quizQuestion.word, 'lam-jalalah-quiz-play')}
            >
              <Volume2 className="h-3.5 w-3.5" /> Dengar
            </button>
          </motion.div>

          {/* Answer Options */}
          <div className="grid grid-cols-2 gap-3">
            <motion.button
              type="button"
              className="min-h-[72px] rounded-xl p-4 text-center cursor-pointer"
              style={{
                background: quizAnswered
                  ? (quizQuestion.answer === 'tebal' ? `${TEBAL_COLOR}18` : quizAnswered === 'tebal' ? 'rgba(239,68,68,0.1)' : 'var(--qp-card-bg)')
                  : 'var(--qp-card-bg)',
                border: `1px solid ${quizAnswered
                  ? (quizQuestion.answer === 'tebal' ? `${TEBAL_COLOR}40` : quizAnswered === 'tebal' ? 'rgba(239,68,68,0.3)' : 'var(--qp-border)')
                  : `${TEBAL_COLOR}35`}`,
              }}
              onClick={() => handleQuizAnswer('tebal')}
              whileTap={!quizAnswered ? { scale: 0.95 } : undefined}
              disabled={quizAnswered !== null}
            >
              <div className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>Tebal</div>
              <div className="text-xs mt-1" style={{ color: 'var(--qp-text-secondary)' }}>Thick — Fathah/Dhammah</div>
              {quizAnswered && quizQuestion.answer === 'tebal' && <CheckCircle className="h-4 w-4 mx-auto mt-1" style={{ color: 'var(--qp-gold)' }} />}
            </motion.button>

            <motion.button
              type="button"
              className="min-h-[72px] rounded-xl p-4 text-center cursor-pointer"
              style={{
                background: quizAnswered
                  ? (quizQuestion.answer === 'nipis' ? `${NIPIS_COLOR}18` : quizAnswered === 'nipis' ? 'rgba(239,68,68,0.1)' : 'var(--qp-card-bg)')
                  : 'var(--qp-card-bg)',
                border: `1px solid ${quizAnswered
                  ? (quizQuestion.answer === 'nipis' ? `${NIPIS_COLOR}40` : quizAnswered === 'nipis' ? 'rgba(239,68,68,0.3)' : 'var(--qp-border)')
                  : `${NIPIS_COLOR}35`}`,
              }}
              onClick={() => handleQuizAnswer('nipis')}
              whileTap={!quizAnswered ? { scale: 0.95 } : undefined}
              disabled={quizAnswered !== null}
            >
              <div className="text-xs font-semibold" style={{ color: NIPIS_COLOR }}>Nipis</div>
              <div className="text-xs mt-1" style={{ color: 'var(--qp-text-secondary)' }}>Thin — Kasrah</div>
              {quizAnswered && quizQuestion.answer === 'nipis' && <CheckCircle className="h-4 w-4 mx-auto mt-1" style={{ color: NIPIS_COLOR }} />}
            </motion.button>
          </div>

          {/* Feedback */}
          <AnimatePresence>
            {quizAnswered && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-xl p-3"
                style={{
                  background: quizAnswered === quizQuestion.answer ? 'var(--qp-emerald-soft)' : 'rgba(239,68,68,0.08)',
                  border: `1px solid ${quizAnswered === quizQuestion.answer ? 'var(--qp-emerald-border)' : 'rgba(239,68,68,0.25)'}`,
                }}
              >
                <div className="flex items-center gap-2 mb-1">
                  {quizAnswered === quizQuestion.answer ? (
                    <>
                      <CheckCircle className="h-4 w-4" style={{ color: 'var(--qp-emerald-text)' }} />
                      <span className="text-xs font-semibold" style={{ color: 'var(--qp-emerald-text)' }}>Betul! +10 XP</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4" style={{ color: '#e11d48' }} />
                      <span className="text-xs font-semibold" style={{ color: '#e11d48' }}>Salah</span>
                    </>
                  )}
                </div>
                <div className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>{quizQuestion.explanation}</div>
                <button
                  type="button"
                  className="mt-2 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
                  style={{
                    background: 'var(--qp-accent-soft)',
                    border: '1px solid var(--qp-accent-border)',
                    color: 'var(--qp-gold)',
                  }}
                  onClick={nextQuizQuestion}
                >
                  {questionNumber >= QUESTIONS_PER_ROUND ? (
                    <>
                      <Star className="h-3 w-3" /> Lihat Keputusan
                    </>
                  ) : (
                    <>
                      Seterusnya <RotateCcw className="h-3 w-3" />
                    </>
                  )}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Round Complete (shown when quizMode becomes false after completing) */}
      {!quizMode && quizTotal >= QUESTIONS_PER_ROUND && (
        <motion.div
          className="rounded-xl p-4 text-center"
          style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-accent-border)' }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Trophy className="h-8 w-8 mx-auto mb-2" style={{ color: 'var(--qp-gold)' }} />
          <div className="text-sm font-bold mb-1" style={{ color: 'var(--qp-text)' }}>Pusingan Selesai!</div>
          <div className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>
            Skor: <span style={{ color: 'var(--qp-emerald-text)' }}>{quizScore}</span>/{quizTotal} betul
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--qp-gold)' }}>
            +{quizScore * 10} XP diperolehi
          </div>
          <button
            type="button"
            className="mt-3 min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ background: 'var(--qp-accent-soft)', border: '1px solid var(--qp-accent-border)', color: 'var(--qp-gold)' }}
            onClick={() => { setQuizTotal(0); setQuizScore(0); startQuiz() }}
          >
            Cuba Lagi
          </button>
        </motion.div>
      )}

      {/* Gold Star Animation */}
      <AnimatePresence>
        {showStar && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: [0, 1.5, 1.2, 1.4], rotate: [0, 10, -10, 0] }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            >
              <Star className="h-20 w-20" style={{ color: 'var(--qp-gold)', filter: 'drop-shadow(0 0 12px color-mix(in srgb, var(--qp-gold) 60%, transparent))' }} fill="var(--qp-gold)" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function XIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}

function Trophy({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  )
}

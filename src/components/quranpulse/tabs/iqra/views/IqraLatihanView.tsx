'use client'

import { useState, useCallback, useRef, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Volume2, Pause, ChevronRight, ChevronLeft, RotateCcw,
  Mic, MicOff, AlertCircle, Check, Star,
} from 'lucide-react'
import {
  type PracticeMode,
  IQRA_BOOKS,
  ENHANCED_LETTERS,
  MAKHRAJ_DATA,
} from '../types'
import { IQRA_PAGE_CONTENT } from '../iqra-pages'
import { IqraWritingPractice } from '../IqraWritingPractice'
import { IqraQalqalahPractice } from '../IqraQalqalahPractice'
import { IqraSpeedReading } from '../IqraSpeedReading'
import { IqraIkhfaIqlabPractice } from '../IqraIkhfaIqlabPractice'
import { IqraLamJalalahPractice } from '../IqraLamJalalahPractice'
import {
  getSupportedAudioMimeType,
  createSafeAudioBlob,
  isMediaRecorderSupported,
} from '@/lib/media-recorder-utils'
import { apiUrl } from '@/lib/api-client'

const MAX_AUDIO_BYTES = 3.5 * 1024 * 1024

interface IqraLatihanViewProps {
  iqraBook: number
  addXp: (amount: number) => void
  learningMode: 'kids' | 'adult'
  filteredLetters: typeof ENHANCED_LETTERS[number][]
  playingAudio: string | null
  playAudio: (text: string, id: string, speed?: number) => void
  practiceMode: PracticeMode
  setPracticeMode: (mode: PracticeMode) => void
}

function SebutView({
  iqraBook,
  addXp,
  learningMode,
  playingAudio,
  playAudio,
}: {
  iqraBook: number
  addXp: (amount: number) => void
  learningMode: 'kids' | 'adult'
  playingAudio: string | null
  playAudio: (text: string, id: string, speed?: number) => void
}) {
  const currentBook = IQRA_BOOKS.find(b => b.id === iqraBook) || IQRA_BOOKS[0]

  const [asrRecording, setAsrRecording] = useState(false)
  const [asrProcessing, setAsrProcessing] = useState(false)
  const [asrResult, setAsrResult] = useState<string | null>(null)
  const [asrScore, setAsrScore] = useState<{ correct: number; total: number; details: Array<{ char: string; expected: string; got: string; match: boolean }> } | null>(null)
  const [asrError, setAsrError] = useState<string | null>(null)
  const [asrCurrentIdx, setAsrCurrentIdx] = useState(0)
  const [asrMicPermission, setAsrMicPermission] = useState<'unknown' | 'granted' | 'denied'>('unknown')
  const asrMediaRecorderRef = useRef<MediaRecorder | null>(null)
  const asrChunksRef = useRef<Blob[]>([])

  const practiceItems = useMemo(() => {
    const items: Array<{ arabic: string; transliteration: string }> = []
    for (let p = 1; p <= Math.min(currentBook.pages, 10); p++) {
      const pk = `${iqraBook}-${p}`
      const pd = IQRA_PAGE_CONTENT[pk]
      if (pd) {
        pd.items.forEach(item => {
          items.push({
            arabic: item.display,
            transliteration: item.transliteration || item.audioText || '',
          })
        })
      }
    }
    if (items.length === 0) {
      return ENHANCED_LETTERS.slice(0, 10).map(l => ({
        arabic: l.harakat.fathah,
        transliteration: l.name,
      }))
    }
    return items
  }, [iqraBook, currentBook.pages])

  const currentItem = practiceItems[asrCurrentIdx % practiceItems.length]

  const comparePronunciation = useCallback((expected: string, got: string) => {
    const normalize = (s: string) =>
      s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
       .replace(/[\s\u0640\u0621]/g, '')
       .replace(/[ًٌَُِّْ]/g, '')
       .trim()

    const expectedNorm = normalize(expected)
    const gotNorm = normalize(got)

    const expectedChars = expectedNorm.split('')
    const gotChars = gotNorm.split('')
    const details: Array<{ char: string; expected: string; got: string; match: boolean }> = []

    const maxLen = Math.max(expectedChars.length, gotChars.length)
    for (let i = 0; i < maxLen; i++) {
      const exp = expectedChars[i] || ''
      const g = gotChars[i] || ''
      details.push({
        char: exp || g,
        expected: exp,
        got: g,
        match: exp !== '' && g !== '' && exp === g,
      })
    }

    const expectedSet = new Set(expectedChars.filter(c => c))
    const gotSet = new Set(gotChars.filter(c => c))
    let correct = 0
    expectedSet.forEach(c => {
      if (gotSet.has(c)) correct++
    })

    return {
      correct,
      total: expectedSet.size || 1,
      details,
    }
  }, [])

  const startRecording = useCallback(async () => {
    setAsrError(null)
    setAsrResult(null)
    setAsrScore(null)
    asrChunksRef.current = []

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || !isMediaRecorderSupported()) {
      setAsrError('Pelayar ini tidak menyokong rakaman mikrofon (MediaRecorder).')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      setAsrMicPermission('granted')

      const selectedMime = getSupportedAudioMimeType()
      const mediaRecorder = selectedMime
        ? new MediaRecorder(stream, { mimeType: selectedMime })
        : new MediaRecorder(stream)

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          asrChunksRef.current.push(e.data)
        }
      }

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop())

        const { blob, extension } = createSafeAudioBlob(
          asrChunksRef.current,
          mediaRecorder.mimeType || selectedMime
        )
        setAsrRecording(false)
        if (blob.size === 0) {
          setAsrError('Tiada audio dirakam. Sila cuba lagi.')
          return
        }
        if (blob.size > MAX_AUDIO_BYTES) {
          setAsrError('Saiz rakaman melebihi had 3.5 MB. Sila rakam semula dengan lebih ringkas.')
          return
        }
        setAsrProcessing(true)

        try {
          const formData = new FormData()
          formData.append('file', blob, `rec.${extension}`)
          const res = await fetch(apiUrl('/api/asr'), {
            method: 'POST',
            body: formData,
          })

          const data = await res.json()
          if (data.success && data.text) {
            setAsrResult(data.text)
            const score = comparePronunciation(currentItem.arabic, data.text)
            setAsrScore(score)

            const pct = score.correct / score.total
            if (pct >= 0.8) {
              addXp(15)
            } else if (pct >= 0.5) {
              addXp(5)
            }
          } else {
            setAsrError(data.error || 'Gagal menranskrip audio. Sila cuba lagi.')
          }
        } catch {
          setAsrError('Ralat rangkaian. Sila cuba lagi.')
        }
        setAsrProcessing(false)
      }

      mediaRecorder.start()
      asrMediaRecorderRef.current = mediaRecorder
      setAsrRecording(true)

      setTimeout(() => {
        if (mediaRecorder.state === 'recording') {
          mediaRecorder.stop()
        }
      }, 6000)

    } catch (err) {
      setAsrRecording(false)
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        setAsrMicPermission('denied')
        setAsrError('Kebenaran mikrofon ditolak. Sila benarkan akses mikrofon dalam tetapan penyemak imbas anda.')
      } else {
        setAsrError('Tidak dapat mengakses mikrofon. Sila pastikan peranti anda menyokong rakaman audio.')
      }
    }
  }, [currentItem, comparePronunciation, addXp])

  const stopRecording = useCallback(() => {
    if (asrMediaRecorderRef.current && asrMediaRecorderRef.current.state === 'recording') {
      asrMediaRecorderRef.current.stop()
    }
  }, [])

  const goNext = useCallback(() => {
    setAsrCurrentIdx(prev => (prev + 1) % practiceItems.length)
    setAsrResult(null)
    setAsrScore(null)
    setAsrError(null)
  }, [practiceItems.length])

  const goPrev = useCallback(() => {
    setAsrCurrentIdx(prev => (prev - 1 + practiceItems.length) % practiceItems.length)
    setAsrResult(null)
    setAsrScore(null)
    setAsrError(null)
  }, [practiceItems.length])

  const resetAttempt = useCallback(() => {
    setAsrResult(null)
    setAsrScore(null)
    setAsrError(null)
  }, [])

  const circumference = 2 * Math.PI * 36
  const scorePct = asrScore ? Math.round((asrScore.correct / asrScore.total) * 100) : 0
  const scoreOffset = asrScore ? circumference - (scorePct / 100) * circumference : circumference
  const scoreColor = scorePct >= 80 ? '#22c55e' : scorePct >= 50 ? 'var(--qp-gold)' : '#ef4444'

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="text-lg">{currentBook.icon}</span>
          <div>
            <div className="text-xs font-semibold" style={{ color: currentBook.color }}>
              {currentBook.title}
            </div>
            <div className="text-xs" style={{ color: 'var(--qp-text-secondary, rgba(204,204,204,0.5))' }}>
              Sebutan — {currentBook.focus}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs" style={{ color: 'var(--qp-text-muted, rgba(204,204,204,0.4))' }}>
            {asrCurrentIdx + 1}/{practiceItems.length}
          </span>
          <div className="h-1.5 w-16 rounded-full overflow-hidden" style={{ background: 'rgba(74,74,166,0.15)' }}>
            <motion.div
              className="h-full rounded-full"
              style={{ background: currentBook.color }}
              animate={{ width: `${((asrCurrentIdx + 1) / practiceItems.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <motion.div
        className="rounded-2xl p-6 text-center"
        style={{ background: 'var(--qp-card-bg)', border: `1px solid ${currentBook.color}30` }}
        key={asrCurrentIdx}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
      >
        <div className="text-xs mb-2" style={{ color: 'var(--qp-text-secondary)' }}>
          Baca dengan kuat:
        </div>
        <div
          className={`${learningMode === 'kids' ? 'text-5xl' : 'text-4xl'} font-arabic leading-loose`}
          style={{ color: 'var(--qp-text)', direction: 'rtl' }}
        >
          {currentItem?.arabic}
        </div>
        {currentItem?.transliteration && (
          <div className="text-xs mt-2" style={{ color: currentBook.color }}>
            {currentItem.transliteration}
          </div>
        )}
      </motion.div>

      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          className="h-11 w-11 rounded-full flex items-center justify-center cursor-pointer"
          style={{ background: 'var(--qp-accent-soft)', border: '1px solid var(--qp-accent-border)' }}
          onClick={() => playAudio(currentItem?.transliteration || currentItem?.arabic || '', `sebut-${asrCurrentIdx}`)}
          title="Dengar sebutan yang betul"
          aria-label="Dengar sebutan yang betul"
        >
          {playingAudio === `sebut-${asrCurrentIdx}`
            ? <Pause className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} />
            : <Volume2 className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} />
          }
        </button>

        <motion.button
          type="button"
          className="h-16 w-16 rounded-full flex items-center justify-center relative cursor-pointer"
          style={{
            background: asrRecording
              ? 'linear-gradient(135deg, #ef4444, #dc2626)'
              : asrProcessing
                ? 'linear-gradient(135deg, var(--qp-gold), #b8941f)'
                : 'linear-gradient(135deg, var(--qp-gold), #1b6b5a)',
            boxShadow: asrRecording
              ? '0 0 20px rgba(239,68,68,0.4)'
              : asrProcessing
                ? '0 0 20px color-mix(in srgb, var(--qp-gold) 40%, transparent)'
                : '0 0 15px rgba(27,107,90,0.3)',
            color: '#ffffff',
          }}
          onClick={asrRecording ? stopRecording : startRecording}
          disabled={asrProcessing}
          aria-label={asrRecording ? 'Henti rakaman' : 'Mula rakaman'}
          whileTap={{ scale: 0.9 }}
          animate={asrRecording ? {
            scale: [1, 1.1, 1],
            boxShadow: [
              '0 0 15px rgba(239,68,68,0.3)',
              '0 0 30px rgba(239,68,68,0.5)',
              '0 0 15px rgba(239,68,68,0.3)',
            ],
          } : {}}
          transition={asrRecording ? { type: 'tween', duration: 1.2, repeat: Infinity } : {}}
        >
          {asrProcessing ? (
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
              <AlertCircle className="h-6 w-6" />
            </motion.div>
          ) : (
            <Mic className="h-6 w-6" />
          )}

          {asrRecording && (
            <>
              <motion.div
                className="absolute inset-0 rounded-full"
                style={{ border: '2px solid rgba(239,68,68,0.3)' }}
                animate={{ scale: [1, 1.5], opacity: [0.6, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
              <motion.div
                className="absolute inset-0 rounded-full"
                style={{ border: '2px solid rgba(239,68,68,0.2)' }}
                animate={{ scale: [1, 1.8], opacity: [0.4, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 }}
              />
            </>
          )}
        </motion.button>

        <button
          type="button"
          className="h-11 w-11 rounded-full flex items-center justify-center cursor-pointer"
          style={{
            background: asrScore !== null ? 'var(--qp-accent-soft)' : 'var(--qp-card-bg)',
            border: `1px solid ${asrScore !== null ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
          }}
          onClick={asrScore !== null ? goNext : resetAttempt}
          title={asrScore !== null ? 'Seterusnya' : 'Set semula'}
          aria-label={asrScore !== null ? 'Seterusnya' : 'Set semula'}
        >
          {asrScore !== null
            ? <ChevronRight className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} />
            : <RotateCcw className="h-4 w-4" style={{ color: 'var(--qp-text-secondary)' }} />
          }
        </button>
      </div>

      <AnimatePresence>
        {asrRecording && (
          <motion.div className="text-center" initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }}>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
              <motion.div className="h-2 w-2 rounded-full" style={{ background: '#ef4444' }} animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 0.8, repeat: Infinity }} />
              <span className="text-xs" style={{ color: '#ef4444' }}>Merakam... Sila baca dengan kuat</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {asrProcessing && (
          <motion.div className="text-center" initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }}>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full" style={{ background: 'color-mix(in srgb, var(--qp-gold) 10%, transparent)', border: '1px solid color-mix(in srgb, var(--qp-gold) 20%, transparent)' }}>
              <motion.div className="h-2 w-2 rounded-full" style={{ background: 'var(--qp-gold)' }} animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 0.6, repeat: Infinity }} />
              <span className="text-xs" style={{ color: 'var(--qp-gold)' }}>Menganalisis sebutan...</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {asrMicPermission === 'denied' && (
        <div className="rounded-xl p-3 flex items-center gap-3" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
          <div className="h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(239,68,68,0.15)' }}>
            <MicOff className="h-4 w-4" style={{ color: '#ef4444' }} />
          </div>
          <div>
            <div className="text-xs font-semibold" style={{ color: '#ef4444' }}>Mikrofon ditolak</div>
            <div className="text-xs" style={{ color: 'var(--qp-text-secondary, rgba(204,204,204,0.5))' }}>Sila benarkan akses mikrofon dalam tetapan penyemak imbas untuk menggunakan ciri sebutan.</div>
          </div>
        </div>
      )}

      {asrError && asrMicPermission !== 'denied' && (
        <motion.div className="rounded-xl p-3 flex items-center gap-3" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(239,68,68,0.15)' }}>
            <AlertCircle className="h-4 w-4" style={{ color: '#ef4444' }} />
          </div>
          <div>
            <div className="text-xs font-semibold" style={{ color: '#ef4444' }}>Ralat</div>
            <div className="text-xs" style={{ color: 'var(--qp-text-secondary, rgba(204,204,204,0.5))' }}>{asrError}</div>
          </div>
        </motion.div>
      )}

      <AnimatePresence>
        {asrScore !== null && (
          <motion.div initial={{ opacity: 0, y: 20, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -20 }} transition={{ type: 'spring', damping: 20 }}>
            <div className="rounded-2xl p-5 text-center" style={{ background: 'var(--qp-card-bg)', border: `1px solid ${scoreColor}35` }}>
              <div className="flex items-center justify-center gap-5">
                <div className="relative">
                  <svg width="88" height="88" viewBox="0 0 88 88">
                    <circle cx="44" cy="44" r="36" fill="none" stroke="var(--qp-border)" strokeWidth="5" />
                    <motion.circle cx="44" cy="44" r="36" fill="none" stroke={scoreColor} strokeWidth="5" strokeLinecap="round" strokeDasharray={circumference} initial={{ strokeDashoffset: circumference }} animate={{ strokeDashoffset: scoreOffset }} transition={{ duration: 1, ease: 'easeOut' }} transform="rotate(-90 44 44)" />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-bold" style={{ color: scoreColor }}>{asrScore.correct}/{asrScore.total}</span>
                    <span className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>huruf betul</span>
                  </div>
                </div>

                <div className="text-left">
                  <motion.div className="text-lg font-bold mb-1" style={{ color: scoreColor }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.3 }}>
                    {scorePct >= 80 ? 'Bagus!' : scorePct >= 50 ? 'Hampir!' : 'Cuba Lagi!'}
                  </motion.div>
                  <div className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>
                    {scorePct >= 80 ? 'Sebutan anda sangat baik!' : scorePct >= 50 ? 'Teruskan berlatih untuk lebih baik.' : 'Dengar sebutan yang betul dan cuba lagi.'}
                  </div>
                  {scorePct >= 50 && (
                    <motion.div className="flex items-center gap-1 mt-1.5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
                      <Star className="h-3 w-3" style={{ color: 'var(--qp-gold)' }} />
                      <span className="text-xs font-medium" style={{ color: 'var(--qp-gold)' }}>+{scorePct >= 80 ? '15' : '5'} XP</span>
                    </motion.div>
                  )}
                </div>
              </div>

              {asrResult && (
                <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--qp-border)' }}>
                  <div className="text-xs mb-1" style={{ color: 'var(--qp-text-muted)' }}>Anda sebut:</div>
                  <div className="text-lg font-arabic" style={{ color: 'var(--qp-text)', direction: 'rtl' }}>{asrResult}</div>
                </div>
              )}

              {asrScore.details.length > 0 && asrScore.details.length <= 12 && (
                <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--qp-border)' }}>
                  <div className="text-xs mb-2" style={{ color: 'var(--qp-text-secondary)' }}>Ketepatan per-huruf:</div>
                  <div className="flex flex-wrap gap-1.5 justify-center" style={{ direction: 'rtl' }}>
                    {asrScore.details.map((d, i) => (
                      <motion.div key={`detail-${i}`} className="flex flex-col items-center gap-0.5 px-1.5 py-1 rounded-lg" style={{ background: d.match ? 'var(--qp-emerald-soft)' : 'rgba(239,68,68,0.1)', border: `1px solid ${d.match ? 'var(--qp-emerald-border)' : 'rgba(239,68,68,0.25)'}` }} initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + i * 0.06 }}>
                        <span className="text-lg font-arabic" style={{ color: d.match ? 'var(--qp-emerald-text)' : '#e11d48' }}>{d.expected || d.char}</span>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <motion.div className="mt-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
              {scorePct >= 80 ? (
                <div className="rounded-xl p-3 flex items-center gap-3" style={{ background: 'var(--qp-emerald-soft)', border: '1px solid var(--qp-emerald-border)' }}>
                  <div className="h-10 w-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'var(--qp-card-bg)' }}><Check className="h-5 w-5" style={{ color: 'var(--qp-emerald-text)' }} /></div>
                  <div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--qp-emerald-text)' }}>Sebutan Tepat!</div>
                    <div className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>Anda membaca dengan baik. Teruskan!</div>
                  </div>
                </div>
              ) : scorePct < 50 ? (
                <div className="rounded-xl p-3 flex items-center gap-3" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)' }}>
                  <div className="h-10 w-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(239,68,68,0.15)' }}><AlertCircle className="h-5 w-5" style={{ color: '#e11d48' }} /></div>
                  <div>
                    <div className="text-xs font-semibold" style={{ color: '#e11d48' }}>Jangan berputus asa!</div>
                    <div className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>Dengar sebutan yang betul dan cuba sekali lagi.</div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl p-3 flex items-center gap-3" style={{ background: 'var(--qp-accent-soft)', border: '1px solid var(--qp-accent-border)' }}>
                  <div className="h-10 w-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'var(--qp-card-bg)' }}><Star className="h-5 w-5" style={{ color: 'var(--qp-gold)' }} /></div>
                  <div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>Hampir!</div>
                    <div className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>Sedikit lagi untuk mencapai tahap yang baik.</div>
                  </div>
                </div>
              )}

              {asrScore.details.some(d => !d.match && d.expected) && (
                <div className="mt-2 rounded-xl p-3" style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}>
                  <div className="text-xs font-semibold mb-1.5" style={{ color: 'var(--qp-gold)' }}>Petunjuk Makhraj:</div>
                  {asrScore.details.filter(d => !d.match && d.expected).slice(0, 4).map((d, i) => {
                    const makhraj = MAKHRAJ_DATA.find(m => m.letter === d.expected)
                    return makhraj ? (
                      <div key={`tip-${i}`} className="text-xs mb-1" style={{ color: 'var(--qp-text-secondary)' }}>
                        <span className="font-arabic text-sm" style={{ color: 'var(--qp-text)' }}>{d.expected}</span> — {makhraj.name}: {makhraj.makhraj} ({makhraj.group})
                      </div>
                    ) : null
                  })}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between mt-2">
        <button
          type="button"
          className="flex min-h-[44px] items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer"
          style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)', color: 'var(--qp-gold)' }}
          onClick={goPrev}
        >
          <ChevronLeft className="h-3.5 w-3.5" /> Sebelum
        </button>
        <div className="flex items-center gap-1">
          {asrRecording ? (
            <motion.div className="h-2 w-2 rounded-full" style={{ background: '#ef4444' }} animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 0.8, repeat: Infinity }} />
          ) : (
            <Mic className="h-3 w-3" style={{ color: 'var(--qp-text-muted)' }} />
          )}
          <span className="text-xs" style={{ color: 'var(--qp-text-muted)' }}>
            {asrRecording ? 'Merakam...' : asrProcessing ? 'Memproses...' : 'Tekan mikrofon untuk mula'}
          </span>
        </div>
        <button
          type="button"
          className="flex min-h-[44px] items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer"
          style={{ background: `${currentBook.color}18`, border: `1px solid ${currentBook.color}35`, color: currentBook.color }}
          onClick={goNext}
        >
          Seterusnya <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}

export function IqraLatihanView({
  iqraBook, addXp, learningMode, filteredLetters, playingAudio, playAudio,
  practiceMode, setPracticeMode,
}: IqraLatihanViewProps) {
  const [flashcardIdx, setFlashcardIdx] = useState(0)
  const [flashcardFlipped, setFlashcardFlipped] = useState(false)
  const [quizQuestion, setQuizQuestion] = useState<{ letter: string; answer: string; options: string[] } | null>(null)
  const [quizScore, setQuizScore] = useState(0)
  const [matchingPairs, setMatchingPairs] = useState<Array<{ id: number; arabic: string; name: string; matched: boolean }>>([])
  const [selectedMatch, setSelectedMatch] = useState<number | null>(null)
  const [matchScore, setMatchScore] = useState(0)
  const [writingLetter, setWritingLetter] = useState(0)
  const [writingFeedback, setWritingFeedback] = useState<string | null>(null)

  const activeLetters = filteredLetters.length > 0 ? filteredLetters : ENHANCED_LETTERS

  const generateQuiz = useCallback(() => {
    const idx = Math.floor(Math.random() * ENHANCED_LETTERS.length)
    const correct = ENHANCED_LETTERS[idx]
    const options = [correct.name]
    while (options.length < 4) {
      const r = ENHANCED_LETTERS[Math.floor(Math.random() * ENHANCED_LETTERS.length)].name
      if (!options.includes(r)) options.push(r)
    }
    options.sort(() => Math.random() - 0.5)
    setQuizQuestion({ letter: correct.letter, answer: correct.name, options })
  }, [])

  const initMatching = useCallback(() => {
    const subset = ENHANCED_LETTERS.slice(0, 6)
    const pairs = subset.map((l, i) => ({ id: i, arabic: l.letter, name: l.name, matched: false }))
    const shuffled = pairs.toSorted(() => Math.random() - 0.5)
    setMatchingPairs(shuffled)
    setSelectedMatch(null)
    setMatchScore(0)
  }, [])

  useEffect(() => {
    if (practiceMode === 'quiz' && !quizQuestion) {
      const t = setTimeout(generateQuiz, 0)
      return () => clearTimeout(t)
    }
    if (practiceMode === 'matching' && matchingPairs.length === 0) {
      const t = setTimeout(initMatching, 0)
      return () => clearTimeout(t)
    }
  }, [practiceMode, quizQuestion, matchingPairs.length, generateQuiz, initMatching])

  return (
    <div className="pb-10">
      <div className="flex gap-1.5 mb-4 flex-wrap">
        {(['flashcard', 'quiz', 'matching', 'tulis', 'sebut', 'qalqalah', 'speed', 'ikhfa-iqlab', 'lam-jalalah'] as const).map(mode => (
          <button
            key={mode}
            type="button"
            className="min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-medium capitalize whitespace-nowrap cursor-pointer transition-all"
            style={{
              background: practiceMode === mode ? 'var(--qp-accent-soft)' : 'var(--qp-card-bg)',
              color: practiceMode === mode ? 'var(--qp-gold)' : 'var(--qp-text-secondary)',
              border: `1px solid ${practiceMode === mode ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
            }}
            onClick={() => setPracticeMode(mode)}
          >
            {mode === 'tulis' ? 'Tulis' : mode === 'sebut' ? 'Sebut' : mode === 'flashcard' ? 'Kad' : mode === 'quiz' ? 'Kuiz' : mode === 'matching' ? 'Padan' : mode === 'qalqalah' ? 'Qalqalah' : mode === 'speed' ? 'Pantas' : mode === 'ikhfa-iqlab' ? 'Ikhfa/Iqlab' : 'Lam Jalalah'}
          </button>
        ))}
      </div>

      {practiceMode === 'sebut' && (
        <SebutView iqraBook={iqraBook} addXp={addXp} learningMode={learningMode} playingAudio={playingAudio} playAudio={playAudio} />
      )}

      {practiceMode === 'tulis' && (
        <IqraWritingPractice writingLetter={writingLetter} setWritingLetter={setWritingLetter} writingFeedback={writingFeedback} setWritingFeedback={setWritingFeedback} addXp={addXp} filteredLetters={activeLetters} />
      )}

      {practiceMode === 'qalqalah' && (
        <IqraQalqalahPractice playingAudio={playingAudio} playAudio={playAudio} addXp={addXp} />
      )}

      {practiceMode === 'speed' && (
        <IqraSpeedReading iqraBook={iqraBook} playAudio={playAudio} addXp={addXp} />
      )}

      {practiceMode === 'ikhfa-iqlab' && (
        <IqraIkhfaIqlabPractice addXp={addXp} playAudio={playAudio} playingAudio={playingAudio} />
      )}

      {practiceMode === 'lam-jalalah' && (
        <IqraLamJalalahPractice playAudio={playAudio} addXp={addXp} playingAudio={playingAudio} />
      )}

      {practiceMode === 'flashcard' && activeLetters.length > 0 && (
        <div className="flex flex-col items-center">
          <div className="text-xs mb-2" style={{ color: 'var(--qp-text-secondary)' }}>{flashcardIdx + 1} / {activeLetters.length}</div>
          <motion.div
            className="w-full max-w-[280px] aspect-[3/2] rounded-2xl flex flex-col items-center justify-center cursor-pointer"
            style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}
            onClick={() => setFlashcardFlipped(!flashcardFlipped)}
            layout
          >
            <AnimatePresence mode="wait">
              {!flashcardFlipped ? (
                <motion.div key="front" className="flex flex-col items-center" initial={{ rotateY: 0 }} animate={{ rotateY: 0 }} exit={{ rotateY: 90 }} transition={{ duration: 0.15 }}>
                  <span className="text-5xl" style={{ color: 'var(--qp-text)' }}>{activeLetters[flashcardIdx]?.letter}</span>
                </motion.div>
              ) : (
                <motion.div key="back" className="flex flex-col items-center gap-2" initial={{ rotateY: -90 }} animate={{ rotateY: 0 }} transition={{ duration: 0.15 }}>
                  <span className="text-2xl font-semibold" style={{ color: 'var(--qp-gold)' }}>{activeLetters[flashcardIdx]?.name}</span>
                  <span className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>{activeLetters[flashcardIdx]?.nameMs}</span>
                  <button
                    type="button"
                    className="mt-2 flex h-10 w-10 items-center justify-center rounded-full cursor-pointer"
                    style={{ background: 'var(--qp-accent-soft)', border: '1px solid var(--qp-accent-border)' }}
                    aria-label="Dengar sebutan huruf"
                    onClick={(e) => { e.stopPropagation(); playAudio(activeLetters[flashcardIdx]?.name || '', `fc-${flashcardIdx}`) }}
                  >
                    <Volume2 className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
          <div className="flex gap-3 mt-3">
            <button
              type="button"
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-medium cursor-pointer"
              style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)', color: 'var(--qp-gold)' }}
              onClick={() => { setFlashcardIdx(prev => (prev - 1 + activeLetters.length) % activeLetters.length); setFlashcardFlipped(false) }}
            >
              ← Sebelum
            </button>
            <button
              type="button"
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-medium cursor-pointer"
              style={{ background: 'var(--qp-accent-soft)', border: '1px solid var(--qp-accent-border)', color: 'var(--qp-gold)' }}
              onClick={() => { setFlashcardIdx(prev => (prev + 1) % activeLetters.length); setFlashcardFlipped(false) }}
            >
              Seterusnya →
            </button>
          </div>
        </div>
      )}

      {practiceMode === 'quiz' && quizQuestion && (
        <div className="flex flex-col items-center">
          <div className="text-5xl mb-4" style={{ color: 'var(--qp-text)' }}>{quizQuestion.letter}</div>
          <div className="text-xs mb-3" style={{ color: 'var(--qp-text-secondary)' }}>Apakah nama huruf ini?</div>
          <div className="grid grid-cols-2 gap-2.5 w-full max-w-[320px]">
            {quizQuestion.options.map((opt, i) => (
              <motion.button
                key={i}
                type="button"
                className="min-h-[44px] py-3 rounded-xl text-xs font-medium cursor-pointer"
                style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)', color: 'var(--qp-text)' }}
                whileTap={{ scale: 0.95 }}
                onClick={() => { if (opt === quizQuestion.answer) { setQuizScore(prev => prev + 1); addXp(10) } generateQuiz() }}
              >
                {opt}
              </motion.button>
            ))}
          </div>
          <div className="mt-3 text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>Skor: {quizScore}</div>
        </div>
      )}

      {practiceMode === 'matching' && matchingPairs.length > 0 && (
        <div>
          <div className="text-center mb-3"><span className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>Padankan huruf dengan nama — Skor: {matchScore}</span></div>
          <div className="grid grid-cols-3 gap-2">
            {matchingPairs.map(pair => (
              <motion.button
                key={pair.id}
                type="button"
                className="min-h-[60px] py-3 rounded-xl text-center cursor-pointer"
                style={{
                  background: pair.matched ? 'var(--qp-emerald-soft)' : selectedMatch === pair.id ? 'var(--qp-accent-soft)' : 'var(--qp-card-bg)',
                  border: `1px solid ${pair.matched ? 'var(--qp-emerald-border)' : selectedMatch === pair.id ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
                  opacity: pair.matched ? 0.5 : 1,
                }}
                disabled={pair.matched}
                onClick={() => {
                  if (selectedMatch === null) { setSelectedMatch(pair.id) }
                  else if (selectedMatch === pair.id) { setSelectedMatch(null) }
                  else {
                    const selected = matchingPairs.find(p => p.id === selectedMatch)
                    if (selected?.arabic === pair.arabic || selected?.name === pair.name) {
                      setMatchingPairs(prev => prev.map(p => p.id === selectedMatch || p.id === pair.id ? { ...p, matched: true } : p))
                      setMatchScore(prev => prev + 1)
                      addXp(5)
                    }
                    setSelectedMatch(null)
                  }
                }}
              >
                <span className="text-xl" style={{ color: 'var(--qp-text)', direction: 'rtl' }}>{pair.arabic}</span>
                <span className="text-xs block mt-1" style={{ color: 'var(--qp-text-secondary)' }}>{pair.name}</span>
              </motion.button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

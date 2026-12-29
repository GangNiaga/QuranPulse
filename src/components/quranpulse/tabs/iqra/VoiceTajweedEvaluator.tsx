'use client'

import React, { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Mic, MicOff, RefreshCw, CheckCircle2, AlertTriangle,
  XCircle, Info, Sparkles, Award,
} from 'lucide-react'
import type { WordEvaluation } from '@/lib/asr-types'
import { apiUrl } from '@/lib/api-client'
import {
  getSupportedAudioMimeType,
  createSafeAudioBlob,
  isMediaRecorderSupported,
} from '@/lib/media-recorder-utils'

const MAX_AUDIO_BYTES = 3.5 * 1024 * 1024

export interface VoiceTajweedEvaluatorProps {
  expectedText?: string
  title?: string
  subtitle?: string
  onEvaluationComplete?: (score: number, evaluations: WordEvaluation[]) => void
  onAddXp?: (amount: number) => void
}

export function VoiceTajweedEvaluator({
  expectedText = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
  title = 'Semakan Padanan Teks Bacaan (Bukan Penilaian Tajwid Akustik)',
  subtitle = 'Bantuan semakan padanan teks daripada transkripsi suara (ASR). Sila bertalaqqi bersama guru bertauliah untuk pengesahan tajwid dan makhraj.',
  onEvaluationComplete,
  onAddXp,
}: VoiceTajweedEvaluatorProps) {
  const [isRecording, setIsRecording] = useState(false)
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [evaluations, setEvaluations] = useState<WordEvaluation[] | null>(null)
  const [overallScore, setOverallScore] = useState<number | null>(null)
  const [selectedWord, setSelectedWord] = useState<WordEvaluation | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [recordingTime, setRecordingTime] = useState(0)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (mediaRecorderRef.current?.state === 'recording') {
        try { mediaRecorderRef.current.stop() } catch { /* ignore */ }
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
      }
    }
  }, [])

  const processAudio = async (audioBlob: Blob, extension: string) => {
    if (audioBlob.size > MAX_AUDIO_BYTES) {
      setErrorMessage('Saiz rakaman melebihi had 3.5 MB. Sila rakam semula dengan lebih ringkas.')
      return
    }
    setIsEvaluating(true)
    setErrorMessage(null)
    try {
      const formData = new FormData()
      formData.append('file', audioBlob, `rec.${extension}`)
      formData.append('expectedText', expectedText)

      const res = await fetch(apiUrl('/api/asr'), {
        method: 'POST',
        body: formData,
      })

      let data: {
        success?: boolean
        wordEvaluations?: WordEvaluation[]
        overallScore?: number
        error?: string
      } = {}
      try {
        data = await res.json()
      } catch {
        data = {}
      }

      if (res.status === 503) {
        setErrorMessage(
          data.error ||
          'Perkhidmatan transkripsi suara buat sementara waktu tidak tersedia. Sila semak bacaan secara bertalaqqi bersama guru bertauliah.'
        )
        return
      }

      if (!res.ok || !data.success || !Array.isArray(data.wordEvaluations)) {
        setErrorMessage(data.error || `Gagal menilai audio (HTTP ${res.status}). Sila cuba lagi.`)
        return
      }

      const score = typeof data.overallScore === 'number' ? data.overallScore : 0
      setEvaluations(data.wordEvaluations)
      setOverallScore(score)
      onEvaluationComplete?.(score, data.wordEvaluations)
      if (onAddXp && score >= 80) {
        onAddXp(20)
      }
    } catch {
      setErrorMessage('Ralat rangkaian semasa memproses audio. Sila cuba lagi.')
    } finally {
      setIsEvaluating(false)
    }
  }

  const startRecording = async () => {
    setErrorMessage(null)
    setEvaluations(null)
    setOverallScore(null)
    setSelectedWord(null)
    audioChunksRef.current = []

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || !isMediaRecorderSupported()) {
      setErrorMessage('Pelayar ini tidak menyokong rakaman mikrofon (MediaRecorder).')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const selectedMime = getSupportedAudioMimeType()
      const mediaRecorder = selectedMime
        ? new MediaRecorder(stream, { mimeType: selectedMime })
        : new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = async () => {
        if (timerRef.current) {
          clearInterval(timerRef.current)
          timerRef.current = null
        }
        stream.getTracks().forEach(track => track.stop())
        streamRef.current = null
        const { blob: audioBlob, extension } = createSafeAudioBlob(
          audioChunksRef.current,
          mediaRecorder.mimeType || selectedMime
        )
        if (audioBlob.size === 0) {
          setErrorMessage('Tiada audio dirakam. Sila cuba lagi.')
          return
        }
        await processAudio(audioBlob, extension)
      }

      mediaRecorder.start()
      setIsRecording(true)
      setRecordingTime(0)

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1)
      }, 1000)
    } catch (err) {
      const isDenied = err instanceof DOMException && err.name === 'NotAllowedError'
      setErrorMessage(
        isDenied
          ? 'Akses mikrofon ditolak. Sila benarkan kebenaran mikrofon dalam tetapan pelayar.'
          : 'Mikrofon tidak dapat diakses pada peranti ini.'
      )
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
    }
  }

  const resetEvaluator = () => {
    setEvaluations(null)
    setOverallScore(null)
    setSelectedWord(null)
    setErrorMessage(null)
    setRecordingTime(0)
  }

  const greenCount = evaluations?.filter(e => e.status === 'green').length || 0
  const yellowCount = evaluations?.filter(e => e.status === 'yellow').length || 0
  const redCount = evaluations?.filter(e => e.status === 'red').length || 0

  return (
    <div className="w-full rounded-2xl p-5 border border-white/10 bg-[#0d0d12] shadow-2xl text-slate-100 space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#d4af37]/10 border border-[#d4af37]/30 text-[#d4af37]">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              {title}
            </h3>
            <p className="text-xs text-slate-400">{subtitle}</p>
          </div>
        </div>

        {/* Color Legend */}
        <div className="flex items-center gap-2 text-xs font-medium bg-zinc-900/80 p-2 rounded-xl border border-white/10 self-start sm:self-auto">
          <div className="flex items-center gap-1 text-emerald-400">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Padan (≥85%)
          </div>
          <div className="flex items-center gap-1 text-amber-400">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Hampir (60-84%)
          </div>
          <div className="flex items-center gap-1 text-rose-400">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Semak (&lt;60%)
          </div>
        </div>
      </div>

      {/* Honest Disclaimer: Text Matching Only — Not Certified Acoustic Tajwid */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2.5 leading-relaxed">
        <Info className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
        <div>
          <strong className="text-amber-300">Semakan Padanan Teks Bacaan (Bukan Penilaian Tajwid Akustik):</strong>{' '}
          Skor dan sorotan warna adalah anggaran padanan teks normalisasi daripada transkripsi suara semata-mata — bukan penggredan tajwid akustik bertauliah. Sentiasa bertalaqqi dan semak bacaan bersama <strong>guru bertauliah</strong>.
        </div>
      </div>

      {/* Main Recitation & Word Highlighting Box */}
      <div className="relative rounded-2xl p-6 bg-zinc-950 border border-white/10 min-h-[140px] flex flex-col items-center justify-center gap-5 text-center">
        <div className="flex flex-wrap justify-center items-center gap-3 leading-loose py-2" dir="rtl">
          {evaluations && evaluations.length > 0 ? (
            evaluations.map((item, idx) => {
              const isSelected = selectedWord?.wordIndex === item.wordIndex
              return (
                <motion.button
                  key={`${item.wordIndex}-${idx}`}
                  onClick={() => setSelectedWord(item)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.96 }}
                  className={`relative px-4 py-2.5 rounded-xl font-arabic text-2xl sm:text-3xl transition-all cursor-pointer border ${
                    item.status === 'green'
                      ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/60'
                      : item.status === 'yellow'
                        ? 'bg-amber-950/40 text-amber-300 border-amber-500/60'
                        : 'bg-rose-950/40 text-rose-300 border-rose-500/60'
                  } ${isSelected ? 'ring-2 ring-[#d4af37] ring-offset-2 ring-offset-zinc-950' : ''}`}
                >
                  <span>{item.word}</span>
                  <span
                    className={`block mt-1 text-xs font-sans font-bold px-1.5 py-0.5 rounded-md text-center ${
                      item.status === 'green'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : item.status === 'yellow'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                    }`}
                  >
                    {item.accuracy}%
                  </span>
                </motion.button>
              )
            })
          ) : (
            expectedText.split(/\s+/).map((word, idx) => (
              <span
                key={idx}
                className="px-3 py-1.5 rounded-xl font-arabic text-2xl sm:text-3xl text-slate-100 bg-zinc-900 border border-white/10"
              >
                {word}
              </span>
            ))
          )}
        </div>

        {isRecording && (
          <div className="flex items-center gap-3 text-rose-300 text-xs font-semibold bg-rose-950/50 px-4 py-2 rounded-full border border-rose-500/40 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            Merakam Sebutan... {recordingTime}s
          </div>
        )}

        {isEvaluating && (
          <div className="flex items-center gap-2 text-[#d4af37] text-xs font-semibold">
            <RefreshCw className="w-4 h-4 animate-spin" />
            Menghantar audio ke enjin ASR untuk penilaian...
          </div>
        )}
      </div>

      {/* Control Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {!isRecording ? (
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={startRecording}
            disabled={isEvaluating}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#d4af37] hover:bg-[#e5c158] text-black font-semibold text-xs transition-all disabled:opacity-50"
          >
            <Mic className="w-4 h-4" />
            Rakam Suara
          </motion.button>
        ) : (
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={stopRecording}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition-all"
          >
            <MicOff className="w-4 h-4" />
            Henti &amp; Nilai
          </motion.button>
        )}

        {(evaluations || errorMessage) && (
          <button
            onClick={resetEvaluator}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-white/10 text-xs transition-all"
            title="Sifar Semula"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sifar Semula
          </button>
        )}
      </div>

      {/* Honest Error / Unconfigured Alert */}
      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/40 text-amber-200 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
          <span className="leading-relaxed">{errorMessage}</span>
        </div>
      )}

      {/* Results & Detailed Analytics */}
      {evaluations && overallScore !== null && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4 pt-3 border-t border-white/10"
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-zinc-900 border border-[#d4af37]/30 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-zinc-400">Padanan Teks</p>
                <p className="text-2xl font-black text-[#d4af37]">{overallScore}%</p>
                <span className="text-xs text-emerald-400 font-medium">
                  {overallScore >= 85 ? 'Padanan Tinggi' : overallScore >= 60 ? 'Sederhana' : 'Perlu Semakan Guru'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#d4af37]/15 text-[#d4af37]">
                <Award className="w-6 h-6" />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-emerald-400">Tepat</p>
                <p className="text-xl font-bold text-emerald-300">{greenCount} Perkataan</p>
                <span className="text-xs text-emerald-500 font-medium">≥85%</span>
              </div>
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            </div>

            <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/30 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-amber-400">Kurang Tepat</p>
                <p className="text-xl font-bold text-amber-300">{yellowCount} Perkataan</p>
                <span className="text-xs text-amber-500 font-medium">60-84%</span>
              </div>
              <AlertTriangle className="w-5 h-5 text-amber-400" />
            </div>

            <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/30 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-rose-400">Perlu Diperbaiki</p>
                <p className="text-xl font-bold text-rose-300">{redCount} Perkataan</p>
                <span className="text-xs text-rose-500 font-medium">&lt;60%</span>
              </div>
              <XCircle className="w-5 h-5 text-rose-400" />
            </div>
          </div>

          {selectedWord && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-4 rounded-xl bg-zinc-900 border border-white/10 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="font-arabic text-3xl text-[#d4af37] px-3 py-1 rounded-lg bg-zinc-950 border border-white/10" dir="rtl">
                    {selectedWord.word}
                  </span>
                  <div>
                    <span
                      className={`inline-block text-xs font-bold px-2 py-0.5 rounded-full border ${
                        selectedWord.status === 'green'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : selectedWord.status === 'yellow'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      }`}
                    >
                      {selectedWord.feedback} ({selectedWord.accuracy}%)
                    </span>
                    <p className="text-xs text-zinc-400 mt-1">
                      Hukum: <strong className="text-zinc-200">{selectedWord.tajweedRule}</strong>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedWord(null)}
                  className="text-xs text-zinc-400 hover:text-white"
                >
                  Tutup
                </button>
              </div>

              <div className="p-3 rounded-lg bg-zinc-950 text-xs text-zinc-300 border border-white/10 space-y-1">
                <p className="font-semibold text-[#d4af37] flex items-center gap-1">
                  <Info className="w-3.5 h-3.5" /> Nota Makhraj:
                </p>
                <p className="leading-relaxed text-zinc-300">{selectedWord.makhrajDetail}</p>
              </div>
            </motion.div>
          )}
        </motion.div>
      )}
    </div>
  )
}

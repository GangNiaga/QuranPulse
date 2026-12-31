'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { GraduationCap, X, Send, Mic, MicOff, AlertTriangle } from 'lucide-react'
import type { ChatMsg } from '../types'
import {
  getSupportedAudioMimeType,
  createSafeAudioBlob,
  isMediaRecorderSupported,
} from '@/lib/media-recorder-utils'
import { apiUrl } from '@/lib/api-client'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

const MAX_AUDIO_BYTES = 3.5 * 1024 * 1024

interface IqraAITutorModalProps {
  show: boolean
  onClose: () => void
  playAudio: (text: string, id: string, speed?: number) => void
}

type SpeechRecognitionLike = {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((e: { error?: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

export function IqraAITutorModal({ show, onClose }: IqraAITutorModalProps) {
  const [aiMessages, setAiMessages] = useState<ChatMsg[]>([])
  const [aiInput, setAiInput] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null)
  const [voiceError, setVoiceError] = useState<string | null>(null)

  const chatEndRef = useRef<HTMLDivElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [aiMessages])

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current?.state === 'recording') {
        try { mediaRecorderRef.current.stop() } catch { /* ignore */ }
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop())
      }
      if (recognitionRef.current) {
        try { recognitionRef.current.abort() } catch { /* ignore */ }
      }
    }
  }, [])

  const tryBrowserSpeechFallback = useCallback(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike
      webkitSpeechRecognition?: new () => SpeechRecognitionLike
    }
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition
    if (!Recognition) {
      setVoiceError('Enjin ASR (/api/asr) tidak tersedia dan pelayar tidak menyokong Web Speech API.')
      return
    }

    try {
      const recognition = new Recognition()
      recognition.lang = 'ms-MY'
      recognition.interimResults = false
      recognition.maxAlternatives = 1
      recognitionRef.current = recognition
      setIsRecording(true)
      setVoiceStatus('Fallback: Pengecaman Suara Pelayar (Web Speech)')
      setVoiceError(null)

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim()
        if (transcript) {
          setAiInput(prev => (prev ? `${prev} ${transcript}` : transcript))
        }
        setIsRecording(false)
      }
      recognition.onerror = () => {
        setIsRecording(false)
        setVoiceError('Gagal mengecam suara melalui pelayar. Sila taip soalan anda.')
      }
      recognition.onend = () => {
        setIsRecording(false)
      }
      recognition.start()
    } catch {
      setIsRecording(false)
      setVoiceError('Pengecaman suara pelayar gagal dimulakan.')
    }
  }, [])

  const toggleVoiceInput = useCallback(async () => {
    setVoiceError(null)
    if (isRecording) {
      if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop()
      }
      if (recognitionRef.current) {
        try { recognitionRef.current.stop() } catch { /* ignore */ }
      }
      setIsRecording(false)
      return
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || !isMediaRecorderSupported()) {
      setVoiceError('Rakaman audio pelayar (MediaRecorder) tidak disokong pada peranti ini.')
      tryBrowserSpeechFallback()
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const selectedMime = getSupportedAudioMimeType()
      const recorder = selectedMime
        ? new MediaRecorder(stream, { mimeType: selectedMime })
        : new MediaRecorder(stream)
      mediaRecorderRef.current = recorder
      chunksRef.current = []

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop())
        streamRef.current = null
        setIsRecording(false)

        const { blob, extension } = createSafeAudioBlob(
          chunksRef.current,
          recorder.mimeType || selectedMime
        )
        if (blob.size === 0) return
        if (blob.size > MAX_AUDIO_BYTES) {
          setVoiceError('Saiz rakaman melebihi had 3.5 MB. Sila rakam semula dengan lebih ringkas.')
          return
        }

        setIsTranscribing(true)
        setVoiceStatus(null)
        try {
          const formData = new FormData()
          formData.append('file', blob, `rec.${extension}`)

          const res = await fetch(apiUrl('/api/asr'), {
            method: 'POST',
            body: formData,
          })

          const data = await res.json().catch(() => ({}))
          const transcribed =
            typeof data.transcribedText === 'string' && data.transcribedText.trim().length > 0
              ? data.transcribedText.trim()
              : typeof data.text === 'string' && data.text.trim().length > 0
                ? data.text.trim()
                : ''
          if (res.ok && data.success && transcribed) {
            setAiInput(prev => (prev ? `${prev} ${transcribed}` : transcribed))
            setVoiceStatus('Transkripsi melalui /api/asr')
          } else if (res.status === 503) {
            setVoiceError(data.error || 'Enjin ASR pelayan belum dikonfigurasi (503). Anda boleh tekan mikrofon lagi untuk cuba Web Speech pelayar.')
          } else {
            setVoiceError(data.error || `Transkripsi gagal (HTTP ${res.status}).`)
          }
        } catch {
          setVoiceError('Gagal menghubungi /api/asr. Sila taip soalan anda.')
        } finally {
          setIsTranscribing(false)
        }
      }

      recorder.start()
      setIsRecording(true)
      setVoiceStatus('Merakam audio untuk /api/asr...')
    } catch (err) {
      const denied = err instanceof DOMException && err.name === 'NotAllowedError'
      setVoiceError(
        denied
          ? 'Kebenaran mikrofon ditolak. Sila benarkan akses mikrofon dalam pelayar.'
          : 'Tidak dapat mengakses mikrofon.'
      )
    }
  }, [isRecording, tryBrowserSpeechFallback])

  const sendAI = useCallback(async () => {
    if (!aiInput.trim() || aiLoading) return
    const msg = aiInput.trim()
    const quota = useQuranPulseStore.getState().recordDailyAiUsage()
    if (!quota.allowed) {
      setAiInput('')
      setAiMessages(prev => [
        ...prev,
        { role: 'user', text: msg },
        {
          role: 'ai',
          text: `Kuota AI harian habis (${quota.limit}/hari). Sokong kami untuk tanpa had.`,
        },
      ])
      return
    }
    setAiInput('')
    setAiMessages(prev => [...prev, { role: 'user', text: msg }])
    setAiLoading(true)
    try {
      const res = await fetch(apiUrl('/api/ustaz-ai'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `[Guru Iqra] ${msg}`,
          persona: 'ustazah',
          depth: 'ringkas',
          history: aiMessages.slice(-6).map(m => ({
            role: m.role === 'ai' ? 'assistant' : 'user',
            content: m.text,
          })),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setAiMessages(prev => [
          ...prev,
          {
            role: 'ai',
            text: data.error || `Guru AI tidak tersedia buat masa ini (HTTP ${res.status}).`,
          },
        ])
      } else {
        setAiMessages(prev => [
          ...prev,
          { role: 'ai', text: data.response || 'Tiada jawapan dikembalikan oleh pelayan.' },
        ])
      }
    } catch {
      setAiMessages(prev => [
        ...prev,
        { role: 'ai', text: 'Ralat rangkaian: Guru AI tidak dapat dihubungi sekarang.' },
      ])
    } finally {
      setAiLoading(false)
    }
  }, [aiInput, aiLoading, aiMessages])

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
          <motion.div
            className="relative w-full max-w-lg sm:max-w-xl md:max-w-2xl rounded-t-2xl flex flex-col bg-[var(--qp-card-bg)] border border-[var(--qp-border)] pb-[env(safe-area-inset-bottom)] shadow-2xl"
            style={{ maxHeight: '76vh' }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25 }}
          >
            <div className="px-4 py-3 flex items-center justify-between border-b border-[var(--qp-border)]">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--qp-accent-soft)] border border-[var(--qp-accent-border)]">
                  <GraduationCap className="h-4 w-4 text-[var(--qp-gold)]" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[var(--qp-text)]">Tanya Cikgu</div>
                  <div className="text-xs text-[var(--qp-text-secondary)]">Guru Iqra AI</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup modal"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--qp-text-secondary)] hover:bg-[var(--qp-surface-subtle)] hover:text-[var(--qp-text)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 qp-scroll" style={{ maxHeight: '42vh' }}>
              {aiMessages.length === 0 && (
                <div className="text-center py-4">
                  <div className="text-xs text-[var(--qp-text-secondary)]">Tanya apa-apa tentang tajwid, harakat, atau Iqra</div>
                  <div className="flex flex-wrap gap-2 mt-3 justify-center">
                    {['Apa itu Idgham?', 'Bila guna Mad Wajib?', 'Cara baca Tanwin', 'Apa itu Qalqalah?'].map(q => (
                      <button
                        key={q}
                        type="button"
                        className="min-h-[40px] px-3 py-1.5 rounded-full text-xs bg-[var(--qp-bg-medium)] text-[var(--qp-gold)] border border-[var(--qp-accent-border)] cursor-pointer"
                        onClick={() => setAiInput(q)}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {aiMessages.map((msg, i) => (
                <motion.div
                  key={i}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div
                    className={`max-w-[82%] rounded-xl px-3 py-2 text-xs text-[var(--qp-text)] border ${
                      msg.role === 'user'
                        ? 'bg-[var(--qp-accent-soft)] border-[var(--qp-accent-border)]'
                        : 'bg-[var(--qp-bg-medium)] border-[var(--qp-border)]'
                    }`}
                  >
                    {msg.text}
                  </div>
                </motion.div>
              ))}

              {aiLoading && (
                <div className="flex gap-1 px-3 py-2">
                  {[0, 1, 2].map(i => (
                    <motion.div
                      key={i}
                      className="h-2 w-2 rounded-full bg-[var(--qp-gold)]"
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ type: 'tween', duration: 1, repeat: Infinity, delay: i * 0.2 }}
                    />
                  ))}
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {(voiceStatus || voiceError) && (
              <div className="px-3 pb-1 space-y-1">
                {voiceStatus && (
                  <p className="text-xs text-[var(--qp-gold)] px-2">{voiceStatus}</p>
                )}
                {voiceError && (
                  <div className="flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--qp-warn-bg)] border border-[var(--qp-warn-border)] text-xs text-[var(--qp-warn-text)]">
                    <AlertTriangle className="h-3.5 w-3.5 text-[var(--qp-warn-text)] shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <span>{voiceError}</span>
                      {voiceError.includes('503') && (
                        <button
                          type="button"
                          className="ml-2 underline font-semibold text-[var(--qp-gold)] cursor-pointer"
                          onClick={tryBrowserSpeechFallback}
                        >
                          Cuba Web Speech
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="px-3 py-3 flex items-center gap-2 border-t border-[var(--qp-border)]">
              <button
                type="button"
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                  isRecording
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-500'
                    : 'bg-[var(--qp-bg-medium)] border-[var(--qp-border)] text-[var(--qp-gold)]'
                }`}
                onClick={toggleVoiceInput}
                disabled={isTranscribing}
                aria-label={isRecording ? 'Henti rakaman' : 'Rakam soalan (ASR)'}
                title={isRecording ? 'Henti rakaman' : 'Rakam soalan (ASR)'}
              >
                {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <input
                className="min-h-[44px] flex-1 rounded-xl px-3 py-2 text-xs outline-none text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] bg-[var(--qp-bg-medium)] border border-[var(--qp-border)] focus:border-[var(--qp-accent-border)]"
                placeholder={isTranscribing ? 'Menranskrip audio...' : 'Tanya soalan...'}
                value={aiInput}
                onChange={e => setAiInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendAI()}
              />
              <button
                type="button"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--qp-accent-soft)] border border-[var(--qp-accent-border)] text-[var(--qp-gold)] disabled:opacity-40 cursor-pointer"
                onClick={sendAI}
                disabled={aiLoading || !aiInput.trim()}
                aria-label="Hantar soalan"
                title="Hantar"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}


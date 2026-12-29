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
          if (res.ok && data.success && data.text) {
            setAiInput(prev => (prev ? `${prev} ${data.text}` : data.text))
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
          className="fixed inset-0 z-50 flex items-end justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/70" onClick={onClose} />
          <motion.div
            className="relative w-full max-w-lg sm:max-w-xl md:max-w-2xl rounded-t-2xl flex flex-col bg-[#0d0d12] border border-white/15"
            style={{ maxHeight: '72vh' }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25 }}
          >
            <div className="px-4 py-3 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full flex items-center justify-center bg-[#d4af37]/15 border border-[#d4af37]/30">
                  <GraduationCap className="h-4 w-4 text-[#d4af37]" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">Tanya Cikgu</div>
                  <div className="text-xs text-zinc-400">Guru Iqra AI</div>
                </div>
              </div>
              <button onClick={onClose} aria-label="Tutup modal">
                <X className="h-5 w-5 text-zinc-400 hover:text-white" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 qp-scroll" style={{ maxHeight: '42vh' }}>
              {aiMessages.length === 0 && (
                <div className="text-center py-4">
                  <div className="text-xs text-zinc-300">Tanya apa-apa tentang tajwid, harakat, atau Iqra</div>
                  <div className="flex flex-wrap gap-1.5 mt-3 justify-center">
                    {['Apa itu Idgham?', 'Bila guna Mad Wajib?', 'Cara baca Tanwin', 'Apa itu Qalqalah?'].map(q => (
                      <button
                        key={q}
                        className="px-2.5 py-1 rounded-full text-xs bg-zinc-900 text-[#d4af37] border border-[#d4af37]/25"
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
                    className={`max-w-[82%] rounded-xl px-3 py-2 text-xs text-white border ${
                      msg.role === 'user'
                        ? 'bg-[#d4af37]/20 border-[#d4af37]/30'
                        : 'bg-zinc-900 border-white/10'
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
                      className="h-2 w-2 rounded-full bg-[#d4af37]"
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
                  <p className="text-xs text-[#d4af37] px-2">{voiceStatus}</p>
                )}
                {voiceError && (
                  <div className="flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-950/50 border border-amber-500/30 text-xs text-amber-200">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <span>{voiceError}</span>
                      {voiceError.includes('503') && (
                        <button
                          className="ml-2 underline text-[#d4af37]"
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

            <div className="px-3 py-2.5 flex items-center gap-2 border-t border-white/10">
              <button
                className={`p-2 rounded-lg border transition-colors ${
                  isRecording
                    ? 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                    : 'bg-zinc-900 border-white/10 text-[#d4af37]'
                }`}
                onClick={toggleVoiceInput}
                disabled={isTranscribing}
                title={isRecording ? 'Henti rakaman' : 'Rakam soalan (ASR)'}
              >
                {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <input
                className="flex-1 rounded-lg px-3 py-2 text-xs outline-none text-white bg-zinc-900 border border-white/10 focus:border-[#d4af37]/50"
                placeholder={isTranscribing ? 'Menranskrip audio...' : 'Tanya soalan...'}
                value={aiInput}
                onChange={e => setAiInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendAI()}
              />
              <button
                className="p-2 rounded-lg bg-[#d4af37]/20 border border-[#d4af37]/30 text-[#d4af37] disabled:opacity-40"
                onClick={sendAI}
                disabled={aiLoading || !aiInput.trim()}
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

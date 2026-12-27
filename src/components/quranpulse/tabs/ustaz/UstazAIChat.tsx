'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Send, Bot, User, Trash2, Volume2, VolumeX, Mic, MicOff,
  Sparkles, AlertCircle, Globe, ChevronDown, ChevronUp,
  Copy, BookMarked, ShieldCheck, X, Cpu, Layers,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useOpenClaw } from '@/hooks/useOpenClaw'
import { useAudioElement } from '@/hooks/audio/useAudioElement'
import { useMediaStreamGuard } from '@/hooks/audio/useMediaStreamGuard'
import {
  PERSONAS,
  SUGGESTION_CHIPS,
  DEPTH_OPTIONS,
  type ChatMessage,
  type ChatMode,
  type ChatDepth,
  type FatwaCitation,
} from './types'
import { getAllFatwas, type FatwaItem } from '@/lib/fatwa-db'
import {
  getSupportedAudioMimeType,
  createSafeAudioBlob,
  isMediaRecorderSupported,
} from '@/lib/media-recorder-utils'

const MAX_AUDIO_BYTES = 3.5 * 1024 * 1024

const STORAGE_KEY = 'qp-ustaz-chat-history'

interface UstazAIChatProps {
  initialPersona?: string
  initialMode?: ChatMode
  onMessageSent?: (msg: string) => void
}

function loadStoredHistory(): ChatMessage[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(m => m && typeof m.content === 'string' && typeof m.role === 'string')
      .map(m => ({
        ...m,
        timestamp: m.timestamp ? new Date(m.timestamp) : new Date(),
      }))
  } catch {
    return []
  }
}

export function UstazAIChat({
  initialPersona = 'ustaz',
  initialMode = 'classic',
  onMessageSent,
}: UstazAIChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [hydrated, setHydrated] = useState(false)
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [activePersona, setActivePersona] = useState(initialPersona)
  const [chatMode, setChatMode] = useState<ChatMode>(initialMode)
  const [depth, setDepth] = useState<ChatDepth>('ringkas')
  const [error, setError] = useState<string | null>(null)

  const [webSearchEnabled, setWebSearchEnabled] = useState(false)
  const [fatwaDbEnabled, setFatwaDbEnabled] = useState(true)
  const [toolsPanelOpen, setToolsPanelOpen] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null)
  const [selectedFatwaModal, setSelectedFatwaModal] = useState<FatwaItem | null>(null)

  const {
    isOnline,
    sendMessage: ocSendMessage,
    generateMedia,
    webSearch,
  } = useOpenClaw(chatMode === 'openclaw')

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const { playAudio, stopAudio } = useAudioElement()
  const { streamRef, mediaRecorderRef, stopTracks } = useMediaStreamGuard()

  const { addXp } = useQuranPulseStore()

  // Hydrate persisted chat history on client
  useEffect(() => {
    const stored = loadStoredHistory()
    const t = setTimeout(() => {
      if (stored.length > 0) setMessages(stored)
      setHydrated(true)
    }, 0)
    return () => clearTimeout(t)
  }, [])

  // Persist chat history whenever messages change after hydration
  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-50)))
    } catch {
      // ignore storage quota errors
    }
  }, [messages, hydrated])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = useCallback(async () => {
    if (!input.trim() || isLoading) return

    const userText = input.trim()
    const userMessage: ChatMessage = {
      id: `${Date.now()}-u`,
      role: 'user',
      content: userText,
      timestamp: new Date(),
      persona: activePersona,
      depth,
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)
    setError(null)
    onMessageSent?.(userText)

    try {
      // 1. OpenClaw mode when user explicitly chooses it and gateway is online
      if (chatMode === 'openclaw') {
        if (!isOnline) {
          throw new Error('Mod OpenClaw tidak tersedia kerana gateway OpenClaw offline. Tukar ke mod Classic atau semak sambungan gateway.')
        }

        const agentMap: Record<string, string> = {
          ustaz: 'ustaz-azhar',
          ustazah: 'ustazah-aishah',
          'ustaz-zak': 'ustaz-zak',
        }
        const agentId = agentMap[activePersona] || 'ustaz-azhar'

        const isImageReq = userText.toLowerCase().includes('jana seni') || userText.toLowerCase().includes('khat islam')
        const isVideoReq = userText.toLowerCase().includes('jana video')
        const isMusicReq = userText.toLowerCase().includes('jana nasyid')

        let ocResult: Record<string, unknown> | null = null
        if (isImageReq) {
          ocResult = (await generateMedia({ type: 'image', prompt: userText })) as Record<string, unknown> | null
        } else if (isVideoReq) {
          ocResult = (await generateMedia({ type: 'video', prompt: userText })) as Record<string, unknown> | null
        } else if (isMusicReq) {
          ocResult = (await generateMedia({ type: 'music', prompt: userText })) as Record<string, unknown> | null
        } else if (webSearchEnabled) {
          ocResult = (await webSearch(userText)) as Record<string, unknown> | null
        } else {
          ocResult = (await ocSendMessage(userText, { agentId })) as Record<string, unknown> | null
        }

        const choices = ocResult?.choices as Array<{ message?: { content?: string }; text?: string }> | undefined
        const responseText =
          (typeof ocResult?.response === 'string' && ocResult.response) ||
          choices?.[0]?.message?.content ||
          choices?.[0]?.text ||
          ''

        if (!responseText) {
          throw new Error('Gateway OpenClaw tidak memulangkan jawapan.')
        }

        const ocData = ocResult?.data as { imageUrl?: string } | undefined
        const assistantMessage: ChatMessage = {
          id: `${Date.now()}-a`,
          role: 'assistant',
          content: responseText,
          timestamp: new Date(),
          persona: activePersona,
          depth,
          imageUrl: (typeof ocResult?.imageUrl === 'string' ? ocResult.imageUrl : undefined) || ocData?.imageUrl,
          isSearching: webSearchEnabled,
        }
        setMessages(prev => [...prev, assistantMessage])
        addXp(20)
        return
      }

      // 2. Classic / Fatwa-RAG API Route
      const isImageRequest = userText.toLowerCase().includes('jana seni') || userText.toLowerCase().includes('khat islam')

      const response = await fetch('/api/ustaz-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          persona: activePersona,
          depth,
          history: messages.slice(-8).map(m => ({
            role: m.role,
            content: m.content,
          })),
          enableWebSearch: webSearchEnabled,
          enableFatwaDB: fatwaDbEnabled,
          enableImageGen: isImageRequest,
        }),
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok || data.success === false) {
        const localRefs: FatwaCitation[] = Array.isArray(data.citations)
          ? data.citations
          : Array.isArray(data.fatwaReferences)
            ? data.fatwaReferences
            : []
        const errMsg = data.error || (response.status === 503
          ? 'Servis Ustaz AI belum dikonfigurasi pada pelayan (kunci API LLM tiada).'
          : `Gagal mendapat jawapan daripada Ustaz AI (HTTP ${response.status}).`)

        setError(errMsg)
        setMessages(prev => [
          ...prev,
          {
            id: `${Date.now()}-e`,
            role: 'assistant',
            content: errMsg,
            timestamp: new Date(),
            persona: activePersona,
            depth,
            isError: true,
            isLocalFallback: true,
            matchedReferences: localRefs.length > 0 ? localRefs : undefined,
          },
        ])
        return
      }

      const verifiedCitations: FatwaCitation[] = Array.isArray(data.citations) ? data.citations : []

      const assistantMessage: ChatMessage = {
        id: `${Date.now()}-a`,
        role: 'assistant',
        content: data.response || 'Tiada jawapan dikembalikan oleh pelayan.',
        timestamp: new Date(),
        persona: activePersona,
        depth,
        imageUrl: data.imageUrl || undefined,
        isSearching: data.searched || undefined,
        citations: verifiedCitations.length > 0 ? verifiedCitations : undefined,
      }

      setMessages(prev => [...prev, assistantMessage])
      addXp(15)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ralat rangkaian berlaku'
      setError(msg)
      setMessages(prev => [
        ...prev,
        {
          id: `${Date.now()}-e`,
          role: 'assistant',
          content: msg,
          timestamp: new Date(),
          persona: activePersona,
          depth,
          isError: true,
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }, [input, isLoading, chatMode, isOnline, activePersona, depth, webSearchEnabled, fatwaDbEnabled, messages, ocSendMessage, generateMedia, webSearch, addXp, onMessageSent])

  const clearChat = () => {
    setMessages([])
    setError(null)
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
  }

  const toggleVoiceInput = async () => {
    if (isRecording) {
      stopTracks()
      setIsRecording(false)
      return
    }

    setError(null)
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || !isMediaRecorderSupported()) {
      setError('Pelayar ini tidak menyokong rakaman mikrofon (MediaRecorder).')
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
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data)
      }

      mediaRecorder.onstop = async () => {
        stopTracks()
        const { blob: audioBlob, extension } = createSafeAudioBlob(
          audioChunksRef.current,
          mediaRecorder.mimeType || selectedMime
        )
        if (audioBlob.size === 0) return
        if (audioBlob.size > MAX_AUDIO_BYTES) {
          setError('Saiz rakaman melebihi had 3.5 MB. Sila rakam semula dengan lebih ringkas.')
          return
        }
        try {
          const formData = new FormData()
          formData.append('file', audioBlob, `rec.${extension}`)
          const res = await fetch('/api/asr', {
            method: 'POST',
            body: formData,
          })
          const data = await res.json().catch(() => ({}))
          if (res.ok && data.success && data.text) {
            setInput(data.text)
          } else {
            setError(data.error || `Gagal menranskrip suara (HTTP ${res.status}).`)
          }
        } catch {
          setError('Gagal memproses suara. Sila cuba lagi.')
        }
      }

      mediaRecorder.start()
      setIsRecording(true)
      setTimeout(() => {
        if (mediaRecorderRef.current?.state === 'recording') {
          mediaRecorderRef.current.stop()
          setIsRecording(false)
        }
      }, 10000)
    } catch {
      setError('Tidak dapat mengakses mikrofon.')
    }
  }

  const playTTS = async (messageId: string, text: string) => {
    if (playingAudioId === messageId) {
      stopAudio()
      setPlayingAudioId(null)
      return
    }

    stopAudio()
    setError(null)

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.substring(0, 1024) }),
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.error || (res.status === 503 ? 'TTS belum dikonfigurasi pada pelayan (503).' : `TTS gagal (HTTP ${res.status}).`))
      }

      const audioBlob = await res.blob()
      const audioUrl = URL.createObjectURL(audioBlob)

      setPlayingAudioId(messageId)
      await playAudio(audioUrl, () => {
        setPlayingAudioId(null)
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menjana audio TTS.')
    }
  }

  const copyMessage = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {})
  }

  const openCitationDetail = (citation: FatwaCitation) => {
    const allFatwas = getAllFatwas()
    const exact = allFatwas.find(f => f.id === citation.id || f.citation_badge === citation.citation_badge)
    if (exact) {
      setSelectedFatwaModal(exact)
    }
  }

  /**
   * Render message content without regex lastIndex bugs (using split + non-global check).
   */
  const renderMessageContent = (msg: ChatMessage) => {
    const splitPattern = /(\[(?:Fatwa|Keputusan Mufti|Muzakarah)[^\]]+\])/g
    const matchPattern = /^\[(?:Fatwa|Keputusan Mufti|Muzakarah)[^\]]+\]$/
    const parts = msg.content.split(splitPattern)

    return parts.map((part, idx) => {
      if (matchPattern.test(part) && msg.citations && msg.citations.length > 0) {
        const clean = part.replace(/^\[|\]$/g, '').trim()
        const matched = msg.citations.find(c => c.citation_badge.includes(clean) || clean.includes(c.authority))
        if (matched) {
          return (
            <button
              key={idx}
              className="inline-flex items-center gap-1 mx-1 px-2 py-0.5 rounded-md text-[11px] font-bold align-baseline cursor-pointer bg-[#d4af37]/15 border border-[#d4af37]/40 text-[#fef08a]"
              onClick={() => openCitationDetail(matched)}
            >
              <ShieldCheck className="h-3 w-3 text-[#d4af37]" />
              <span>{part}</span>
            </button>
          )
        }
      }
      return <span key={idx}>{part}</span>
    })
  }

  const activePersonaData = PERSONAS.find(p => p.id === activePersona) || PERSONAS[0]

  return (
    <div className="flex flex-1 flex-col overflow-hidden w-full h-full bg-[#060609]">
      {/* ─── HEADER ─── */}
      <div className="px-4 pt-2.5 pb-2 border-b border-white/10">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl flex items-center justify-center bg-[#d4af37]/15 border border-[#d4af37]/30 shrink-0">
              <Bot className="h-5 w-5 text-[#d4af37]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white truncate">Ustaz AI</h3>
                <div className="flex items-center gap-1">
                  <div className="h-1.5 w-1.5 rounded-full" style={{ background: chatMode === 'openclaw' && isOnline ? '#22c55e' : '#d4af37' }} />
                  <span className="text-[9px] font-medium text-zinc-400">
                    {chatMode === 'openclaw' ? (isOnline ? 'OPENCLAW' : 'OFFLINE') : 'CLASSIC'}
                  </span>
                </div>
              </div>
              <p className="text-[10px] text-zinc-400 truncate">
                {activePersonaData.emoji} {activePersonaData.label} · {activePersonaData.desc}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {messages.length > 0 && (
              <button
                className="p-2 rounded-lg bg-zinc-900 border border-white/10 text-zinc-400 hover:text-rose-400 transition-colors"
                onClick={clearChat}
                title="Padam Sejarah"
                aria-label="Padam sejarah perbualan"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              className="p-2 rounded-lg bg-zinc-900 border border-white/10 text-zinc-300 hover:text-white transition-colors"
              onClick={() => setToolsPanelOpen(!toolsPanelOpen)}
              aria-label="Buka panel tetapan"
            >
              {toolsPanelOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Persona Bar */}
        <div className="flex gap-1.5 mt-2.5">
          {PERSONAS.map(p => (
            <button
              key={p.id}
              className="flex-1 py-1.5 px-2 rounded-xl text-center transition-all border"
              style={{
                background: activePersona === p.id ? 'rgba(212,175,55,0.14)' : 'rgba(24,24,27,0.7)',
                borderColor: activePersona === p.id ? 'rgba(212,175,55,0.4)' : 'rgba(255,255,255,0.06)',
              }}
              onClick={() => setActivePersona(p.id)}
            >
              <div className="text-sm mb-0.5">{p.emoji}</div>
              <div className="text-[10px] font-bold text-white truncate">{p.label}</div>
              <div className="text-[8px] text-zinc-400 truncate">{p.desc}</div>
            </button>
          ))}
        </div>

        {/* 3-Tier Depth Selector */}
        <div className="flex items-center gap-1.5 mt-2">
          <Layers className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
          <div className="flex-1 flex gap-1 p-0.5 rounded-lg bg-zinc-900 border border-white/10">
            {DEPTH_OPTIONS.map(opt => (
              <button
                key={opt.id}
                className={`flex-1 py-1 px-2 rounded-md text-[10px] font-medium transition-all ${
                  depth === opt.id ? 'bg-[#d4af37] text-black font-semibold' : 'text-zinc-400 hover:text-white'
                }`}
                onClick={() => setDepth(opt.id)}
                title={opt.desc}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ─── TOOLS PANEL ─── */}
      <AnimatePresence>
        {toolsPanelOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden bg-zinc-950 border-b border-white/10"
          >
            <div className="px-4 py-3 space-y-3">
              {/* Chat Mode Toggle */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-[#d4af37]" />
                  <div>
                    <div className="text-[11px] font-medium text-white">Mod Enjin</div>
                    <div className="text-[9px] text-zinc-400">
                      OpenClaw {isOnline ? '(Dalam talian)' : '(Offline)'}
                    </div>
                  </div>
                </div>
                <div className="flex gap-1 p-0.5 rounded-lg bg-zinc-900 border border-white/10">
                  {(['classic', 'openclaw'] as const).map(m => (
                    <button
                      key={m}
                      className={`px-2.5 py-1 rounded text-[10px] font-medium capitalize transition-colors ${
                        chatMode === m ? 'bg-[#d4af37] text-black font-semibold' : 'text-zinc-400'
                      }`}
                      onClick={() => setChatMode(m)}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* e-Fatwa RAG Toggle */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookMarked className="h-4 w-4 text-amber-400" />
                  <span className="text-[11px] font-medium text-zinc-200">
                    Sertakan Konteks Fatwa Tempatan (RAG)
                  </span>
                </div>
                <button
                  className="relative h-5 w-9 rounded-full bg-zinc-800 border border-white/15"
                  onClick={() => setFatwaDbEnabled(!fatwaDbEnabled)}
                  aria-label="Togol konteks fatwa"
                >
                  <motion.div
                    className="absolute top-0.5 h-4 w-4 rounded-full"
                    style={{ background: fatwaDbEnabled ? '#d4af37' : '#71717a' }}
                    animate={{ left: fatwaDbEnabled ? '18px' : '2px' }}
                  />
                </button>
              </div>

              {/* Web Search Toggle */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-emerald-400" />
                  <span className="text-[11px] font-medium text-zinc-200">
                    Carian Web (jika disokong gateway)
                  </span>
                </div>
                <button
                  className="relative h-5 w-9 rounded-full bg-zinc-800 border border-white/15"
                  onClick={() => setWebSearchEnabled(!webSearchEnabled)}
                  aria-label="Togol carian web"
                >
                  <motion.div
                    className="absolute top-0.5 h-4 w-4 rounded-full"
                    style={{ background: webSearchEnabled ? '#22c55e' : '#71717a' }}
                    animate={{ left: webSearchEnabled ? '18px' : '2px' }}
                  />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── VISIBLE ERROR BANNER ─── */}
      {error && (
        <div className="mx-4 mt-2.5 rounded-xl px-3 py-2.5 bg-rose-950/50 border border-rose-500/40 flex items-start justify-between gap-2 text-xs text-rose-200">
          <div className="flex items-start gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{error}</span>
          </div>
          <button
            className="text-rose-300 hover:text-white shrink-0"
            onClick={() => setError(null)}
            aria-label="Tutup ralat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ─── MESSAGES CONTAINER ─── */}
      <div className="flex-1 overflow-y-auto min-h-0 px-4 py-3 space-y-3 scroll-smooth qp-scroll">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="h-14 w-14 rounded-2xl flex items-center justify-center mb-3 bg-[#d4af37]/10 border border-[#d4af37]/25">
              <Sparkles className="h-7 w-7 text-[#d4af37]" />
            </div>
            <h4 className="text-base font-bold text-white mb-1">
              Tanya Ustaz/Ustazah AI
            </h4>
            <p className="text-[11px] text-zinc-400 max-w-[300px] mb-3 leading-relaxed">
              Pilih tahap jawapan (<strong className="text-zinc-200">Ringkas</strong>, <strong className="text-zinc-200">Konteks &amp; Asbab</strong>, atau <strong className="text-zinc-200">Mendalam</strong>). Lencana rujukan hanya dipaparkan apabila API memulangkan petikan yang dipadankan.
            </p>

            <div className="flex flex-wrap gap-1.5 justify-center max-w-md">
              {SUGGESTION_CHIPS.map(chip => (
                <button
                  key={chip.text}
                  className="px-3 py-1.5 rounded-full text-[10px] bg-zinc-900 border border-white/10 text-zinc-300 hover:border-[#d4af37]/40 flex items-center gap-1 transition-all"
                  onClick={() => { setInput(chip.text); inputRef.current?.focus() }}
                >
                  <span>{chip.icon}</span> {chip.text}
                </button>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence>
          {messages.map(msg => (
            <motion.div
              key={msg.id}
              className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {msg.role === 'assistant' && (
                <div className={`flex-shrink-0 h-7 w-7 rounded-lg flex items-center justify-center mt-1 border ${
                  msg.isError ? 'bg-rose-950/50 border-rose-500/30' : 'bg-zinc-900 border-white/10'
                }`}>
                  {msg.isError ? <AlertCircle className="h-4 w-4 text-rose-400" /> : <Bot className="h-4 w-4 text-[#d4af37]" />}
                </div>
              )}

              <div className="max-w-[85%] space-y-1.5">
                <div
                  className="rounded-2xl p-3.5 border"
                  style={{
                    background: msg.role === 'user'
                      ? 'rgba(212,175,55,0.16)'
                      : msg.isError
                        ? 'rgba(136,19,55,0.22)'
                        : 'rgba(17,17,20,0.95)',
                    borderColor: msg.role === 'user'
                      ? 'rgba(212,175,55,0.35)'
                      : msg.isError
                        ? 'rgba(244,63,94,0.35)'
                        : 'rgba(255,255,255,0.08)',
                  }}
                >
                  <div className="text-sm leading-relaxed whitespace-pre-wrap text-white">
                    {msg.role === 'assistant' ? renderMessageContent(msg) : msg.content}
                  </div>

                  {/* Verified citations returned by API only */}
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-white/10 flex flex-wrap gap-1.5">
                      {msg.citations.map(cit => (
                        <button
                          key={cit.id}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-[#d4af37]/15 border border-[#d4af37]/35 text-[#fef08a]"
                          onClick={() => openCitationDetail(cit)}
                        >
                          <ShieldCheck className="h-3 w-3 text-[#d4af37]" />
                          {cit.citation_badge}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Unverified local refs returned alongside error/503 */}
                  {msg.matchedReferences && msg.matchedReferences.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-amber-500/20 space-y-1">
                      <span className="text-[9px] text-amber-300 font-semibold block">
                        Rujukan Tempatan (Belum Disahkan AI):
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.matchedReferences.map(ref => (
                          <button
                            key={ref.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] bg-amber-500/10 border border-amber-500/30 text-amber-200"
                            onClick={() => openCitationDetail(ref)}
                          >
                            <BookMarked className="h-3 w-3" />
                            {ref.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {msg.imageUrl && (
                    <div className="mt-2.5 rounded-xl overflow-hidden border border-white/10">
                      <img src={msg.imageUrl} alt="Islamic Art" className="w-full max-h-48 object-cover" />
                    </div>
                  )}

                  <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-white/5 text-[9px] text-zinc-400">
                    <span>
                      {msg.timestamp instanceof Date
                        ? msg.timestamp.toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' })
                        : ''}
                      {msg.depth ? ` · ${msg.depth}` : ''}
                    </span>

                    {msg.role === 'assistant' && !msg.isError && (
                      <div className="flex items-center gap-1.5">
                        <button
                          className="p-1 rounded hover:bg-white/10 text-zinc-300"
                          onClick={() => playTTS(msg.id, msg.content)}
                          title="Dengar jawapan"
                        >
                          {playingAudioId === msg.id ? <VolumeX className="h-3 w-3 text-[#d4af37]" /> : <Volume2 className="h-3 w-3" />}
                        </button>
                        <button
                          className="p-1 rounded hover:bg-white/10 text-zinc-300"
                          onClick={() => copyMessage(msg.content)}
                          title="Salin"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {msg.role === 'user' && (
                <div className="flex-shrink-0 h-7 w-7 rounded-lg bg-[#d4af37]/15 flex items-center justify-center mt-1 border border-[#d4af37]/30">
                  <User className="h-4 w-4 text-[#d4af37]" />
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {isLoading && (
          <div className="flex gap-2 items-center text-[#d4af37] text-xs py-2 px-3 bg-zinc-900 rounded-xl w-fit border border-white/10">
            <Bot className="h-4 w-4 animate-spin" />
            <span>Memproses jawapan ({depth})...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ─── INPUT BAR ─── */}
      <div className="p-3 border-t border-white/10 bg-[#09090d]">
        <div className="flex items-center gap-2">
          <button
            className={`h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0 border ${
              isRecording ? 'bg-rose-500/20 text-rose-400 border-rose-500/40' : 'bg-zinc-900 text-zinc-300 border-white/10'
            }`}
            onClick={toggleVoiceInput}
            title="Input suara (ASR)"
          >
            {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>

          <input
            ref={inputRef}
            type="text"
            placeholder="Tanya soalan agama (cth: hukum puasa, zakat, munakahat)..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && sendMessage()}
            className="flex-1 bg-zinc-900 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#d4af37]/50"
            disabled={isLoading}
          />

          <button
            className="h-10 w-10 rounded-xl bg-[#d4af37] text-black flex items-center justify-center flex-shrink-0 disabled:opacity-40"
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
            title="Hantar"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ─── FATWA DETAIL MODAL ─── */}
      <AnimatePresence>
        {selectedFatwaModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setSelectedFatwaModal(null)}
          >
            <motion.div
              initial={{ scale: 0.94, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 16 }}
              className="bg-[#111115] border border-[#d4af37]/35 rounded-2xl max-w-lg w-full p-5 shadow-2xl text-left"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start justify-between mb-3 border-b border-white/10 pb-3">
                <div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#d4af37]/15 text-[#d4af37] border border-[#d4af37]/30">
                    {selectedFatwaModal.citation_badge}
                  </span>
                  <h3 className="text-base font-bold text-white mt-1.5">
                    {selectedFatwaModal.title}
                  </h3>
                </div>
                <button
                  className="text-zinc-400 hover:text-white p-1"
                  onClick={() => setSelectedFatwaModal(null)}
                  aria-label="Tutup modal fatwa"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2.5 text-xs text-zinc-300">
                <div className="grid grid-cols-2 gap-2 bg-zinc-950 p-2.5 rounded-xl border border-white/10">
                  <div>
                    <span className="text-zinc-500 text-[10px]">Pihak Berkuasa:</span>
                    <p className="font-semibold text-[#d4af37]">{selectedFatwaModal.authority}</p>
                  </div>
                  <div>
                    <span className="text-zinc-500 text-[10px]">Tahun &amp; Status:</span>
                    <p className="font-semibold text-zinc-200">{selectedFatwaModal.year} · {selectedFatwaModal.status}</p>
                  </div>
                </div>

                <div>
                  <span className="text-zinc-400 font-semibold block mb-1">Ringkasan Keputusan:</span>
                  <p className="bg-zinc-950 p-3 rounded-xl border border-white/10 leading-relaxed text-zinc-200">
                    {selectedFatwaModal.summary}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  className="px-4 py-2 bg-[#d4af37] text-black font-semibold rounded-xl text-xs"
                  onClick={() => setSelectedFatwaModal(null)}
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

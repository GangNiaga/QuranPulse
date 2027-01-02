'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Send, Bot, User, Trash2, Volume2, VolumeX, Mic, MicOff,
  Sparkles, AlertCircle, ChevronDown, ChevronUp, Globe,
  Copy, BookMarked, ShieldCheck, X, Layers, WifiOff,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useAudioElement } from '@/hooks/audio/useAudioElement'
import { useMediaStreamGuard } from '@/hooks/audio/useMediaStreamGuard'
import {
  PERSONAS,
  SUGGESTION_CHIPS,
  DEPTH_OPTIONS,
  type ChatMessage,
  type ChatDepth,
  type FatwaCitation,
} from './types'
import { getAllFatwas, type FatwaItem } from '@/lib/fatwa-db'
import { generateEdgeUstazAnswer } from '@/lib/ai-edge/edge-orchestrator'
import { RUMI_FILTER_NOTE } from '@/lib/ai-edge/rumi-policy'
import { MALAYSIA_AI_DISCLAIMER } from '@/lib/malaysia-compliance'
import { apiUrl } from '@/lib/api-client'
import {
  syncChatMessageToSupabase,
  clearChatHistoryInSupabase,
  fetchChatHistoryFromSupabase,
} from '@/lib/supabase/useSupabaseSync'
import { useKeyboardInset } from '@/hooks/useKeyboardInset'
import {
  getSupportedAudioMimeType,
  createSafeAudioBlob,
  isMediaRecorderSupported,
} from '@/lib/media-recorder-utils'

const MAX_AUDIO_BYTES = Math.floor(3.5 * 1024 * 1024)
const VOICE_AUTO_STOP_MS = 10_000
const DAILY_QUOTA_EXHAUSTED_MESSAGE =
  'Kuota AI harian habis (10/hari). Sokong kami di Tetapan → Sokong untuk penggunaan tanpa had.'

const STORAGE_KEY = 'qp-ustaz-chat-history'

function isAbortError(err: unknown): boolean {
  return (
    (err instanceof Error && err.name === 'AbortError') ||
    (typeof DOMException !== 'undefined' && err instanceof DOMException && err.name === 'AbortError')
  )
}

interface UstazAIChatProps {
  initialPersona?: string
  initialPrompt?: string | null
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
  initialPrompt = null,
  onMessageSent,
}: UstazAIChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [hydrated, setHydrated] = useState(false)
  const [input, setInput] = useState(initialPrompt || '')
  const [isLoading, setIsLoading] = useState(false)
  const [activePersona, setActivePersona] = useState(initialPersona)
  const [depth, setDepth] = useState<ChatDepth>('ringkas')
  const [error, setError] = useState<string | null>(null)

  const [fatwaDbEnabled, setFatwaDbEnabled] = useState(true)
  const [offlineMode, setOfflineMode] = useState(false)
  const [toolsPanelOpen, setToolsPanelOpen] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null)
  const [selectedFatwaModal, setSelectedFatwaModal] = useState<FatwaItem | null>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const abortRef = useRef<AbortController | null>(null)
  const asrAbortRef = useRef<AbortController | null>(null)
  const ttsAbortRef = useRef<AbortController | null>(null)
  const voiceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { playAudio, stopAudio } = useAudioElement()
  const { streamRef, mediaRecorderRef, stopTracks } = useMediaStreamGuard()

  const addXp = useQuranPulseStore((s) => s.addXp)

  useKeyboardInset()

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
      abortRef.current = null
      asrAbortRef.current?.abort()
      asrAbortRef.current = null
      ttsAbortRef.current?.abort()
      ttsAbortRef.current = null
      if (voiceTimerRef.current) {
        clearTimeout(voiceTimerRef.current)
        voiceTimerRef.current = null
      }
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.onstop = null
      }
    }
  }, [mediaRecorderRef])

  // Hydrate persisted chat history on client, then remote history when local is empty
  useEffect(() => {
    const stored = loadStoredHistory()
    let cancelled = false
    const t = setTimeout(() => {
      if (cancelled) return
      if (stored.length > 0) {
        setMessages(stored)
        setHydrated(true)
        return
      }
      setHydrated(true)
      void fetchChatHistoryFromSupabase(50).then((res) => {
        if (cancelled || !res.ok || !res.data?.messages?.length) return
        const remote: ChatMessage[] = res.data.messages
          .filter(
            (m) =>
              m &&
              typeof m.content === 'string' &&
              (m.role === 'user' || m.role === 'assistant')
          )
          .map((m) => ({
            id: m.id || `remote-${Date.now()}-${m.created_at || ''}`,
            role: m.role,
            content: m.content,
            timestamp: m.created_at ? new Date(m.created_at) : new Date(),
          }))
        if (remote.length > 0) {
          setMessages((prev) => (prev.length > 0 ? prev : remote))
        }
      })
    }, 0)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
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

  // F5-B: jawapan luar talian melalui orkestrator AI Edge — cuba model LiteRT-LM
  // pada peranti (jika tersedia), jatuh kembali kepada RAG tempatan yang patuh
  // JAKIM. Tidak pernah throw; sentiasa mengembalikan mesej chat.
  const buildEdgeUstazMessage = useCallback(
    async (userText: string): Promise<ChatMessage> => {
      const edge = await generateEdgeUstazAnswer(userText)
      const offlineRefs: FatwaCitation[] = edge.citations.map((cit, idx) => ({
        id: `offline-${Date.now()}-${idx}`,
        title: cit.title,
        authority: cit.source,
        year: new Date().getFullYear(),
        citation_badge: cit.source,
        status: edge.mode,
        sourceUrl: cit.url,
      }))

      const content = edge.rumiFiltered
        ? `${RUMI_FILTER_NOTE}\n\n${edge.answer}`
        : edge.answer

      return {
        id: `${Date.now()}-edge`,
        role: 'assistant',
        content,
        timestamp: new Date(),
        persona: activePersona,
        depth,
        isLocalFallback: true,
        matchedReferences: offlineRefs.length > 0 ? offlineRefs : undefined,
      }
    },
    [activePersona, depth]
  )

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
    void syncChatMessageToSupabase('user', userText)

    const isNavigatorOffline = typeof navigator !== 'undefined' && navigator.onLine === false
    if (offlineMode || isNavigatorOffline) {
      const edgeMessage = await buildEdgeUstazMessage(userText)
      setMessages(prev => [...prev, edgeMessage])
      if (!edgeMessage.isError) {
        void syncChatMessageToSupabase('assistant', edgeMessage.content.slice(0, 8000))
      }
      setIsLoading(false)
      return
    }

    const quota = useQuranPulseStore.getState().recordDailyAiUsage()
    if (!quota.allowed) {
      setError(DAILY_QUOTA_EXHAUSTED_MESSAGE)
      setMessages(prev => [
        ...prev,
        {
          id: `${Date.now()}-quota`,
          role: 'assistant',
          content: DAILY_QUOTA_EXHAUSTED_MESSAGE,
          timestamp: new Date(),
          persona: activePersona,
          depth,
          isError: true,
        },
      ])
      setIsLoading(false)
      return
    }

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    try {
      // Fatwa-RAG API Route
      const response = await fetch(apiUrl('/api/ustaz-ai'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: userText,
          persona: activePersona,
          depth,
          history: messages.slice(-8).map(m => ({
            role: m.role,
            content: m.content,
          })),
          enableFatwaDB: fatwaDbEnabled,
        }),
      })

      if (controller.signal.aborted) return
      const data = await response.json().catch(() => ({}))
      if (controller.signal.aborted) return

      if (!response.ok || data.success === false) {
        if (response.status === 502 || response.status === 503) {
          const edgeMessage = await buildEdgeUstazMessage(userText)
          setMessages(prev => [...prev, edgeMessage])
          if (!edgeMessage.isError) {
            void syncChatMessageToSupabase('assistant', edgeMessage.content.slice(0, 8000))
          }
          return
        }

        const localRefs: FatwaCitation[] = Array.isArray(data.citations)
          ? data.citations
          : Array.isArray(data.fatwaReferences)
            ? data.fatwaReferences
            : []
        const errMsg = data.error || `Gagal mendapat jawapan daripada Ustaz AI (HTTP ${response.status}).`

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
      void syncChatMessageToSupabase('assistant', assistantMessage.content.slice(0, 8000))
      addXp(15)
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted) {
        return
      }
      const edgeMessage = await buildEdgeUstazMessage(userText)
      setMessages(prev => [...prev, edgeMessage])
      if (!edgeMessage.isError) {
        void syncChatMessageToSupabase('assistant', edgeMessage.content.slice(0, 8000))
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
        setIsLoading(false)
      }
    }
  }, [
    input,
    isLoading,
    activePersona,
    depth,
    fatwaDbEnabled,
    offlineMode,
    messages,
    addXp,
    onMessageSent,
    buildEdgeUstazMessage,
  ])

  const clearChat = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsLoading(false)
    setMessages([])
    setError(null)
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
    void clearChatHistoryInSupabase()
  }

  const toggleVoiceInput = async () => {
    if (isRecording) {
      if (voiceTimerRef.current) {
        clearTimeout(voiceTimerRef.current)
        voiceTimerRef.current = null
      }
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
        if (voiceTimerRef.current) {
          clearTimeout(voiceTimerRef.current)
          voiceTimerRef.current = null
        }
        stopTracks()
        setIsRecording(false)
        const { blob: audioBlob, extension } = createSafeAudioBlob(
          audioChunksRef.current,
          mediaRecorder.mimeType || selectedMime
        )
        if (audioBlob.size === 0) return
        if (audioBlob.size > MAX_AUDIO_BYTES) {
          setError('Saiz rakaman melebihi had 3.5 MB. Sila rakam semula dengan lebih ringkas.')
          return
        }

        asrAbortRef.current?.abort()
        const controller = new AbortController()
        asrAbortRef.current = controller

        try {
          const formData = new FormData()
          formData.append('file', audioBlob, `rec.${extension}`)
          const res = await fetch(apiUrl('/api/asr'), {
            method: 'POST',
            body: formData,
            signal: controller.signal,
          })
          if (controller.signal.aborted) return
          const data = await res.json().catch(() => ({}))
          if (controller.signal.aborted) return
          const transcribed = (data.transcribedText || data.text || '').trim()
          if (res.ok && data.success && transcribed) {
            setInput(transcribed)
          } else {
            setError(data.error || `Gagal menranskrip suara (HTTP ${res.status}).`)
          }
        } catch (err) {
          if (isAbortError(err) || controller.signal.aborted) return
          setError('Gagal memproses suara. Sila cuba lagi.')
        } finally {
          if (asrAbortRef.current === controller) {
            asrAbortRef.current = null
          }
        }
      }

      mediaRecorder.start()
      setIsRecording(true)
      if (voiceTimerRef.current) clearTimeout(voiceTimerRef.current)
      voiceTimerRef.current = setTimeout(() => {
        if (mediaRecorderRef.current?.state === 'recording') {
          mediaRecorderRef.current.stop()
          setIsRecording(false)
        }
      }, VOICE_AUTO_STOP_MS)
    } catch {
      setError('Tidak dapat mengakses mikrofon.')
    }
  }

  const playTTS = async (messageId: string, text: string) => {
    ttsAbortRef.current?.abort()
    ttsAbortRef.current = null

    if (playingAudioId === messageId) {
      stopAudio()
      setPlayingAudioId(null)
      return
    }

    stopAudio()
    setError(null)

    const controller = new AbortController()
    ttsAbortRef.current = controller

    try {
      const res = await fetch(apiUrl('/api/tts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.substring(0, 1024) }),
        signal: controller.signal,
      })

      if (controller.signal.aborted) return

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        if (controller.signal.aborted) return
        throw new Error(errData.error || (res.status === 503 ? 'TTS belum dikonfigurasi pada pelayan (503).' : `TTS gagal (HTTP ${res.status}).`))
      }

      const audioBlob = await res.blob()
      if (controller.signal.aborted) return
      const audioUrl = URL.createObjectURL(audioBlob)

      setPlayingAudioId(messageId)
      await playAudio(audioUrl, () => {
        setPlayingAudioId(null)
      })
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted) return
      setPlayingAudioId(null)
      setError(err instanceof Error ? err.message : 'Gagal menjana audio TTS.')
    } finally {
      if (ttsAbortRef.current === controller) {
        ttsAbortRef.current = null
      }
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
    const splitPattern = /(\[(?:Irsyad|Bayan Linnas|Al-Kafi|Mufti|e-Musykil|Muzakarah|Fatwa|Keputusan Mufti)[^\]]+\])/g
    const matchPattern = /^\[(?:Irsyad|Bayan Linnas|Al-Kafi|Mufti|e-Musykil|Muzakarah|Fatwa|Keputusan Mufti)[^\]]+\]$/
    const parts = msg.content.split(splitPattern)

    return parts.map((part, idx) => {
      if (matchPattern.test(part) && msg.citations && msg.citations.length > 0) {
        const clean = part.replace(/^\[|\]$/g, '').trim()
        const matched = msg.citations.find(c => c.citation_badge.includes(clean) || clean.includes(c.authority))
        if (matched) {
          return (
            <button
              key={idx}
              type="button"
              className="inline-flex items-center gap-1 mx-1 px-2 py-0.5 rounded-md text-[11px] font-bold align-baseline cursor-pointer border"
              style={{
                background: 'var(--qp-accent-soft, rgba(212,175,55,0.15))',
                borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.4))',
                color: 'var(--qp-accent, #d4af37)',
              }}
              onClick={() => openCitationDetail(matched)}
            >
              <ShieldCheck className="h-3 w-3" style={{ color: 'var(--qp-accent, #d4af37)' }} />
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
    <div
      className="flex flex-1 flex-col overflow-hidden w-full h-full"
      style={{
        background: 'var(--qp-bg-deep, #060609)',
        color: 'var(--qp-text, #f4f4f5)',
      }}
    >
      {/* ─── HEADER ─── */}
      <div
        className="px-4 pt-2.5 pb-2"
        style={{ borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="h-9 w-9 rounded-xl flex items-center justify-center border shrink-0"
              style={{
                background: 'var(--qp-accent-soft, rgba(212,175,55,0.15))',
                borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.3))',
                color: 'var(--qp-accent, #d4af37)',
              }}
            >
              <Bot className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold truncate" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                  Ustaz AI
                </h3>
                <div className="flex items-center gap-1">
                  <div
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: 'var(--qp-gold-bright, #d4af37)' }}
                  />
                  <span className="text-[10px] font-medium" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                    RUJUKAN ASWJ
                  </span>
                </div>
              </div>
              <p className="text-[11px] truncate" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                {activePersonaData.emoji} {activePersonaData.label} · {activePersonaData.desc}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              className="flex min-h-[40px] items-center gap-1.5 px-2.5 rounded-xl border text-[11px] font-semibold qp-press cursor-pointer"
              style={
                offlineMode
                  ? {
                      background: 'var(--qp-accent-soft, rgba(212,175,55,0.18))',
                      borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.45))',
                      color: 'var(--qp-accent, #d4af37)',
                    }
                  : {
                      background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                      borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                      color: 'var(--qp-text-secondary, #a1a1aa)',
                    }
              }
              aria-pressed={offlineMode}
              onClick={() => setOfflineMode(v => !v)}
              title="Togol Mod Luar Talian (rujukan tempatan)"
            >
              <WifiOff className="h-3.5 w-3.5" />
              <span>Luar Talian</span>
            </button>
            {messages.length > 0 && (
              <button
                type="button"
                className="flex h-10 w-10 items-center justify-center rounded-xl border qp-press cursor-pointer"
                style={{
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                  color: 'var(--qp-text-secondary, #a1a1aa)',
                }}
                onClick={clearChat}
                title="Padam Sejarah"
                aria-label="Padam sejarah perbualan"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-xl border qp-press cursor-pointer"
              style={{
                background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                color: 'var(--qp-text, #f4f4f5)',
              }}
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
              type="button"
              className="flex-1 min-h-[44px] py-1.5 px-2 rounded-xl text-center border qp-press cursor-pointer"
              style={{
                background:
                  activePersona === p.id
                    ? 'var(--qp-accent-soft, rgba(212,175,55,0.14))'
                    : 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                borderColor:
                  activePersona === p.id
                    ? 'var(--qp-accent-border, rgba(212,175,55,0.4))'
                    : 'var(--qp-border, rgba(255,255,255,0.08))',
              }}
              onClick={() => setActivePersona(p.id)}
            >
              <div className="text-sm mb-0.5">{p.emoji}</div>
              <div className="text-[11px] font-bold truncate" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                {p.label}
              </div>
              <div className="text-[9px] truncate" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                {p.desc}
              </div>
            </button>
          ))}
        </div>

        {/* 3-Tier Depth Selector */}
        <div className="flex items-center gap-1.5 mt-2">
          <Layers className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--qp-text-muted, #71717a)' }} />
          <div
            className="flex-1 flex gap-1 p-0.5 rounded-xl border"
            style={{
              background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
              borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
            }}
          >
            {DEPTH_OPTIONS.map(opt => (
              <button
                key={opt.id}
                type="button"
                className="flex-1 min-h-[38px] py-1 px-2 rounded-lg text-[11px] font-medium qp-press cursor-pointer"
                style={
                  depth === opt.id
                    ? { background: 'var(--qp-gold-bright, #d4af37)', color: '#000000', fontWeight: 600 }
                    : { color: 'var(--qp-text-secondary, #a1a1aa)' }
                }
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
            className="overflow-hidden"
            style={{
              background: 'var(--qp-bg-medium, #0a0a0a)',
              borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
            }}
          >
            <div className="px-4 py-3 space-y-3">
              {/* e-Fatwa RAG Toggle */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookMarked className="h-4 w-4" style={{ color: 'var(--qp-accent, #d4af37)' }} />
                  <span className="text-xs font-medium" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                    Sertakan Konteks Rujukan Rasmi Tempatan (RAG)
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={fatwaDbEnabled}
                  className="relative h-7 w-11 rounded-full border cursor-pointer"
                  style={{
                    background: fatwaDbEnabled
                      ? 'var(--qp-accent-soft, rgba(212,175,55,0.22))'
                      : 'var(--qp-surface-subtle, rgba(255,255,255,0.06))',
                    borderColor: 'var(--qp-border, rgba(255,255,255,0.15))',
                  }}
                  onClick={() => setFatwaDbEnabled(!fatwaDbEnabled)}
                  aria-label="Togol konteks fatwa"
                >
                  <motion.div
                    className="absolute top-1 h-4.5 w-4.5 rounded-full"
                    style={{ background: fatwaDbEnabled ? 'var(--qp-gold-bright, #d4af37)' : 'var(--qp-text-muted, #71717a)' }}
                    animate={{ left: fatwaDbEnabled ? '20px' : '3px' }}
                  />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── MALAYSIA ASWJ AI DISCLAIMER BANNER ─── */}
      <div
        role="note"
        className="mx-4 mt-2.5 rounded-xl px-3 py-2 border flex items-start gap-2 text-[11px] leading-relaxed"
        style={{
          background: 'var(--qp-accent-soft, rgba(212,175,55,0.08))',
          borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.28))',
          color: 'var(--qp-text-secondary, #a1a1aa)',
        }}
      >
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5" style={{ color: 'var(--qp-gold, #d4af37)' }} />
        <span>{MALAYSIA_AI_DISCLAIMER}</span>
      </div>

      {/* ─── VISIBLE ERROR BANNER ─── */}
      {error && (
        <div className="mx-4 mt-2.5 rounded-xl px-3 py-2.5 bg-rose-500/10 border border-rose-500/35 flex items-start justify-between gap-2 text-xs text-rose-600 dark:text-rose-200">
          <div className="flex items-start gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{error}</span>
          </div>
          <button
            type="button"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-rose-500 cursor-pointer"
            onClick={() => setError(null)}
            aria-label="Tutup ralat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ─── MESSAGES CONTAINER ─── */}
      <div className="flex-1 overflow-y-auto min-h-0 px-4 py-3 space-y-3 scroll-smooth qp-scroll overscroll-contain">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div
              className="h-14 w-14 rounded-2xl flex items-center justify-center mb-3 border"
              style={{
                background: 'var(--qp-accent-soft, rgba(212,175,55,0.12))',
                borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.28))',
                color: 'var(--qp-accent, #d4af37)',
              }}
            >
              <Sparkles className="h-7 w-7" />
            </div>
            <h4 className="text-base font-bold mb-1" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              Tanya Ustaz/Ustazah AI
            </h4>
            <p
              className="text-xs max-w-[300px] mb-3 leading-relaxed"
              style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
            >
              Pilih tahap jawapan (<strong style={{ color: 'var(--qp-text, #f4f4f5)' }}>Ringkas</strong>,{' '}
              <strong style={{ color: 'var(--qp-text, #f4f4f5)' }}>Konteks &amp; Asbab</strong>, atau{' '}
              <strong style={{ color: 'var(--qp-text, #f4f4f5)' }}>Mendalam</strong>). Lencana rujukan hanya dipaparkan apabila API memulangkan petikan yang dipadankan.
            </p>

            <div className="flex flex-wrap gap-1.5 justify-center max-w-md">
              {SUGGESTION_CHIPS.map(chip => (
                <button
                  key={chip.text}
                  type="button"
                  className="min-h-[40px] px-3 py-1.5 rounded-full text-xs border flex items-center gap-1 qp-press cursor-pointer"
                  style={{
                    background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                    borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                    color: 'var(--qp-text, #f4f4f5)',
                  }}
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
                <div
                  className="flex-shrink-0 h-7 w-7 rounded-lg flex items-center justify-center mt-1 border"
                  style={
                    msg.isError
                      ? { background: 'rgba(244,63,94,0.12)', borderColor: 'rgba(244,63,94,0.35)' }
                      : {
                          background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                          borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                        }
                  }
                >
                  {msg.isError ? (
                    <AlertCircle className="h-4 w-4 text-rose-500" />
                  ) : (
                    <Bot className="h-4 w-4" style={{ color: 'var(--qp-accent, #d4af37)' }} />
                  )}
                </div>
              )}

              <div className="max-w-[85%] space-y-1.5">
                <div
                  className="rounded-2xl p-3.5 border"
                  style={{
                    background:
                      msg.role === 'user'
                        ? 'var(--qp-accent-soft, rgba(212,175,55,0.16))'
                        : msg.isError
                          ? 'rgba(244, 63, 94, 0.10)'
                          : 'var(--qp-card-bg, rgba(17,17,20,0.95))',
                    borderColor:
                      msg.role === 'user'
                        ? 'var(--qp-accent-border, rgba(212,175,55,0.35))'
                        : msg.isError
                          ? 'rgba(244,63,94,0.35)'
                          : 'var(--qp-border, rgba(255,255,255,0.08))',
                  }}
                >
                  {msg.isLocalFallback && !msg.isError && (
                    <div
                      className="mb-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-semibold"
                      style={{
                        background: 'var(--qp-accent-soft, rgba(212,175,55,0.12))',
                        borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.35))',
                        color: 'var(--qp-accent, #d4af37)',
                      }}
                    >
                      <WifiOff className="h-3 w-3 shrink-0" />
                      <span>Mod Luar Talian · Rujukan Tempatan (fatwa-db / MyHadith)</span>
                    </div>
                  )}

                  <div
                    className="text-sm leading-relaxed whitespace-pre-wrap"
                    style={{ color: 'var(--qp-text, #f4f4f5)' }}
                  >
                    {msg.role === 'assistant' ? renderMessageContent(msg) : msg.content}
                  </div>

                  {/* Verified citations returned by API only */}
                  {msg.citations && msg.citations.length > 0 && (
                    <div
                      className="mt-2.5 pt-2 flex flex-wrap gap-1.5"
                      style={{ borderTop: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}
                    >
                      {msg.citations.map(cit => (
                        <button
                          key={cit.id}
                          type="button"
                          className="inline-flex min-h-[36px] items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-medium border cursor-pointer"
                          style={{
                            background: 'var(--qp-accent-soft, rgba(212,175,55,0.15))',
                            borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.35))',
                            color: 'var(--qp-accent, #d4af37)',
                          }}
                          onClick={() => openCitationDetail(cit)}
                        >
                          <ShieldCheck className="h-3 w-3" />
                          {cit.citation_badge}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Offline RAG / local refs with clickable official links */}
                  {msg.matchedReferences && msg.matchedReferences.length > 0 && (
                    <div
                      className="mt-2.5 pt-2 space-y-1"
                      style={{ borderTop: '1px solid var(--qp-warn-border, rgba(245,158,11,0.25))' }}
                    >
                      <span
                        className="text-[10px] font-semibold block"
                        style={{ color: 'var(--qp-warn-text, #fde68a)' }}
                      >
                        Rujukan Rasmi Tempatan:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.matchedReferences.map(ref =>
                          ref.sourceUrl ? (
                            <a
                              key={ref.id}
                              href={ref.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[40px] items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] border cursor-pointer"
                              style={{
                                background: 'var(--qp-warn-bg, rgba(245,158,11,0.1))',
                                borderColor: 'var(--qp-warn-border, rgba(245,158,11,0.3))',
                                color: 'var(--qp-warn-text, #fde68a)',
                              }}
                            >
                              <BookMarked className="h-3 w-3 shrink-0" />
                              <span>{ref.title}</span>
                            </a>
                          ) : (
                            <button
                              key={ref.id}
                              type="button"
                              className="inline-flex min-h-[40px] items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] border cursor-pointer"
                              style={{
                                background: 'var(--qp-warn-bg, rgba(245,158,11,0.1))',
                                borderColor: 'var(--qp-warn-border, rgba(245,158,11,0.3))',
                                color: 'var(--qp-warn-text, #fde68a)',
                              }}
                              onClick={() => openCitationDetail(ref)}
                            >
                              <BookMarked className="h-3 w-3 shrink-0" />
                              {ref.title}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  )}

                  {msg.imageUrl && (
                    <div
                      className="mt-2.5 rounded-xl overflow-hidden border"
                      style={{ borderColor: 'var(--qp-border, rgba(255,255,255,0.1))' }}
                    >
                      <img src={msg.imageUrl} alt="Islamic Art" className="w-full max-h-48 object-cover" />
                    </div>
                  )}

                  <div
                    className="flex items-center justify-between mt-2 pt-1.5 text-[10px]"
                    style={{
                      borderTop: '1px solid var(--qp-border, rgba(255,255,255,0.06))',
                      color: 'var(--qp-text-muted, #71717a)',
                    }}
                  >
                    <span>
                      {msg.timestamp instanceof Date
                        ? msg.timestamp.toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' })
                        : ''}
                      {msg.depth ? ` · ${msg.depth}` : ''}
                    </span>

                    {msg.role === 'assistant' && !msg.isError && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          className="flex h-9 w-9 items-center justify-center rounded-lg qp-press cursor-pointer"
                          style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                          onClick={() => playTTS(msg.id, msg.content)}
                          title="Dengar jawapan"
                          aria-label="Dengar jawapan"
                        >
                          {playingAudioId === msg.id ? (
                            <VolumeX className="h-3.5 w-3.5" style={{ color: 'var(--qp-accent, #d4af37)' }} />
                          ) : (
                            <Volume2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          className="flex h-9 w-9 items-center justify-center rounded-lg qp-press cursor-pointer"
                          style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                          onClick={() => copyMessage(msg.content)}
                          title="Salin"
                          aria-label="Salin jawapan"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {msg.role === 'user' && (
                <div
                  className="flex-shrink-0 h-7 w-7 rounded-lg flex items-center justify-center mt-1 border"
                  style={{
                    background: 'var(--qp-accent-soft, rgba(212,175,55,0.15))',
                    borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.3))',
                    color: 'var(--qp-accent, #d4af37)',
                  }}
                >
                  <User className="h-4 w-4" />
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {isLoading && (
          <div
            className="flex gap-2 items-center text-xs py-2 px-3 rounded-xl w-fit border"
            style={{
              background: 'var(--qp-card-bg, #0a0a0a)',
              borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
              color: 'var(--qp-accent, #d4af37)',
            }}
          >
            <Bot className="h-4 w-4 animate-spin" />
            <span>Memproses jawapan ({depth})...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ─── INPUT BAR (Safe-area padded, zero dock overlap) ─── */}
      <div
        className="px-3 pt-3 qp-kb-lift"
        style={{
          borderTop: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
          background: 'var(--qp-bg-medium, #09090d)',
          paddingBottom: 'max(14px, env(safe-area-inset-bottom, 0px))',
        }}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="h-11 w-11 rounded-xl flex items-center justify-center flex-shrink-0 border qp-press cursor-pointer"
            style={
              isRecording
                ? {
                    background: 'rgba(244,63,94,0.18)',
                    color: '#f43f5e',
                    borderColor: 'rgba(244,63,94,0.45)',
                  }
                : {
                    background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                    color: 'var(--qp-text-secondary, #a1a1aa)',
                    borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                  }
            }
            onClick={toggleVoiceInput}
            title="Input suara (ASR)"
            aria-label="Input suara"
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
            className="min-h-[44px] flex-1 border rounded-xl px-4 py-2.5 text-sm outline-none"
            style={{
              background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
              borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
              color: 'var(--qp-text, #f4f4f5)',
            }}
            disabled={isLoading}
          />

          <button
            type="button"
            className="h-11 w-11 rounded-xl flex items-center justify-center flex-shrink-0 qp-press disabled:opacity-40 cursor-pointer"
            style={{ background: 'var(--qp-gold-bright, #d4af37)', color: '#000000' }}
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
            title="Hantar"
            aria-label="Hantar soalan"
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
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overscroll-contain"
            onClick={() => setSelectedFatwaModal(null)}
          >
            <motion.div
              initial={{ scale: 0.94, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 16 }}
              className="border rounded-2xl max-w-lg w-full p-5 shadow-2xl text-left glass-v7"
              style={{
                background: 'var(--qp-bg-medium, #111115)',
                borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.35))',
                color: 'var(--qp-text, #f4f4f5)',
              }}
              onClick={e => e.stopPropagation()}
            >
              <div
                className="flex items-start justify-between mb-3 pb-3"
                style={{ borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}
              >
                <div>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded border"
                    style={{
                      background: 'var(--qp-accent-soft, rgba(212,175,55,0.15))',
                      color: 'var(--qp-accent, #d4af37)',
                      borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.3))',
                    }}
                  >
                    {selectedFatwaModal.citation_badge}
                  </span>
                  <h3 className="text-base font-bold mt-1.5" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                    {selectedFatwaModal.title}
                  </h3>
                </div>
                <button
                  type="button"
                  className="flex h-10 w-10 items-center justify-center rounded-lg qp-press cursor-pointer"
                  style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                  onClick={() => setSelectedFatwaModal(null)}
                  aria-label="Tutup modal fatwa"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2.5 text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                <div
                  className="grid grid-cols-2 gap-2 p-2.5 rounded-xl border"
                  style={{
                    background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                    borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                  }}
                >
                  <div>
                    <span className="text-[10px]" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
                      Pihak Berkuasa:
                    </span>
                    <p className="font-semibold" style={{ color: 'var(--qp-accent, #d4af37)' }}>
                      {selectedFatwaModal.authority}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px]" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
                      Tahun &amp; Status:
                    </span>
                    <p className="font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                      {selectedFatwaModal.year} · {selectedFatwaModal.status}
                    </p>
                  </div>
                </div>

                <div>
                  <span className="font-semibold block mb-1" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                    Ringkasan Keputusan:
                  </span>
                  <p
                    className="p-3 rounded-xl border leading-relaxed"
                    style={{
                      background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                      borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                      color: 'var(--qp-text, #f4f4f5)',
                    }}
                  >
                    {selectedFatwaModal.summary}
                  </p>
                </div>

                {selectedFatwaModal.sourceUrl && /^https:\/\//i.test(selectedFatwaModal.sourceUrl) && (
                  <a
                    href={selectedFatwaModal.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold qp-press"
                    style={{
                      borderColor: 'var(--qp-accent-border, rgba(212,175,55,0.35))',
                      background: 'var(--qp-accent-soft, rgba(212,175,55,0.12))',
                      color: 'var(--qp-accent, #d4af37)',
                    }}
                  >
                    <Globe className="h-3.5 w-3.5" /> Buka Sumber Rasmi (.gov.my)
                  </a>
                )}
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  className="min-h-[42px] px-4 py-2 font-semibold rounded-xl text-xs qp-press cursor-pointer"
                  style={{ background: 'var(--qp-gold-bright, #d4af37)', color: '#000000' }}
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

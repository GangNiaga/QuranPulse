'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  Download,
  Share2,
  Copy,
  Check,
  ImagePlus,
  Trash2,
  MessageCircle,
  Sparkles,
  Type,
  Layers,
} from 'lucide-react'
import {
  POSTER_ASPECTS,
  POSTER_THEMES,
  DEFAULT_WATERMARK_DOMAIN,
  renderVersePosterToCanvas,
  exportCanvasToPngBlob,
  buildPosterShareCaption,
  buildWhatsAppShareUrl,
  type PosterAspectRatio,
  type PosterThemeId,
  type PosterFontScale,
} from '@/lib/verse-poster-canvas'
import { SokongBeradab } from './tabs/ibadah/SokongBeradab'

export interface PosterVerseItem {
  verseNumber: number
  arabic: string
  translation: string
  translationEn?: string
}

export interface VersePosterModalProps {
  isOpen: boolean
  onClose: () => void
  /** Initial verse or text block */
  arabic: string
  translationMs?: string
  translationEn?: string
  reference: string
  eyebrow?: string
  initialDedication?: string
  /** Optional surah verse list for multi-verse (1-3 consecutive verses) combining */
  surahName?: string
  surahNumber?: number
  surahVerses?: PosterVerseItem[]
  initialVerseNumber?: number
}

export function VersePosterModal({
  isOpen,
  onClose,
  arabic,
  translationMs,
  translationEn,
  reference,
  eyebrow = 'AYAT AL-QURAN',
  initialDedication = '',
  surahName,
  surahNumber,
  surahVerses,
  initialVerseNumber,
}: VersePosterModalProps) {
  const [aspect, setAspect] = useState<PosterAspectRatio>('story')
  const [themeId, setThemeId] = useState<PosterThemeId>('obsidian-gold')
  const [fontScale, setFontScale] = useState<PosterFontScale>('md')
  const [showTranslationMs, setShowTranslationMs] = useState(true)
  const [showTranslationEn, setShowTranslationEn] = useState(false)
  const [dedication, setDedication] = useState(initialDedication)
  const [verseSpan, setVerseSpan] = useState<1 | 2 | 3>(1)
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null)
  const [isRendering, setIsRendering] = useState(false)
  const [isSharing, setIsSharing] = useState(false)
  const [hasSharedPoster, setHasSharedPoster] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const renderIdRef = useRef(0)
  const renderDebounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const revokeDownloadUrlTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Sync dedication & reset span asynchronously when modal opens with a new payload
  useEffect(() => {
    if (!isOpen) return
    const t = window.setTimeout(() => {
      setDedication(initialDedication)
      setVerseSpan(1)
      setStatusMessage(null)
      setHasSharedPoster(false)
    }, 0)
    return () => window.clearTimeout(t)
  }, [isOpen, initialDedication, reference])

  // Clean up object URL for uploaded photo
  useEffect(() => {
    return () => {
      if (customBgUrl && customBgUrl.startsWith('blob:')) {
        URL.revokeObjectURL(customBgUrl)
      }
    }
  }, [customBgUrl])

  // Compute combined content if multi-verse span > 1
  const resolvedPayload = (() => {
    if (surahVerses && initialVerseNumber && verseSpan > 1) {
      const startIdx = surahVerses.findIndex((v) => v.verseNumber === initialVerseNumber)
      if (startIdx >= 0) {
        const picked = surahVerses.slice(startIdx, startIdx + verseSpan)
        if (picked.length > 1) {
          const endNum = picked[picked.length - 1].verseNumber
          return {
            arabic: picked.map((v) => `${v.arabic} ﴿${v.verseNumber}﴾`).join(' '),
            translationMs: picked.map((v) => v.translation).filter(Boolean).join(' '),
            translationEn: picked.map((v) => v.translationEn || '').filter(Boolean).join(' '),
            reference: `${surahName || `Surah ${surahNumber || ''}`} (${surahNumber ? `${surahNumber}:` : ''}${initialVerseNumber}-${endNum})`,
          }
        }
      }
    }
    return { arabic, translationMs, translationEn, reference }
  })()

  const canExpandVerses = Boolean(
    surahVerses &&
      initialVerseNumber &&
      surahVerses.some((v) => v.verseNumber === initialVerseNumber + 1)
  )

  const triggerRender = useCallback(async () => {
    if (!isOpen || !canvasRef.current) return
    const currentRenderId = ++renderIdRef.current
    setIsRendering(true)
    try {
      const offscreenCanvas =
        typeof document !== 'undefined' ? document.createElement('canvas') : canvasRef.current
      await renderVersePosterToCanvas(offscreenCanvas, {
        arabic: resolvedPayload.arabic,
        translationMs: resolvedPayload.translationMs,
        translationEn: resolvedPayload.translationEn,
        reference: resolvedPayload.reference,
        eyebrow,
        dedication,
        aspect,
        themeId,
        fontScale,
        showTranslationMs,
        showTranslationEn,
        customBackgroundUrl: customBgUrl,
        watermarkDomain: DEFAULT_WATERMARK_DOMAIN,
      })
      if (renderIdRef.current !== currentRenderId || !canvasRef.current) return
      if (offscreenCanvas !== canvasRef.current) {
        canvasRef.current.width = offscreenCanvas.width
        canvasRef.current.height = offscreenCanvas.height
        const targetCtx = canvasRef.current.getContext('2d')
        targetCtx?.drawImage(offscreenCanvas, 0, 0)
      }
    } finally {
      if (renderIdRef.current === currentRenderId) {
        setIsRendering(false)
      }
    }
  }, [
    isOpen,
    resolvedPayload.arabic,
    resolvedPayload.translationMs,
    resolvedPayload.translationEn,
    resolvedPayload.reference,
    eyebrow,
    dedication,
    aspect,
    themeId,
    fontScale,
    showTranslationMs,
    showTranslationEn,
    customBgUrl,
  ])

  useEffect(() => {
    if (!isOpen) {
      if (renderDebounceTimerRef.current !== null) {
        clearTimeout(renderDebounceTimerRef.current)
        renderDebounceTimerRef.current = null
      }
      renderIdRef.current += 1
      return
    }

    if (renderDebounceTimerRef.current !== null) {
      clearTimeout(renderDebounceTimerRef.current)
    }

    renderDebounceTimerRef.current = setTimeout(() => {
      renderDebounceTimerRef.current = null
      void triggerRender()
    }, 300)

    return () => {
      if (renderDebounceTimerRef.current !== null) {
        clearTimeout(renderDebounceTimerRef.current)
        renderDebounceTimerRef.current = null
      }
    }
  }, [isOpen, triggerRender])

  useEffect(() => {
    return () => {
      renderIdRef.current += 1
      if (renderDebounceTimerRef.current !== null) {
        clearTimeout(renderDebounceTimerRef.current)
      }
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current)
      }
      if (revokeDownloadUrlTimerRef.current !== null) {
        clearTimeout(revokeDownloadUrlTimerRef.current)
      }
    }
  }, [])

  const makeFilename = () => {
    const slug = resolvedPayload.reference
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    return `quranpulse-${slug || 'poster'}-${aspect}.png`
  }

  const handleDownloadPng = async () => {
    if (!canvasRef.current) return
    const blob = await exportCanvasToPngBlob(canvasRef.current)
    if (!blob) {
      setStatusMessage('Gagal menjana fail PNG pada pelayar ini.')
      return
    }
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = makeFilename()
    document.body.appendChild(link)
    link.click()
    link.remove()
    if (revokeDownloadUrlTimerRef.current !== null) {
      clearTimeout(revokeDownloadUrlTimerRef.current)
    }
    revokeDownloadUrlTimerRef.current = setTimeout(() => {
      revokeDownloadUrlTimerRef.current = null
      URL.revokeObjectURL(url)
    }, 1500)
    setStatusMessage('Poster PNG resolusi penuh dimuat turun dengan watermark QuranPulse.')
  }

  const handleNativeImageShare = async () => {
    if (!canvasRef.current || isSharing) return
    setIsSharing(true)
    setStatusMessage(null)
    try {
      const blob = await exportCanvasToPngBlob(canvasRef.current)
      if (!blob) {
        setStatusMessage('Gagal menjana imej poster.')
        return
      }
      const file = new File([blob], makeFilename(), { type: 'image/png' })
      const caption = buildPosterShareCaption({
        arabic: resolvedPayload.arabic,
        translationMs: showTranslationMs ? resolvedPayload.translationMs : undefined,
        reference: resolvedPayload.reference,
        dedication,
      })

      const nav = navigator as Omit<Navigator, 'share' | 'canShare'> & {
        share?: (data: ShareData) => Promise<void>
        canShare?: (data?: ShareData) => boolean
      }

      if (typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files: [file] })) {
        await nav.share({
          title: `${resolvedPayload.reference} — QuranPulse`,
          text: caption,
          files: [file],
        })
        setStatusMessage('Poster berjaya dikongsi.')
        return
      }

      // Fallback on desktop / browsers without Web Share files support: download PNG + copy caption
      await handleDownloadPng()
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(caption).catch(() => {})
      }
      setHasSharedPoster(true)
      setStatusMessage('Pelayar ini tidak menyokong kongsi fail terus — PNG telah dimuat turun & kapsyen disalin untuk tampal ke WhatsApp / Sosial.')
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        setStatusMessage('Kongsi dibatalkan atau tidak disokong — cuba Muat Turun PNG.')
      }
    } finally {
      setIsSharing(false)
    }
  }

  const handleWhatsAppText = () => {
    const caption = buildPosterShareCaption({
      arabic: resolvedPayload.arabic,
      translationMs: showTranslationMs ? resolvedPayload.translationMs : undefined,
      reference: resolvedPayload.reference,
      dedication,
    })
    window.open(buildWhatsAppShareUrl(caption), '_blank', 'noopener,noreferrer')
    setHasSharedPoster(true)
  }

  const handleCopyText = async () => {
    const caption = buildPosterShareCaption({
      arabic: resolvedPayload.arabic,
      translationMs: showTranslationMs ? resolvedPayload.translationMs : undefined,
      reference: resolvedPayload.reference,
      dedication,
    })
    try {
      await navigator.clipboard.writeText(caption)
      setCopied(true)
      setStatusMessage('Teks ayat & kredit QuranPulse disalin.')
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = setTimeout(() => {
        copyTimerRef.current = null
        setCopied(false)
      }, 1800)
    } catch {
      setStatusMessage('Gagal menyalin teks ke papan klip.')
    }
  }

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (customBgUrl && customBgUrl.startsWith('blob:')) {
      URL.revokeObjectURL(customBgUrl)
    }
    const url = URL.createObjectURL(file)
    setCustomBgUrl(url)
    e.target.value = ''
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center overscroll-contain"
        role="dialog"
        aria-modal="true"
        aria-label="Studio Poster Kongsi QuranPulse"
      >
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          onClick={onClose}
          aria-hidden="true"
        />

        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="relative z-10 flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border shadow-2xl sm:rounded-3xl glass-v7"
          style={{
            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
            background: 'var(--qp-bg-medium, #0a0a0c)',
            color: 'var(--qp-text, #f4f4f5)',
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between gap-2 px-4 py-3"
            style={{ borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 35%, transparent))',
                  background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 15%, transparent))',
                  color: 'var(--qp-accent, #d4af37)',
                }}
              >
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h3 className="truncate text-sm font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                  Studio Poster QuranPulse
                </h3>
                <p className="truncate text-[10px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                  {POSTER_ASPECTS[aspect].width}×{POSTER_ASPECTS[aspect].height} PNG · Watermark Rasmi QuranPulse
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-lg qp-press cursor-pointer"
              style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
              aria-label="Tutup studio poster"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="qp-scroll flex-1 overflow-y-auto px-4 py-3 space-y-3.5 overscroll-contain">
            {/* Live Canvas Preview */}
            <div
              className="flex flex-col items-center justify-center rounded-2xl border p-3"
              style={{
                borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
              }}
            >
              <div className="relative flex items-center justify-center">
                <canvas
                  ref={canvasRef}
                  aria-label="Pratonton poster ayat Al-Quran dengan watermark QuranPulse"
                  className="max-h-[300px] w-auto max-w-full rounded-xl border shadow-2xl"
                  style={{ borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 30%, transparent))' }}
                />
                {isRendering && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/50 text-xs text-[var(--qp-gold)]">
                    Menjana poster...
                  </div>
                )}
              </div>
              <div className="mt-2 flex items-center gap-1.5 text-[10px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{ background: 'var(--qp-gold-bright, #d4af37)' }}
                />
                <span>Watermark rasmi QURAN PULSE tertanam automatik</span>
              </div>
            </div>

            {/* Aspect Ratio Selector */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                  Saiz &amp; Platform
                </span>
                <span className="text-[10px]" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
                  {POSTER_ASPECTS[aspect].platformHint}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['story', 'square', 'portrait'] as PosterAspectRatio[]).map((key) => {
                  const cfg = POSTER_ASPECTS[key]
                  const active = aspect === key
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setAspect(key)}
                      className="min-h-[40px] rounded-xl border px-2 py-2 text-center text-[11px] font-medium qp-press cursor-pointer"
                      style={
                        active
                          ? {
                              borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 60%, transparent))',
                              background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 15%, transparent))',
                              color: 'var(--qp-accent, #d4af37)',
                            }
                          : {
                              borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                              background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                              color: 'var(--qp-text-secondary, #a1a1aa)',
                            }
                      }
                    >
                      {cfg.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Background Theme Presets + Custom Photo */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                  Latar Belakang Poster
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] qp-press cursor-pointer"
                    style={{
                      borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                      background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                      color: 'var(--qp-text, #f4f4f5)',
                    }}
                  >
                    <ImagePlus className="h-3.5 w-3.5" /> Foto Sendiri
                  </button>
                  {customBgUrl && (
                    <button
                      type="button"
                      onClick={() => setCustomBgUrl(null)}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-rose-500/35 bg-rose-500/15 px-2 text-rose-500 dark:text-rose-300 cursor-pointer"
                      aria-label="Buang foto latar"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                {POSTER_THEMES.map((t) => {
                  const active = !customBgUrl && themeId === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setCustomBgUrl(null)
                        setThemeId(t.id)
                      }}
                      className={`flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl border p-1.5 transition-all cursor-pointer ${
                        active ? 'ring-1 ring-[var(--qp-gold)]' : ''
                      }`}
                      style={{
                        background: t.bgStart,
                        borderColor: active ? 'var(--qp-gold)' : 'var(--qp-border, rgba(255,255,255,0.15))',
                      }}
                    >
                      <span
                        className="h-4 w-full rounded-md border border-white/15"
                        style={{
                          background: `linear-gradient(135deg, ${t.bgStart}, ${t.bgEnd})`,
                          boxShadow: `inset 0 0 0 1px ${t.accentSoft}`,
                        }}
                      />
                      <span
                        className="text-[10px] font-medium"
                        style={{ color: t.isLight ? '#18181b' : '#e4e4e7' }}
                      >
                        {t.name}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Multi-Verse & Typography Controls */}
            <div className="grid grid-cols-2 gap-2">
              <div
                className="rounded-xl border p-2.5"
                style={{
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                }}
              >
                <div
                  className="mb-1.5 flex items-center gap-1 text-[10px] font-semibold"
                  style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                >
                  <Type className="h-3 w-3" style={{ color: 'var(--qp-gold, #d4af37)' }} /> Saiz Tulisan
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {([
                    { id: 'sm', label: 'S' },
                    { id: 'md', label: 'M' },
                    { id: 'lg', label: 'L' },
                  ] as const).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setFontScale(s.id)}
                      className="min-h-[38px] rounded-lg py-1 text-[11px] font-semibold qp-press cursor-pointer"
                      style={
                        fontScale === s.id
                          ? { background: 'var(--qp-gold-bright, #d4af37)', color: '#000000' }
                          : {
                              background: 'var(--qp-bg-medium, #0a0a0a)',
                              color: 'var(--qp-text-secondary, #a1a1aa)',
                            }
                      }
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className="rounded-xl border p-2.5"
                style={{
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                }}
              >
                <div
                  className="mb-1.5 flex items-center gap-1 text-[10px] font-semibold"
                  style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                >
                  <Layers className="h-3 w-3" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                  {canExpandVerses ? 'Gabung Ayat' : 'Terjemahan'}
                </div>
                {canExpandVerses ? (
                  <div className="grid grid-cols-3 gap-1">
                    {([1, 2, 3] as const).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setVerseSpan(n)}
                        className="min-h-[38px] rounded-lg py-1 text-[11px] font-semibold qp-press cursor-pointer"
                        style={
                          verseSpan === n
                            ? { background: 'var(--qp-gold-bright, #d4af37)', color: '#000000' }
                            : {
                                background: 'var(--qp-bg-medium, #0a0a0a)',
                                color: 'var(--qp-text-secondary, #a1a1aa)',
                              }
                        }
                      >
                        {n} ayat
                      </button>
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowTranslationMs((v) => !v)}
                    className="min-h-[38px] w-full rounded-lg border py-1 text-[11px] font-semibold qp-press cursor-pointer"
                    style={
                      showTranslationMs
                        ? {
                            background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 18%, transparent))',
                            color: 'var(--qp-accent, #d4af37)',
                            borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 40%, transparent))',
                          }
                        : {
                            background: 'var(--qp-bg-medium, #0a0a0a)',
                            color: 'var(--qp-text-secondary, #a1a1aa)',
                            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                          }
                    }
                  >
                    {showTranslationMs ? 'BM: Papar' : 'BM: Sembunyi'}
                  </button>
                )}
              </div>
            </div>

            {/* Translation Toggles & Optional Dedication */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setShowTranslationMs((v) => !v)}
                className="min-h-[38px] rounded-full border px-3 py-1 text-[11px] font-medium qp-press cursor-pointer"
                style={
                  showTranslationMs
                    ? {
                        borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 45%, transparent))',
                        background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 15%, transparent))',
                        color: 'var(--qp-accent, #d4af37)',
                      }
                    : {
                        borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                        background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                        color: 'var(--qp-text-secondary, #a1a1aa)',
                      }
                }
              >
                Terjemahan Melayu: {showTranslationMs ? 'Ya' : 'Tidak'}
              </button>
              {resolvedPayload.translationEn && (
                <button
                  type="button"
                  onClick={() => setShowTranslationEn((v) => !v)}
                  className="min-h-[38px] rounded-full border px-3 py-1 text-[11px] font-medium qp-press cursor-pointer"
                  style={
                    showTranslationEn
                      ? {
                          borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 45%, transparent))',
                          background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 15%, transparent))',
                          color: 'var(--qp-accent, #d4af37)',
                        }
                      : {
                          borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                          background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                          color: 'var(--qp-text-secondary, #a1a1aa)',
                        }
                  }
                >
                  English: {showTranslationEn ? 'Ya' : 'Tidak'}
                </button>
              )}
            </div>

            <div>
              <label
                className="mb-1 block text-[11px] font-medium"
                style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
              >
                Nota / Dedikasi Pilihan (cth: Al-Fatihah buat ibu bapa)
              </label>
              <input
                type="text"
                maxLength={72}
                value={dedication}
                onChange={(e) => setDedication(e.target.value)}
                placeholder="Tinggalkan kosong atau tulis dedikasi ringkas..."
                className="min-h-[42px] w-full rounded-xl border px-3 py-2 text-xs outline-none"
                style={{
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                  color: 'var(--qp-text, #f4f4f5)',
                }}
              />
            </div>

            {statusMessage && (
              <div
                className="rounded-xl border px-3 py-2 text-[11px]"
                style={{
                  borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 30%, transparent))',
                  background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 12%, transparent))',
                  color: 'var(--qp-text, #f4f4f5)',
                }}
              >
                {statusMessage}
              </div>
            )}

            {/* Momen Sokongan Beradab: Selepas Kongsi Poster 1080p */}
            {hasSharedPoster && <SokongBeradab moment="poster" compact />}
          </div>

          {/* Sticky Action Footer */}
          <div
            className="px-4 pt-3 space-y-2"
            style={{
              borderTop: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
              background: 'var(--qp-bg-medium, #09090b)',
              paddingBottom: 'max(14px, env(safe-area-inset-bottom, 0px))',
            }}
          >
            <button
              type="button"
              disabled={isSharing}
              onClick={() => void handleNativeImageShare()}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold qp-press disabled:opacity-50 cursor-pointer"
              style={{ background: 'var(--qp-gold-bright, #d4af37)', color: '#000000' }}
            >
              <Share2 className="h-4 w-4" />
              {isSharing ? 'Menyediakan Poster...' : 'Kongsi Poster ke WhatsApp / Sosial'}
            </button>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => void handleDownloadPng()}
                className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-medium qp-press cursor-pointer"
                style={{
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                  color: 'var(--qp-text, #f4f4f5)',
                }}
              >
                <Download className="h-3.5 w-3.5" /> PNG
              </button>
              <button
                type="button"
                onClick={handleWhatsAppText}
                className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-medium qp-press cursor-pointer"
                style={{
                  borderColor: 'var(--qp-emerald-border, rgba(16,185,129,0.3))',
                  background: 'var(--qp-emerald-soft, rgba(16,185,129,0.1))',
                  color: 'var(--qp-emerald-text, #34d399)',
                }}
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </button>
              <button
                type="button"
                onClick={() => void handleCopyText()}
                className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-medium qp-press cursor-pointer"
                style={{
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                  color: 'var(--qp-text, #f4f4f5)',
                }}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5" style={{ color: 'var(--qp-emerald-text, #34d399)' }} />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied ? 'Disalin' : 'Salin Teks'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

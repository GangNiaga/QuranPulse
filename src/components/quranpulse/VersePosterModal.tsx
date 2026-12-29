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
    setIsRendering(true)
    try {
      await renderVersePosterToCanvas(canvasRef.current, {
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
    } finally {
      setIsRendering(false)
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
    void triggerRender()
  }, [triggerRender])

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
    window.setTimeout(() => URL.revokeObjectURL(url), 1500)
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
      window.setTimeout(() => setCopied(false), 1800)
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
        className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center"
        role="dialog"
        aria-modal="true"
        aria-label="Studio Poster Kongsi QuranPulse"
      >
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          onClick={onClose}
          aria-hidden="true"
        />

        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="relative z-10 flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#0a0a0c] text-zinc-100 shadow-2xl sm:rounded-3xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/15 text-[#d4af37]">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h3 className="truncate text-sm font-bold text-white">Studio Poster QuranPulse</h3>
                <p className="truncate text-[10px] text-zinc-400">
                  {POSTER_ASPECTS[aspect].width}×{POSTER_ASPECTS[aspect].height} PNG · Watermark Rasmi QuranPulse
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              aria-label="Tutup studio poster"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="qp-scroll flex-1 overflow-y-auto px-4 py-3 space-y-3.5">
            {/* Live Canvas Preview */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-black/70 p-3">
              <div className="relative flex items-center justify-center">
                <canvas
                  ref={canvasRef}
                  aria-label="Pratonton poster ayat Al-Quran dengan watermark QuranPulse"
                  className="max-h-[300px] w-auto max-w-full rounded-xl border border-[#d4af37]/25 shadow-2xl"
                />
                {isRendering && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/50 text-xs text-[#d4af37]">
                    Menjana poster...
                  </div>
                )}
              </div>
              <div className="mt-2 flex items-center gap-1.5 text-[10px] text-zinc-400">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#d4af37]" />
                <span>Watermark rasmi QURAN PULSE tertanam automatik</span>
              </div>
            </div>

            {/* Aspect Ratio Selector */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-zinc-300">Saiz &amp; Platform</span>
                <span className="text-[10px] text-zinc-500">{POSTER_ASPECTS[aspect].platformHint}</span>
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
                      className={`rounded-xl border px-2 py-2 text-center text-[11px] font-medium transition-all cursor-pointer ${
                        active
                          ? 'border-[#d4af37]/60 bg-[#d4af37]/15 text-[#d4af37]'
                          : 'border-white/10 bg-zinc-900/70 text-zinc-400 hover:text-zinc-200'
                      }`}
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
                <span className="text-[11px] font-semibold text-zinc-300">Latar Belakang Poster</span>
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
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-zinc-900 px-2 py-1 text-[10px] text-zinc-300 hover:border-[#d4af37]/40 hover:text-[#d4af37] cursor-pointer"
                  >
                    <ImagePlus className="h-3 w-3" /> Foto Sendiri
                  </button>
                  {customBgUrl && (
                    <button
                      type="button"
                      onClick={() => setCustomBgUrl(null)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-950/40 px-2 py-1 text-[10px] text-rose-300 cursor-pointer"
                      aria-label="Buang foto latar"
                    >
                      <Trash2 className="h-3 w-3" />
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
                      className={`flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-all cursor-pointer ${
                        active
                          ? 'border-[#d4af37] ring-1 ring-[#d4af37]/50'
                          : 'border-white/10 hover:border-white/25'
                      }`}
                      style={{ background: t.bgStart }}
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
              <div className="rounded-xl border border-white/10 bg-zinc-950/80 p-2.5">
                <div className="mb-1.5 flex items-center gap-1 text-[10px] font-semibold text-zinc-400">
                  <Type className="h-3 w-3 text-[#d4af37]" /> Saiz Tulisan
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
                      className={`rounded-lg py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                        fontScale === s.id
                          ? 'bg-[#d4af37] text-black'
                          : 'bg-zinc-900 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-zinc-950/80 p-2.5">
                <div className="mb-1.5 flex items-center gap-1 text-[10px] font-semibold text-zinc-400">
                  <Layers className="h-3 w-3 text-[#d4af37]" />
                  {canExpandVerses ? 'Gabung Ayat' : 'Terjemahan'}
                </div>
                {canExpandVerses ? (
                  <div className="grid grid-cols-3 gap-1">
                    {([1, 2, 3] as const).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setVerseSpan(n)}
                        className={`rounded-lg py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                          verseSpan === n
                            ? 'bg-[#d4af37] text-black'
                            : 'bg-zinc-900 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {n} ayat
                      </button>
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowTranslationMs((v) => !v)}
                    className={`w-full rounded-lg py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      showTranslationMs
                        ? 'bg-[#d4af37]/20 text-[#d4af37] border border-[#d4af37]/40'
                        : 'bg-zinc-900 text-zinc-400'
                    }`}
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
                className={`rounded-full border px-3 py-1 text-[10px] font-medium cursor-pointer ${
                  showTranslationMs
                    ? 'border-[#d4af37]/45 bg-[#d4af37]/15 text-[#d4af37]'
                    : 'border-white/10 bg-zinc-900 text-zinc-400'
                }`}
              >
                Terjemahan Melayu: {showTranslationMs ? 'Ya' : 'Tidak'}
              </button>
              {resolvedPayload.translationEn && (
                <button
                  type="button"
                  onClick={() => setShowTranslationEn((v) => !v)}
                  className={`rounded-full border px-3 py-1 text-[10px] font-medium cursor-pointer ${
                    showTranslationEn
                      ? 'border-[#d4af37]/45 bg-[#d4af37]/15 text-[#d4af37]'
                      : 'border-white/10 bg-zinc-900 text-zinc-400'
                  }`}
                >
                  English: {showTranslationEn ? 'Ya' : 'Tidak'}
                </button>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-medium text-zinc-400">
                Nota / Dedikasi Pilihan (cth: Al-Fatihah buat ibu bapa)
              </label>
              <input
                type="text"
                maxLength={72}
                value={dedication}
                onChange={(e) => setDedication(e.target.value)}
                placeholder="Tinggalkan kosong atau tulis dedikasi ringkas..."
                className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#d4af37]/50"
              />
            </div>

            {statusMessage && (
              <div className="rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/10 px-3 py-2 text-[11px] text-[#f3e5ab]">
                {statusMessage}
              </div>
            )}

            {/* Momen Sokongan Beradab: Selepas Kongsi Poster 1080p */}
            {hasSharedPoster && <SokongBeradab moment="poster" compact />}
          </div>

          {/* Sticky Action Footer */}
          <div
            className="border-t border-white/10 bg-[#09090b] px-4 pt-3 space-y-2"
            style={{ paddingBottom: 'max(14px, env(safe-area-inset-bottom, 0px))' }}
          >
            <button
              type="button"
              disabled={isSharing}
              onClick={() => void handleNativeImageShare()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4af37] py-2.5 text-xs font-bold text-black transition-colors hover:bg-[#e5c454] disabled:opacity-50 cursor-pointer"
            >
              <Share2 className="h-4 w-4" />
              {isSharing ? 'Menyediakan Poster...' : 'Kongsi Poster ke WhatsApp / Sosial'}
            </button>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => void handleDownloadPng()}
                className="flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-zinc-900 py-2 text-[11px] font-medium text-zinc-200 hover:border-[#d4af37]/40 hover:text-[#d4af37] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> PNG
              </button>
              <button
                type="button"
                onClick={handleWhatsAppText}
                className="flex items-center justify-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 py-2 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </button>
              <button
                type="button"
                onClick={() => void handleCopyText()}
                className="flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-zinc-900 py-2 text-[11px] font-medium text-zinc-200 hover:border-white/25 cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Disalin' : 'Salin Teks'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

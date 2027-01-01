'use client'

import React, { useRef, useState, useCallback, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Pen, Eraser, Check, ChevronLeft, ChevronRight, Star, BarChart2 } from 'lucide-react'
import { ENHANCED_LETTERS } from './types'
import type { EnhancedLetter } from './types'

interface IqraWritingPracticeProps {
  writingLetter: number
  setWritingLetter: React.Dispatch<React.SetStateAction<number>>
  writingFeedback: string | null
  setWritingFeedback: React.Dispatch<React.SetStateAction<string | null>>
  addXp: (amount: number) => void
  filteredLetters: EnhancedLetter[]
}

interface StrokeMetrics {
  inkCoveragePct: number
  strokeCount: number
  overlapPct: number
  bboxWidthPct: number
  bboxHeightPct: number
}

export function IqraWritingPractice({
  writingLetter,
  setWritingLetter,
  writingFeedback,
  setWritingFeedback,
  addXp,
  filteredLetters,
}: IqraWritingPracticeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [strokeCount, setStrokeCount] = useState(0)
  const [showGuide, setShowGuide] = useState(true)
  const [metrics, setMetrics] = useState<StrokeMetrics | null>(null)
  const [awardedLetterIds, setAwardedLetterIds] = useState<Set<number>>(() => new Set())

  const lettersToShow = filteredLetters.length > 0 ? filteredLetters : ENHANCED_LETTERS
  const currentLetter = lettersToShow[writingLetter] || ENHANCED_LETTERS[writingLetter] || ENHANCED_LETTERS[0]
  const alreadyAwarded = awardedLetterIds.has(currentLetter.id)

  const resetSession = useCallback(() => {
    setStrokeCount(0)
    setWritingFeedback(null)
    setMetrics(null)
  }, [setWritingFeedback])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    canvas.width = Math.round(rect.width * 2)
    canvas.height = Math.round(rect.height * 2)
    const ctx = canvas.getContext('2d')
    if (ctx) ctx.scale(2, 2)
  }, [writingLetter])

  const getPoint = (canvas: HTMLCanvasElement, e: React.MouseEvent | React.TouchEvent) => {
    const rect = canvas.getBoundingClientRect()
    if ('touches' in e) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      }
    }
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    }
  }

  const startDraw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    setIsDrawing(true)
    const { x, y } = getPoint(canvas, e)
    ctx.beginPath()
    ctx.moveTo(x, y)
  }, [])

  const draw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    if ('touches' in e) e.preventDefault()
    const { x, y } = getPoint(canvas, e)
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = 'var(--qp-gold)'
    ctx.lineTo(x, y)
    ctx.stroke()
  }, [isDrawing])

  const stopDraw = useCallback(() => {
    if (isDrawing) {
      setIsDrawing(false)
      setStrokeCount(prev => prev + 1)
    }
  }, [isDrawing])

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    resetSession()
  }, [resetSession])

  const checkWriting = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || strokeCount === 0) {
      setMetrics(null)
      setWritingFeedback('Sila lukis huruf pada kanvas terlebih dahulu sebelum menyemak.')
      return
    }

    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return

    const w = canvas.width
    const h = canvas.height
    const imgData = ctx.getImageData(0, 0, w, h).data

    let inkPixels = 0
    let minX = w
    let maxX = 0
    let minY = h
    let maxY = 0

    // Center guide bounding box (middle 56% width x 72% height where ghost letter sits)
    const guideLeft = Math.floor(w * 0.22)
    const guideRight = Math.floor(w * 0.78)
    const guideTop = Math.floor(h * 0.14)
    const guideBottom = Math.floor(h * 0.86)
    let insideGuidePixels = 0

    // Sample every 2nd pixel in each axis for instant response
    let sampledTotal = 0
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        sampledTotal++
        const alpha = imgData[(y * w + x) * 4 + 3]
        if (alpha > 40) {
          inkPixels++
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
          if (x >= guideLeft && x <= guideRight && y >= guideTop && y <= guideBottom) {
            insideGuidePixels++
          }
        }
      }
    }

    if (inkPixels === 0) {
      setMetrics(null)
      setWritingFeedback('Kanvas masih kosong. Cuba surih mengikut panduan huruf.')
      return
    }

    const inkCoveragePct = Math.round((inkPixels / Math.max(1, sampledTotal)) * 1000) / 10
    const overlapPct = Math.round((insideGuidePixels / inkPixels) * 100)
    const bboxWidthPct = Math.round(((maxX - minX) / w) * 100)
    const bboxHeightPct = Math.round(((maxY - minY) / h) * 100)

    const computed: StrokeMetrics = {
      inkCoveragePct,
      strokeCount,
      overlapPct,
      bboxWidthPct,
      bboxHeightPct,
    }
    setMetrics(computed)

    if (inkCoveragePct < 0.8) {
      setWritingFeedback(
        `Liputan dakwat masih nipis (${inkCoveragePct}%). Cuba lukis strok yang lebih lengkap mengikut panduan huruf ${currentLetter.name}.`
      )
      return
    }

    const summary =
      overlapPct >= 75
        ? `Kedudukan strok sangat baik (${overlapPct}% di dalam kotak panduan, ${strokeCount} strok).`
        : `Cuba pusatkan tulisan lebih dekat dengan bayang panduan (${overlapPct}% di dalam kotak panduan).`

    let xpMsg = ''
    if (!awardedLetterIds.has(currentLetter.id)) {
      addXp(10)
      setAwardedLetterIds(prev => {
        const next = new Set(prev)
        next.add(currentLetter.id)
        return next
      })
      xpMsg = ' +10 XP direkodkan (sekali per huruf).'
    } else {
      xpMsg = ' (XP telah diberikan untuk huruf ini.)'
    }

    setWritingFeedback(`${summary} Ukuran: ${bboxWidthPct}% lebar × ${bboxHeightPct}% tinggi.${xpMsg}`)
  }, [strokeCount, currentLetter, awardedLetterIds, addXp, setWritingFeedback])

  const goNext = useCallback(() => {
    const maxIdx = lettersToShow.length - 1
    setWritingLetter(prev => Math.min(prev + 1, maxIdx))
    resetSession()
  }, [lettersToShow.length, setWritingLetter, resetSession])

  const goPrev = useCallback(() => {
    setWritingLetter(prev => Math.max(prev - 1, 0))
    resetSession()
  }, [setWritingLetter, resetSession])

  return (
    <div className="flex flex-col gap-3 pb-10">
      {/* Target Letter Display */}
      <div className="rounded-xl p-4 text-center bg-[var(--qp-card-bg)] border border-[var(--qp-border)]">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Pen className="h-4 w-4 text-[var(--qp-gold)]" />
          <span className="text-xs font-semibold text-[var(--qp-text)]">Latihan Menulis (Analisis Strok Tempatan)</span>
        </div>
        <div className="relative">
          <motion.div
            key={currentLetter.id}
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', damping: 15 }}
            className="text-6xl font-arabic mb-1 text-[var(--qp-gold)]"
            style={{ direction: 'rtl' }}
          >
            {currentLetter.letter}
          </motion.div>
          <div className="text-sm font-medium text-[var(--qp-text)]">{currentLetter.name}</div>
          <div className="text-xs text-[var(--qp-text-secondary)]">{currentLetter.nameEn}</div>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="relative rounded-xl overflow-hidden bg-white/95 border-2 border-[var(--qp-accent-border)]">
        {/* Guide bounding box & ghost letter */}
        {showGuide && (
          <>
            <div
              className="absolute pointer-events-none border border-dashed border-[var(--qp-accent-border)] rounded-lg"
              style={{ left: '22%', right: '22%', top: '14%', bottom: '14%' }}
            />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none opacity-15">
              <span className="text-[180px] font-arabic text-[#1a1a4a]" style={{ direction: 'rtl' }}>
                {currentLetter.letter}
              </span>
            </div>
          </>
        )}

        <canvas
          ref={canvasRef}
          className="w-full touch-none relative z-10"
          style={{ height: '250px', cursor: 'crosshair' }}
          onMouseDown={startDraw}
          onMouseMove={draw}
          onMouseUp={stopDraw}
          onMouseLeave={stopDraw}
          onTouchStart={startDraw}
          onTouchMove={draw}
          onTouchEnd={stopDraw}
        />
      </div>

      {/* Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          className="flex min-h-[40px] items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium bg-[var(--qp-bg-medium)] border border-[var(--qp-border)] text-[var(--qp-text)] disabled:opacity-40 cursor-pointer"
          onClick={goPrev}
          disabled={writingLetter <= 0}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Sebelum</span>
        </button>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            className="flex min-h-[40px] items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium cursor-pointer"
            style={{
              background: showGuide ? 'var(--qp-accent-soft)' : 'var(--qp-bg-medium)',
              border: `1px solid ${showGuide ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
              color: showGuide ? 'var(--qp-gold)' : 'var(--qp-text-secondary)',
            }}
            onClick={() => setShowGuide(prev => !prev)}
          >
            <Star className="h-3 w-3" />
            Panduan
          </button>

          <button
            type="button"
            className="flex min-h-[40px] items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium bg-rose-500/12 border border-rose-500/30 text-rose-500 cursor-pointer"
            onClick={clearCanvas}
          >
            <Eraser className="h-3 w-3" />
            Padam
          </button>

          <button
            type="button"
            className="flex min-h-[40px] items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--qp-emerald-soft)] border border-[var(--qp-emerald-border)] text-[var(--qp-emerald-text)] cursor-pointer"
            onClick={checkWriting}
          >
            <Check className="h-3 w-3" />
            {alreadyAwarded ? 'Semak' : 'Semak (+10XP)'}
          </button>
        </div>

        <button
          type="button"
          className="flex min-h-[40px] items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium bg-[var(--qp-accent-soft)] border border-[var(--qp-accent-border)] text-[var(--qp-gold)] disabled:opacity-40 cursor-pointer"
          onClick={goNext}
          disabled={writingLetter >= lettersToShow.length - 1}
        >
          <span>Seterusnya</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Real Client-Side Stroke Metrics */}
      {metrics && (
        <div className="rounded-xl p-3 bg-[var(--qp-card-bg)] border border-[var(--qp-border)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--qp-gold)] flex items-center gap-1.5">
              <BarChart2 className="h-3.5 w-3.5" /> Metrik Strok Kanvas (Geometri Tempatan)
            </span>
            <span className="text-xs text-[var(--qp-text-secondary)]">Bukan penilaian AI kaligrafi</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg p-2 bg-[var(--qp-bg-medium)] border border-[var(--qp-border)]">
              <div className="text-sm font-bold text-[var(--qp-text)] tabular-nums">{metrics.strokeCount}</div>
              <div className="text-xs text-[var(--qp-text-secondary)]">Bil. Strok</div>
            </div>
            <div className="rounded-lg p-2 bg-[var(--qp-bg-medium)] border border-[var(--qp-border)]">
              <div className="text-sm font-bold text-[var(--qp-gold)] tabular-nums">{metrics.inkCoveragePct}%</div>
              <div className="text-xs text-[var(--qp-text-secondary)]">Liputan Dakwat</div>
            </div>
            <div className="rounded-lg p-2 bg-[var(--qp-bg-medium)] border border-[var(--qp-border)]">
              <div className="text-sm font-bold text-[var(--qp-emerald-text)] tabular-nums">{metrics.overlapPct}%</div>
              <div className="text-xs text-[var(--qp-text-secondary)]">Dalam Panduan</div>
            </div>
          </div>
        </div>
      )}

      {/* Writing Tip */}
      <div className="rounded-xl p-3 bg-[var(--qp-accent-soft)] border border-[var(--qp-accent-border)]">
        <div className="text-xs font-semibold text-[var(--qp-gold)] mb-1">Petua Menulis</div>
        <p className="text-xs leading-relaxed text-[var(--qp-text)]">
          {currentLetter.writingTip}
        </p>
      </div>

      {/* Harakat Forms */}
      <div className="rounded-xl p-3 bg-[var(--qp-card-bg)] border border-[var(--qp-border)]">
        <div className="text-xs font-semibold text-[var(--qp-text)] mb-2">Bentuk Harakat</div>
        <div className="grid grid-cols-5 gap-1.5">
          {Object.entries(currentLetter.harakat).map(([key, val]) => (
            <div key={key} className="rounded-lg p-2 text-center bg-[var(--qp-bg-medium)] border border-[var(--qp-border)]">
              <div className="text-lg font-arabic text-[var(--qp-gold)]" style={{ direction: 'rtl' }}>{val}</div>
              <div className="text-xs capitalize mt-0.5 text-[var(--qp-text-secondary)]">{key}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Feedback Display */}
      {writingFeedback && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl p-3 bg-[var(--qp-card-bg)] border border-[var(--qp-accent-border)]"
        >
          <div className="text-xs font-semibold text-[var(--qp-gold)] mb-1">Maklum Balas Latihan</div>
          <p className="text-xs leading-relaxed text-[var(--qp-text)]">{writingFeedback}</p>
        </motion.div>
      )}

      <div className="flex items-center justify-center gap-2 text-xs text-[var(--qp-text-secondary)]">
        <span>Strok: {strokeCount}</span>
        <span>|</span>
        <span>Huruf {writingLetter + 1}/{lettersToShow.length}</span>
      </div>

      {/* Letter Selector */}
      <div className="rounded-xl p-2 bg-[var(--qp-card-bg)] border border-[var(--qp-border)]">
        <div className="text-xs font-semibold mb-1.5 text-center text-[var(--qp-text-secondary)]">Pilih Huruf</div>
        <div className="flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
          {lettersToShow.map((letter, idx) => (
            <button
              key={letter.id}
              type="button"
              className="shrink-0 min-h-[44px] min-w-[44px] rounded-lg px-2.5 py-1.5 text-center transition-all cursor-pointer"
              style={{
                background: idx === writingLetter ? 'var(--qp-accent-soft)' : 'var(--qp-bg-medium)',
                border: `1px solid ${idx === writingLetter ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
                color: idx === writingLetter ? 'var(--qp-gold)' : 'var(--qp-text)',
              }}
              onClick={() => { setWritingLetter(idx); resetSession() }}
            >
              <span className="text-base font-arabic" style={{ direction: 'rtl' }}>{letter.letter}</span>
              <div className="text-xs mt-0.5 text-[var(--qp-text-secondary)]">{letter.name}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

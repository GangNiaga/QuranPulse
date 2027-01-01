'use client'

import { useEffect, useRef } from 'react'
import {
  ChevronLeft, ChevronRight, Minimize2, Pause, Play, Eye, EyeOff,
} from 'lucide-react'
import type { SurahInfo } from '@/lib/quran-data'
import type { VerseData } from './types'

interface QuranLandscapeOverlayProps {
  open: boolean
  onClose: () => void
  surahInfo: SurahInfo | undefined
  verses: VerseData[]
  activeAyah: number
  onSelectAyah: (ayahNum: number) => void
  isPlaying: boolean
  isMuallimWaiting: boolean
  muallimRemainingSec: number
  togglePlay: (ayah?: number) => void
  showTranslation: boolean
  setShowTranslation: (v: boolean) => void
}

const BTN_NEUTRAL = {
  background: 'var(--qp-bg-light, #141417)',
  border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
  color: 'var(--qp-text, #f4f4f5)',
}

const BTN_GOLD = {
  background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)',
  border: '1px solid color-mix(in srgb, var(--qp-gold) 45%, transparent)',
  color: 'var(--qp-gold, #d4af37)',
}

export function QuranLandscapeOverlay({
  open,
  onClose,
  surahInfo,
  verses,
  activeAyah,
  onSelectAyah,
  isPlaying,
  isMuallimWaiting,
  muallimRemainingSec,
  togglePlay,
  showTranslation,
  setShowTranslation,
}: QuranLandscapeOverlayProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)
  const previousActiveElementRef = useRef<HTMLElement | null>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open || typeof document === 'undefined') return

    previousActiveElementRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null

    const focusTarget = closeButtonRef.current ?? overlayRef.current
    focusTarget?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      const prev = previousActiveElementRef.current
      previousActiveElementRef.current = null
      if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
        prev.focus()
      }
    }
  }, [open])

  if (!open) return null

  const activeIndex = Math.max(
    0,
    verses.findIndex((v) => v.verseNumber === activeAyah)
  )
  const currentVerse = verses[activeIndex] ?? verses[0]
  const upcomingVerses = verses.slice(activeIndex + 1, activeIndex + 4)

  const handleStep = (delta: -1 | 1) => {
    const nextIdx = Math.max(0, Math.min(verses.length - 1, activeIndex + delta))
    const nextVerse = verses[nextIdx]
    if (nextVerse) onSelectAyah(nextVerse.verseNumber)
  }

  return (
    <div
      ref={overlayRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Mod Landskap Skrin Penuh"
      className="fixed inset-0 z-[90] flex flex-col outline-none"
      style={{
        background: 'var(--qp-bg-deep, #050505)',
        color: 'var(--qp-text, #f4f4f5)',
      }}
    >
      {/* Compact top bar */}
      <div
        className="flex items-center justify-between gap-2 px-4 py-2"
        style={{
          background: 'var(--qp-card-bg, #0a0a0a)',
          borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
        }}
      >
        <div className="min-w-0">
          <div className="truncate text-sm font-bold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
            {surahInfo?.nameMs || 'Al-Quran'} · Ayat {currentVerse?.verseNumber ?? 1}/{verses.length}
          </div>
          {isMuallimWaiting && (
            <div className="text-xs" style={{ color: 'var(--qp-accent, #10b981)' }}>
              Mod Mu&apos;allim: giliran anda mengulang ({muallimRemainingSec}s)
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowTranslation(!showTranslation)}
            className="flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-xs font-medium cursor-pointer"
            style={BTN_NEUTRAL}
          >
            {showTranslation ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            <span>BM</span>
          </button>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-xs font-semibold cursor-pointer"
            style={BTN_GOLD}
          >
            <Minimize2 className="h-4 w-4" />
            <span>Tutup</span>
          </button>
        </div>
      </div>

      {/* Active Ayah Pinned Prominently On Top */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {currentVerse && (
          <div
            className="rounded-2xl p-5"
            style={{
              background: 'var(--qp-card-bg, #0a0a0a)',
              border: '1px solid color-mix(in srgb, var(--qp-gold) 45%, transparent)',
            }}
          >
            <div className="mb-2 flex items-center justify-between text-xs" style={{ color: 'var(--qp-gold, #d4af37)' }}>
              <span className="font-semibold">Ayat Aktif ({currentVerse.verseNumber})</span>
              <span className="font-arabic text-base">{surahInfo?.name}</span>
            </div>
            <p
              className="text-right font-arabic text-3xl sm:text-4xl leading-[2.3]"
              style={{ color: 'var(--qp-text, #f4f4f5)' }}
              dir="rtl"
            >
              {currentVerse.arabic}
            </p>
            {showTranslation && currentVerse.translation && (
              <p className="mt-3 text-sm sm:text-base leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                {currentVerse.translation}
              </p>
            )}
          </div>
        )}

        {/* Next upcoming ayahs preview below */}
        {upcomingVerses.length > 0 && (
          <div className="space-y-2 opacity-85">
            <div className="text-xs font-medium" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              Ayat Berikutnya
            </div>
            {upcomingVerses.map((v) => (
              <button
                key={v.verseNumber}
                type="button"
                onClick={() => onSelectAyah(v.verseNumber)}
                className="w-full rounded-xl p-3 text-left cursor-pointer"
                style={{
                  background: 'var(--qp-card-bg, #0a0a0a)',
                  border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold"
                    style={{ background: 'color-mix(in srgb, var(--qp-gold) 14%, transparent)', color: 'var(--qp-gold, #d4af37)' }}
                  >
                    {v.verseNumber}
                  </span>
                  <p className="font-arabic text-xl text-right leading-[2]" style={{ color: 'var(--qp-text, #f4f4f5)' }} dir="rtl">
                    {v.arabic}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Landscape Navigation Controls */}
      <div
        className="flex items-center justify-between gap-2 px-4 py-2.5"
        style={{
          background: 'var(--qp-card-bg, #0a0a0a)',
          borderTop: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
        }}
      >
        <button
          type="button"
          disabled={activeIndex <= 0}
          onClick={() => handleStep(-1)}
          className="flex min-h-[44px] items-center gap-1 rounded-xl px-4 text-xs font-semibold disabled:opacity-30 cursor-pointer"
          style={BTN_NEUTRAL}
        >
          <ChevronLeft className="h-4 w-4" /> Sebelum
        </button>

        <button
          type="button"
          onClick={() => togglePlay(currentVerse?.verseNumber ?? 1)}
          className="flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-xs font-semibold cursor-pointer"
          style={BTN_GOLD}
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          <span>{isPlaying ? 'Jeda' : 'Main Audio'}</span>
        </button>

        <button
          type="button"
          disabled={activeIndex >= verses.length - 1}
          onClick={() => handleStep(1)}
          className="flex min-h-[44px] items-center gap-1 rounded-xl px-4 text-xs font-semibold disabled:opacity-30 cursor-pointer"
          style={BTN_GOLD}
        >
          Seterusnya <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

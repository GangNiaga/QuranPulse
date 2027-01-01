'use client'

import React, { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bookmark, Brain, Download, Mic, Sparkles, X } from 'lucide-react'
import type { FilterType, ReadingMode } from './types'

interface QuranToolsSheetProps {
  open: boolean
  onClose: () => void
  readingMode: ReadingMode
  setReadingMode: (mode: ReadingMode) => void
  setView: (view: 'list' | 'reader') => void
  filter: FilterType
  setFilter: (f: FilterType) => void
  showStatsBar: boolean
  onOpenOfflineAudio?: () => void
  onOpenUstazAI?: () => void
}

const SECONDARY_MODES: { key: ReadingMode; label: string; desc: string; icon: React.ReactNode }[] = [
  { key: 'bookmarks', label: 'Tanda & Nota', desc: 'Surah, ayat ditanda & nota tadabbur lokal', icon: <Bookmark className="h-4 w-4" /> },
  { key: 'hafazan', label: 'Hafazan', desc: 'SRS Sabaq-Sabqi-Manzil & matlamat susunan bebas', icon: <Brain className="h-4 w-4" /> },
  { key: 'recite', label: 'Mod Baca (ASR)', desc: 'Semakan padanan teks bacaan suara', icon: <Mic className="h-4 w-4" /> },
]

export function QuranToolsSheet({
  open,
  onClose,
  readingMode,
  setReadingMode,
  setView,
  filter,
  setFilter,
  showStatsBar,
  onOpenOfflineAudio,
  onOpenUstazAI,
}: QuranToolsSheetProps) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[85] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label="Alatan & Mod Al-Quran"
        >
          <div className="absolute inset-0" onClick={onClose} />
          <motion.div
            className="glass-v7 relative z-10 flex max-h-[82dvh] w-full max-w-lg flex-col rounded-t-3xl p-4 shadow-2xl sm:rounded-3xl"
            style={{
              background: 'var(--qp-card-bg, #0a0a0a)',
              border: '1px solid var(--qp-border, rgba(255,255,255,0.12))',
              color: 'var(--qp-text, #f4f4f5)',
            }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                  Alatan Al-Quran
                </h4>
                <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                  Tanda &amp; Nota, Hafazan, Mod Baca, Offline &amp; Tanya Ayat
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="qp-press flex h-11 w-11 items-center justify-center rounded-xl cursor-pointer"
                style={{ background: 'var(--qp-bg-light, #141417)', color: 'var(--qp-text-secondary, #a1a1aa)' }}
                aria-label="Tutup menu Alatan"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="qp-scroll space-y-2 overflow-y-auto pb-1" style={{ overscrollBehavior: 'contain' }}>
              {SECONDARY_MODES.map((item) => {
                const active = readingMode === item.key
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setReadingMode(item.key)
                      setView('list')
                      onClose()
                    }}
                    className="qp-press flex min-h-[54px] w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left cursor-pointer"
                    style={
                      active
                        ? { border: '1px solid color-mix(in srgb, var(--qp-gold) 50%, transparent)', background: 'color-mix(in srgb, var(--qp-gold) 14%, transparent)' }
                        : { border: '1px solid var(--qp-border, rgba(255,255,255,0.1))', background: 'var(--qp-bg-medium, #0a0a0a)' }
                    }
                  >
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      style={{ background: 'color-mix(in srgb, var(--qp-gold) 14%, transparent)', color: 'var(--qp-gold, #d4af37)' }}
                    >
                      {item.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>{item.label}</div>
                      <div className="truncate text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>{item.desc}</div>
                    </div>
                  </button>
                )
              })}

              <div className="grid grid-cols-2 gap-2 pt-1">
                {onOpenOfflineAudio && (
                  <button
                    type="button"
                    onClick={() => { onClose(); onOpenOfflineAudio() }}
                    className="qp-press flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl px-3 text-xs font-semibold cursor-pointer"
                    style={{ border: '1px solid rgba(27, 107, 90, 0.35)', background: 'rgba(27, 107, 90, 0.14)', color: 'var(--qp-accent, #10b981)' }}
                  >
                    <Download className="h-4 w-4" /> Offline Audio
                  </button>
                )}
                {onOpenUstazAI && (
                  <button
                    type="button"
                    onClick={() => { onClose(); onOpenUstazAI() }}
                    className="qp-press flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl px-3 text-xs font-semibold cursor-pointer"
                    style={{ border: '1px solid color-mix(in srgb, var(--qp-gold) 35%, transparent)', background: 'color-mix(in srgb, var(--qp-gold) 12%, transparent)', color: 'var(--qp-gold, #d4af37)' }}
                  >
                    <Sparkles className="h-4 w-4" /> Tanya Ayat
                  </button>
                )}
              </div>

              {showStatsBar && (
                <div
                  className="mt-2 rounded-2xl p-3 space-y-2"
                  style={{ background: 'var(--qp-bg-medium, #0a0a0a)', border: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}
                >
                  <div className="text-xs font-semibold" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                    Tapis Senarai Surah
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['all', 'meccan', 'medinan'] as FilterType[]).map((f) => {
                      const active = filter === f
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => { setFilter(f); onClose() }}
                          className="qp-press min-h-[44px] rounded-xl px-2 text-xs font-medium cursor-pointer"
                          style={
                            active
                              ? { border: '1px solid color-mix(in srgb, var(--qp-gold) 50%, transparent)', background: 'color-mix(in srgb, var(--qp-gold) 16%, transparent)', color: 'var(--qp-gold, #d4af37)' }
                              : { border: '1px solid var(--qp-border, rgba(255,255,255,0.1))', background: 'var(--qp-card-bg, #0a0a0a)', color: 'var(--qp-text-secondary, #a1a1aa)' }
                          }
                        >
                          {f === 'all' ? 'Semua (114)' : f === 'meccan' ? 'Makkiyah' : 'Madaniyyah'}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

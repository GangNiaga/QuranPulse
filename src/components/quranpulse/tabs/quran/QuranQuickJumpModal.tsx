'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Search, X, BookOpen, Grid3X3, FileText, Hash, CornerDownLeft } from 'lucide-react'
import {
  resolveQuickJumpCommands,
  type QuickJumpCommandResult,
} from './quick-jump-utils'

interface QuranQuickJumpModalProps {
  open: boolean
  onClose: () => void
  onJumpSurahAyah: (surahId: number, ayahNumber?: number) => void
  onJumpJuz: (juzNumber: number) => void
  onJumpMushafPage: (pageNumber: number) => void
}

export function QuranQuickJumpModal({
  open,
  onClose,
  onJumpSurahAyah,
  onJumpJuz,
  onJumpMushafPage,
}: QuranQuickJumpModalProps) {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const results = useMemo(() => resolveQuickJumpCommands(query), [query])
  const safeSelectedIndex = results.length === 0 ? 0 : Math.min(selectedIndex, results.length - 1)

  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => {
      inputRef.current?.focus()
    }, 40)
    return () => clearTimeout(timer)
  }, [open])

  const executeItem = (item: QuickJumpCommandResult) => {
    if (item.kind === 'ayah') {
      onJumpSurahAyah(item.surahId, item.ayahNumber)
    } else if (item.kind === 'surah') {
      onJumpSurahAyah(item.surah.id)
    } else if (item.kind === 'juz') {
      onJumpJuz(item.juzNumber)
    } else {
      onJumpMushafPage(item.pageNumber)
    }
    setQuery('')
    setSelectedIndex(0)
    onClose()
  }

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((prev) =>
          results.length > 0 ? (prev - 1 + results.length) % results.length : 0
        )
      } else if (e.key === 'Enter' && results[safeSelectedIndex]) {
        e.preventDefault()
        executeItem(results[safeSelectedIndex])
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const renderKindIcon = (item: QuickJumpCommandResult) => {
    if (item.kind === 'ayah') return <Hash className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
    if (item.kind === 'juz') return <Grid3X3 className="h-4 w-4" style={{ color: 'var(--qp-accent, #1b6b5a)' }} />
    if (item.kind === 'mushaf') return <FileText className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
    return <BookOpen className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[95] flex items-start justify-center bg-black/70 p-3 pt-14 backdrop-blur-sm sm:pt-20"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          role="dialog"
          aria-modal="true"
          aria-label="Lompat Pantas Al-Quran"
        >
          <div className="absolute inset-0" onClick={onClose} />
          <motion.div
            className="glass-v7 relative z-10 flex max-h-[78dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl shadow-2xl"
            style={{
              background: 'var(--qp-card-bg, #0a0a0a)',
              border: '1px solid var(--qp-border, rgba(255,255,255,0.12))',
              color: 'var(--qp-text, #f4f4f5)',
            }}
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          >
            <div
              className="flex items-center gap-2 px-3 py-2.5"
              style={{ borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}
            >
              <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0) }}
                placeholder="Taip Yasin, Maryam, 2:255, Juz 30, atau muka 604..."
                aria-label="Cari surah, ayat, juz atau muka surat mushaf"
                className="min-h-[44px] w-full bg-transparent text-sm outline-none placeholder:opacity-60"
                style={{ color: 'var(--qp-text, #f4f4f5)' }}
              />
              <button
                type="button"
                onClick={onClose}
                className="qp-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl cursor-pointer"
                style={{ background: 'var(--qp-bg-light, #141417)', color: 'var(--qp-text-secondary, #a1a1aa)' }}
                aria-label="Tutup Lompat Pantas"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div
              className="flex items-center gap-1.5 overflow-x-auto px-3 py-2"
              style={{ scrollbarWidth: 'none', borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.08))' }}
            >
              {['2:255', 'Yasin', 'Maryam', 'Juz 30', 'muka 604'].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => { setQuery(chip); setSelectedIndex(0) }}
                  className="qp-press min-h-[36px] shrink-0 rounded-lg px-2.5 text-xs font-medium cursor-pointer"
                  style={{ background: 'var(--qp-bg-light, #141417)', border: '1px solid var(--qp-border, rgba(255,255,255,0.1))', color: 'var(--qp-text-secondary, #a1a1aa)' }}
                >
                  {chip}
                </button>
              ))}
            </div>

            <div className="qp-scroll flex-1 overflow-y-auto p-2 space-y-1" style={{ overscrollBehavior: 'contain' }}>
              {results.length === 0 ? (
                <div className="py-10 text-center text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                  Tiada padanan. Cuba &ldquo;Yasin&rdquo;, &ldquo;36:58&rdquo;, &ldquo;Juz 30&rdquo; atau &ldquo;muka 604&rdquo;.
                </div>
              ) : (
                results.map((item, idx) => {
                  const isFocused = idx === safeSelectedIndex
                  return (
                    <button
                      key={`${item.kind}-${item.label}-${idx}`}
                      type="button"
                      onClick={() => executeItem(item)}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className="qp-press flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl px-3 py-2 text-left transition-colors cursor-pointer"
                      style={{
                        background: isFocused ? 'color-mix(in srgb, var(--qp-gold) 14%, transparent)' : 'transparent',
                        border: isFocused ? '1px solid color-mix(in srgb, var(--qp-gold) 45%, transparent)' : '1px solid transparent',
                      }}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: 'var(--qp-bg-light, #141417)', border: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}>
                          {renderKindIcon(item)}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>{item.label}</div>
                          <div className="truncate text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>{item.sublabel}</div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {'arabic' in item && item.arabic && (
                          <span className="font-arabic text-base" style={{ color: 'var(--qp-gold, #d4af37)' }}>{item.arabic}</span>
                        )}
                        {isFocused && <CornerDownLeft className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold, #d4af37)' }} />}
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

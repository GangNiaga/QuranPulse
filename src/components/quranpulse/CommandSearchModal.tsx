'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  BookOpen,
  Compass,
  GraduationCap,
  Search,
  Sparkles,
  Target,
  X,
} from 'lucide-react'
import {
  searchGlobalCommandPalette,
  type CommandPaletteItem,
} from '@/lib/smart-khatam'
import {
  useQuranPulseStore,
  type IbadahTargetView,
} from '@/stores/quranpulse-store'

interface CommandSearchModalProps {
  open: boolean
  onClose: () => void
  onOpenOnboarding?: () => void
}

const VALID_IBADAH_MAP: Record<string, IbadahTargetView> = {
  prayer: 'prayer',
  qibla: 'qibla',
  tracker: 'tracker',
  qadha: 'qadha',
  tasbih: 'tasbih',
  tahlil: 'tahlil',
  doa: 'doa',
  amalan: 'doa',
  musafir: 'prayer',
  hadith: 'hadith',
  khutbah: 'khutbah',
  kalendar: 'kalendar',
  wakaf: 'wakaf',
}

export function CommandSearchModal({
  open,
  onClose,
  onOpenOnboarding,
}: CommandSearchModalProps) {
  const setLastRead = useQuranPulseStore((s) => s.setLastRead)
  const setActiveTab = useQuranPulseStore((s) => s.setActiveTab)
  const navigateToIbadah = useQuranPulseStore((s) => s.navigateToIbadah)
  const setIqraBook = useQuranPulseStore((s) => s.setIqraBook)
  const openUstazWithPrompt = useQuranPulseStore((s) => s.openUstazWithPrompt)

  const [query, setQuery] = useState('')
  const [selectedIdx, setSelectedIdx] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const results = useMemo(() => searchGlobalCommandPalette(query, 12), [query])

  useEffect(() => {
    if (!open) return
    const resetTimer = window.setTimeout(() => {
      setQuery('')
      setSelectedIdx(0)
      inputRef.current?.focus()
    }, 20)
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(resetTimer)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  const executeItem = (item: CommandPaletteItem) => {
    onClose()
    const act = item.action
    if (act.type === 'surah') {
      setLastRead(act.surahId, act.ayahNumber || 1)
      setActiveTab('quran')
    } else if (act.type === 'ibadah') {
      const target = VALID_IBADAH_MAP[act.view] ?? 'prayer'
      navigateToIbadah(target)
    } else if (act.type === 'iqra') {
      setIqraBook(act.book)
      setActiveTab('iqra')
    } else if (act.type === 'ustaz') {
      openUstazWithPrompt(null)
    } else if (act.type === 'khatam-studio') {
      setActiveTab('quran')
    } else if (act.type === 'setup-wizard') {
      onOpenOnboarding?.()
    }
  }

  const renderCategoryIcon = (category: CommandPaletteItem['category']) => {
    switch (category) {
      case 'Surah':
        return <BookOpen className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} aria-hidden="true" />
      case 'Ibadah':
        return <Compass className="h-4 w-4" style={{ color: 'var(--qp-emerald-text, #34d399)' }} aria-hidden="true" />
      case 'Iqra':
        return <GraduationCap className="h-4 w-4" style={{ color: 'var(--qp-emerald-text, #34d399)' }} aria-hidden="true" />
      case 'Ustaz AI':
        return <Sparkles className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} aria-hidden="true" />
      default:
        return <Target className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} aria-hidden="true" />
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[95] flex items-start justify-center p-3 sm:p-6 sm:pt-20 bg-black/70 backdrop-blur-sm"
          style={{ paddingTop: 'max(16px, env(safe-area-inset-top, 0px))' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Carian pantas seluruh QuranPulse"
            data-testid="command-search-modal"
            className="w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl"
            style={{
              background: 'var(--qp-card-bg, #0a0a0a)',
              border: '1px solid var(--qp-border, rgba(255,255,255,0.14))',
              color: 'var(--qp-text, #f4f4f5)',
            }}
            initial={{ y: -12, scale: 0.98, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: -10, scale: 0.98, opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search Input Bar */}
            <div
              className="flex items-center gap-2.5 px-4 py-3"
              style={{ borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}
            >
              <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                data-testid="command-search-input"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setSelectedIdx(0)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault()
                    setSelectedIdx((i) => Math.min(results.length - 1, i + 1))
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault()
                    setSelectedIdx((i) => Math.max(0, i - 1))
                  } else if (e.key === 'Enter' && results[selectedIdx]) {
                    e.preventDefault()
                    executeItem(results[selectedIdx])
                  }
                }}
                placeholder="Cari Surah (cth: kahfi, 2:255), Tahlil, Kiblat, Iqra..."
                className="flex-1 min-w-0 bg-transparent text-sm focus:outline-none"
                style={{ color: 'var(--qp-text, #f4f4f5)' }}
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup carian pantas"
                className="min-h-[40px] min-w-[40px] rounded-xl inline-flex items-center justify-center qp-press cursor-pointer"
                style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Results List */}
            <div className="max-h-[60vh] overflow-y-auto p-2 space-y-1 qp-scroll overscroll-contain">
              {results.length === 0 ? (
                <div
                  className="py-10 text-center text-xs"
                  style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                >
                  Tiada padanan ditemui untuk &ldquo;{query}&rdquo;. Cuba taip nama surah, nombor ayat (2:255), atau modul ibadah.
                </div>
              ) : (
                results.map((item, idx) => {
                  const active = idx === selectedIdx
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`command-item-${item.id}`}
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => executeItem(item)}
                      className="w-full min-h-[50px] flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors qp-press cursor-pointer"
                      style={{
                        background: active
                          ? 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 14%, transparent))'
                          : 'transparent',
                        border: `1px solid ${
                          active
                            ? 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 40%, transparent))'
                            : 'transparent'
                        }`,
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="h-9 w-9 shrink-0 rounded-xl flex items-center justify-center"
                          style={{ background: 'var(--qp-surface-subtle, rgba(255,255,255,0.05))' }}
                        >
                          {renderCategoryIcon(item.category)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="text-xs font-bold truncate"
                              style={{ color: 'var(--qp-text, #f4f4f5)' }}
                            >
                              {item.title}
                            </span>
                            <span
                              className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md shrink-0"
                              style={{
                                background: 'var(--qp-surface-subtle, rgba(255,255,255,0.06))',
                                color: 'var(--qp-text-secondary, #a1a1aa)',
                              }}
                            >
                              {item.category}
                            </span>
                          </div>
                          <div
                            className="text-[11px] truncate mt-0.5"
                            style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                          >
                            {item.subtitle}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.arabic && (
                          <span
                            className="font-arabic text-base hidden sm:inline"
                            style={{ color: 'var(--qp-gold, #d4af37)' }}
                            lang="ar"
                            dir="rtl"
                          >
                            {item.arabic}
                          </span>
                        )}
                        <ArrowRight
                          className="h-3.5 w-3.5"
                          style={{ color: 'var(--qp-text-muted, #71717a)' }}
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  )
                })
              )}
            </div>

            {/* Footer Hints */}
            <div
              className="flex items-center justify-between px-4 py-2 text-[10.5px]"
              style={{
                background: 'var(--qp-bg-medium, #0a0a0a)',
                borderTop: '1px solid var(--qp-border, rgba(255,255,255,0.08))',
                color: 'var(--qp-text-secondary, #a1a1aa)',
              }}
            >
              <span>Tip: Taip 2:255 untuk lompat terus ke Ayat Kursi</span>
              <span className="hidden sm:inline">Ctrl+K / Esc untuk tutup</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

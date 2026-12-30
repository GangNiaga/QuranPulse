'use client'
import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  BookOpen, Lock, CheckCircle, ChevronRight, Layers, ChevronLeft,
} from 'lucide-react'
import { IQRA_BOOKS, QURAN_VERSES_PER_BOOK, LEARNING_PATH } from './types'

interface IqraBookNavigatorProps {
  bookProgress: (bookId: number) => number
  setIqraBook: (book: number) => void
  setIqraPage: (page: number) => void
  setView: (view: 'books' | 'reader' | 'letters' | 'tajwid' | 'combined') => void
}

const LEVEL_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  'Pemula': { bg: 'var(--qp-surface-subtle)', text: 'var(--qp-accent)', border: 'var(--qp-border)' },
  'Asas': { bg: 'var(--qp-surface-subtle)', text: 'var(--qp-accent)', border: 'var(--qp-border)' },
  'Pertengahan': { bg: 'var(--qp-accent-soft)', text: 'var(--qp-gold)', border: 'var(--qp-accent-border)' },
  'Lanjutan': { bg: 'var(--qp-warn-bg)', text: 'var(--qp-warn-text)', border: 'var(--qp-warn-border)' },
  'Mahir': { bg: 'var(--qp-emerald-soft)', text: 'var(--qp-emerald-text)', border: 'var(--qp-emerald-border)' },
  'Mumtaz': { bg: 'var(--qp-accent-soft)', text: 'var(--qp-gold)', border: 'var(--qp-accent-border)' },
}

export function IqraBookNavigator({
  bookProgress,
  setIqraBook,
  setIqraPage,
  setView,
}: IqraBookNavigatorProps) {
  const [showCombined, setShowCombined] = useState(false)

  const isBookLocked = (bookId: number): boolean => {
    if (bookId === 1) return false
    return bookProgress(bookId - 1) < 50
  }

  const handleBookTap = (bookId: number) => {
    if (isBookLocked(bookId)) return
    setIqraBook(bookId)
    setIqraPage(1)
    setView('reader')
  }

  if (showCombined) {
    return (
      <div className="space-y-3 pb-10">
        <div className="flex items-center justify-between">
          <button
            type="button"
            className="flex min-h-[44px] items-center gap-1 text-xs font-medium text-[var(--qp-gold)] cursor-pointer"
            onClick={() => setShowCombined(false)}
          >
            <ChevronLeft className="h-4 w-4" /> Kembali
          </button>
          <div className="flex items-center gap-1.5">
            <Layers className="h-4 w-4 text-[var(--qp-gold)]" />
            <span className="text-xs font-semibold text-[var(--qp-gold)]">Paparan Gabungan (6 Buku)</span>
          </div>
          <div className="w-14" />
        </div>

        <div className="space-y-3">
          {IQRA_BOOKS.map((book, bookIdx) => {
            const prog = bookProgress(book.id)
            const path = LEARNING_PATH[bookIdx]
            return (
              <div
                key={book.id}
                className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-3.5 space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold"
                    style={{ background: `${book.color}22`, color: book.color }}
                  >
                    {book.id}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="truncate text-xs font-semibold text-[var(--qp-text)]">{book.title}</div>
                    <div className="truncate text-xs text-[var(--qp-text-secondary)]">{book.desc}</div>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold"
                    style={{
                      background: LEVEL_COLORS[book.level]?.bg || 'var(--qp-surface-subtle)',
                      color: LEVEL_COLORS[book.level]?.text || 'var(--qp-accent)',
                      border: `1px solid ${LEVEL_COLORS[book.level]?.border || 'var(--qp-border)'}`,
                    }}
                  >
                    {book.level}
                  </span>
                </div>

                <div className="text-xs text-[var(--qp-text-secondary)]">{book.focus}</div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full overflow-hidden bg-[var(--qp-surface-subtle)]">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: book.color }}
                      animate={{ width: `${prog}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold" style={{ color: book.color }}>{prog}%</span>
                </div>

                {QURAN_VERSES_PER_BOOK[book.id] && (
                  <div className="space-y-1.5 pt-1">
                    {QURAN_VERSES_PER_BOOK[book.id].slice(0, 2).map((v, vi) => (
                      <div
                        key={vi}
                        className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-2.5"
                      >
                        <p className="font-arabic text-base leading-loose text-right text-[var(--qp-text)]" dir="rtl">
                          {v.verse}
                        </p>
                        <p className="mt-1 text-xs text-[var(--qp-text-secondary)]">{v.translation}</p>
                        <p className="mt-0.5 text-xs text-[var(--qp-text-muted)]">{v.surah}</p>
                      </div>
                    ))}
                  </div>
                )}

                {path && (
                  <div className="flex items-center gap-1.5 pt-1 text-xs text-[var(--qp-text-secondary)]">
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                      style={{ background: `${book.color}18`, color: book.color }}
                    >
                      {path.step}
                    </span>
                    <span className="truncate">{path.desc}</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2.5">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <BookOpen className="h-4 w-4 shrink-0 text-[var(--qp-gold)]" />
          <span className="truncate text-xs font-semibold text-[var(--qp-text)]">Laluan 6 Buku Iqra</span>
        </div>
        <button
          type="button"
          className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-3 text-xs font-medium text-[var(--qp-gold)] cursor-pointer"
          onClick={() => setShowCombined(true)}
        >
          <Layers className="h-3.5 w-3.5" />
          Semua Siri
        </button>
      </div>

      {/* Compact 6-Book Grid (Zero overlapping text, >= 44px touch targets) */}
      <div className="grid grid-cols-2 gap-2.5">
        {IQRA_BOOKS.map((book) => {
          const prog = bookProgress(book.id)
          const locked = isBookLocked(book.id)
          const complete = prog >= 100

          return (
            <button
              key={book.id}
              type="button"
              onClick={() => handleBookTap(book.id)}
              disabled={locked}
              className={`flex min-h-[124px] flex-col justify-between rounded-2xl border p-3 text-left transition-colors ${
                locked
                  ? 'border-[var(--qp-border)] bg-[var(--qp-card-bg)] opacity-65 cursor-not-allowed'
                  : 'border-[var(--qp-border)] bg-[var(--qp-card-bg)] hover:border-[var(--qp-accent-border)] active:scale-[0.98] cursor-pointer'
              }`}
            >
              {/* Top row: Book number badge + Status icon (NO overlay covering text!) */}
              <div className="flex items-center justify-between gap-2 w-full">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold"
                  style={{ background: `${book.color}20`, color: book.color }}
                >
                  {book.id}
                </span>
                {locked ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-2 py-0.5 text-xs text-[var(--qp-text-secondary)]">
                    <Lock className="h-3 w-3" /> Buku {book.id - 1}
                  </span>
                ) : complete ? (
                  <CheckCircle className="h-4 w-4 text-[var(--qp-emerald-text)] shrink-0" />
                ) : (
                  <span className="inline-flex items-center gap-0.5 text-xs font-semibold" style={{ color: book.color }}>
                    {prog}% <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>

              {/* Middle: Title & concise focus */}
              <div className="my-2 min-w-0">
                <div className="truncate text-xs font-bold text-[var(--qp-text)]">{book.title}</div>
                <div className="mt-0.5 line-clamp-2 text-xs leading-snug text-[var(--qp-text-secondary)]">
                  {book.desc}
                </div>
              </div>

              {/* Bottom: Level pill + clean progress bar */}
              <div className="w-full space-y-1.5">
                <span
                  className="inline-block rounded-full px-2 py-0.5 text-xs font-semibold"
                  style={{
                    background: LEVEL_COLORS[book.level]?.bg || 'var(--qp-surface-subtle)',
                    color: LEVEL_COLORS[book.level]?.text || 'var(--qp-accent)',
                    border: `1px solid ${LEVEL_COLORS[book.level]?.border || 'var(--qp-border)'}`,
                  }}
                >
                  {book.level}
                </span>
                <div className="h-1.5 w-full rounded-full overflow-hidden bg-[var(--qp-surface-subtle)]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${prog}%`, background: complete ? 'var(--qp-emerald-text)' : book.color }}
                  />
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Unlock hint */}
      <p className="flex items-center justify-center gap-1.5 text-xs text-[var(--qp-text-muted)] pt-0.5">
        <Lock className="h-3 w-3 shrink-0" />
        Buku seterusnya dibuka apabila buku sebelumnya mencapai 50%.
      </p>
    </div>
  )
}

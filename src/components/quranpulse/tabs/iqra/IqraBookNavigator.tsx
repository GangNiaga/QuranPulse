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
  'Pemula': { bg: 'rgba(106,106,182,0.14)', text: '#a5b4fc', border: 'rgba(106,106,182,0.3)' },
  'Asas': { bg: 'rgba(74,74,166,0.16)', text: '#93c5fd', border: 'rgba(74,74,166,0.3)' },
  'Pertengahan': { bg: 'rgba(212,175,55,0.14)', text: '#d4af37', border: 'rgba(212,175,55,0.3)' },
  'Lanjutan': { bg: 'rgba(224,192,96,0.14)', text: '#facc15', border: 'rgba(224,192,96,0.3)' },
  'Mahir': { bg: 'rgba(16,185,129,0.14)', text: '#34d399', border: 'rgba(16,185,129,0.3)' },
  'Mumtaz': { bg: 'rgba(212,175,55,0.2)', text: '#fde68a', border: 'rgba(212,175,55,0.4)' },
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
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            className="flex min-h-[44px] items-center gap-1 text-xs font-medium text-[#d4af37] cursor-pointer"
            onClick={() => setShowCombined(false)}
          >
            <ChevronLeft className="h-4 w-4" /> Kembali
          </button>
          <div className="flex items-center gap-1.5">
            <Layers className="h-4 w-4 text-[#d4af37]" />
            <span className="text-xs font-semibold text-[#d4af37]">Paparan Gabungan (6 Buku)</span>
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
                className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-3.5 space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold"
                    style={{ background: `${book.color}22`, color: book.color }}
                  >
                    {book.id}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="truncate text-xs font-semibold text-zinc-100">{book.title}</div>
                    <div className="truncate text-xs text-zinc-400">{book.desc}</div>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold"
                    style={{
                      background: LEVEL_COLORS[book.level]?.bg || 'rgba(74,74,166,0.14)',
                      color: LEVEL_COLORS[book.level]?.text || '#a5b4fc',
                      border: `1px solid ${LEVEL_COLORS[book.level]?.border || 'rgba(74,74,166,0.25)'}`,
                    }}
                  >
                    {book.level}
                  </span>
                </div>

                <div className="text-xs text-zinc-400">{book.focus}</div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full overflow-hidden bg-zinc-900">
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
                        className="rounded-xl border border-white/8 bg-zinc-950 p-2.5"
                      >
                        <p className="font-arabic text-base leading-loose text-right text-zinc-100" dir="rtl">
                          {v.verse}
                        </p>
                        <p className="mt-1 text-xs text-zinc-400">{v.translation}</p>
                        <p className="mt-0.5 text-xs text-zinc-500">{v.surah}</p>
                      </div>
                    ))}
                  </div>
                )}

                {path && (
                  <div className="flex items-center gap-1.5 pt-1 text-xs text-zinc-400">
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
          <BookOpen className="h-4 w-4 shrink-0 text-[#d4af37]" />
          <span className="truncate text-xs font-semibold text-zinc-100">Laluan 6 Buku Iqra</span>
        </div>
        <button
          type="button"
          className="flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/10 px-2.5 text-xs font-medium text-[#d4af37] cursor-pointer"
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
                  ? 'border-white/8 bg-[#0a0a0a]/60 opacity-65 cursor-not-allowed'
                  : 'border-white/12 bg-[#0a0a0a] hover:border-[#d4af37]/50 active:scale-[0.98] cursor-pointer'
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
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-zinc-900 px-2 py-0.5 text-xs text-zinc-400">
                    <Lock className="h-3 w-3" /> Buku {book.id - 1}
                  </span>
                ) : complete ? (
                  <CheckCircle className="h-4 w-4 text-emerald-400 shrink-0" />
                ) : (
                  <span className="inline-flex items-center gap-0.5 text-xs font-semibold" style={{ color: book.color }}>
                    {prog}% <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>

              {/* Middle: Title & concise focus */}
              <div className="my-2 min-w-0">
                <div className="truncate text-xs font-bold text-zinc-100">{book.title}</div>
                <div className="mt-0.5 line-clamp-2 text-xs leading-snug text-zinc-400">
                  {book.desc}
                </div>
              </div>

              {/* Bottom: Level pill + clean progress bar */}
              <div className="w-full space-y-1.5">
                <span
                  className="inline-block rounded-full px-2 py-0.5 text-xs font-semibold"
                  style={{
                    background: LEVEL_COLORS[book.level]?.bg || 'rgba(74,74,166,0.14)',
                    color: LEVEL_COLORS[book.level]?.text || '#a5b4fc',
                    border: `1px solid ${LEVEL_COLORS[book.level]?.border || 'rgba(74,74,166,0.25)'}`,
                  }}
                >
                  {book.level}
                </span>
                <div className="h-1.5 w-full rounded-full overflow-hidden bg-zinc-900">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${prog}%`, background: complete ? '#22c55e' : book.color }}
                  />
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Unlock hint */}
      <p className="flex items-center justify-center gap-1.5 text-xs text-zinc-500 pt-0.5">
        <Lock className="h-3 w-3 shrink-0" />
        Buku seterusnya dibuka apabila buku sebelumnya mencapai 50%.
      </p>
    </div>
  )
}

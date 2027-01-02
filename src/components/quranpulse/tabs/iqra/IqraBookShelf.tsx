'use client'

import React from 'react'
import { Award, BookOpen, CheckCircle2, ChevronRight, Layers, Lock } from 'lucide-react'
import { IQRA_BOOK_THEMES, toArabicIndic } from '@/lib/iqra-book-data'
import { getBookUnlockStatus } from '@/lib/iqra-progress-store'

interface IqraBookShelfProps {
  completedPages: string[]
  ebtaPassed: number[]
  currentBook: number
  currentPage: number
  onOpenBook: (bookId: number, page: number) => void
  onOpenCombined: () => void
}

export function IqraBookShelf({
  completedPages,
  ebtaPassed,
  currentBook,
  currentPage,
  onOpenBook,
  onOpenCombined,
}: IqraBookShelfProps) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <BookOpen className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
          <span className="truncate text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>
            Buku Iqra&apos; 1–6 (192 Muka Surat)
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenCombined}
          className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl px-3 text-xs font-medium cursor-pointer"
          style={{
            background: 'var(--qp-accent-soft)',
            border: '1px solid var(--qp-accent-border)',
            color: 'var(--qp-gold)',
          }}
        >
          <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Semua Siri</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {IQRA_BOOK_THEMES.map((book) => {
          const status = getBookUnlockStatus(book.id, completedPages, ebtaPassed)
          const isCurrent = book.id === currentBook
          const targetPage = isCurrent ? currentPage : 1

          return (
            <button
              key={book.id}
              type="button"
              disabled={!status.unlocked}
              onClick={() => onOpenBook(book.id, targetPage)}
              className="flex min-h-[140px] flex-col justify-between rounded-2xl border p-3 text-left transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              style={{
                background: 'var(--qp-card-bg)',
                borderColor: isCurrent
                  ? book.coverHex
                  : status.ebtaPassed
                    ? 'var(--qp-emerald-border)'
                    : 'var(--qp-border)',
              }}
            >
              {/* Book Header: Cover Spine Badge + Status */}
              <div className="flex items-center justify-between gap-1.5 w-full">
                <span
                  dir="rtl"
                  lang="ar"
                  className="font-arabic flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-base font-bold text-white"
                  style={{ background: `linear-gradient(135deg, ${book.spineHex}, ${book.coverHex})` }}
                >
                  {book.arabicNumber}
                </span>

                {!status.unlocked ? (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs leading-tight font-semibold whitespace-nowrap"
                    style={{
                      background: 'var(--qp-bg-medium)',
                      color: 'var(--qp-text-secondary)',
                      border: '1px solid var(--qp-border)',
                    }}
                  >
                    <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                    Jilid {book.id - 1}
                  </span>
                ) : status.ebtaPassed ? (
                  <span
                    className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs leading-tight font-bold whitespace-nowrap"
                    style={{
                      background: 'var(--qp-emerald-soft)',
                      color: 'var(--qp-emerald-text)',
                      border: '1px solid var(--qp-emerald-border)',
                    }}
                  >
                    <Award className="h-3 w-3 shrink-0" aria-hidden="true" />
                    EBTA
                  </span>
                ) : status.completedCount >= status.totalPages ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-emerald-text)' }} aria-hidden="true" />
                ) : (
                  <span
                    className="inline-flex items-center gap-0.5 text-xs font-bold tabular-nums shrink-0"
                    style={{ color: book.coverHex }}
                  >
                    {status.percent}%
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </span>
                )}
              </div>

              {/* Title + Subtitle */}
              <div className="my-2 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="truncate text-xs font-bold" style={{ color: 'var(--qp-text)' }}>
                    {book.title}
                  </span>
                  <span className="text-xs leading-tight shrink-0" style={{ color: 'var(--qp-text-muted)' }}>
                    {toArabicIndic(book.pages)} ms
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-xs leading-snug" style={{ color: 'var(--qp-text-secondary)' }}>
                  {book.subtitle}
                </p>
              </div>

              {/* Footer: Color label + progress bar */}
              <div className="w-full space-y-1.5">
                <div className="flex items-center justify-between gap-1 text-xs leading-tight font-semibold">
                  <span style={{ color: 'var(--qp-text-muted)' }}>{book.colorNameMs}</span>
                  <span className="tabular-nums" style={{ color: 'var(--qp-text-secondary)' }}>
                    {status.completedCount}/{status.totalPages}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: 'var(--qp-surface-subtle)' }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${status.percent}%`,
                      background: status.ebtaPassed ? 'var(--qp-emerald-text)' : book.coverHex,
                    }}
                  />
                </div>
              </div>
            </button>
          )
        })}
      </div>

      <p className="flex items-center justify-center gap-1.5 text-xs pt-0.5 text-center" style={{ color: 'var(--qp-text-muted)' }}>
        <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Jilid seterusnya dibuka apabila jilid sebelumnya mencapai 50% atau lulus EBTA.</span>
      </p>
    </div>
  )
}

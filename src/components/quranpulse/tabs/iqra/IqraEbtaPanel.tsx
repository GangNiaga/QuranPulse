'use client'

import React, { useState } from 'react'
import { Award, BookOpen, CheckCircle2, ChevronRight, ShieldCheck } from 'lucide-react'
import {
  IQRA_TALAQQI_GUIDANCE_MS,
  getIqraBookTheme,
} from '@/lib/iqra-book-data'

interface IqraEbtaPanelProps {
  book: number
  isPassed: boolean
  completedCount: number
  stuckCountOnPage: number
  onPassEbta: (book: number) => void
  onSelectBook: (book: number, page?: number) => void
  onOpenJuzAmma?: () => void
}

const EBTA_CRITERIA = [
  'Bacaan lancar terus tanpa mengeja (kaedah CBSA).',
  'Tanpa bantuan transliterasi Rumi — membaca terus huruf Arab.',
  'Harakat, panjang pendek (mad), dan sifat huruf dibaca tepat.',
  'Disahkan atau disemak secara lisan oleh guru / ibu bapa.',
]

export function IqraEbtaPanel({
  book,
  isPassed,
  completedCount,
  stuckCountOnPage,
  onPassEbta,
  onSelectBook,
  onOpenJuzAmma,
}: IqraEbtaPanelProps) {
  const theme = getIqraBookTheme(book)
  const [checked, setChecked] = useState<boolean[]>([false, false, false, false])
  const [justPassed, setJustPassed] = useState(false)

  const allChecked = checked.every(Boolean)
  const hasPassed = isPassed || justPassed

  const toggleItem = (idx: number) => {
    setChecked((prev) => prev.map((v, i) => (i === idx ? !v : v)))
  }

  const handlePass = () => {
    onPassEbta(book)
    setJustPassed(true)
  }

  return (
    <section
      aria-label={`Panel Penilaian EBTA ${theme.title}`}
      className="rounded-2xl p-4 space-y-3"
      style={{
        background: 'var(--qp-card-bg)',
        border: `1px solid ${hasPassed ? 'var(--qp-emerald-border)' : 'var(--qp-accent-border)'}`,
        color: 'var(--qp-text)',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
            style={{
              background: hasPassed ? 'var(--qp-emerald-soft)' : 'var(--qp-accent-soft)',
              color: hasPassed ? 'var(--qp-emerald-text)' : 'var(--qp-gold)',
            }}
          >
            {hasPassed ? (
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Award className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold truncate">
              Evaluasi Belajar Tahap Akhir (EBTA) · {theme.title}
            </h3>
            <p className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>
              {completedCount}/{theme.pages} muka surat ditanda ·{' '}
              {stuckCountOnPage > 0
                ? `${stuckCountOnPage} petak masih tersangkut`
                : 'Tiada petak tersangkut pada halaman ini'}
            </p>
          </div>
        </div>
        {hasPassed && (
          <span
            className="px-2.5 py-1 rounded-full text-xs leading-tight font-bold shrink-0"
            style={{
              background: 'var(--qp-emerald-soft)',
              color: 'var(--qp-emerald-text)',
              border: '1px solid var(--qp-emerald-border)',
            }}
          >
            Lulus
          </span>
        )}
      </div>

      {/* Readiness Checklist */}
      <div className="space-y-2">
        {EBTA_CRITERIA.map((label, idx) => {
          const active = checked[idx]
          return (
            <button
              key={label}
              type="button"
              onClick={() => toggleItem(idx)}
              aria-pressed={active}
              className="w-full min-h-[44px] rounded-xl px-3 py-2 flex items-center gap-2.5 text-left text-xs cursor-pointer transition-colors"
              style={{
                background: active ? 'var(--qp-emerald-soft)' : 'var(--qp-bg-medium)',
                color: active ? 'var(--qp-emerald-text)' : 'var(--qp-text-secondary)',
                border: `1px solid ${active ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
              }}
            >
              <CheckCircle2
                className="h-4 w-4 shrink-0"
                style={{ opacity: active ? 1 : 0.4 }}
                aria-hidden="true"
              />
              <span className="leading-snug">{label}</span>
            </button>
          )
        })}
      </div>

      <p
        className="text-xs leading-relaxed rounded-xl px-3 py-2"
        style={{
          background: 'var(--qp-bg-medium)',
          color: 'var(--qp-text-secondary)',
          border: '1px solid var(--qp-border)',
        }}
      >
        {IQRA_TALAQQI_GUIDANCE_MS}
      </p>

      <div className="flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          onClick={handlePass}
          disabled={stuckCountOnPage > 0 && !hasPassed}
          className="flex-1 min-h-[46px] px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          style={{
            background: hasPassed ? 'var(--qp-emerald-text)' : theme.coverHex,
            color: hasPassed ? '#061511' : '#FFFFFF',
          }}
        >
          <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
          {hasPassed
            ? `Lulus EBTA ${theme.title} Direkodkan`
            : allChecked
              ? `Tanda Lulus EBTA ${theme.title}`
              : `Rekod Lulus EBTA ${theme.title}`}
        </button>

        {book < 6 ? (
          <button
            type="button"
            onClick={() => onSelectBook(book + 1, 1)}
            className="min-h-[46px] px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            style={{
              background: 'var(--qp-bg-medium)',
              color: 'var(--qp-text)',
              border: '1px solid var(--qp-border)',
            }}
          >
            <span>Naik Iqra&apos; {book + 1}</span>
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        ) : (
          onOpenJuzAmma && (
            <button
              type="button"
              onClick={onOpenJuzAmma}
              className="min-h-[46px] px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              style={{
                background: 'var(--qp-emerald-soft)',
                color: 'var(--qp-emerald-text)',
                border: '1px solid var(--qp-emerald-border)',
              }}
            >
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Terus ke Juz Amma</span>
            </button>
          )
        )}
      </div>

      {stuckCountOnPage > 0 && !hasPassed && (
        <p className="text-xs" style={{ color: 'var(--qp-warn-text)' }}>
          Selesaikan atau kosongkan {stuckCountOnPage} petak tersangkut sebelum menanda lulus EBTA.
        </p>
      )}
    </section>
  )
}

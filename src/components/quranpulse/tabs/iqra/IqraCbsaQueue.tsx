'use client'

import React, { useMemo, useState } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Flag,
  RotateCcw,
  Volume2,
} from 'lucide-react'
import { getIqraBookTheme } from '@/lib/iqra-book-data'
import {
  buildStuckQueueEntries,
  type IqraStuckQueueEntry,
} from '@/lib/iqra-progress-store'

interface IqraCbsaQueueProps {
  stuckCells: string[]
  playingAudio: string | null
  onPlayAudio: (text: string, id: string, speed?: number) => void
  onOpenPage: (book: number, page: number) => void
  onClearCell: (cellId: string) => void
  onClearAll: () => void
}

export function IqraCbsaQueue({
  stuckCells,
  playingAudio,
  onPlayAudio,
  onOpenPage,
  onClearCell,
  onClearAll,
}: IqraCbsaQueueProps) {
  const [expanded, setExpanded] = useState(false)
  const entries = useMemo(() => buildStuckQueueEntries(stuckCells), [stuckCells])

  const grouped = useMemo(() => {
    const map = new Map<string, IqraStuckQueueEntry[]>()
    for (const entry of entries) {
      const key = `${entry.book}-${entry.page}`
      const list = map.get(key)
      if (list) list.push(entry)
      else map.set(key, [entry])
    }
    return Array.from(map.entries())
  }, [entries])

  if (entries.length === 0) {
    return (
      <div
        className="rounded-2xl px-3.5 py-3 flex items-center gap-2.5 text-xs"
        style={{
          background: 'var(--qp-card-bg)',
          border: '1px solid var(--qp-border)',
          color: 'var(--qp-text-secondary)',
        }}
      >
        <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-emerald-text)' }} aria-hidden="true" />
        <span className="leading-snug">
          Barisan Ulangan CBSA kosong — tanda petak tersangkut semasa membaca Buku Iqra&apos; untuk ulang kaji pantas.
        </span>
      </div>
    )
  }

  return (
    <section
      aria-label="Barisan Ulangan Petak Tersangkut CBSA"
      className="rounded-2xl overflow-hidden"
      style={{
        background: 'var(--qp-card-bg)',
        border: '1px solid var(--qp-warn-border)',
      }}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="w-full min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'var(--qp-warn-bg)', color: 'var(--qp-warn-text)' }}
          >
            <Flag className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="text-xs font-bold truncate" style={{ color: 'var(--qp-text)' }}>
              Barisan Ulangan CBSA ({entries.length} petak)
            </div>
            <div className="text-xs truncate" style={{ color: 'var(--qp-text-secondary)' }}>
              {grouped.length} muka surat perlu ulang kaji
            </div>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}
          style={{ color: 'var(--qp-text-secondary)' }}
          aria-hidden="true"
        />
      </button>

      {expanded && (
        <div className="px-3.5 pb-3.5 pt-2 space-y-2.5 border-t" style={{ borderColor: 'var(--qp-border)' }}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>
              Ketuk huruf untuk dengar semula atau tandakan selesai.
            </span>
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer"
              style={{
                background: 'var(--qp-bg-medium)',
                color: 'var(--qp-text-secondary)',
                border: '1px solid var(--qp-border)',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Kosongkan
            </button>
          </div>

          <div className="space-y-2">
            {grouped.map(([groupKey, items]) => {
              const first = items[0]
              const theme = getIqraBookTheme(first.book)
              return (
                <div
                  key={groupKey}
                  className="rounded-xl p-2.5 space-y-2"
                  style={{
                    background: 'var(--qp-bg-medium)',
                    border: '1px solid var(--qp-border)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ background: theme.coverHex }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-bold truncate" style={{ color: 'var(--qp-text)' }}>
                        {theme.title} · Ms {first.page}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenPage(first.book, first.page)}
                      className="inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer"
                      style={{
                        background: 'var(--qp-accent-soft)',
                        color: 'var(--qp-gold)',
                        border: '1px solid var(--qp-accent-border)',
                      }}
                    >
                      <span>Buka</span>
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div dir="rtl" lang="ar" className="flex flex-wrap gap-1.5">
                    {items.map((item) => {
                      const audioId = `cbsa-${item.cellId}`
                      const isPlaying = playingAudio === audioId
                      return (
                        <div
                          key={item.cellId}
                          className="inline-flex items-center rounded-xl overflow-hidden"
                          style={{
                            background: 'var(--qp-card-bg)',
                            border: `1px solid ${isPlaying ? 'var(--qp-gold)' : 'var(--qp-border)'}`,
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => onPlayAudio(item.cell.audioText, audioId, 0.78)}
                            aria-label={`Dengar petak ${item.cell.arabic}`}
                            className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 font-arabic text-lg font-semibold cursor-pointer"
                            style={{ color: isPlaying ? 'var(--qp-gold)' : 'var(--qp-text)' }}
                          >
                            <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{item.cell.arabic}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onClearCell(item.cellId)}
                            aria-label={`Padam tanda tersangkut ${item.cell.arabic}`}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center border-r cursor-pointer"
                            style={{
                              borderColor: 'var(--qp-border)',
                              color: 'var(--qp-emerald-text)',
                            }}
                          >
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}

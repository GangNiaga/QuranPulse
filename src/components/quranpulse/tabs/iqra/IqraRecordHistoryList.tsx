'use client'

import React from 'react'
import { Trash2 } from 'lucide-react'
import { getIqraBookTheme, type IqraProgressRecord } from '@/lib/iqra-book-data'
import { IQRA_STATUS_META } from './iqra-paper-palettes'

interface IqraRecordHistoryListProps {
  profileName: string
  records: IqraProgressRecord[]
  onDeleteRecord: (id: string) => void
}

export function IqraRecordHistoryList({
  profileName,
  records,
  onDeleteRecord,
}: IqraRecordHistoryListProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold">Rekod Bacaan ({records.length})</h4>
        <span className="text-xs" style={{ color: 'var(--qp-text-muted)' }}>
          Lokal di peranti
        </span>
      </div>

      {records.length === 0 ? (
        <div
          className="rounded-xl p-4 text-center text-xs"
          style={{
            background: 'var(--qp-bg-medium)',
            border: '1px dashed var(--qp-border)',
            color: 'var(--qp-text-secondary)',
          }}
        >
          Belum ada rekod untuk {profileName}.
        </div>
      ) : (
        <div className="space-y-1.5">
          {records.map((rec) => {
            const bTheme = getIqraBookTheme(rec.book)
            const meta = IQRA_STATUS_META[rec.status]
            return (
              <div
                key={rec.id}
                className="rounded-xl p-3 flex items-start justify-between gap-2 text-xs"
                style={{
                  background: 'var(--qp-bg-medium)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-bold" style={{ color: bTheme.coverHex }}>
                      {bTheme.title} Ms {rec.page}
                    </span>
                    <span className="text-xs font-semibold" style={{ color: meta.color }}>
                      {meta.shortLabel}
                    </span>
                    <span className="text-xs tabular-nums" style={{ color: 'var(--qp-text-muted)' }}>
                      {rec.date}
                    </span>
                  </div>
                  {rec.note && (
                    <p className="text-xs break-words" style={{ color: 'var(--qp-text-secondary)' }}>
                      {rec.note}
                    </p>
                  )}
                  {rec.stuckCount > 0 && (
                    <p className="text-xs" style={{ color: 'var(--qp-warn-text)' }}>
                      {rec.stuckCount} petak tersangkut
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteRecord(rec.id)}
                  aria-label={`Padam rekod Iqra ${rec.book} muka ${rec.page}`}
                  className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
                  style={{ color: 'var(--qp-warn-text)' }}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

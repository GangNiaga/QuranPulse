'use client'

import { BookOpen, CheckCircle2, HardDrive, Loader2, ShieldCheck } from 'lucide-react'
import type { OfflineQuranStatus } from '@/lib/quran/offline-store'

interface OfflineCorpusCardProps {
  corpusStatus: OfflineQuranStatus | null
  isHydratingCorpus: boolean
  onHydrateCorpus: () => void
}

export function OfflineCorpusCard({
  corpusStatus,
  isHydratingCorpus,
  onHydrateCorpus,
}: OfflineCorpusCardProps) {
  return (
    <div
      className="rounded-xl p-3.5 space-y-2.5"
      style={{
        background: 'var(--qp-card-bg, #0a0a0a)',
        border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
            style={{
              background: 'rgba(27, 107, 90, 0.14)',
              border: '1px solid rgba(27, 107, 90, 0.35)',
              color: 'var(--qp-accent, #10b981)',
            }}
          >
            <BookOpen className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold truncate" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              Teks Al-Quran Luar Talian
            </h3>
            <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              114 Surah · 6,236 Ayat · Rasm Uthmani &amp; Terjemahan Melayu
            </p>
          </div>
        </div>

        <span
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
          style={
            corpusStatus?.ready
              ? {
                  background: 'rgba(27, 107, 90, 0.14)',
                  border: '1px solid rgba(27, 107, 90, 0.35)',
                  color: 'var(--qp-accent, #10b981)',
                }
              : {
                  background: 'var(--qp-bg-light, #141417)',
                  border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
                  color: 'var(--qp-text-secondary, #a1a1aa)',
                }
          }
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          {corpusStatus?.ready ? 'Sedia Offline' : 'Memuatkan'}
        </span>
      </div>

      <div
        className="rounded-lg p-2.5 text-xs leading-relaxed flex items-start gap-2"
        style={{
          background: 'var(--qp-bg-medium, #0e0e11)',
          border: '1px solid var(--qp-border, rgba(255,255,255,0.08))',
          color: 'var(--qp-text-secondary, #a1a1aa)',
        }}
      >
        <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--qp-gold, #d4af37)' }} />
        <div className="space-y-1">
          <p className="font-medium" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            Patuh KDN Akta 326 (Tiada Tulisan Rumi pada Ayat Al-Quran)
          </p>
          <p>
            {corpusStatus?.kdnAkta326Status ||
              'Sedia untuk semakan rasmi LPPPQ KDN (Akta 326) & permohonan rasmi Tafsir Pimpinan Ar-Rahman JAKIM.'}
          </p>
        </div>
      </div>

      {!corpusStatus?.hydratedInIndexedDb && (
        <button
          type="button"
          onClick={onHydrateCorpus}
          disabled={isHydratingCorpus}
          className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors disabled:opacity-60 cursor-pointer"
          style={{
            background: 'rgba(27, 107, 90, 0.14)',
            border: '1px solid rgba(27, 107, 90, 0.35)',
            color: 'var(--qp-accent, #10b981)',
          }}
        >
          {isHydratingCorpus ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <HardDrive className="h-4 w-4" />
          )}
          <span>
            {isHydratingCorpus
              ? 'Menyimpan 114 Surah ke IndexedDB...'
              : 'Simpan Kekal 114 Surah dalam Storan Peranti'}
          </span>
        </button>
      )}
    </div>
  )
}

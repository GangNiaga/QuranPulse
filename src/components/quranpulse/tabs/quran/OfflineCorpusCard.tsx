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
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-3.5 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <BookOpen className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-zinc-100 truncate">
              Teks Al-Quran Luar Talian
            </h3>
            <p className="text-xs text-zinc-400">
              114 Surah · 6,236 Ayat · Rasm Uthmani &amp; Terjemahan Melayu
            </p>
          </div>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${
            corpusStatus?.ready
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-zinc-700 bg-zinc-900 text-zinc-300'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          {corpusStatus?.ready ? 'Sedia Offline' : 'Memuatkan'}
        </span>
      </div>

      <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/60 p-2.5 text-xs leading-relaxed text-zinc-400 flex items-start gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#d4af37] mt-0.5" />
        <div className="space-y-1">
          <p className="text-zinc-300 font-medium">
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
          className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 transition-colors disabled:opacity-60 cursor-pointer"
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

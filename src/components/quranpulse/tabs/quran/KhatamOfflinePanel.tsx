'use client'

import { OFFLINE_SURAH_PACKS } from '@/lib/smart-khatam'

interface KhatamOfflinePanelProps {
  onClose: () => void
  onOpenSurah?: (surahId: number, ayahNumber?: number) => void
  onOpenOfflineAudio?: () => void
}

export function KhatamOfflinePanel({
  onClose,
  onOpenSurah,
  onOpenOfflineAudio,
}: KhatamOfflinePanelProps) {
  return (
    <>
      <div
        className="rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-2"
        style={{
          background: 'var(--qp-bg-medium, #0e0e11)',
          borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
        }}
      >
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold">Surah Lazim Pilihan Malaysia</div>
          <div className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Buka terus surah amalan harian atau urus muat turun audio luar talian.
          </div>
        </div>
        {onOpenOfflineAudio && (
          <button
            type="button"
            onClick={() => {
              onClose()
              onOpenOfflineAudio()
            }}
            className="min-h-[40px] px-3 rounded-xl border text-xs font-bold qp-press cursor-pointer"
            style={{
              background: 'var(--qp-emerald-soft, rgba(16,185,129,0.14))',
              borderColor: 'var(--qp-emerald-border, rgba(16,185,129,0.35))',
              color: 'var(--qp-emerald-text, #34d399)',
            }}
          >
            Urus Audio Offline
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {OFFLINE_SURAH_PACKS.map((pack) => (
          <button
            key={pack.surahId}
            type="button"
            onClick={() => {
              onClose()
              onOpenSurah?.(pack.surahId, 1)
            }}
            className="rounded-2xl border p-3.5 flex items-center justify-between gap-2 text-left qp-press cursor-pointer"
            style={{
              background: 'var(--qp-bg-medium, #0e0e11)',
              borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
            }}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold truncate" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                  {pack.surahId}. {pack.title}
                </span>
                <span
                  className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md shrink-0"
                  style={{
                    background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 14%, transparent))',
                    color: 'var(--qp-gold, #d4af37)',
                  }}
                >
                  {pack.tag}
                </span>
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                {pack.versesCount} ayat · ~{pack.estimatedKb} KB teks
              </div>
            </div>
            <span
              className="font-arabic text-lg shrink-0"
              style={{ color: 'var(--qp-gold, #d4af37)' }}
              lang="ar"
              dir="rtl"
            >
              {pack.arabic}
            </span>
          </button>
        ))}
      </div>
    </>
  )
}

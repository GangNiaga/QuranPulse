'use client'

import { Check, Copy, Share2 } from 'lucide-react'
import {
  claimHalaqahJuz,
  createHalaqahCircle,
  summarizeHalaqahCircle,
  toggleHalaqahJuzComplete,
  type HalaqahCircle,
} from '@/lib/smart-khatam'

interface KhatamHalaqahPanelProps {
  halaqahCircle: HalaqahCircle | null
  halaqahStats: ReturnType<typeof summarizeHalaqahCircle> | null
  circleNameInput: string
  memberNameInput: string
  copiedReport: boolean
  onCircleNameChange: (value: string) => void
  onMemberNameChange: (value: string) => void
  onSetCircle: React.Dispatch<React.SetStateAction<HalaqahCircle | null>>
  onCopyWhatsApp: () => void
}

export function KhatamHalaqahPanel({
  halaqahCircle,
  halaqahStats,
  circleNameInput,
  memberNameInput,
  copiedReport,
  onCircleNameChange,
  onMemberNameChange,
  onSetCircle,
  onCopyWhatsApp,
}: KhatamHalaqahPanelProps) {
  if (!halaqahCircle) {
    return (
      <div
        className="rounded-2xl border p-4 space-y-3"
        style={{
          background: 'var(--qp-bg-medium, #0e0e11)',
          borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
        }}
      >
        <div className="text-sm font-bold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
          Cipta Kumpulan Tadarus 30 Juzuk
        </div>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
          Disimpan lokal pada peranti (privasi penuh). Tempah Juzuk 1–30 dan salin laporan kemas kini ke WhatsApp keluarga atau surau.
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={circleNameInput}
            onChange={(e) => onCircleNameChange(e.target.value)}
            placeholder="Nama kumpulan (cth: Tadarus Keluarga)"
            className="flex-1 min-h-[44px] rounded-xl border px-3 text-xs outline-none"
            style={{
              background: 'var(--qp-card-bg, #0a0a0a)',
              borderColor: 'var(--qp-border, rgba(255,255,255,0.12))',
              color: 'var(--qp-text, #f4f4f5)',
            }}
          />
          <button
            type="button"
            data-testid="halaqah-create-btn"
            onClick={() => onSetCircle(createHalaqahCircle(circleNameInput))}
            className="min-h-[44px] px-4 rounded-xl text-xs font-bold shrink-0 qp-press cursor-pointer"
            style={{ background: 'var(--qp-gold-bright, #d4af37)', color: '#09090b' }}
          >
            Mula Halaqah
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <div
        className="rounded-2xl border p-4 space-y-3"
        style={{
          background: 'var(--qp-bg-medium, #0e0e11)',
          borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 40%, transparent))',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-bold truncate" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              {halaqahCircle.name}
            </div>
            <div className="text-[11px] font-mono" style={{ color: 'var(--qp-gold, #d4af37)' }}>
              Kod: {halaqahCircle.inviteCode} · {halaqahStats?.completedCount || 0}/30 Selesai · {halaqahStats?.claimedCount || 0}/30 Ditempah
            </div>
          </div>
          <button
            type="button"
            data-testid="halaqah-copy-whatsapp"
            onClick={onCopyWhatsApp}
            className="min-h-[40px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 qp-press cursor-pointer"
            style={{
              background: copiedReport
                ? 'var(--qp-emerald-soft, rgba(16,185,129,0.18))'
                : 'var(--qp-gold-bright, #d4af37)',
              color: copiedReport ? 'var(--qp-emerald-text, #34d399)' : '#09090b',
            }}
          >
            {copiedReport ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Disalin!</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Salin WhatsApp</span>
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="halaqah-member-name"
            className="text-xs font-semibold"
            style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
          >
            Nama Penempah:
          </label>
          <input
            id="halaqah-member-name"
            type="text"
            value={memberNameInput}
            onChange={(e) => onMemberNameChange(e.target.value)}
            className="min-h-[40px] flex-1 min-w-[140px] rounded-xl border px-3 text-xs outline-none"
            style={{
              background: 'var(--qp-card-bg, #0a0a0a)',
              borderColor: 'var(--qp-border, rgba(255,255,255,0.12))',
              color: 'var(--qp-text, #f4f4f5)',
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
        {Array.from({ length: 30 }, (_, idx) => idx + 1).map((juz) => {
          const claim = halaqahCircle.claims[juz]
          return (
            <div
              key={juz}
              className="rounded-xl border p-2.5 flex flex-col justify-between gap-1.5"
              style={{
                background: claim?.completed
                  ? 'var(--qp-emerald-soft, rgba(16,185,129,0.12))'
                  : claim
                    ? 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 12%, transparent))'
                    : 'var(--qp-bg-medium, #0e0e11)',
                borderColor: claim?.completed
                  ? 'var(--qp-emerald-border, rgba(16,185,129,0.38))'
                  : claim
                    ? 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 40%, transparent))'
                    : 'var(--qp-border, rgba(255,255,255,0.1))',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tabular-nums">Juzuk {juz}</span>
                {claim?.completed && (
                  <Check className="h-3.5 w-3.5" style={{ color: 'var(--qp-emerald-text, #34d399)' }} aria-hidden="true" />
                )}
              </div>
              <div
                className="text-[10.5px] truncate"
                style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
              >
                {claim ? claim.memberName : 'Kosong'}
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  data-testid={`halaqah-claim-${juz}`}
                  onClick={() =>
                    onSetCircle((prev) =>
                      prev ? claimHalaqahJuz(prev, juz, memberNameInput || 'Saya') : prev
                    )
                  }
                  className="flex-1 min-h-[36px] rounded-lg border text-[11px] font-bold qp-press cursor-pointer"
                  style={{
                    background: 'var(--qp-card-bg, #0a0a0a)',
                    color: 'var(--qp-text, #f4f4f5)',
                    borderColor: 'var(--qp-border, rgba(255,255,255,0.12))',
                  }}
                >
                  {claim ? 'Tukar' : 'Tempah'}
                </button>
                {claim && (
                  <button
                    type="button"
                    data-testid={`halaqah-done-${juz}`}
                    onClick={() =>
                      onSetCircle((prev) =>
                        prev ? toggleHalaqahJuzComplete(prev, juz, memberNameInput || 'Saya') : prev
                      )
                    }
                    className="min-h-[36px] px-2 rounded-lg text-[11px] font-bold qp-press cursor-pointer"
                    style={{
                      background: claim.completed ? '#059669' : 'var(--qp-gold-bright, #d4af37)',
                      color: claim.completed ? '#ffffff' : '#09090b',
                    }}
                  >
                    {claim.completed ? 'Batal' : 'Siap'}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => onSetCircle(createHalaqahCircle(circleNameInput))}
          className="min-h-[40px] px-2 text-xs font-semibold underline inline-flex items-center gap-1.5 qp-press cursor-pointer"
          style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          Mula Kumpulan Baharu (Reset)
        </button>
      </div>
    </>
  )
}

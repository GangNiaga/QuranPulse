'use client'

import { useState, useEffect, useRef } from 'react'
import {
  HeartHandshake,
  Wallet,
  Copy,
  Check,
  ExternalLink,
  ShoppingBag,
  Sparkles,
  QrCode,
  ShieldCheck,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

export type SupportMoment = 'poster' | 'tahlil' | 'tetapan' | 'wakaf'

export interface SokongBeradabProps {
  /** Which respectful moment triggered this card */
  moment: SupportMoment
  /** Optional custom heading override */
  title?: string
  /** Compact layout for modals / post-action sheets */
  compact?: boolean
  /** Optional callback to open full Wakaf/Sokong Pembangun tab */
  onOpenFullSupport?: () => void
  className?: string
}

export const QUICK_SUPPORT_AMOUNTS = [5, 10, 30, 50] as const

export const SUPPORT_CHANNEL_CONFIG = {
  qrPath: process.env.NEXT_PUBLIC_SUPPORT_QR_PATH?.trim() || '',
  recipientName: process.env.NEXT_PUBLIC_SUPPORT_RECIPIENT_NAME?.trim() || '',
  paymentUrl: process.env.NEXT_PUBLIC_SUPPORT_PAYMENT_URL?.trim() || '',
  merchantName: process.env.NEXT_PUBLIC_SUPPORT_MERCHANT_NAME?.trim() || '',
  duitNowAccount: process.env.NEXT_PUBLIC_SUPPORT_DUITNOW_ACCOUNT?.trim() || '',
  duitNowBank: process.env.NEXT_PUBLIC_SUPPORT_DUITNOW_BANK?.trim() || '',
  duitNowName: process.env.NEXT_PUBLIC_SUPPORT_DUITNOW_NAME?.trim() || '',
} as const

const OFFICIAL_FALLBACK_PORTALS = [
  { label: 'YWM (gowakaf.ywm.gov.my)', href: 'https://gowakaf.ywm.gov.my' },
  { label: 'MAIWP (maiwp.gov.my)', href: 'https://www.maiwp.gov.my' },
  { label: 'MAIDAM (wakaf.maidam.gov.my)', href: 'https://wakaf.maidam.gov.my/' },
] as const

export const HALAL_AFFILIATE_SLOTS = [
  {
    id: 'iqra-fizikal',
    title: 'Set Buku Iqra 1–6 Fizikal (Edisi Lengkap)',
    desc: 'Sesuai untuk bacaan bersama anak & talaqqi bersama guru di rumah.',
    tag: 'Cadangan Buku Fizikal',
    url: process.env.NEXT_PUBLIC_AFFILIATE_IQRA_URL?.trim() || '',
  },
  {
    id: 'kelengkapan-ibadah',
    title: 'Kelengkapan Ibadah (Sejadah, Rehal & Tasbih)',
    desc: 'Pautan rujukan pilihan tanpa pop-up dan tanpa iklan mengganggu.',
    tag: 'Kelengkapan Ibadah',
    url: process.env.NEXT_PUBLIC_AFFILIATE_IBADAH_URL?.trim() || '',
  },
] as const

const MOMENT_COPY: Record<SupportMoment, { badge: string; heading: string; body: string }> = {
  poster: {
    badge: 'Selesai Kongsi Poster 1080p',
    heading: 'Manfaat Dikongsi — Sokong Kelangsungan QuranPulse',
    body: 'Teras Al-Quran, Azan, Solat & Tahlil kekal 100% percuma tanpa iklan. Jika bermanfaat, anda boleh menyokong upah kejuruteraan halal & kos pelayan.',
  },
  tahlil: {
    badge: 'Selesai Tahlil 13 Langkah',
    heading: 'Semoga Pahala Bacaan Sampai Kepada Arwah',
    body: 'Rumah Arwah & Tahlil disediakan percuma tanpa iklan. Sokongan ikhlas anda membantu kos pelayan & penyelenggaraan QuranPulse.',
  },
  tetapan: {
    badge: 'Sokong Pembangun (Bukan Wakaf Tunai)',
    heading: 'Sokong Pembangun (Upah Kejuruteraan Halal & Kos Pelayan — Bukan Wakaf Tunai)',
    body: 'Teras ibadah 100% percuma, 0 iklan & 0 penjejakan. Sumbangan sukarela sekali bayar membantu menampung pelayan, API & pembangunan berterusan.',
  },
  wakaf: {
    badge: 'Sokongan Beradab · 0 Iklan',
    heading: 'Sokong Pembangun (Upah Kejuruteraan Halal & Kos Pelayan — Bukan Wakaf Tunai)',
    body: 'Pilih amaun sumbangan ikhlas sekali bayar atau terokai kerangka Penyokong Pro secara opt-in.',
  },
}

export function SokongBeradab({
  moment,
  title,
  compact = false,
  onOpenFullSupport,
  className = '',
}: SokongBeradabProps) {
  const penyokongPro = useQuranPulseStore((s) => s.penyokongPro)
  const setPenyokongTier = useQuranPulseStore((s) => s.setPenyokongTier)

  const [selectedAmount, setSelectedAmount] = useState<number | 'bebas'>(10)
  const [customAmount, setCustomAmount] = useState('')
  const [copiedAccount, setCopiedAccount] = useState(false)
  const [showQrPreview, setShowQrPreview] = useState(false)
  const copiedAccountTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (copiedAccountTimerRef.current !== null) {
        clearTimeout(copiedAccountTimerRef.current)
      }
    }
  }, [])

  const copy = MOMENT_COPY[moment]
  const hasPaymentUrl = SUPPORT_CHANNEL_CONFIG.paymentUrl.length > 0
  const hasDuitNow = SUPPORT_CHANNEL_CONFIG.duitNowAccount.length > 0
  const hasQrPath = SUPPORT_CHANNEL_CONFIG.qrPath.length > 0
  const hasAnyChannel = hasPaymentUrl || hasDuitNow || hasQrPath
  const displayAmount =
    selectedAmount === 'bebas'
      ? customAmount.trim()
        ? `RM ${customAmount.trim()}`
        : 'Amaun Bebas'
      : `RM ${selectedAmount}`

  const handleCopyDuitNow = async () => {
    if (!hasDuitNow) return
    try {
      await navigator.clipboard.writeText(SUPPORT_CHANNEL_CONFIG.duitNowAccount)
      setCopiedAccount(true)
      if (copiedAccountTimerRef.current !== null) {
        clearTimeout(copiedAccountTimerRef.current)
      }
      copiedAccountTimerRef.current = setTimeout(() => {
        copiedAccountTimerRef.current = null
        setCopiedAccount(false)
      }, 1800)
    } catch {
      setCopiedAccount(false)
    }
  }

  return (
    <section
      aria-label="Sokong Pembangun Beradab"
      className={`rounded-2xl border border-[var(--qp-accent-border)] bg-[var(--qp-card-bg)] ${compact ? 'p-3.5' : 'p-4'} space-y-3 ${className}`}
    >
      <div className="space-y-1">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--qp-gold)]">
          <HeartHandshake className="h-3.5 w-3.5 shrink-0" />
          {copy.badge}
        </span>
        <h4 className="text-sm font-bold text-[var(--qp-text)] leading-snug">
          {title || copy.heading}
        </h4>
        <p className="text-xs leading-relaxed text-[var(--qp-text-secondary)]">{copy.body}</p>
      </div>

      {/* Quick Amounts: RM5 / RM10 / RM30 / RM50 / Bebas */}
      <div className="space-y-2">
        <div className="grid grid-cols-5 gap-1.5">
          {QUICK_SUPPORT_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => setSelectedAmount(amt)}
              className={`min-h-[44px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                selectedAmount === amt
                  ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                  : 'border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-[var(--qp-text-secondary)] hover:border-[var(--qp-accent-border)] hover:text-[var(--qp-text)]'
              }`}
            >
              RM{amt}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSelectedAmount('bebas')}
            className={`min-h-[44px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              selectedAmount === 'bebas'
                ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                : 'border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-[var(--qp-text-secondary)] hover:border-[var(--qp-accent-border)] hover:text-[var(--qp-text)]'
            }`}
          >
            Bebas
          </button>
        </div>

        {selectedAmount === 'bebas' && (
          <input
            type="text"
            inputMode="decimal"
            value={customAmount}
            onChange={(e) => setCustomAmount(e.target.value)}
            placeholder="Masukkan amaun pilihan anda (RM)"
            className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 text-xs text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] outline-none focus:border-[var(--qp-accent-border)]"
          />
        )}
      </div>

      {/* Direct Support Actions (Env-Driven Only — Zero Hardcoded Account Fallbacks) */}
      {hasAnyChannel ? (
        <div className="flex flex-wrap gap-2">
          {hasPaymentUrl && (
            <a
              href={SUPPORT_CHANNEL_CONFIG.paymentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] flex-1 min-w-[140px] items-center justify-center gap-1.5 rounded-xl bg-[var(--qp-gold-bright)] px-3 text-xs font-bold text-[#111111] hover:brightness-105"
            >
              <Wallet className="h-4 w-4 shrink-0" />
              <span className="truncate">Sokong {displayAmount}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
          )}

          {hasDuitNow && (
            <button
              type="button"
              onClick={() => void handleCopyDuitNow()}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-3 text-xs font-semibold text-[var(--qp-gold)] hover:brightness-105 cursor-pointer"
            >
              {copiedAccount ? (
                <Check className="h-4 w-4 text-[var(--qp-emerald-text)]" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span className={copiedAccount ? 'text-[var(--qp-emerald-text)]' : undefined}>
                {copiedAccount ? 'No. DuitNow Disalin' : 'Salin DuitNow'}
              </span>
            </button>
          )}

          {compact && hasQrPath && (
            <button
              type="button"
              onClick={() => setShowQrPreview((v) => !v)}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 text-xs font-medium text-[var(--qp-text)] hover:border-[var(--qp-accent-border)] cursor-pointer"
            >
              <QrCode className="h-4 w-4 text-[var(--qp-gold)]" />
              <span>{showQrPreview ? 'Tutup QR' : 'QR'}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3.5 space-y-2.5">
          <div className="text-xs font-semibold text-[var(--qp-text)]">
            Saluran sokongan pembangun belum dikonfigurasi pada binaan ini.
          </div>
          <p className="text-[11px] leading-relaxed text-[var(--qp-text-secondary)]">
            Untuk wakaf, infaq atau fidyah rasmi berdaftar, sila terus ke portal institusi Islam Malaysia berikut:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {OFFICIAL_FALLBACK_PORTALS.map((portal) => (
              <a
                key={portal.href}
                href={portal.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-2.5 text-[11px] font-semibold text-[var(--qp-gold)] hover:brightness-105"
              >
                <span>{portal.label}</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      )}

      {compact && showQrPreview && hasQrPath && (
        <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3 flex flex-col items-center gap-2 text-center">
          <img
            src={SUPPORT_CHANNEL_CONFIG.qrPath}
            alt="Kod QR Sokong Pembangun QuranPulse"
            className="w-44 h-auto rounded-lg bg-white p-1"
          />
          {hasDuitNow && (
            <p className="text-xs font-mono text-[var(--qp-text)]">{SUPPORT_CHANNEL_CONFIG.duitNowAccount}</p>
          )}
          {(SUPPORT_CHANNEL_CONFIG.duitNowBank || SUPPORT_CHANNEL_CONFIG.duitNowName) && (
            <p className="text-[11px] text-[var(--qp-text-secondary)]">
              {[SUPPORT_CHANNEL_CONFIG.duitNowBank, SUPPORT_CHANNEL_CONFIG.duitNowName].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
      )}

      {/* Penyokong Pro Framework (Opt-In Heavy AI/ASR & Cloud — Core Remains 100% Free) */}
      {!compact && (
        <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Sparkles className="h-4 w-4 shrink-0 text-[var(--qp-gold)]" />
              <span className="truncate text-xs font-bold text-[var(--qp-text)]">
                Kerangka Penyokong Pro (Opt-In)
              </span>
            </div>
            <span className="shrink-0 rounded-full border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--qp-gold)]">
              {penyokongPro.tier === 'penyokong' ? 'Penyokong Pro' : 'Pelan Percuma'}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[var(--qp-text-secondary)]">
            Bacaan Al-Quran, Azan, Solat, Qiblat, Tasbih &amp; Tahlil kekal <strong className="text-[var(--qp-text)]">100% percuma</strong>. Pelan percuma menyertakan kuota harian <strong className="text-[var(--qp-gold)]">{penyokongPro.dailyAiQuotaLimit} permintaan AI/ASR sehari</strong>; ciri berat atau sandaran awan ditawarkan secara sukarela kepada Penyokong Pro.
          </p>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPenyokongTier('percuma')}
              className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                penyokongPro.tier === 'percuma'
                  ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                  : 'border-[var(--qp-border)] bg-[var(--qp-card-bg)] text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
              }`}
            >
              Percuma (10 AI/hari)
            </button>
            <button
              type="button"
              onClick={() => setPenyokongTier('penyokong')}
              className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                penyokongPro.tier === 'penyokong'
                  ? 'border-[var(--qp-emerald-border)] bg-[var(--qp-emerald-soft)] text-[var(--qp-emerald-text)]'
                  : 'border-[var(--qp-border)] bg-[var(--qp-card-bg)] text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
              }`}
            >
              Mod Penyokong Pro
            </button>
          </div>
        </div>
      )}

      {/* Affiliate Buku Iqra Fizikal & Kelengkapan Ibadah (No pop-ups) */}
      {!compact && (
        <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3.5 space-y-2.5">
          <div className="flex items-center gap-1.5">
            <ShoppingBag className="h-4 w-4 text-[var(--qp-gold)]" />
            <span className="text-xs font-bold text-[var(--qp-text)]">
              Affiliate Buku Iqra Fizikal &amp; Kelengkapan Ibadah
            </span>
          </div>
          <p className="text-xs text-[var(--qp-text-secondary)]">
            Rujukan produk fizikal bermanfaat tanpa iklan pop-up. Pembelian melalui pautan rasmi membantu kos penyelenggaraan secara telus.
          </p>
          <div className="space-y-2">
            {HALAL_AFFILIATE_SLOTS.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--qp-text)]">{item.title}</div>
                  <div className="mt-0.5 text-[11px] text-[var(--qp-text-secondary)]">{item.desc}</div>
                </div>
                {item.url ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-3 text-xs font-semibold text-[var(--qp-gold)] hover:brightness-105"
                  >
                    Lihat <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <span className="shrink-0 rounded-lg border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-2.5 py-1.5 text-[11px] text-[var(--qp-text-secondary)]">
                    Slot Rasmi
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {onOpenFullSupport && (
        <button
          type="button"
          onClick={onOpenFullSupport}
          className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-xs font-medium text-[var(--qp-text-secondary)] hover:border-[var(--qp-accent-border)] hover:text-[var(--qp-gold)] cursor-pointer"
        >
          Buka Halaman Penuh Sokong Pembangun &amp; QR
        </button>
      )}

      <div className="flex items-start gap-1.5 text-[11px] text-[var(--qp-text-muted)] leading-relaxed">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--qp-text-secondary)] mt-0.5" />
        <span>
          Jelas &amp; telus (JAWHAR 2026): ini ialah upah kejuruteraan halal &amp; kos pelayan, bukan kutipan wakaf tunai rasmi MAIN.
        </span>
      </div>
    </section>
  )
}


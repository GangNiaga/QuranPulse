'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  HeartHandshake,
  ShieldCheck,
  ExternalLink,
  Copy,
  Check,
  Trash2,
  BookmarkPlus,
  BookOpen,
  ChevronDown,
  Lock,
  ScrollText,
  Calculator,
  Building2,
  Scale,
} from 'lucide-react'
import {
  WAKAF_PACKAGES,
  FIDYAH_RATES_MY,
  WAKAF_KNOWLEDGE_CARDS,
  OFFICIAL_WAKAF_CHANNELS,
  calculateWakafTotal,
  calculateFidyah,
  calculateLhdnTaxDeductionCap,
  summarizeWakafImpact,
  buildAkadWakafText,
  formatWakafCertificateText,
  type DedicationType,
  type WakafCategory,
  type WakafPledgeRecord,
} from '@/lib/wakaf-data'
import { SokongBeradab } from './SokongBeradab'

const STORAGE_KEY = 'qp-wakaf-pledges-v2'

const DEDICATION_OPTIONS: Array<{ id: DedicationType; label: string }> = [
  { id: 'diri', label: 'Diri Sendiri' },
  { id: 'arwah', label: 'Atas Nama Arwah' },
  { id: 'keluarga', label: 'Ibu Bapa / Keluarga' },
]

function loadStoredPledges(): WakafPledgeRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is WakafPledgeRecord =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.amountRm === 'number' &&
        typeof item.date === 'string'
    )
  } catch {
    return []
  }
}

export function WakafView() {
  const [activeSection, setActiveSection] = useState<'saluran' | 'fidyah' | 'ikrar'>('saluran')
  const [expandedCardId, setExpandedCardId] = useState<string | null>(WAKAF_KNOWLEDGE_CARDS[0]?.id ?? null)

  // Fidyah calculator state
  const [fidyahRateId, setFidyahRateId] = useState(FIDYAH_RATES_MY[0].id)
  const [fidyahDays, setFidyahDays] = useState('7')
  const [fidyahYears, setFidyahYears] = useState('1')
  const [fidyahChronic, setFidyahChronic] = useState(false)

  // LHDN 10% cap calculator state
  const [annualIncome, setAnnualIncome] = useState('60000')
  const [plannedWakaf, setPlannedWakaf] = useState('380')

  // Local pledge / akad log state (zero payment simulation, zero banking details)
  const [selectedPackageId, setSelectedPackageId] = useState(WAKAF_PACKAGES[0].id)
  const [quantity, setQuantity] = useState('1')
  const [customRm, setCustomRm] = useState('50')
  const [dedicationType, setDedicationType] = useState<DedicationType>('arwah')
  const [dedicatedTo, setDedicatedTo] = useState('')
  const [pledgeNote, setPledgeNote] = useState('')
  const [pledges, setPledges] = useState<WakafPledgeRecord[]>([])
  const [hydrated, setHydrated] = useState(false)
  const [copiedAkad, setCopiedAkad] = useState(false)
  const [copiedCertId, setCopiedCertId] = useState<string | null>(null)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current)
    }
  }, [])

  useEffect(() => {
    const t = window.setTimeout(() => {
      setPledges(loadStoredPledges())
      setHydrated(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pledges))
    } catch {
      // Ignore storage quota errors
    }
  }, [pledges, hydrated])

  const selectedPackage = useMemo(
    () => WAKAF_PACKAGES.find((p) => p.id === selectedPackageId) ?? WAKAF_PACKAGES[0],
    [selectedPackageId]
  )

  const parsedQty = Math.max(1, Math.min(1000, Math.round(Number(quantity) || 1)))
  const pledgeAmountRm = selectedPackage.isCustomAmount
    ? Math.max(0, Number(customRm) || 0)
    : calculateWakafTotal(selectedPackage.unitPriceRm, parsedQty)

  const akadText = useMemo(
    () =>
      buildAkadWakafText(
        selectedPackage.category as WakafCategory,
        selectedPackage.title,
        pledgeAmountRm,
        parsedQty,
        dedicationType,
        dedicatedTo
      ),
    [selectedPackage, pledgeAmountRm, parsedQty, dedicationType, dedicatedTo]
  )

  const impact = useMemo(() => summarizeWakafImpact(pledges), [pledges])

  const selectedFidyahRate = useMemo(
    () => FIDYAH_RATES_MY.find((r) => r.id === fidyahRateId) ?? FIDYAH_RATES_MY[0],
    [fidyahRateId]
  )

  const fidyahResult = useMemo(
    () =>
      calculateFidyah(
        Number(fidyahDays) || 0,
        selectedFidyahRate.ratePerDayRm,
        Number(fidyahYears) || 1,
        fidyahChronic
      ),
    [fidyahDays, selectedFidyahRate.ratePerDayRm, fidyahYears, fidyahChronic]
  )

  const lhdnResult = useMemo(
    () => calculateLhdnTaxDeductionCap(Number(annualIncome) || 0, Number(plannedWakaf) || 0),
    [annualIncome, plannedWakaf]
  )

  const handleCopyAkad = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(akadText)
      setCopiedAkad(true)
      if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current)
      copyTimerRef.current = setTimeout(() => {
        copyTimerRef.current = null
        setCopiedAkad(false)
      }, 1800)
    } catch {
      setCopiedAkad(false)
    }
  }, [akadText])

  const handleCopyCert = useCallback(async (record: WakafPledgeRecord) => {
    try {
      await navigator.clipboard.writeText(formatWakafCertificateText(record))
      setCopiedCertId(record.id)
      if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current)
      copyTimerRef.current = setTimeout(() => {
        copyTimerRef.current = null
        setCopiedCertId(null)
      }, 1800)
    } catch {
      setCopiedCertId(null)
    }
  }, [])

  const handleSavePledge = useCallback(() => {
    const entry: WakafPledgeRecord = {
      id: `wkf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category: selectedPackage.category,
      packageId: selectedPackage.id,
      title: selectedPackage.title,
      quantity: selectedPackage.isCustomAmount ? 1 : parsedQty,
      amountRm: pledgeAmountRm,
      dedicationType,
      dedicatedTo: dedicatedTo.trim(),
      organization: selectedPackage.organization,
      status: 'dirancang',
      date: new Date().toLocaleDateString('ms-MY', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      note: pledgeNote.trim() || undefined,
    }
    setPledges((prev) => [entry, ...prev])
    setPledgeNote('')
  }, [selectedPackage, parsedQty, pledgeAmountRm, dedicationType, dedicatedTo, pledgeNote])

  const handleTogglePledgeStatus = useCallback((id: string) => {
    setPledges((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: item.status === 'disalurkan' ? 'dirancang' : 'disalurkan' }
          : item
      )
    )
  }, [])

  const handleDeletePledge = useCallback((id: string) => {
    setPledges((prev) => prev.filter((item) => item.id !== id))
  }, [])

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto px-4 pb-12 pt-2 space-y-4"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* 1. Header & Ketelusan JAWHAR / Tiada Kutipan Dalam Aplikasi */}
      <section className="rounded-2xl border border-[var(--qp-accent-border)] bg-[var(--qp-card-bg)] p-4 space-y-3">
        <div className="flex items-start gap-2.5">
          <div className="rounded-lg border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] p-2 text-[var(--qp-gold)] shrink-0">
            <HeartHandshake className="h-4 w-4" />
          </div>
          <div className="min-w-0 space-y-1">
            <h3 className="text-sm font-bold text-[var(--qp-text)] leading-snug">
              Wakaf, Infaq &amp; Fidyah Malaysia
            </h3>
            <p className="text-xs text-[var(--qp-text-secondary)] leading-relaxed">
              Aplikasi ini <strong className="text-[var(--qp-text)]">tidak mengutip wang wakaf</strong>, tidak menyimpan nombor akaun peribadi, dan tidak memproses pembayaran dalam aplikasi. Semua sumbangan wakaf/fidyah disalurkan terus ke portal rasmi{' '}
              <strong className="text-[var(--qp-gold)]">YWM, MAIWP, LZS, Yayasan Restu &amp; MAIDAM</strong>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-[var(--qp-emerald-text)]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span>Telus JAWHAR 2026 · Pautan Rasmi HTTPS Sahaja · Rekod Ikrar Lokal</span>
        </div>
      </section>

      {/* 2. Sub-Navigation Tabs */}
      <div className="grid grid-cols-3 gap-1.5" role="tablist" aria-label="Bahagian Wakaf dan Fidyah">
        {(
          [
            { id: 'saluran', shortLabel: 'Saluran', label: 'Saluran Rasmi', icon: Building2 },
            { id: 'fidyah', shortLabel: 'Fidyah', label: 'Kira Fidyah', icon: Calculator },
            { id: 'ikrar', shortLabel: 'Akad', label: 'Akad & Rekod', icon: ScrollText },
          ] as const
        ).map((tab) => {
          const active = activeSection === tab.id
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={tab.label}
              onClick={() => setActiveSection(tab.id)}
              className={`min-h-[44px] rounded-xl border px-1.5 sm:px-2 text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 sm:gap-1.5 transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--qp-gold-bright)] bg-[var(--qp-gold-bright)] text-[#09090b]'
                  : 'border-[var(--qp-border)] bg-[var(--qp-card-bg)] text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="whitespace-nowrap sm:hidden">{tab.shortLabel}</span>
              <span className="hidden sm:inline whitespace-nowrap">{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* SECTION A: SALURAN RASMI & PAKEJ */}
      {activeSection === 'saluran' && (
        <div className="space-y-4">
          {/* Official Channels */}
          <section className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[var(--qp-gold)]" />
              <h4 className="text-xs font-bold text-[var(--qp-text)]">
                Portal Rasmi Berdaftar (HTTPS)
              </h4>
            </div>

            <div className="space-y-2.5">
              {OFFICIAL_WAKAF_CHANNELS.map((ch) => (
                <a
                  key={ch.id}
                  href={ch.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3.5 space-y-1.5 hover:border-[var(--qp-accent-border)] transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--qp-text)]">{ch.name}</div>
                      <div className="text-[11px] text-[var(--qp-gold)]">{ch.role}</div>
                    </div>
                    <ExternalLink className="h-4 w-4 shrink-0 text-[var(--qp-gold)] mt-0.5" />
                  </div>
                  <p className="text-[11px] leading-relaxed text-[var(--qp-text-secondary)]">
                    {ch.description}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-1 pt-1 text-[10px]">
                    <span className="font-mono text-[var(--qp-text-muted)]">{ch.displayUrl}</span>
                    {ch.taxNote && (
                      <span className="rounded-full border border-[var(--qp-emerald-border)] bg-[var(--qp-emerald-soft)] px-2 py-0.5 font-medium text-[var(--qp-emerald-text)]">
                        Layak Rebat/Potongan LHDN
                      </span>
                    )}
                  </div>
                </a>
              ))}

              <a
                href="https://wakaf.maidam.gov.my/"
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3.5 space-y-1 hover:border-[var(--qp-accent-border)] transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--qp-text)]">
                      Wakaf MAIDAM (Terengganu)
                    </div>
                    <div className="text-[11px] text-[var(--qp-gold)]">
                      Majlis Agama Islam dan Adat Melayu Terengganu
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 shrink-0 text-[var(--qp-gold)] mt-0.5" />
                </div>
                <span className="block font-mono text-[10px] text-[var(--qp-text-muted)]">
                  wakaf.maidam.gov.my
                </span>
              </a>
            </div>
          </section>

          {/* Reference Packages (No In-App Checkout) */}
          <section className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-[var(--qp-text)]">
                Rujukan Program Wakaf Al-Quran &amp; Tunai
              </h4>
              <span className="text-[10px] text-[var(--qp-text-muted)]">
                {WAKAF_PACKAGES.length} program
              </span>
            </div>

            <div className="space-y-2.5">
              {WAKAF_PACKAGES.map((pkg) => (
                <div
                  key={pkg.id}
                  className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--qp-text)]">{pkg.title}</div>
                      <div className="text-[11px] text-[var(--qp-text-secondary)] mt-0.5">
                        {pkg.subtitle}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold text-[var(--qp-gold)] tabular-nums">
                        RM{pkg.unitPriceRm.toFixed(0)}
                      </div>
                      <div className="text-[10px] text-[var(--qp-text-muted)]">/{pkg.unitLabel}</div>
                    </div>
                  </div>
                  <p className="text-[11px] text-[var(--qp-text-muted)]">
                    Penerima: {pkg.recipientScope}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--qp-border)]">
                    <span className="text-[10px] text-[var(--qp-text-secondary)]">
                      {pkg.organization}
                      {pkg.taxDeductible ? ' · Potongan LHDN' : ''}
                    </span>
                    <a
                      href={pkg.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-2.5 text-[11px] font-semibold text-[var(--qp-gold)] hover:brightness-105"
                    >
                      <span>{pkg.officialPortalLabel}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* LHDN 10% Tax Deduction Reference */}
          <section className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-[var(--qp-gold)]" />
              <h4 className="text-xs font-bold text-[var(--qp-text)]">
                Anggaran Had Potongan Cukai LHDN (10% Wakaf Tunai YWM)
              </h4>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="block text-[10px] text-[var(--qp-text-secondary)]">
                  Pendapatan Agregat (RM/tahun)
                </span>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={annualIncome}
                  onChange={(e) => setAnnualIncome(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 text-xs text-[var(--qp-text)] outline-none focus:border-[var(--qp-accent-border)]"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[10px] text-[var(--qp-text-secondary)]">
                  Jumlah Wakaf Tunai (RM)
                </span>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={plannedWakaf}
                  onChange={(e) => setPlannedWakaf(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 text-xs text-[var(--qp-text)] outline-none focus:border-[var(--qp-accent-border)]"
                />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-2.5">
                <div className="text-[10px] text-[var(--qp-text-muted)]">Had 10%</div>
                <div className="text-xs font-bold text-[var(--qp-text)] tabular-nums mt-0.5">
                  RM{lhdnResult.maxEligibleRm.toFixed(0)}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--qp-emerald-border)] bg-[var(--qp-emerald-soft)] p-2.5">
                <div className="text-[10px] text-[var(--qp-emerald-text)]">Layak Tuntut</div>
                <div className="text-xs font-bold text-[var(--qp-emerald-text)] tabular-nums mt-0.5">
                  RM{lhdnResult.claimableRm.toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-2.5">
                <div className="text-[10px] text-[var(--qp-text-muted)]">Baki Ruang</div>
                <div className="text-xs font-bold text-[var(--qp-gold)] tabular-nums mt-0.5">
                  RM{lhdnResult.remainingRoomRm.toFixed(0)}
                </div>
              </div>
            </div>
            <p className="text-[10px] text-[var(--qp-text-muted)] leading-relaxed">
              Anggaran rujukan Seksyen 44(11C)/(11D) Akta Cukai Pendapatan 1967 sahaja. Simpan resit rasmi e-Filing daripada gowakaf.ywm.gov.my.
            </p>
          </section>

          {/* Optional Developer Support (Distinct from Official Wakaf) */}
          <SokongBeradab moment="wakaf" />
        </div>
      )}

      {/* SECTION B: KALKULATOR FIDYAH MALAYSIA */}
      {activeSection === 'fidyah' && (
        <section className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-4">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-[var(--qp-gold)]" />
            <h4 className="text-xs font-bold text-[var(--qp-text)]">
              Kalkulator Rujukan Fidyah Puasa Malaysia
            </h4>
          </div>

          <div className="space-y-2">
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[var(--qp-text-secondary)]">
                Kadar Rujukan Negeri / Jenis Beras
              </span>
              <select
                value={fidyahRateId}
                onChange={(e) => setFidyahRateId(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 text-xs text-[var(--qp-text)] outline-none focus:border-[var(--qp-accent-border)]"
              >
                {FIDYAH_RATES_MY.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label} (RM{opt.ratePerDayRm.toFixed(2)}/hari)
                  </option>
                ))}
              </select>
            </label>
            <p className="text-[11px] text-[var(--qp-text-muted)]">
              {selectedFidyahRate.referenceNote}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="block text-[11px] font-medium text-[var(--qp-text-secondary)]">
                Bilangan Hari Ditinggalkan
              </span>
              <input
                type="number"
                min={0}
                max={3650}
                inputMode="numeric"
                value={fidyahDays}
                onChange={(e) => setFidyahDays(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 text-xs text-[var(--qp-text)] outline-none focus:border-[var(--qp-accent-border)]"
              />
            </label>
            <label className="space-y-1">
              <span className="block text-[11px] font-medium text-[var(--qp-text-secondary)]">
                Tahun Tertangguh
              </span>
              <input
                type="number"
                min={1}
                max={60}
                disabled={fidyahChronic}
                inputMode="numeric"
                value={fidyahYears}
                onChange={(e) => setFidyahYears(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 text-xs text-[var(--qp-text)] outline-none disabled:opacity-50 focus:border-[var(--qp-accent-border)]"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[var(--qp-text)]">
                Uzur Kekal / Tidak Mampu Qadha
              </div>
              <div className="text-[10px] text-[var(--qp-text-muted)]">
                Tidak berganda mengikut tahun (1× sahaja).
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={fidyahChronic}
              onClick={() => setFidyahChronic((v) => !v)}
              className={`min-h-[40px] shrink-0 rounded-xl border px-3 text-xs font-semibold cursor-pointer ${
                fidyahChronic
                  ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                  : 'border-[var(--qp-border)] bg-[var(--qp-card-bg)] text-[var(--qp-text-secondary)]'
              }`}
            >
              {fidyahChronic ? 'Ya' : 'Tidak'}
            </button>
          </div>

          <div className="rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] p-4 text-center space-y-1">
            <div className="text-[11px] font-medium text-[var(--qp-text-secondary)]">
              Anggaran Bayaran Fidyah
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-[var(--qp-gold)]">
              RM{fidyahResult.totalRm.toFixed(2)}
            </div>
            <div className="text-[11px] text-[var(--qp-text-secondary)]">
              {fidyahResult.formulaLabel}
            </div>
          </div>

          <a
            href={selectedFidyahRate.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--qp-gold-bright)] px-4 text-xs font-bold text-[#09090b] hover:brightness-105"
          >
            <span>Bayar Terus di Portal Rasmi {selectedFidyahRate.authority}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </a>

          <p className="text-[10px] leading-relaxed text-[var(--qp-text-muted)]">
            Kadar fidyah boleh berubah mengikut harga beras tahunan Majlis Agama Islam Negeri. Sentiasa semak amaun akhir di portal rasmi sebelum membuat bayaran.
          </p>
        </section>
      )}

      {/* SECTION C: AKAD & REKOD IKRAR LOKAL */}
      {activeSection === 'ikrar' && (
        <section className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold text-[var(--qp-text)] flex items-center gap-1.5">
                <ScrollText className="h-4 w-4 text-[var(--qp-gold)]" />
                Lafaz Akad &amp; Rekod Ikrar Wakaf Peribadi
              </h4>
              <p className="text-[10px] text-[var(--qp-text-secondary)] mt-0.5">
                Simpan niat peribadi anda sebelum menyalurkan melalui portal rasmi.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-2 py-0.5 text-[9px] text-[var(--qp-text-secondary)] shrink-0">
              <Lock className="h-2.5 w-2.5" /> Lokal
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-2.5">
              <div className="text-[10px] text-[var(--qp-text-muted)]">Jumlah Niat</div>
              <div className="text-xs font-bold text-[var(--qp-gold)] tabular-nums mt-0.5">
                RM{impact.totalRm.toFixed(0)}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-2.5">
              <div className="text-[10px] text-[var(--qp-text-muted)]">Mushaf</div>
              <div className="text-xs font-bold text-[var(--qp-text)] tabular-nums mt-0.5">
                {impact.totalMushaf}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-2.5">
              <div className="text-[10px] text-[var(--qp-text-muted)]">Disalurkan</div>
              <div className="text-xs font-bold text-[var(--qp-emerald-text)] tabular-nums mt-0.5">
                {impact.completedCount}
              </div>
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[var(--qp-text-secondary)]">
              Program Rujukan
            </span>
            <select
              value={selectedPackageId}
              onChange={(e) => setSelectedPackageId(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 text-xs text-[var(--qp-text)] outline-none focus:border-[var(--qp-accent-border)]"
            >
              {WAKAF_PACKAGES.map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.title} (RM{pkg.unitPriceRm}/{pkg.unitLabel})
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-3 gap-1.5">
            {DEDICATION_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDedicationType(opt.id)}
                className={`min-h-[42px] rounded-xl border px-2 text-[11px] font-semibold cursor-pointer ${
                  dedicationType === opt.id
                    ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                    : 'border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-[var(--qp-text-secondary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {selectedPackage.isCustomAmount ? (
              <label className="space-y-1">
                <span className="block text-[10px] text-[var(--qp-text-secondary)]">Jumlah (RM)</span>
                <input
                  type="number"
                  min={1}
                  inputMode="decimal"
                  value={customRm}
                  onChange={(e) => setCustomRm(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 text-xs text-[var(--qp-text)] outline-none"
                />
              </label>
            ) : (
              <label className="space-y-1">
                <span className="block text-[10px] text-[var(--qp-text-secondary)]">
                  Kuantiti ({selectedPackage.unitLabel})
                </span>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  inputMode="numeric"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 text-xs text-[var(--qp-text)] outline-none"
                />
              </label>
            )}
            <label className="space-y-1">
              <span className="block text-[10px] text-[var(--qp-text-secondary)]">
                Nama Niat (Pilihan)
              </span>
              <input
                type="text"
                maxLength={80}
                value={dedicatedTo}
                onChange={(e) => setDedicatedTo(e.target.value)}
                placeholder="cth: Arwah Ibu / Keluarga"
                className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 text-xs text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] outline-none"
              />
            </label>
          </div>

          <textarea
            value={pledgeNote}
            onChange={(e) => setPledgeNote(e.target.value)}
            rows={2}
            maxLength={300}
            placeholder="Catatan doa / no. resit rasmi YWM/MAIN (pilihan, kekal lokal)"
            className="w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 py-2 text-xs text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] outline-none resize-none"
          />

          <div className="rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-bg-medium)] p-3 space-y-2.5">
            <p className="text-xs leading-relaxed text-[var(--qp-text)]">{akadText}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleCopyAkad()}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-3 text-xs font-medium text-[var(--qp-text)] cursor-pointer"
              >
                {copiedAkad ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--qp-emerald-text)]" />
                    <span className="text-[var(--qp-emerald-text)]">Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[var(--qp-gold)]" />
                    <span>Salin Akad</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleSavePledge}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-[var(--qp-gold-bright)] px-3.5 text-xs font-bold text-[#09090b] cursor-pointer"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                <span>Simpan Ikrar (RM{pledgeAmountRm.toFixed(0)})</span>
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--qp-border)]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[var(--qp-text)]">Rekod Ikrar Lokal</span>
              <span className="text-[10px] text-[var(--qp-text-muted)] tabular-nums">
                {pledges.length} rekod
              </span>
            </div>

            {pledges.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3 text-center text-[11px] text-[var(--qp-text-muted)]">
                Belum ada rekod ikrar disimpan pada peranti ini.
              </p>
            ) : (
              <div className="space-y-2">
                {pledges.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--qp-text)] truncate">
                          {item.title}
                        </div>
                        <div className="text-[10px] text-[var(--qp-text-secondary)]">
                          RM{item.amountRm.toFixed(2)} · {item.quantity} unit · {item.date}
                          {item.dedicatedTo ? ` · ${item.dedicatedTo}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeletePledge(item.id)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--qp-text-muted)] hover:bg-rose-500/10 hover:text-rose-400 cursor-pointer"
                        aria-label="Padam rekod ikrar"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {item.note && (
                      <p className="text-[11px] text-[var(--qp-text-secondary)]">{item.note}</p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleTogglePledgeStatus(item.id)}
                        className={`min-h-[36px] rounded-lg border px-2.5 text-[11px] font-semibold cursor-pointer ${
                          item.status === 'disalurkan'
                            ? 'border-[var(--qp-emerald-border)] bg-[var(--qp-emerald-soft)] text-[var(--qp-emerald-text)]'
                            : 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                        }`}
                      >
                        {item.status === 'disalurkan' ? 'Telah Disalurkan' : 'Tanda Disalurkan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyCert(item)}
                        className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-2.5 text-[11px] font-medium text-[var(--qp-text)] cursor-pointer"
                      >
                        {copiedCertId === item.id ? (
                          <Check className="h-3 w-3 text-[var(--qp-emerald-text)]" />
                        ) : (
                          <Copy className="h-3 w-3 text-[var(--qp-gold)]" />
                        )}
                        <span>{copiedCertId === item.id ? 'Disalin' : 'Salin Rekod'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 3. Panduan Ilmu Wakaf & Piawaian KDN (Always Available Below) */}
      <section className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[var(--qp-gold)]" />
          <h4 className="text-xs font-bold text-[var(--qp-text)]">
            Panduan Ilmu Wakaf, LHDN &amp; Piawaian KDN
          </h4>
        </div>

        <div className="space-y-2">
          {WAKAF_KNOWLEDGE_CARDS.map((card) => {
            const isOpen = expandedCardId === card.id
            return (
              <div
                key={card.id}
                className="overflow-hidden rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)]"
              >
                <button
                  type="button"
                  onClick={() => setExpandedCardId(isOpen ? null : card.id)}
                  className="min-h-[48px] flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <div className="min-w-0">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--qp-gold)]">
                      {card.category}
                    </span>
                    <span className="block text-xs font-medium text-[var(--qp-text)] truncate">
                      {card.title}
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 text-[var(--qp-text-secondary)] shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-[var(--qp-border)] px-3.5 py-3 space-y-2">
                        {card.arabicQuote && (
                          <p
                            className="font-arabic text-base leading-loose text-[var(--qp-text)] text-right"
                            dir="rtl"
                            lang="ar"
                          >
                            {card.arabicQuote}
                          </p>
                        )}
                        {card.arabicTranslation && (
                          <p className="text-[11px] italic text-[var(--qp-text-secondary)]">
                            {card.arabicTranslation}
                          </p>
                        )}
                        <p className="text-[11px] leading-relaxed text-[var(--qp-text-secondary)]">
                          {card.summary}
                        </p>
                        <ul className="list-disc pl-4 space-y-1 text-[11px] leading-relaxed text-[var(--qp-text-secondary)]">
                          {card.keyPoints.map((pt, idx) => (
                            <li key={idx}>{pt}</li>
                          ))}
                        </ul>
                        <a
                          href={card.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[36px] items-center gap-1 text-[11px] font-medium text-[var(--qp-gold)] hover:underline"
                        >
                          <span>Sumber: {card.sourceName}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>

        <p className="text-[10px] leading-relaxed text-[var(--qp-text-muted)]">
          Penafian: Rekod peribadi di atas bukan resit rasmi LHDN dan bukan fatwa rasmi. Rujuk Pejabat Mufti Negeri atau Majlis Agama Islam Negeri untuk pengesahan hukum dan resit cukai rasmi.
        </p>
      </section>
    </motion.div>
  )
}

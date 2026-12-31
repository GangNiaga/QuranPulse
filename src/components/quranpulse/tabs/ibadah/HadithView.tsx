'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BookOpen,
  ShieldAlert,
  GraduationCap,
  Search,
  X,
  Share2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  Check,
  Link2,
  Info,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ClipboardPaste,
} from 'lucide-react'
import { VersePosterModal } from '@/components/quranpulse/VersePosterModal'
import { screenViralHadith } from '@/lib/ai-edge/decision-guard'
import {
  MYHADITH_COLLECTION,
  HADITH_COLLECTIONS,
  VIRAL_TABAYYUN_ISSUES,
  HADITH_TYPES_GLOSSARY,
  MYHADITH_OFFICIAL_URL,
  MUFTIWP_OFFICIAL_URL,
  searchMyHadith,
  checkViralTabayyun,
  getHadithStatusMeta,
  type HadithStatus,
  type HadithCollectionId,
  type TabayyunVerdict,
} from '@/lib/myhadith-data'

type HadithSubMode = 'sahih' | 'tabayyun' | 'jenis'

const STATUS_FILTERS: { id: HadithStatus | 'all'; label: string }[] = [
  { id: 'all', label: 'Semua Status' },
  { id: 'sahih', label: 'Sahih' },
  { id: 'hasan', label: 'Hasan' },
  { id: 'dhaif', label: 'Dhaif' },
  { id: 'maudhu', label: "Maudhu'" },
]

const TABAYYUN_QUICK_SAMPLES: { label: string; sample: string }[] = [
  {
    label: 'Puasa Rejab',
    sample: 'Sesiapa berpuasa sehari di bulan Rejab mendapat pahala seperti berpuasa sebulan.',
  },
  {
    label: 'Tuntut Ilmu China',
    sample: 'Tuntutlah ilmu walaupun sampai ke negeri China.',
  },
  {
    label: 'Tapak Kaki Ibu',
    sample: 'Syurga itu di bawah tapak kaki ibu.',
  },
  {
    label: 'Karim Lailatul Qadar',
    sample: 'Allahumma innaka afuwwun karim tuhibbul afwa fafu anni pada malam Lailatul Qadar.',
  },
  {
    label: 'Yasin Malam Jumaat',
    sample: 'Sesiapa baca Surah Yasin pada malam Jumaat akan diampunkan dosa pada paginya.',
  },
  {
    label: 'Puasa 6 Syawal',
    sample: 'Kelebihan puasa sunat 6 Syawal selepas Ramadhan umpama puasa setahun.',
  },
]

function getDailyHadithId(): string {
  const now = new Date()
  const startOfYear = new Date(now.getFullYear(), 0, 0).getTime()
  const dayOfYear = Math.floor((now.getTime() - startOfYear) / (1000 * 60 * 60 * 24))
  return MYHADITH_COLLECTION[dayOfYear % MYHADITH_COLLECTION.length]?.id ?? MYHADITH_COLLECTION[0].id
}

function getAdaptiveStatusClasses(status: HadithStatus | TabayyunVerdict): {
  badge: string
  dot: string
} {
  switch (status) {
    case 'sahih':
      return {
        badge:
          'bg-[var(--qp-emerald-soft)] border-[var(--qp-emerald-border)] text-[var(--qp-emerald-text)]',
        dot: 'bg-[var(--qp-emerald-text)]',
      }
    case 'hasan':
      return {
        badge:
          'bg-[var(--qp-accent-soft)] border-[var(--qp-accent-border)] text-[var(--qp-accent)]',
        dot: 'bg-[var(--qp-accent)]',
      }
    case 'dhaif':
      return {
        badge:
          'bg-[var(--qp-warn-bg)] border-[var(--qp-warn-border)] text-[var(--qp-warn-text)]',
        dot: 'bg-amber-500',
      }
    case 'maudhu':
      return {
        badge: 'bg-rose-500/15 border-rose-500/40 text-rose-500',
        dot: 'bg-rose-500',
      }
    default:
      return {
        badge:
          'bg-[var(--qp-surface-subtle)] border-[var(--qp-border)] text-[var(--qp-text)]',
        dot: 'bg-[var(--qp-text-muted)]',
      }
  }
}

function StatusBadgeButton({
  status,
  active,
  onClick,
}: {
  status: HadithStatus | TabayyunVerdict
  active: boolean
  onClick: () => void
}) {
  const meta = getHadithStatusMeta(status)
  const cls = getAdaptiveStatusClasses(status)
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${cls.badge} ${
        active ? 'ring-1 ring-[var(--qp-accent-border)]' : 'hover:brightness-105'
      }`}
      title="Tekan untuk lihat definisi ringkas status hadis"
      aria-expanded={active}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cls.dot}`} />
      <span>{meta.label}</span>
      <Info className="h-3 w-3 opacity-75" />
    </button>
  )
}

export function HadithView() {
  const [subMode, setSubMode] = useState<HadithSubMode>('sahih')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCollection, setSelectedCollection] = useState<HadithCollectionId>('all')
  const [selectedStatus, setSelectedStatus] = useState<HadithStatus | 'all'>('all')
  const [selectedHadithId, setSelectedHadithId] = useState<string>(MYHADITH_COLLECTION[0].id)
  const [showStatusDef, setShowStatusDef] = useState(false)
  const [showPosterModal, setShowPosterModal] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [urlHydrated, setUrlHydrated] = useState(false)

  // Tabayyun state
  const [pastedText, setPastedText] = useState('')
  const [openVerdictDefId, setOpenVerdictDefId] = useState<string | null>(null)
  const [showQuickViralCheck, setShowQuickViralCheck] = useState(false)
  const [quickViralText, setQuickViralText] = useState('')

  const detailCardRef = useRef<HTMLDivElement | null>(null)
  const copiedLinkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (copiedLinkTimerRef.current !== null) {
        clearTimeout(copiedLinkTimerRef.current)
      }
    }
  }, [])

  // Hydrate initial ?q=... query param and daily default asynchronously (avoids set-state-in-effect)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const initialQ = params.get('q') ?? ''
    const initialMode = params.get('hadithMode')
    const dailyId = getDailyHadithId()

    const timer = window.setTimeout(() => {
      if (initialQ) {
        setSearchQuery(initialQ)
      }
      if (initialMode === 'tabayyun' || initialMode === 'jenis' || initialMode === 'sahih') {
        setSubMode(initialMode)
      }
      setSelectedHadithId(dailyId)
      setUrlHydrated(true)
    }, 0)

    return () => window.clearTimeout(timer)
  }, [])

  // Sync searchQuery to ?q=... in URL so links are cleanly shareable
  useEffect(() => {
    if (!urlHydrated || typeof window === 'undefined') return
    const url = new URL(window.location.href)
    const trimmed = searchQuery.trim()
    if (trimmed) {
      url.searchParams.set('q', trimmed)
    } else {
      url.searchParams.delete('q')
    }
    const nextUrl = `${url.pathname}${url.search}${url.hash}`
    window.history.replaceState(window.history.state, '', nextUrl)
  }, [searchQuery, urlHydrated])

  const filteredHadiths = useMemo(
    () => searchMyHadith(searchQuery, selectedCollection, selectedStatus),
    [searchQuery, selectedCollection, selectedStatus]
  )

  const activeHadithIndex = useMemo(() => {
    if (filteredHadiths.length === 0) return -1
    const idx = filteredHadiths.findIndex((h) => h.id === selectedHadithId)
    return idx >= 0 ? idx : 0
  }, [filteredHadiths, selectedHadithId])

  const activeHadith = activeHadithIndex >= 0 ? filteredHadiths[activeHadithIndex] : null
  const activeStatusMeta = activeHadith ? getHadithStatusMeta(activeHadith.status) : null

  const tabayyunResult = useMemo(() => checkViralTabayyun(pastedText), [pastedText])
  const quickViralResult = useMemo(() => screenViralHadith(quickViralText), [quickViralText])

  const handleSelectHadith = (id: string, shouldScroll = false) => {
    setSelectedHadithId(id)
    setShowStatusDef(false)
    if (shouldScroll && detailCardRef.current) {
      detailCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const handlePrev = () => {
    if (filteredHadiths.length <= 1) return
    const prevIdx = (activeHadithIndex - 1 + filteredHadiths.length) % filteredHadiths.length
    handleSelectHadith(filteredHadiths[prevIdx].id)
  }

  const handleNext = () => {
    if (filteredHadiths.length <= 1) return
    const nextIdx = (activeHadithIndex + 1) % filteredHadiths.length
    handleSelectHadith(filteredHadiths[nextIdx].id)
  }

  const handleRandom = () => {
    if (filteredHadiths.length <= 1) return
    let randomIdx = Math.floor(Math.random() * filteredHadiths.length)
    if (randomIdx === activeHadithIndex) {
      randomIdx = (randomIdx + 1) % filteredHadiths.length
    }
    handleSelectHadith(filteredHadiths[randomIdx].id)
  }

  const handleCopyShareLink = async () => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    url.searchParams.set('tab', 'ibadah')
    url.searchParams.set('view', 'hadith')
    if (searchQuery.trim()) {
      url.searchParams.set('q', searchQuery.trim())
    } else if (activeHadith) {
      url.searchParams.set('q', activeHadith.title)
    }
    try {
      await navigator.clipboard.writeText(url.toString())
      setCopiedLink(true)
      if (copiedLinkTimerRef.current !== null) {
        clearTimeout(copiedLinkTimerRef.current)
      }
      copiedLinkTimerRef.current = setTimeout(() => {
        copiedLinkTimerRef.current = null
        setCopiedLink(false)
      }, 2000)
    } catch {
      // Ignore clipboard failure on restricted contexts
    }
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    setSelectedCollection('all')
    setSelectedStatus('all')
  }

  const activeStatusClasses = activeHadith ? getAdaptiveStatusClasses(activeHadith.status) : null

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto overflow-x-hidden px-4 pb-12 space-y-4"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Hero Banner & 3 Sub-Mode Switcher */}
      <div className="rounded-2xl border border-[var(--qp-accent-border)] bg-[var(--qp-card-bg)] p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--qp-gold)]">
              <Sparkles className="h-3 w-3 shrink-0" />
              <span>Rujukan MyHadith &amp; Tabayyun</span>
            </div>
            <h3 className="mt-1.5 text-base font-bold text-[var(--qp-text)]">Semak &amp; Penghayatan Hadis</h3>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--qp-text-secondary)]">
              Hadis 4-lapisan berpandukan struktur MyHadith JAKIM, semakan mesej viral WhatsApp, dan kamus jenis hadis.
            </p>
          </div>
          <a
            href={MYHADITH_OFFICIAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-3 py-1.5 text-[11px] font-medium text-[var(--qp-text-secondary)] hover:border-[var(--qp-accent-border)] hover:text-[var(--qp-gold)] transition-colors"
          >
            <span>MyHadith</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {/* 3 Clean Sub-Modes */}
        <div
          role="tablist"
          aria-label="Mod Paparan Hadis"
          className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subMode === 'sahih'}
            onClick={() => setSubMode('sahih')}
            className={`min-h-[44px] flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-semibold transition-all cursor-pointer ${
              subMode === 'sahih'
                ? 'bg-[var(--qp-gold-bright)] text-[#111111]'
                : 'text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Hadis Sahih</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subMode === 'tabayyun'}
            onClick={() => setSubMode('tabayyun')}
            className={`min-h-[44px] flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-semibold transition-all cursor-pointer ${
              subMode === 'tabayyun'
                ? 'bg-[var(--qp-gold-bright)] text-[#111111]'
                : 'text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Semak Viral</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subMode === 'jenis'}
            onClick={() => setSubMode('jenis')}
            className={`min-h-[44px] flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-semibold transition-all cursor-pointer ${
              subMode === 'jenis'
                ? 'bg-[var(--qp-gold-bright)] text-[#111111]'
                : 'text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Jenis Hadis</span>
          </button>
        </div>
      </div>

      {/* Collapsible Zero-Token Viral Message Screener */}
      <div className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowQuickViralCheck((prev) => !prev)}
          aria-expanded={showQuickViralCheck}
          className="flex min-h-[48px] w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-[var(--qp-surface-subtle)] cursor-pointer"
        >
          <div className="flex min-w-0 items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--qp-gold)]" />
            <span className="truncate text-xs font-semibold text-[var(--qp-text)]">
              Semak Mesej Viral (Tabayyun Pantas)
            </span>
          </div>
          <span className="shrink-0 text-[11px] font-medium text-[var(--qp-text-secondary)]">
            {showQuickViralCheck ? 'Tutup' : 'Buka'}
          </span>
        </button>

        {showQuickViralCheck && (
          <div className="border-t border-[var(--qp-border)] p-4 space-y-3">
            <textarea
              rows={3}
              value={quickViralText}
              onChange={(e) => setQuickViralText(e.target.value)}
              placeholder="Tampal atau taip mesej WhatsApp / hadis tular untuk saringan pantas tempatan..."
              aria-label="Teks mesej viral untuk disaring"
              className="w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3 text-xs text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] focus:border-[var(--qp-accent-border)] focus:outline-none"
            />
            {quickViralText.trim().length > 0 && (
              <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                      quickViralResult.riskLevel === 'high-viral-risk'
                        ? 'border-rose-500/40 bg-rose-500/15 text-rose-500'
                        : quickViralResult.riskLevel === 'caution'
                          ? 'border-[var(--qp-warn-border)] bg-[var(--qp-warn-bg)] text-[var(--qp-warn-text)]'
                          : 'border-[var(--qp-emerald-border)] bg-[var(--qp-emerald-soft)] text-[var(--qp-emerald-text)]'
                    }`}
                  >
                    {quickViralResult.riskLevel === 'high-viral-risk'
                      ? 'Risiko Viral Tinggi'
                      : quickViralResult.riskLevel === 'caution'
                        ? 'Berhati-hati'
                        : 'Rendah'}
                  </span>
                  <a
                    href={quickViralResult.officialCheckUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 text-[11px] font-medium text-[var(--qp-gold)] hover:underline"
                  >
                    <span>MyHadith JAKIM</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                {quickViralResult.flags.length > 0 && (
                  <ul className="list-disc pl-4 space-y-1 text-[11px] text-[var(--qp-text-secondary)]">
                    {quickViralResult.flags.map((flag) => (
                      <li key={flag}>{flag}</li>
                    ))}
                  </ul>
                )}
                <p className="text-[11px] leading-relaxed text-[var(--qp-text)]">
                  {quickViralResult.recommendation}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ═══════════════ SUB-MODE 1: HADIS SAHIH (4-LAYER) ═══════════════ */}
      {subMode === 'sahih' && (
        <div className="space-y-4">
          {/* Fast Client-Side Search + Shareable URL + Filters */}
          <div className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-3.5 space-y-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--qp-text-muted)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari tajuk, perawi, topik (cth. niat, Jumaat, sedekah)..."
                  aria-label="Carian Hadis"
                  className="min-h-[44px] w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] py-2 pl-9 pr-10 text-xs text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] focus:border-[var(--qp-accent-border)] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Padam carian"
                    className="absolute right-0.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="min-h-[44px] shrink-0 inline-flex items-center gap-1 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-3 py-2 text-[11px] font-medium text-[var(--qp-text)] hover:border-[var(--qp-accent-border)] hover:text-[var(--qp-gold)] transition-colors cursor-pointer"
                title="Salin pautan carian (?q=...)"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--qp-emerald-text)]" />
                    <span className="text-[var(--qp-emerald-text)]">Disalin</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" />
                    <span>Pautan</span>
                  </>
                )}
              </button>
            </div>

            {/* Collection Filter Chips (Flex-wrap: zero horizontal overflow) */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--qp-text-muted)]">
                Koleksi
              </div>
              <div className="flex flex-wrap gap-1.5">
                {HADITH_COLLECTIONS.map((col) => {
                  const isActive = selectedCollection === col.id
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => setSelectedCollection(col.id)}
                      className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                          : 'border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
                      }`}
                    >
                      {col.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Status Filter Chips */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--qp-text-muted)]">
                  Status Hadis
                </span>
                <span className="text-[10px] text-[var(--qp-text-secondary)]">
                  {filteredHadiths.length} daripada {MYHADITH_COLLECTION.length} hadis
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_FILTERS.map((sf) => {
                  const isActive = selectedStatus === sf.id
                  const cls = sf.id === 'all' ? null : getAdaptiveStatusClasses(sf.id)
                  return (
                    <button
                      key={sf.id}
                      type="button"
                      onClick={() => setSelectedStatus(sf.id)}
                      className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                        isActive
                          ? cls
                            ? cls.badge
                            : 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                          : 'border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
                      }`}
                    >
                      {cls && <span className={`h-1.5 w-1.5 rounded-full ${cls.dot}`} />}
                      <span>{sf.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* 4-Layer Detail Card OR Empty State */}
          {activeHadith && activeStatusMeta && activeStatusClasses ? (
            <div
              ref={detailCardRef}
              className="rounded-2xl border border-[var(--qp-accent-border)] bg-[var(--qp-card-bg)] p-4 space-y-4"
            >
              {/* Top Header: Collection + Clickable Status Badge */}
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--qp-gold)]">
                    {activeHadith.collection}
                  </div>
                  <h4 className="mt-0.5 text-sm font-bold leading-snug text-[var(--qp-text)]">
                    {activeHadith.title}
                  </h4>
                </div>
                <StatusBadgeButton
                  status={activeHadith.status}
                  active={showStatusDef}
                  onClick={() => setShowStatusDef((v) => !v)}
                />
              </div>

              {/* Inline 2-Line Status Definition Drawer */}
              <AnimatePresence initial={false}>
                {showStatusDef && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div
                      className={`rounded-xl border p-3 text-[11px] leading-relaxed ${activeStatusClasses.badge}`}
                    >
                      <div className="font-semibold mb-0.5">
                        Definisi Hadis {activeStatusMeta.label}
                      </div>
                      <p className="text-[var(--qp-text)]">{activeStatusMeta.shortDefinition}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* LAYER 1: Matan Arab Berbaris + Takhrij */}
              <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-4 space-y-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--qp-text-muted)]">
                  1 · Matan Arab &amp; Takhrij
                </div>
                <p
                  dir="rtl"
                  className="font-arabic text-right text-xl leading-[2.2] text-[var(--qp-text)] break-words"
                >
                  {activeHadith.arabic}
                </p>
                <div className="border-t border-[var(--qp-border)] pt-2.5 text-[11px] text-[var(--qp-gold)]">
                  {activeHadith.takhrij}
                </div>
              </div>

              {/* LAYER 2: Maksud Bahasa Melayu */}
              <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3.5 space-y-1.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--qp-text-muted)]">
                  2 · Maksud Hadis (Bahasa Melayu)
                </div>
                <p className="text-xs leading-relaxed text-[var(--qp-text)]">
                  &ldquo;{activeHadith.translationMs}&rdquo;
                </p>
                <div className="pt-1 text-[11px] text-[var(--qp-text-secondary)]">
                  Perawi: <span className="text-[var(--qp-text)] font-medium">{activeHadith.narrator}</span>
                </div>
              </div>

              {/* LAYER 3: Penghayatan Praktikal 1-2-3 */}
              <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3.5 space-y-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--qp-gold)]">
                  3 · Penghayatan Praktikal
                </div>
                <ol className="space-y-2">
                  {activeHadith.penghayatan.map((point, index) => (
                    <li key={index} className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--qp-text)]">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[10px] font-bold text-[var(--qp-gold)]">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1">{point}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* LAYER 4: Actions — Poster Hadis (Mandatory QuranPulse Watermark) + Official Ref */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setShowPosterModal(true)}
                  className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl bg-[var(--qp-gold-bright)] px-3 py-2.5 text-xs font-bold text-[#111111] hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Poster Hadis</span>
                </button>
                <a
                  href={activeHadith.myhadithRefUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-3 py-2.5 text-xs font-semibold text-[var(--qp-text)] hover:border-[var(--qp-accent-border)] hover:text-[var(--qp-gold)] transition-colors"
                >
                  <span>Rujuk JAKIM</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              </div>

              {/* Navigation Bar */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--qp-border)]">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={filteredHadiths.length <= 1}
                  className="min-h-[44px] inline-flex items-center gap-1 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 py-2 text-[11px] font-medium text-[var(--qp-text)] hover:border-[var(--qp-accent-border)] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Sebelum</span>
                </button>

                <button
                  type="button"
                  onClick={handleRandom}
                  disabled={filteredHadiths.length <= 1}
                  className="min-h-[44px] inline-flex items-center gap-1 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-3 py-2 text-[11px] font-medium text-[var(--qp-gold)] hover:border-[var(--qp-accent-border)] disabled:opacity-40 cursor-pointer"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>
                    {activeHadithIndex + 1}/{filteredHadiths.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  disabled={filteredHadiths.length <= 1}
                  className="min-h-[44px] inline-flex items-center gap-1 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 py-2 text-[11px] font-medium text-[var(--qp-text)] hover:border-[var(--qp-accent-border)] disabled:opacity-40 cursor-pointer"
                >
                  <span>Seterusnya</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-5 text-center space-y-2.5">
              <p className="text-xs font-semibold text-[var(--qp-text)]">
                Tiada hadis dalam koleksi tempatan sepadan dengan penapis ini.
              </p>
              <p className="text-[11px] text-[var(--qp-text-secondary)]">
                {selectedStatus === 'dhaif' || selectedStatus === 'maudhu'
                  ? 'Koleksi utama QuranPulse hanya menghimpunkan hadis Sahih dan Hasan untuk amalan. Gunakan tab "Semak Viral" untuk menyemak hadis Dhaif atau Maudhu\'.'
                  : 'Cuba kata kunci lain atau tetapkan semula penapis koleksi dan status.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="min-h-[44px] rounded-xl bg-[var(--qp-gold-bright)] px-3.5 py-2 text-xs font-semibold text-[#111111] cursor-pointer"
                >
                  Tetapkan Semula Penapis
                </button>
                {(selectedStatus === 'dhaif' || selectedStatus === 'maudhu') && (
                  <button
                    type="button"
                    onClick={() => setSubMode('tabayyun')}
                    className="min-h-[44px] rounded-xl border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--qp-text)] cursor-pointer"
                  >
                    Buka Semak Viral (Tabayyun)
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Natural-Flow Hadith List (NO nested max-h-96 scroll trap) */}
          {filteredHadiths.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <h4 className="text-xs font-semibold text-[var(--qp-text)]">
                  Senarai Hadis ({filteredHadiths.length})
                </h4>
                <span className="text-[10px] text-[var(--qp-text-muted)]">Tekan untuk baca 4 lapisan</span>
              </div>
              <div className="space-y-2">
                {filteredHadiths.map((item) => {
                  const isSelected = activeHadith?.id === item.id
                  const itemMeta = getHadithStatusMeta(item.status)
                  const itemCls = getAdaptiveStatusClasses(item.status)
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectHadith(item.id, true)}
                      className={`min-h-[44px] w-full text-left rounded-xl border p-3 transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)]'
                          : 'border-[var(--qp-border)] bg-[var(--qp-card-bg)] hover:border-[var(--qp-accent-border)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-[var(--qp-text)] leading-snug">
                            {item.title}
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-[var(--qp-text-secondary)] line-clamp-2">
                            {item.translationMs}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-[var(--qp-text-muted)]">
                            <span className="text-[var(--qp-gold)]">{item.collection}</span>
                            <span>·</span>
                            <span>{item.narrator}</span>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${itemCls.badge}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${itemCls.dot}`} />
                          {itemMeta.label}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════ SUB-MODE 2: SEMAK VIRAL (TABAYYUN) ═══════════════ */}
      {subMode === 'tabayyun' && (
        <div className="space-y-4">
          {/* Paste Box */}
          <div className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ClipboardPaste className="h-4 w-4 shrink-0 text-[var(--qp-gold)]" />
                <h4 className="text-xs font-bold text-[var(--qp-text)] truncate">
                  Tampal Mesej Forward WhatsApp
                </h4>
              </div>
              {pastedText && (
                <button
                  type="button"
                  onClick={() => setPastedText('')}
                  className="min-h-[40px] shrink-0 inline-flex items-center gap-1 rounded-lg px-2 text-[11px] text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Padam</span>
                </button>
              )}
            </div>

            <textarea
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              rows={4}
              placeholder="Tampal teks hadis, doa atau petikan tular dari grup WhatsApp keluarga di sini untuk semakan segera..."
              aria-label="Tampal mesej WhatsApp untuk semakan Tabayyun"
              className="w-full rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3 text-xs leading-relaxed text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] focus:border-[var(--qp-accent-border)] focus:outline-none resize-y"
            />

            {/* Quick Sample Chips */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--qp-text-muted)]">
                Contoh Isu Kerap Tular di Malaysia
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TABAYYUN_QUICK_SAMPLES.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setPastedText(item.sample)}
                    className="min-h-[40px] rounded-lg border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 py-1.5 text-[11px] text-[var(--qp-text-secondary)] hover:border-[var(--qp-accent-border)] hover:text-[var(--qp-gold)] transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Instant Tabayyun Match Results */}
          {tabayyunResult.hasInput && (
            <div className="space-y-3">
              {tabayyunResult.matchedIssues.length > 0 ? (
                tabayyunResult.matchedIssues.map(({ issue, matchedKeywords }) => {
                  const meta = getHadithStatusMeta(issue.verdict)
                  const cls = getAdaptiveStatusClasses(issue.verdict)
                  const isDefOpen = openVerdictDefId === issue.id
                  return (
                    <div
                      key={issue.id}
                      className="rounded-2xl border border-[var(--qp-accent-border)] bg-[var(--qp-card-bg)] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--qp-gold)]">
                            {issue.verdict === 'sahih' || issue.verdict === 'hasan' ? (
                              <CheckCircle2 className="h-3 w-3 text-[var(--qp-emerald-text)]" />
                            ) : (
                              <AlertTriangle className="h-3 w-3 text-[var(--qp-warn-text)]" />
                            )}
                            <span>Padanan Isu Tabayyun</span>
                          </div>
                          <h4 className="mt-1 text-sm font-bold text-[var(--qp-text)] leading-snug">
                            {issue.title}
                          </h4>
                        </div>
                        <StatusBadgeButton
                          status={issue.verdict}
                          active={isDefOpen}
                          onClick={() =>
                            setOpenVerdictDefId((cur) => (cur === issue.id ? null : issue.id))
                          }
                        />
                      </div>

                      {isDefOpen && (
                        <div
                          className={`rounded-xl border p-2.5 text-[11px] leading-relaxed ${cls.badge}`}
                        >
                          <p className="text-[var(--qp-text)]">{meta.shortDefinition}</p>
                        </div>
                      )}

                      <p className="text-xs leading-relaxed text-[var(--qp-text)]">{issue.summaryMs}</p>

                      <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-3 space-y-1.5">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--qp-text-muted)]">
                          Penjelasan Ulama &amp; Rujukan
                        </div>
                        <p className="text-[11px] leading-relaxed text-[var(--qp-text-secondary)]">
                          {issue.ulamaNote}
                        </p>
                        <div className="pt-1.5 border-t border-[var(--qp-border)] flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-[var(--qp-text-secondary)]">
                          <span>Autoriti: <strong className="text-[var(--qp-text)]">{issue.authority}</strong></span>
                          <span>Kod: <strong className="text-[var(--qp-text)]">{issue.referenceId}</strong></span>
                          <span>Semakan: <strong className="text-[var(--qp-text)]">{issue.lastReviewed}</strong></span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap gap-1">
                          {matchedKeywords.slice(0, 3).map((kw) => (
                            <span
                              key={kw}
                              className="rounded-md border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-2 py-0.5 text-[10px] text-[var(--qp-text-secondary)]"
                            >
                              Kata kunci: {kw}
                            </span>
                          ))}
                        </div>
                        <a
                          href={issue.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1 text-[11px] font-semibold text-[var(--qp-gold)] hover:underline"
                        >
                          <span>Sumber Rasmi</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="rounded-2xl border border-[var(--qp-warn-border)] bg-[var(--qp-warn-bg)] p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--qp-warn-text)]">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{tabayyunResult.statusLabelMs}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--qp-text)]">
                    Mesej ini tidak ditemui dalam himpunan rekod kurasi tempatan dan <strong>tidak dilabel sebagai palsu secara automatik</strong>. Sila lakukan semakan terus melalui portal rasmi MyHadith JAKIM, Pejabat Mufti Wilayah Persekutuan, atau e-SMAF sebelum berkongsi.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <a
                      href={tabayyunResult.officialLinks.myhadith}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--qp-gold)]"
                    >
                      <span>Semak di MyHadith JAKIM</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                    <a
                      href={tabayyunResult.officialLinks.muftiWp}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] px-3 py-2 text-xs font-semibold text-[var(--qp-text)]"
                    >
                      <span>Semak di Mufti WP</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Honest Disclaimer + Direct Official Verification Portals */}
          <div className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-3">
            <div className="text-[11px] leading-relaxed text-[var(--qp-text-secondary)]">
              <strong className="text-[var(--qp-text)]">Nota Tabayyun:</strong> {tabayyunResult.disclaimerMs}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <a
                href={MYHADITH_OFFICIAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] flex items-center justify-between rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-3 py-2.5 text-xs font-semibold text-[var(--qp-gold)] hover:brightness-105 transition-colors"
              >
                <span>Portal MyHadith JAKIM</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
              <a
                href={MUFTIWP_OFFICIAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] flex items-center justify-between rounded-xl border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-3 py-2.5 text-xs font-semibold text-[var(--qp-text)] hover:border-[var(--qp-accent-border)] hover:text-[var(--qp-gold)] transition-colors"
              >
                <span>Pejabat Mufti WP (Irsyad)</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
            </div>
          </div>

          {/* Curated Directory of Malaysian Viral Issues */}
          <div className="space-y-2">
            <h4 className="px-1 text-xs font-semibold text-[var(--qp-text)]">
              Arkib Isu Viral Malaysia ({VIRAL_TABAYYUN_ISSUES.length})
            </h4>
            <div className="space-y-2">
              {VIRAL_TABAYYUN_ISSUES.map((issue) => {
                const meta = getHadithStatusMeta(issue.verdict)
                const cls = getAdaptiveStatusClasses(issue.verdict)
                return (
                  <button
                    key={issue.id}
                    type="button"
                    onClick={() => setPastedText(issue.viralClaimKeywords[0] ?? issue.title)}
                    className="min-h-[44px] w-full text-left rounded-xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-3 hover:border-[var(--qp-accent-border)] transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[var(--qp-text)] leading-snug">
                          {issue.title}
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-[var(--qp-text-secondary)] line-clamp-2">
                          {issue.summaryMs}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${cls.badge}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${cls.dot}`} />
                        {meta.label}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════ SUB-MODE 3: JENIS HADIS (GLOSSARY) ═══════════════ */}
      {subMode === 'jenis' && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-1.5">
            <h4 className="text-xs font-bold text-[var(--qp-text)]">Kamus Ringkas Klasifikasi Hadis</h4>
            <p className="text-[11px] leading-relaxed text-[var(--qp-text-secondary)]">
              Memahami perbezaan darjat hadis membantu kita beramal dengan yakin dan mengelak daripada menyebarkan hadis palsu.
            </p>
          </div>

          <div className="space-y-2.5">
            {HADITH_TYPES_GLOSSARY.map((item) => {
              const meta = item.badgeStatus ? getHadithStatusMeta(item.badgeStatus) : null
              const cls = item.badgeStatus ? getAdaptiveStatusClasses(item.badgeStatus) : null
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h5 className="text-sm font-bold text-[var(--qp-text)]">{item.name}</h5>
                      <div dir="rtl" className="font-arabic text-xs text-[var(--qp-gold)] mt-0.5 text-left">
                        {item.arabicTerm}
                      </div>
                    </div>
                    {meta && cls ? (
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${cls.badge}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${cls.dot}`} />
                        {meta.label}
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--qp-gold)]">
                        Istilah Ilmu Hadis
                      </span>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-[var(--qp-text)] whitespace-pre-line">
                    {item.shortDef}
                  </p>

                  <div className="rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 py-2 text-[11px] text-[var(--qp-text-secondary)]">
                    <span className="font-semibold text-[var(--qp-gold)]">Hukum Beramal: </span>
                    {item.rulingMs}
                  </div>
                </div>
              )
            })}
          </div>

          <a
            href={`${MYHADITH_OFFICIAL_URL}jenis-hadith`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] flex items-center justify-between rounded-2xl border border-[var(--qp-accent-border)] bg-[var(--qp-card-bg)] px-4 py-3 text-xs font-semibold text-[var(--qp-gold)] hover:bg-[var(--qp-accent-soft)] transition-colors"
          >
            <span>Baca Lanjut di Portal Jenis Hadis JAKIM</span>
            <ExternalLink className="h-4 w-4 shrink-0" />
          </a>
        </div>
      )}

      {/* Official QuranPulse Watermarked Hadith Poster Modal */}
      {activeHadith && activeStatusMeta && (
        <VersePosterModal
          isOpen={showPosterModal}
          onClose={() => setShowPosterModal(false)}
          arabic={activeHadith.arabic}
          translationMs={activeHadith.translationMs}
          reference={`${activeHadith.collection} · ${activeHadith.narrator}`}
          eyebrow={activeStatusMeta.posterEyebrow}
        />
      )}
    </motion.div>
  )
}


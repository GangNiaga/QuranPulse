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
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer ${meta.badgeBgClass} ${meta.badgeBorderClass} ${meta.badgeTextClass} ${
        active ? 'ring-1 ring-white/30' : 'hover:brightness-110'
      }`}
      title="Tekan untuk lihat definisi ringkas status hadis"
      aria-expanded={active}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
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

  const detailCardRef = useRef<HTMLDivElement | null>(null)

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
      window.setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      // Ignore clipboard failure on restricted contexts
    }
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    setSelectedCollection('all')
    setSelectedStatus('all')
  }

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto overflow-x-hidden px-4 pb-8 space-y-4"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Hero Banner & 3 Sub-Mode Switcher */}
      <div className="rounded-2xl border border-[#d4af37]/30 bg-[#0a0a0c] p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/35 bg-[#d4af37]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#d4af37]">
              <Sparkles className="h-3 w-3 shrink-0" />
              <span>Rujukan MyHadith &amp; Tabayyun</span>
            </div>
            <h3 className="mt-1.5 text-base font-bold text-white">Semak &amp; Penghayatan Hadis</h3>
            <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">
              Hadis 4-lapisan berpandukan struktur MyHadith JAKIM, semakan mesej viral WhatsApp, dan kamus jenis hadis.
            </p>
          </div>
          <a
            href={MYHADITH_OFFICIAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-[10px] font-medium text-zinc-300 hover:border-[#d4af37]/40 hover:text-[#d4af37] transition-colors"
          >
            <span>MyHadith</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {/* 3 Clean Sub-Modes */}
        <div
          role="tablist"
          aria-label="Mod Paparan Hadis"
          className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-black p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subMode === 'sahih'}
            onClick={() => setSubMode('sahih')}
            className={`flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-semibold transition-all cursor-pointer ${
              subMode === 'sahih'
                ? 'bg-[#d4af37] text-black'
                : 'text-zinc-400 hover:text-white'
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
            className={`flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-semibold transition-all cursor-pointer ${
              subMode === 'tabayyun'
                ? 'bg-[#d4af37] text-black'
                : 'text-zinc-400 hover:text-white'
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
            className={`flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-semibold transition-all cursor-pointer ${
              subMode === 'jenis'
                ? 'bg-[#d4af37] text-black'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Jenis Hadis</span>
          </button>
        </div>
      </div>

      {/* ═══════════════ SUB-MODE 1: HADIS SAHIH (4-LAYER) ═══════════════ */}
      {subMode === 'sahih' && (
        <div className="space-y-4">
          {/* Fast Client-Side Search + Shareable URL + Filters */}
          <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-3.5 space-y-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari tajuk, perawi, topik (cth. niat, Jumaat, sedekah)..."
                  aria-label="Carian Hadis"
                  className="w-full rounded-xl border border-white/10 bg-black py-2 pl-9 pr-8 text-xs text-white placeholder:text-zinc-500 focus:border-[#d4af37]/60 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Padam carian"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-white/10 bg-zinc-900 px-2.5 py-2 text-[11px] font-medium text-zinc-200 hover:border-[#d4af37]/40 hover:text-[#d4af37] transition-colors cursor-pointer"
                title="Salin pautan carian (?q=...)"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Disalin</span>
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
              <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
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
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[#d4af37]/60 bg-[#d4af37]/15 text-[#d4af37]'
                          : 'border-white/10 bg-black text-zinc-400 hover:text-zinc-200'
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
                <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                  Status Hadis
                </span>
                <span className="text-[10px] text-zinc-400">
                  {filteredHadiths.length} daripada {MYHADITH_COLLECTION.length} hadis
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_FILTERS.map((sf) => {
                  const isActive = selectedStatus === sf.id
                  const meta = sf.id === 'all' ? null : getHadithStatusMeta(sf.id)
                  return (
                    <button
                      key={sf.id}
                      type="button"
                      onClick={() => setSelectedStatus(sf.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        isActive
                          ? meta
                            ? `${meta.badgeBgClass} ${meta.badgeBorderClass} ${meta.badgeTextClass}`
                            : 'border-[#d4af37]/60 bg-[#d4af37]/15 text-[#d4af37]'
                          : 'border-white/10 bg-black text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {meta && <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />}
                      <span>{sf.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* 4-Layer Detail Card OR Empty State */}
          {activeHadith && activeStatusMeta ? (
            <div
              ref={detailCardRef}
              className="rounded-2xl border border-[#d4af37]/30 bg-[#0a0a0c] p-4 space-y-4"
            >
              {/* Top Header: Collection + Clickable Status Badge */}
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#d4af37]">
                    {activeHadith.collection}
                  </div>
                  <h4 className="mt-0.5 text-sm font-bold leading-snug text-white">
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
                      className={`rounded-xl border p-3 text-[11px] leading-relaxed ${activeStatusMeta.badgeBgClass} ${activeStatusMeta.badgeBorderClass} ${activeStatusMeta.badgeTextClass}`}
                    >
                      <div className="font-semibold mb-0.5">
                        Definisi Hadis {activeStatusMeta.label}
                      </div>
                      <p className="text-zinc-200">{activeStatusMeta.shortDefinition}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* LAYER 1: Matan Arab Berbaris + Takhrij */}
              <div className="rounded-xl border border-white/10 bg-black p-4 space-y-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  1 · Matan Arab &amp; Takhrij
                </div>
                <p
                  dir="rtl"
                  className="font-arabic text-right text-xl leading-[2.2] text-white break-words"
                >
                  {activeHadith.arabic}
                </p>
                <div className="border-t border-white/10 pt-2.5 text-[11px] text-[#d4af37]/90">
                  {activeHadith.takhrij}
                </div>
              </div>

              {/* LAYER 2: Maksud Bahasa Melayu */}
              <div className="rounded-xl border border-white/10 bg-zinc-950/80 p-3.5 space-y-1.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  2 · Maksud Hadis (Bahasa Melayu)
                </div>
                <p className="text-xs leading-relaxed text-zinc-100">
                  &ldquo;{activeHadith.translationMs}&rdquo;
                </p>
                <div className="pt-1 text-[11px] text-zinc-400">
                  Perawi: <span className="text-zinc-200 font-medium">{activeHadith.narrator}</span>
                </div>
              </div>

              {/* LAYER 3: Penghayatan Praktikal 1-2-3 */}
              <div className="rounded-xl border border-white/10 bg-zinc-950/80 p-3.5 space-y-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#d4af37]">
                  3 · Penghayatan Praktikal
                </div>
                <ol className="space-y-2">
                  {activeHadith.penghayatan.map((point, index) => (
                    <li key={index} className="flex items-start gap-2.5 text-xs leading-relaxed text-zinc-200">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#d4af37]/40 bg-[#d4af37]/15 text-[10px] font-bold text-[#d4af37]">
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
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-[#d4af37] px-3 py-2.5 text-xs font-bold text-black hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Poster Hadis</span>
                </button>
                <a
                  href={activeHadith.myhadithRefUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-zinc-900 px-3 py-2.5 text-xs font-semibold text-zinc-200 hover:border-[#d4af37]/40 hover:text-[#d4af37] transition-colors"
                >
                  <span>Rujuk JAKIM</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              </div>

              {/* Navigation Bar */}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={filteredHadiths.length <= 1}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-black px-3 py-2 text-[11px] font-medium text-zinc-200 hover:border-[#d4af37]/40 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Sebelum</span>
                </button>

                <button
                  type="button"
                  onClick={handleRandom}
                  disabled={filteredHadiths.length <= 1}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-zinc-900 px-3 py-2 text-[11px] font-medium text-[#d4af37] hover:border-[#d4af37]/40 disabled:opacity-40 cursor-pointer"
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
                  className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-black px-3 py-2 text-[11px] font-medium text-zinc-200 hover:border-[#d4af37]/40 disabled:opacity-40 cursor-pointer"
                >
                  <span>Seterusnya</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-5 text-center space-y-2.5">
              <p className="text-xs font-semibold text-white">
                Tiada hadis dalam koleksi tempatan sepadan dengan penapis ini.
              </p>
              <p className="text-[11px] text-zinc-400">
                {selectedStatus === 'dhaif' || selectedStatus === 'maudhu'
                  ? 'Koleksi utama QuranPulse hanya menghimpunkan hadis Sahih dan Hasan untuk amalan. Gunakan tab "Semak Viral" untuk menyemak hadis Dhaif atau Maudhu\'.'
                  : 'Cuba kata kunci lain atau tetapkan semula penapis koleksi dan status.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="rounded-xl bg-[#d4af37] px-3.5 py-2 text-xs font-semibold text-black cursor-pointer"
                >
                  Tetapkan Semula Penapis
                </button>
                {(selectedStatus === 'dhaif' || selectedStatus === 'maudhu') && (
                  <button
                    type="button"
                    onClick={() => setSubMode('tabayyun')}
                    className="rounded-xl border border-white/15 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-200 cursor-pointer"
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
                <h4 className="text-xs font-semibold text-zinc-300">
                  Senarai Hadis ({filteredHadiths.length})
                </h4>
                <span className="text-[10px] text-zinc-500">Tekan untuk baca 4 lapisan</span>
              </div>
              <div className="space-y-2">
                {filteredHadiths.map((item) => {
                  const isSelected = activeHadith?.id === item.id
                  const itemMeta = getHadithStatusMeta(item.status)
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectHadith(item.id, true)}
                      className={`w-full text-left rounded-xl border p-3 transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[#d4af37]/60 bg-[#d4af37]/10'
                          : 'border-white/10 bg-[#0a0a0c] hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-white leading-snug">
                            {item.title}
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-zinc-400 line-clamp-2">
                            {item.translationMs}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-zinc-500">
                            <span className="text-[#d4af37]/80">{item.collection}</span>
                            <span>·</span>
                            <span>{item.narrator}</span>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${itemMeta.badgeBgClass} ${itemMeta.badgeBorderClass} ${itemMeta.badgeTextClass}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${itemMeta.dotClass}`} />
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
          <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ClipboardPaste className="h-4 w-4 shrink-0 text-[#d4af37]" />
                <h4 className="text-xs font-bold text-white truncate">
                  Tampal Mesej Forward WhatsApp
                </h4>
              </div>
              {pastedText && (
                <button
                  type="button"
                  onClick={() => setPastedText('')}
                  className="shrink-0 inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white cursor-pointer"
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
              className="w-full rounded-xl border border-white/10 bg-black p-3 text-xs leading-relaxed text-white placeholder:text-zinc-500 focus:border-[#d4af37]/60 focus:outline-none resize-y"
            />

            {/* Quick Sample Chips */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                Contoh Isu Kerap Tular di Malaysia
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TABAYYUN_QUICK_SAMPLES.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setPastedText(item.sample)}
                    className="rounded-lg border border-white/10 bg-black px-2.5 py-1 text-[11px] text-zinc-300 hover:border-[#d4af37]/50 hover:text-[#d4af37] transition-colors cursor-pointer"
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
                  const isDefOpen = openVerdictDefId === issue.id
                  return (
                    <div
                      key={issue.id}
                      className="rounded-2xl border border-[#d4af37]/30 bg-[#0a0a0c] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#d4af37]">
                            {issue.verdict === 'sahih' || issue.verdict === 'hasan' ? (
                              <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <AlertTriangle className="h-3 w-3 text-amber-400" />
                            )}
                            <span>Padanan Isu Tabayyun</span>
                          </div>
                          <h4 className="mt-1 text-sm font-bold text-white leading-snug">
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
                          className={`rounded-xl border p-2.5 text-[11px] leading-relaxed ${meta.badgeBgClass} ${meta.badgeBorderClass} ${meta.badgeTextClass}`}
                        >
                          <p className="text-zinc-200">{meta.shortDefinition}</p>
                        </div>
                      )}

                      <p className="text-xs leading-relaxed text-zinc-100">{issue.summaryMs}</p>

                      <div className="rounded-xl border border-white/10 bg-black p-3 space-y-1.5">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                          Penjelasan Ulama &amp; Rujukan
                        </div>
                        <p className="text-[11px] leading-relaxed text-zinc-300">
                          {issue.ulamaNote}
                        </p>
                        <div className="pt-1.5 border-t border-white/10 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-zinc-400">
                          <span>Autoriti: <strong className="text-zinc-200">{issue.authority}</strong></span>
                          <span>Kod: <strong className="text-zinc-200">{issue.referenceId}</strong></span>
                          <span>Semakan: <strong className="text-zinc-200">{issue.lastReviewed}</strong></span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap gap-1">
                          {matchedKeywords.slice(0, 3).map((kw) => (
                            <span
                              key={kw}
                              className="rounded-md border border-white/10 bg-zinc-900 px-2 py-0.5 text-[10px] text-zinc-400"
                            >
                              Kata kunci: {kw}
                            </span>
                          ))}
                        </div>
                        <a
                          href={issue.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#d4af37] hover:underline"
                        >
                          <span>Sumber Rasmi</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{tabayyunResult.statusLabelMs}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-200">
                    Mesej ini tidak ditemui dalam himpunan rekod kurasi tempatan dan <strong>tidak dilabel sebagai palsu secara automatik</strong>. Sila lakukan semakan terus melalui portal rasmi MyHadith JAKIM, Pejabat Mufti Wilayah Persekutuan, atau e-SMAF sebelum berkongsi.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <a
                      href={tabayyunResult.officialLinks.myhadith}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/15 px-3 py-2 text-xs font-semibold text-[#d4af37]"
                    >
                      <span>Semak di MyHadith JAKIM</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                    <a
                      href={tabayyunResult.officialLinks.muftiWp}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-200"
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
          <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 space-y-3">
            <div className="text-[11px] leading-relaxed text-zinc-400">
              <strong className="text-zinc-200">Nota Tabayyun:</strong> {tabayyunResult.disclaimerMs}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <a
                href={MYHADITH_OFFICIAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/10 px-3 py-2.5 text-xs font-semibold text-[#d4af37] hover:bg-[#d4af37]/20 transition-colors"
              >
                <span>Portal MyHadith JAKIM</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
              <a
                href={MUFTIWP_OFFICIAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-white/10 bg-zinc-900 px-3 py-2.5 text-xs font-semibold text-zinc-200 hover:border-[#d4af37]/40 hover:text-[#d4af37] transition-colors"
              >
                <span>Pejabat Mufti WP (Irsyad)</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
            </div>
          </div>

          {/* Curated Directory of Malaysian Viral Issues */}
          <div className="space-y-2">
            <h4 className="px-1 text-xs font-semibold text-zinc-300">
              Arkib Isu Viral Malaysia ({VIRAL_TABAYYUN_ISSUES.length})
            </h4>
            <div className="space-y-2">
              {VIRAL_TABAYYUN_ISSUES.map((issue) => {
                const meta = getHadithStatusMeta(issue.verdict)
                return (
                  <button
                    key={issue.id}
                    type="button"
                    onClick={() => setPastedText(issue.viralClaimKeywords[0] ?? issue.title)}
                    className="w-full text-left rounded-xl border border-white/10 bg-[#0a0a0c] p-3 hover:border-[#d4af37]/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-white leading-snug">
                          {issue.title}
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-zinc-400 line-clamp-2">
                          {issue.summaryMs}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.badgeBgClass} ${meta.badgeBorderClass} ${meta.badgeTextClass}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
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
          <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 space-y-1.5">
            <h4 className="text-xs font-bold text-white">Kamus Ringkas Klasifikasi Hadis</h4>
            <p className="text-[11px] leading-relaxed text-zinc-400">
              Memahami perbezaan darjat hadis membantu kita beramal dengan yakin dan mengelak daripada menyebarkan hadis palsu.
            </p>
          </div>

          <div className="space-y-2.5">
            {HADITH_TYPES_GLOSSARY.map((item) => {
              const meta = item.badgeStatus ? getHadithStatusMeta(item.badgeStatus) : null
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h5 className="text-sm font-bold text-white">{item.name}</h5>
                      <div dir="rtl" className="font-arabic text-xs text-[#d4af37] mt-0.5 text-left">
                        {item.arabicTerm}
                      </div>
                    </div>
                    {meta ? (
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${meta.badgeBgClass} ${meta.badgeBorderClass} ${meta.badgeTextClass}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                        {meta.label}
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full border border-[#d4af37]/35 bg-[#d4af37]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#d4af37]">
                        Istilah Ilmu Hadis
                      </span>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-zinc-200 whitespace-pre-line">
                    {item.shortDef}
                  </p>

                  <div className="rounded-xl border border-white/10 bg-black px-3 py-2 text-[11px] text-zinc-300">
                    <span className="font-semibold text-[#d4af37]">Hukum Beramal: </span>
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
            className="flex items-center justify-between rounded-2xl border border-[#d4af37]/30 bg-[#0a0a0c] px-4 py-3 text-xs font-semibold text-[#d4af37] hover:bg-[#d4af37]/10 transition-colors"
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

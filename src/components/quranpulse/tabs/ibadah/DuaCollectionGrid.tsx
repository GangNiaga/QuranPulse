'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Loader2,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import {
  DUA_CATEGORIES,
  DUA_ENTRIES,
  type DuaAccentKey,
  type DuaCategory,
  type DuaEntry,
  type DuaTabGroup,
  getCategoriesByGroup,
  getDuasByCategory,
  getEmotionSearchQuery,
  searchDuasLocal,
} from '@/lib/dua-collection-data'
import {
  searchQuranSemantic,
  type SemanticSearchResult,
} from '@/lib/ai-edge/semantic-search'
import { DuaCardArtwork } from './DuaCardArtwork'

const FAVORITES_STORAGE_KEY = 'qp_dua_favorites_v1'

const TAB_GROUPS: ReadonlyArray<{ id: DuaTabGroup; label: string }> = [
  { id: 'harian', label: 'Harian' },
  { id: 'situasi', label: 'Situasi' },
  { id: 'perasaan', label: 'Perasaan' },
]

const QUICK_SOLAT_NIAT_CHIPS: ReadonlyArray<{ label: string; query: string }> = [
  { label: 'Qunut Subuh', query: 'Doa Qunut' },
  { label: 'Wirid', query: 'Wirid' },
  { label: "Al-Ma'thurat", query: "Al-Ma'thurat" },
  { label: 'Niat Wuduk', query: 'Wuduk' },
  { label: 'Niat Puasa', query: 'Puasa' },
  { label: 'Jamak & Qasar', query: 'Jamak' },
  { label: 'Zakat Fitrah', query: 'Zakat Fitrah' },
  { label: 'Jenazah', query: 'Jenazah' },
]

/**
 * Low-saturation editorial tint map using neutral/muted ink colors
 * layered delicately over `var(--qp-surface)`.
 */
const ACCENT_INK_STYLE: Record<DuaAccentKey, string> = {
  emerald: 'var(--qp-accent)',
  teal: '#3a7a78',
  slate: '#5a6b7d',
  amber: '#9c7838',
  indigo: '#5b6594',
  sage: '#557a62',
  stone: '#736c63',
  rose: '#8c5d63',
}

function readStoredFavorites(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : []
  } catch {
    return []
  }
}

export function DuaCollectionGrid() {
  const [activeGroup, setActiveGroup] = useState<DuaTabGroup>('harian')
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false)
  const [favoriteIds, setFavoriteIds] = useState<string[]>([])
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        clearTimeout(copiedTimerRef.current)
      }
    }
  }, [])

  const [semanticState, setSemanticState] = useState<{
    status: 'idle' | 'loading' | 'ready' | 'error'
    results: SemanticSearchResult[]
    error?: string
  }>({ status: 'idle', results: [] })

  useEffect(() => {
    const t = window.setTimeout(() => setFavoriteIds(readStoredFavorites()), 0)
    return () => window.clearTimeout(t)
  }, [])

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds])

  const selectedCategory: DuaCategory | null = useMemo(
    () => DUA_CATEGORIES.find((cat) => cat.id === selectedCategoryId) ?? null,
    [selectedCategoryId]
  )

  const visibleCategories = useMemo(
    () => getCategoriesByGroup(activeGroup),
    [activeGroup]
  )

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const entry of DUA_ENTRIES) {
      map.set(entry.categoryId, (map.get(entry.categoryId) ?? 0) + 1)
    }
    return map
  }, [])

  const filteredSearchDuas = useMemo(() => {
    const q = searchQuery.trim()
    if (!q && !showFavoritesOnly) return []
    const base = q ? searchDuasLocal(q) : DUA_ENTRIES
    return showFavoritesOnly ? base.filter((entry) => favoriteSet.has(entry.id)) : base
  }, [searchQuery, showFavoritesOnly, favoriteSet])

  const categoryDuas = useMemo(() => {
    if (!selectedCategory) return []
    const list = getDuasByCategory(selectedCategory.id)
    return showFavoritesOnly ? list.filter((entry) => favoriteSet.has(entry.id)) : list
  }, [selectedCategory, showFavoritesOnly, favoriteSet])

  const isListMode = selectedCategory === null && (searchQuery.trim().length > 0 || showFavoritesOnly)

  const toggleFavorite = (duaId: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(duaId)
        ? prev.filter((id) => id !== duaId)
        : [...prev, duaId]
      try {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Ignore storage quota errors gracefully
      }
      return next
    })
  }

  const handleCopyDua = async (entry: DuaEntry) => {
    const text = `${entry.arabic}\n\n${entry.translationMs}\n— ${entry.source}`
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(entry.id)
      if (copiedTimerRef.current !== null) {
        clearTimeout(copiedTimerRef.current)
      }
      copiedTimerRef.current = setTimeout(() => {
        copiedTimerRef.current = null
        setCopiedId((current) => (current === entry.id ? null : current))
      }, 1800)
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }

  const handleSelectCategory = (categoryId: string) => {
    setSelectedCategoryId(categoryId)
    setSemanticState({ status: 'idle', results: [] })
  }

  const handleBackToGrid = () => {
    setSelectedCategoryId(null)
    setSemanticState({ status: 'idle', results: [] })
  }

  const handleFindRelatedVerses = async (categoryId: string) => {
    const query = getEmotionSearchQuery(categoryId)
    if (!query) return
    setSemanticState({ status: 'loading', results: [] })
    try {
      const results = await searchQuranSemantic(query, {
        sourceTypes: ['quran'],
        limit: 4,
      })
      setSemanticState({ status: 'ready', results })
    } catch {
      setSemanticState({
        status: 'error',
        results: [],
        error: 'Carian semantik tidak tersedia buat masa ini.',
      })
    }
  }

  // ── Focused Category Dua View ─────────────────────────────────────
  if (selectedCategory) {
    const emotionQuery = getEmotionSearchQuery(selectedCategory.id)
    const accentColor = ACCENT_INK_STYLE[selectedCategory.accentKey]

    return (
      <div className="w-full max-w-full overflow-x-hidden pb-12 space-y-3">
        {/* Header Bar */}
        <div
          className="rounded-2xl border p-3 flex items-center gap-2.5"
          style={{
            backgroundColor: 'var(--qp-surface)',
            borderColor: 'var(--qp-border)',
          }}
        >
          <button
            type="button"
            onClick={handleBackToGrid}
            aria-label="Kembali ke senarai kategori doa"
            className="min-h-[44px] min-w-[44px] shrink-0 rounded-xl border flex items-center justify-center transition-colors"
            style={{
              backgroundColor: 'var(--qp-bg)',
              borderColor: 'var(--qp-border)',
              color: 'var(--qp-text)',
            }}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0 flex-1">
            <h2
              className="text-sm font-semibold truncate"
              style={{ color: 'var(--qp-text)' }}
            >
              {selectedCategory.titleMs}
            </h2>
            {selectedCategory.descriptionMs && (
              <p
                className="text-xs leading-snug line-clamp-2 mt-0.5"
                style={{ color: 'var(--qp-muted)' }}
              >
                {selectedCategory.descriptionMs}
              </p>
            )}
          </div>

          <div
            className="w-12 h-12 shrink-0 flex items-center justify-center"
            style={{ color: accentColor }}
          >
            <DuaCardArtwork categoryId={selectedCategory.id} className="w-12 h-12" />
          </div>
        </div>

        {/* Perasaan: Semantic Quran Verse Lookup */}
        {selectedCategory.group === 'perasaan' && emotionQuery && (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => handleFindRelatedVerses(selectedCategory.id)}
              disabled={semanticState.status === 'loading'}
              className="w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 flex items-center justify-center gap-2 text-xs font-medium transition-opacity disabled:opacity-60"
              style={{
                backgroundColor: 'var(--qp-surface)',
                borderColor: 'var(--qp-accent-border, var(--qp-border))',
                color: 'var(--qp-accent)',
              }}
            >
              {semanticState.status === 'loading' ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Sparkles className="w-4 h-4 shrink-0" />
              )}
              <span>Cari Ayat Al-Quran Berkaitan</span>
            </button>

            {semanticState.status === 'error' && (
              <p
                role="alert"
                className="text-xs px-3 py-2 rounded-xl border"
                style={{
                  backgroundColor: 'var(--qp-surface)',
                  borderColor: 'var(--qp-border)',
                  color: 'var(--qp-muted)',
                }}
              >
                {semanticState.error}
              </p>
            )}

            {semanticState.status === 'ready' && (
              <div
                className="rounded-2xl border p-3 space-y-2.5"
                style={{
                  backgroundColor: 'var(--qp-surface)',
                  borderColor: 'var(--qp-border)',
                }}
              >
                <div className="flex items-center gap-1.5">
                  <BookOpen
                    className="w-3.5 h-3.5 shrink-0"
                    style={{ color: 'var(--qp-accent)' }}
                  />
                  <span
                    className="text-xs font-semibold"
                    style={{ color: 'var(--qp-text)' }}
                  >
                    Ayat Berkaitan ({semanticState.results.length})
                  </span>
                </div>

                {semanticState.results.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--qp-muted)' }}>
                    Tiada ayat dijumpai secara luar talian buat masa ini.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {semanticState.results.map((item) => (
                      <div
                        key={item.document.id}
                        className="rounded-xl border p-2.5 space-y-1.5"
                        style={{
                          backgroundColor: 'var(--qp-bg)',
                          borderColor: 'var(--qp-border)',
                        }}
                      >
                        {item.document.arabicText && (
                          <p
                            dir="rtl"
                            className="font-arabic text-base leading-loose text-right"
                            style={{ color: 'var(--qp-text)' }}
                          >
                            {item.document.arabicText}
                          </p>
                        )}
                        <p
                          className="text-xs leading-relaxed"
                          style={{ color: 'var(--qp-text)' }}
                        >
                          {item.document.textMs}
                        </p>
                        <span
                          className="inline-block text-[11px] font-medium px-2 py-0.5 rounded-full border"
                          style={{
                            borderColor: 'var(--qp-border)',
                            color: 'var(--qp-muted)',
                          }}
                        >
                          {item.document.reference}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Dua Entries */}
        {categoryDuas.length === 0 ? (
          <div
            className="rounded-2xl border p-6 text-center space-y-2"
            style={{
              backgroundColor: 'var(--qp-surface)',
              borderColor: 'var(--qp-border)',
            }}
          >
            <p className="text-xs" style={{ color: 'var(--qp-muted)' }}>
              Tiada doa kegemaran dalam kategori ini.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {categoryDuas.map((entry) => (
              <DuaEntryCard
                key={entry.id}
                entry={entry}
                isFavorite={favoriteSet.has(entry.id)}
                isCopied={copiedId === entry.id}
                onToggleFavorite={() => toggleFavorite(entry.id)}
                onCopy={() => handleCopyDua(entry)}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  // ── Main 2-Column Illustrated Grid View ───────────────────────────
  return (
    <div className="w-full max-w-full overflow-x-hidden pb-12 space-y-3">
      {/* Search + Favorites Filter Row */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--qp-muted)' }}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari doa atau zikir..."
            aria-label="Cari doa atau zikir"
            className="w-full min-h-[44px] rounded-xl border pl-9 pr-9 text-sm outline-none transition-colors"
            style={{
              backgroundColor: 'var(--qp-surface)',
              borderColor: 'var(--qp-border)',
              color: 'var(--qp-text)',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Padam carian"
              className="min-h-[44px] min-w-[44px] absolute right-0 top-1/2 -translate-y-1/2 flex items-center justify-center"
              style={{ color: 'var(--qp-muted)' }}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowFavoritesOnly((prev) => !prev)}
          aria-pressed={showFavoritesOnly}
          aria-label="Tapis doa kegemaran"
          className="min-h-[44px] min-w-[44px] shrink-0 rounded-xl border px-3 flex items-center justify-center gap-1.5 text-xs font-medium transition-colors"
          style={{
            backgroundColor: showFavoritesOnly
              ? 'var(--qp-accent)'
              : 'var(--qp-surface)',
            borderColor: showFavoritesOnly
              ? 'var(--qp-accent)'
              : 'var(--qp-border)',
            color: showFavoritesOnly ? '#0c1210' : 'var(--qp-text)',
          }}
        >
          <Star
            className="w-4 h-4 shrink-0"
            fill={showFavoritesOnly ? 'currentColor' : 'none'}
          />
          <span className="hidden sm:inline">Kegemaran</span>
        </button>
      </div>

      {/* Segmented Pill Toggle: Harian | Situasi | Perasaan */}
      <div
        role="tablist"
        aria-label="Kumpulan doa"
        className="grid grid-cols-3 gap-1 p-1 rounded-2xl border"
        style={{
          backgroundColor: 'var(--qp-surface)',
          borderColor: 'var(--qp-border)',
        }}
      >
        {TAB_GROUPS.map((group) => {
          const active = activeGroup === group.id
          return (
            <button
              key={group.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveGroup(group.id)
                setShowFavoritesOnly(false)
              }}
              className="min-h-[44px] rounded-xl text-xs font-semibold transition-colors truncate px-2"
              style={{
                backgroundColor: active ? 'var(--qp-bg)' : 'transparent',
                color: active ? 'var(--qp-accent)' : 'var(--qp-muted)',
                borderWidth: active ? '1px' : '0px',
                borderColor: active ? 'var(--qp-border)' : 'transparent',
              }}
            >
              {group.label}
            </button>
          )
        })}
      </div>

      {/* Pintasan Pantas: Doa & Niat Amalan Malaysia / ASWJ */}
      <div className="space-y-1.5" aria-label="Pintasan doa dan niat lazim Malaysia">
        <div className="flex flex-wrap gap-1.5">
          {QUICK_SOLAT_NIAT_CHIPS.map((chip) => {
            const active = searchQuery.trim().toLowerCase() === chip.query.toLowerCase()
            return (
              <button
                key={chip.label}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setShowFavoritesOnly(false)
                  setSearchQuery(active ? '' : chip.query)
                }}
                className="min-h-[34px] rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--qp-accent)' : 'var(--qp-surface)',
                  borderColor: active ? 'var(--qp-accent)' : 'var(--qp-border)',
                  color: active ? '#0c1210' : 'var(--qp-text)',
                }}
              >
                {chip.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Search / Favorites Results List */}
      {isListMode ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-xs font-medium" style={{ color: 'var(--qp-muted)' }}>
              {showFavoritesOnly && !searchQuery.trim()
                ? `Doa Kegemaran (${filteredSearchDuas.length})`
                : `Hasil Carian (${filteredSearchDuas.length})`}
            </span>
          </div>

          {filteredSearchDuas.length === 0 ? (
            <div
              className="rounded-2xl border p-6 text-center"
              style={{
                backgroundColor: 'var(--qp-surface)',
                borderColor: 'var(--qp-border)',
              }}
            >
              <p className="text-xs" style={{ color: 'var(--qp-muted)' }}>
                {showFavoritesOnly
                  ? 'Belum ada doa disimpan sebagai kegemaran.'
                  : 'Tiada doa sepadan dengan carian anda.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredSearchDuas.map((entry) => (
                <DuaEntryCard
                  key={entry.id}
                  entry={entry}
                  isFavorite={favoriteSet.has(entry.id)}
                  isCopied={copiedId === entry.id}
                  onToggleFavorite={() => toggleFavorite(entry.id)}
                  onCopy={() => handleCopyDua(entry)}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        /* 2-Column Illustrated Category Grid */
        <div className="grid grid-cols-2 gap-2.5">
          {visibleCategories.map((category) => {
            const count = categoryCounts.get(category.id) ?? 0
            const accentColor = ACCENT_INK_STYLE[category.accentKey]
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => handleSelectCategory(category.id)}
                className="relative overflow-hidden rounded-2xl border min-h-[92px] p-3 text-left flex flex-col justify-between transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: 'var(--qp-surface)',
                  borderColor: 'var(--qp-border)',
                  color: 'var(--qp-text)',
                }}
              >
                {/* Muted Artwork anchored bottom-right */}
                <div
                  className="absolute -right-2 -bottom-2 w-16 h-16 flex items-end justify-end"
                  style={{ color: accentColor }}
                >
                  <DuaCardArtwork categoryId={category.id} className="w-16 h-16" />
                </div>

                {/* Subtle readable gradient scrim behind text */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(105deg, var(--qp-surface) 58%, transparent 100%)',
                  }}
                />

                {/* Text strictly locked to left ~68% so artwork NEVER overlaps */}
                <div className="relative z-10 max-w-[68%] pr-1 flex flex-col justify-between h-full gap-2">
                  <span
                    className="text-[13px] font-semibold leading-snug line-clamp-2"
                    style={{ color: 'var(--qp-text)' }}
                  >
                    {category.titleMs}
                  </span>
                  <span
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--qp-muted)' }}
                  >
                    {count} doa
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

interface DuaEntryCardProps {
  entry: DuaEntry
  isFavorite: boolean
  isCopied: boolean
  onToggleFavorite: () => void
  onCopy: () => void
}

function DuaEntryCard({
  entry,
  isFavorite,
  isCopied,
  onToggleFavorite,
  onCopy,
}: DuaEntryCardProps) {
  const [showRumi, setShowRumi] = useState(false)
  const canShowOptionalRumi = !entry.isQuran && Boolean(entry.rumiOptional)

  return (
    <article
      className="rounded-2xl border p-3.5 space-y-3"
      style={{
        backgroundColor: 'var(--qp-surface)',
        borderColor: 'var(--qp-border)',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <h3
            className="text-sm font-semibold leading-snug"
            style={{ color: 'var(--qp-text)' }}
          >
            {entry.titleMs}
          </h3>
          {entry.repeatLabel && (
            <span
              className="inline-block text-[11px] font-medium px-2 py-0.5 rounded-full border"
              style={{
                borderColor: 'var(--qp-border)',
                color: 'var(--qp-accent)',
              }}
            >
              {entry.repeatLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onCopy}
            aria-label={isCopied ? 'Doa telah disalin' : 'Salin doa'}
            className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center transition-colors"
            style={{
              backgroundColor: 'var(--qp-bg)',
              borderColor: 'var(--qp-border)',
              color: isCopied ? 'var(--qp-accent)' : 'var(--qp-muted)',
            }}
          >
            {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleFavorite}
            aria-pressed={isFavorite}
            aria-label={
              isFavorite ? 'Buang dari kegemaran' : 'Simpan sebagai kegemaran'
            }
            className="min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center transition-colors"
            style={{
              backgroundColor: 'var(--qp-bg)',
              borderColor: 'var(--qp-border)',
              color: isFavorite ? 'var(--qp-accent)' : 'var(--qp-muted)',
            }}
          >
            <Star
              className="w-4 h-4"
              fill={isFavorite ? 'currentColor' : 'none'}
            />
          </button>
        </div>
      </div>

      {/* Arabic Text — ZERO Rumi transliteration for Quran verses (KDN Akta 326) */}
      <p
        dir="rtl"
        className="font-arabic text-xl leading-[2.1] text-right pt-1"
        style={{ color: 'var(--qp-text)' }}
      >
        {entry.arabic}
      </p>

      {/* Optional Rumi (OFF by default, strictly non-Quran entries only) */}
      {canShowOptionalRumi && showRumi && (
        <p
          className="text-xs italic leading-relaxed rounded-xl border px-3 py-2"
          style={{
            backgroundColor: 'var(--qp-bg)',
            borderColor: 'var(--qp-border)',
            color: 'var(--qp-text)',
          }}
        >
          {entry.rumiOptional}
        </p>
      )}

      {/* Malay Translation */}
      <p
        className="text-sm leading-relaxed"
        style={{ color: 'var(--qp-muted)' }}
      >
        {entry.translationMs}
      </p>

      {/* Fiqh Note (ASWJ / Mazhab Syafi'i / Pejabat Mufti WP) */}
      {entry.fiqhNoteMs && (
        <p
          className="text-xs leading-relaxed rounded-xl border px-3 py-2"
          style={{
            backgroundColor: 'var(--qp-bg)',
            borderColor: 'var(--qp-border)',
            color: 'var(--qp-muted)',
          }}
        >
          {entry.fiqhNoteMs}
        </p>
      )}

      {/* Authentic Source Pill + Optional Rumi Toggle */}
      <div className="pt-1 flex items-center justify-between gap-2 flex-wrap">
        <span
          className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full border"
          style={{
            backgroundColor: 'var(--qp-bg)',
            borderColor: 'var(--qp-border)',
            color: 'var(--qp-muted)',
          }}
        >
          {entry.source}
        </span>

        {canShowOptionalRumi && (
          <button
            type="button"
            aria-pressed={showRumi}
            onClick={() => setShowRumi((prev) => !prev)}
            className="min-h-[34px] rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer"
            style={{
              backgroundColor: showRumi ? 'var(--qp-accent)' : 'var(--qp-bg)',
              borderColor: showRumi ? 'var(--qp-accent)' : 'var(--qp-border)',
              color: showRumi ? '#0c1210' : 'var(--qp-muted)',
            }}
          >
            {showRumi ? 'Sembunyi Rumi' : 'Tunjuk Rumi'}
          </button>
        )}
      </div>
    </article>
  )
}


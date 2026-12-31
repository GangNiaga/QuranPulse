'use client'

import { useState, useMemo, useCallback } from 'react'
import { Brain, Plus, RefreshCw, Calendar, Trash2, BookOpen } from 'lucide-react'
import { SURAH_LIST } from '@/lib/quran-data'
import {
  createInitialSRSRecord,
  calculateNextReview,
  type SRSRecord,
} from '@/lib/srs-engine'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

export type SrsCategory = 'sabaq' | 'sabqi' | 'manzil'

export interface SrsVerseItem extends SRSRecord {
  surahId: number
  verseNumber: number
  nextReviewDate: string // ISO string
  lastReviewed: string | null
  category: SrsCategory
}

const SRS_STORAGE_KEY = 'qp-srs-records'

function classifyCategory(record: SRSRecord): SrsCategory {
  if (record.repetition === 0 || record.interval <= 1) return 'sabaq'
  if (record.interval <= 7) return 'sabqi'
  return 'manzil'
}

function loadSrsRecords(): SrsVerseItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(SRS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveSrsRecords(items: SrsVerseItem[]) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SRS_STORAGE_KEY, JSON.stringify(items))
  } catch {
    // ignore storage quota errors
  }
}

const CATEGORY_META: Record<SrsCategory, { label: string; desc: string; badgeClass: string }> = {
  sabaq: {
    label: 'Sabaq (Baru)',
    desc: 'Hafazan baharu / perlu ulangan harian',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
  },
  sabqi: {
    label: 'Sabqi (Dekat)',
    desc: 'Ulangan sederhana (selang 2–7 hari)',
    badgeClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-300 border-blue-500/30',
  },
  manzil: {
    label: 'Manzil (Jauh)',
    desc: 'Hafazan kukuh (selang >7 hari)',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
}

const QUALITY_OPTIONS = [
  { score: 1, label: 'Lupa', color: 'border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-500/10' },
  { score: 2, label: 'Salah', color: 'border-orange-500/40 text-orange-600 dark:text-orange-400 hover:bg-orange-500/10' },
  { score: 3, label: 'Sukar', color: 'border-amber-500/40 text-amber-600 dark:text-amber-300 hover:bg-amber-500/10' },
  { score: 4, label: 'Baik', color: 'border-blue-500/40 text-blue-600 dark:text-blue-300 hover:bg-blue-500/10' },
  { score: 5, label: 'Lancar', color: 'border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10' },
]

interface SrsReviewPanelProps {
  onPracticeVerse?: (surahId: number, verseNumber: number) => void
}

export function SrsReviewPanel({ onPracticeVerse }: SrsReviewPanelProps) {
  const updateHafazanVerse = useQuranPulseStore((s) => s.updateHafazanVerse)
  const addXp = useQuranPulseStore((s) => s.addXp)
  const [items, setItems] = useState<SrsVerseItem[]>(() => loadSrsRecords())
  const [activeCat, setActiveCat] = useState<SrsCategory | 'all'>('all')
  const [addSurah, setAddSurah] = useState(112)
  const [addAyah, setAddAyah] = useState(1)
  const [nowMs] = useState(() => Date.now())

  const persist = useCallback((next: SrsVerseItem[]) => {
    setItems(next)
    saveSrsRecords(next)
  }, [])

  const selectedSurahMeta = useMemo(
    () => SURAH_LIST.find(s => s.id === addSurah) ?? SURAH_LIST[0],
    [addSurah]
  )

  const handleAddVerse = () => {
    const clampedAyah = Math.max(1, Math.min(addAyah, selectedSurahMeta.versesCount))
    const exists = items.some(it => it.surahId === addSurah && it.verseNumber === clampedAyah)
    if (exists) return
    const initial = createInitialSRSRecord()
    const newItem: SrsVerseItem = {
      ...initial,
      surahId: addSurah,
      verseNumber: clampedAyah,
      nextReviewDate: new Date().toISOString(),
      lastReviewed: null,
      category: 'sabaq',
    }
    persist([newItem, ...items])
  }

  const handleRate = (surahId: number, verseNumber: number, quality: number) => {
    const next = items.map(it => {
      if (it.surahId !== surahId || it.verseNumber !== verseNumber) return it
      const res = calculateNextReview(quality, {
        repetition: it.repetition,
        interval: it.interval,
        easinessFactor: it.easinessFactor,
      })
      return {
        ...it,
        repetition: res.repetition,
        interval: res.interval,
        easinessFactor: Number(res.easinessFactor.toFixed(2)),
        nextReviewDate: res.nextReviewDate.toISOString(),
        lastReviewed: new Date().toISOString(),
        category: classifyCategory(res),
      }
    })
    persist(next)
    updateHafazanVerse(surahId, verseNumber, quality >= 3)
    if (quality >= 3) addXp(5)
  }

  const handleRemove = (surahId: number, verseNumber: number) => {
    persist(items.filter(it => !(it.surahId === surahId && it.verseNumber === verseNumber)))
  }

  const counts = useMemo(() => {
    const sabaq = items.filter(i => i.category === 'sabaq').length
    const sabqi = items.filter(i => i.category === 'sabqi').length
    const manzil = items.filter(i => i.category === 'manzil').length
    const due = items.filter(i => new Date(i.nextReviewDate).getTime() <= nowMs).length
    return { sabaq, sabqi, manzil, due }
  }, [items, nowMs])

  const filteredItems = useMemo(() => {
    const list = activeCat === 'all' ? items : items.filter(i => i.category === activeCat)
    return list.toSorted((a, b) => new Date(a.nextReviewDate).getTime() - new Date(b.nextReviewDate).getTime())
  }, [items, activeCat])

  return (
    <div
      className="rounded-xl border p-4 space-y-4"
      style={{
        background: 'var(--qp-card-bg, #0a0a0a)',
        borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
        color: 'var(--qp-text, #f4f4f5)',
      }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} />
          <h3 className="text-sm font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            Ulangan SRS (Sabaq · Sabqi · Manzil)
          </h3>
        </div>
        <span
          className="text-[10px] px-2 py-0.5 rounded-full border"
          style={{
            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.05))',
            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
            color: 'var(--qp-text-secondary, #a1a1aa)',
          }}
        >
          {counts.due} perlu ulang
        </span>
      </div>

      {/* Category Filter Pills */}
      <div className="grid grid-cols-4 gap-1.5">
        <button
          type="button"
          onClick={() => setActiveCat('all')}
          className={`min-h-[44px] rounded-lg py-1.5 px-2 text-center border transition-colors cursor-pointer ${
            activeCat === 'all'
              ? 'border-[var(--qp-gold)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
              : 'border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] text-[var(--qp-text-secondary)]'
          }`}
        >
          <div className="text-sm font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>{items.length}</div>
          <div className="text-[10px]">Semua</div>
        </button>
        {(['sabaq', 'sabqi', 'manzil'] as SrsCategory[]).map(cat => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCat(cat)}
            className={`min-h-[44px] rounded-lg py-1.5 px-2 text-center border transition-colors cursor-pointer ${
              activeCat === cat
                ? CATEGORY_META[cat].badgeClass
                : 'border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] text-[var(--qp-text-secondary)]'
            }`}
          >
            <div className="text-sm font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>{counts[cat]}</div>
            <div className="text-[10px] capitalize">{cat}</div>
          </button>
        ))}
      </div>

      {/* Add Verse to SRS Queue */}
      <div className="flex items-center gap-2 flex-wrap">
        <select
          value={addSurah}
          onChange={e => {
            setAddSurah(parseInt(e.target.value, 10))
            setAddAyah(1)
          }}
          className="flex-1 min-w-[140px] min-h-[40px] rounded-lg border px-2.5 py-1.5 text-xs outline-none focus:border-amber-500/50"
          style={{
            background: 'var(--qp-bg-light, #141417)',
            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
            color: 'var(--qp-text, #f4f4f5)',
          }}
          aria-label="Pilih surah untuk SRS"
        >
          {SURAH_LIST.map(s => (
            <option key={s.id} value={s.id}>
              {s.id}. {s.nameMs} ({s.versesCount} ayat)
            </option>
          ))}
        </select>
        <input
          type="number"
          min={1}
          max={selectedSurahMeta.versesCount}
          value={addAyah}
          onChange={e => setAddAyah(parseInt(e.target.value, 10) || 1)}
          className="w-16 min-h-[40px] rounded-lg border px-2 py-1.5 text-xs text-center outline-none focus:border-amber-500/50"
          style={{
            background: 'var(--qp-bg-light, #141417)',
            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
            color: 'var(--qp-text, #f4f4f5)',
          }}
          aria-label="Nombor ayat"
        />
        <button
          type="button"
          onClick={handleAddVerse}
          className="min-h-[40px] flex items-center gap-1 rounded-lg bg-amber-500/15 border border-amber-500/30 px-3 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 transition-colors cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" /> Tambah
        </button>
      </div>

      {/* Queue List */}
      {filteredItems.length === 0 ? (
        <div
          className="rounded-xl border border-dashed py-6 px-4 text-center"
          style={{
            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.03))',
            borderColor: 'var(--qp-border, rgba(255,255,255,0.12))',
          }}
        >
          <RefreshCw className="h-6 w-6 mx-auto mb-2" style={{ color: 'var(--qp-text-muted, #71717a)' }} />
          <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Tiada ayat dalam kategori ini. Tambah surah &amp; ayat di atas untuk mula penjadualan SM-2.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
          {filteredItems.map(item => {
            const surah = SURAH_LIST.find(s => s.id === item.surahId)
            const dueMs = new Date(item.nextReviewDate).getTime()
            const isDue = dueMs <= nowMs
            const meta = CATEGORY_META[item.category]
            return (
              <div
                key={`${item.surahId}-${item.verseNumber}`}
                className="rounded-xl border p-3 space-y-2"
                style={{
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.03))',
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border ${meta.badgeClass}`}>
                      {item.category.toUpperCase()}
                    </span>
                    <button
                      type="button"
                      onClick={() => onPracticeVerse?.(item.surahId, item.verseNumber)}
                      className="text-xs font-semibold hover:opacity-80 flex items-center gap-1 truncate cursor-pointer"
                      style={{ color: 'var(--qp-text, #f4f4f5)' }}
                    >
                      <BookOpen className="h-3 w-3 shrink-0" style={{ color: 'var(--qp-text-muted, #71717a)' }} />
                      {surah?.nameMs || `Surah ${item.surahId}`} : {item.verseNumber}
                    </button>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="text-[10px] flex items-center gap-1"
                      style={{ color: isDue ? 'var(--qp-gold, #d4af37)' : 'var(--qp-text-muted, #71717a)' }}
                    >
                      <Calendar className="h-3 w-3" />
                      {isDue ? 'Perlu ulang' : new Date(item.nextReviewDate).toLocaleDateString('ms-MY')}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemove(item.surahId, item.verseNumber)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:text-red-500 cursor-pointer"
                      style={{ color: 'var(--qp-text-muted, #71717a)' }}
                      aria-label="Buang daripada senarai SRS"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="text-[10px] flex gap-3" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
                  <span>Ulangan: {item.repetition}</span>
                  <span>Selang: {item.interval} hari</span>
                  <span>EF: {item.easinessFactor.toFixed(2)}</span>
                </div>

                <div className="flex gap-1.5">
                  {QUALITY_OPTIONS.map(opt => (
                    <button
                      key={opt.score}
                      type="button"
                      onClick={() => handleRate(item.surahId, item.verseNumber, opt.score)}
                      className={`flex-1 min-h-[44px] rounded-md border py-1 text-[10px] font-medium transition-colors cursor-pointer ${opt.color}`}
                      title={`Skor SM-2: ${opt.score}/5`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}


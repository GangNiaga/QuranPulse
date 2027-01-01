'use client'

import { useState, useMemo } from 'react'
import { Play, Plus, Trash2, Brain } from 'lucide-react'
import { SURAH_LIST } from '@/lib/quran-data'
import { useQuranReaderStore } from '@/stores/quran-reader-store'
import { loadSrsRecords, getDueCount } from '@/lib/srs-records'

interface HafazanGoalsCardProps {
  onResumeGoal: (surahId: number, ayahNumber: number) => void
}

export function HafazanGoalsCard({ onResumeGoal }: HafazanGoalsCardProps) {
  const hafazanGoals = useQuranReaderStore((s) => s.hafazanGoals)
  const createHafazanGoal = useQuranReaderStore((s) => s.createHafazanGoal)
  const setActiveHafazanGoal = useQuranReaderStore((s) => s.setActiveHafazanGoal)
  const deleteHafazanGoal = useQuranReaderStore((s) => s.deleteHafazanGoal)

  const dueSrsCount = useMemo(() => {
    return getDueCount(loadSrsRecords())
  }, [])

  const [showGoalCreator, setShowGoalCreator] = useState(false)
  const [goalTitle, setGoalTitle] = useState('')
  const [selectedGoalSurahs, setSelectedGoalSurahs] = useState<number[]>([67, 36, 112])

  const toggleGoalSurah = (id: number) => {
    setSelectedGoalSurahs((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const handleSaveGoal = () => {
    if (selectedGoalSurahs.length === 0) return
    createHafazanGoal(
      goalTitle || `Hafazan Bebas (${selectedGoalSurahs.length} Surah)`,
      selectedGoalSurahs
    )
    setGoalTitle('')
    setShowGoalCreator(false)
  }

  return (
    <div
      className="rounded-2xl p-3.5 space-y-3"
      style={{
        background: 'var(--qp-card-bg, #0a0a0a)',
        border: '1px solid rgba(212, 175, 55, 0.35)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
              Matlamat Hafazan Susunan Bebas
            </h3>
            {dueSrsCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30">
                <Brain className="h-3 w-3" />
                setengok semula: {dueSrsCount} ayat
              </span>
            )}
          </div>
          <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Susun surah pilihan sendiri &amp; sambung tepat di ayat terakhir.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowGoalCreator((v) => !v)}
          className="flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl px-3 text-xs font-semibold cursor-pointer"
          style={{
            background: 'rgba(212, 175, 55, 0.16)',
            border: '1px solid rgba(212, 175, 55, 0.42)',
            color: 'var(--qp-gold, #d4af37)',
          }}
        >
          <Plus className="h-4 w-4" /> Baharu
        </button>
      </div>

      {showGoalCreator && (
        <div
          className="space-y-2.5 rounded-xl p-3"
          style={{
            background: 'var(--qp-bg-medium, #0e0e11)',
            border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
          }}
        >
          <input
            type="text"
            value={goalTitle}
            onChange={(e) => setGoalTitle(e.target.value)}
            placeholder="Nama matlamat (cth: Surah Pilihan Ramadan)"
            className="min-h-[44px] w-full rounded-xl px-3 text-xs outline-none"
            style={{
              background: 'var(--qp-bg-light, #141417)',
              border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
              color: 'var(--qp-text, #f4f4f5)',
            }}
          />
          <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Pilih urutan surah ({selectedGoalSurahs.length} dipilih):
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
            {SURAH_LIST.filter(
              (s) => s.id === 1 || s.id === 18 || s.id === 36 || s.id === 56 || s.id === 67 || s.id >= 93
            ).map((s) => {
              const active = selectedGoalSurahs.includes(s.id)
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleGoalSurah(s.id)}
                  className="min-h-[40px] rounded-lg px-2.5 text-xs font-medium cursor-pointer"
                  style={
                    active
                      ? {
                          background: 'rgba(212, 175, 55, 0.2)',
                          border: '1px solid rgba(212, 175, 55, 0.5)',
                          color: 'var(--qp-gold, #d4af37)',
                        }
                      : {
                          background: 'var(--qp-bg-light, #141417)',
                          border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
                          color: 'var(--qp-text, #f4f4f5)',
                        }
                  }
                >
                  {s.id}. {s.nameMs}
                </button>
              )
            })}
          </div>
          <button
            type="button"
            disabled={selectedGoalSurahs.length === 0}
            onClick={handleSaveGoal}
            className="min-h-[44px] w-full rounded-xl bg-[#d4af37] text-xs font-bold text-black disabled:opacity-40 cursor-pointer"
          >
            Simpan Matlamat Susunan Bebas
          </button>
        </div>
      )}

      {hafazanGoals.length > 0 && (
        <div className="space-y-2">
          {hafazanGoals.map((goal) => {
            const currSurah = SURAH_LIST.find((s) => s.id === goal.currentSurahId)
            return (
              <div
                key={goal.id}
                className="flex items-center justify-between gap-2 rounded-xl p-3"
                style={{
                  background: 'var(--qp-bg-medium, #0e0e11)',
                  border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
                }}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                    {goal.title}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                    Sambung: {currSurah?.nameMs || `Surah ${goal.currentSurahId}`} · Ayat{' '}
                    {goal.currentAyah} ({goal.completedAyahKeys.length} selesai)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveHafazanGoal(goal.id)
                    onResumeGoal(goal.currentSurahId, goal.currentAyah)
                  }}
                  className="flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl px-3 text-xs font-semibold cursor-pointer"
                  style={{
                    background: 'rgba(27, 107, 90, 0.16)',
                    border: '1px solid rgba(27, 107, 90, 0.4)',
                    color: 'var(--qp-accent, #10b981)',
                  }}
                >
                  <Play className="h-3.5 w-3.5" /> Sambung
                </button>
                <button
                  type="button"
                  onClick={() => deleteHafazanGoal(goal.id)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:text-red-500 cursor-pointer"
                  style={{ color: 'var(--qp-text-muted, #71717a)' }}
                  aria-label={`Padam matlamat ${goal.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

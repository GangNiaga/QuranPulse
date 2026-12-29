'use client'

import { useState } from 'react'
import { Play, Plus, Trash2 } from 'lucide-react'
import { SURAH_LIST } from '@/lib/quran-data'
import { useQuranReaderStore } from '@/stores/quran-reader-store'

interface HafazanGoalsCardProps {
  onResumeGoal: (surahId: number, ayahNumber: number) => void
}

export function HafazanGoalsCard({ onResumeGoal }: HafazanGoalsCardProps) {
  const hafazanGoals = useQuranReaderStore((s) => s.hafazanGoals)
  const createHafazanGoal = useQuranReaderStore((s) => s.createHafazanGoal)
  const setActiveHafazanGoal = useQuranReaderStore((s) => s.setActiveHafazanGoal)
  const deleteHafazanGoal = useQuranReaderStore((s) => s.deleteHafazanGoal)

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
    <div className="rounded-2xl border border-[#d4af37]/30 bg-[#0a0a0a] p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xs font-semibold text-[#d4af37]">
            Matlamat Hafazan Susunan Bebas
          </h3>
          <p className="text-xs text-zinc-400">
            Susun surah pilihan sendiri &amp; sambung tepat di ayat terakhir.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowGoalCreator((v) => !v)}
          className="flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/15 px-3 text-xs font-semibold text-[#d4af37] cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Baharu
        </button>
      </div>

      {showGoalCreator && (
        <div className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-950 p-3">
          <input
            type="text"
            value={goalTitle}
            onChange={(e) => setGoalTitle(e.target.value)}
            placeholder="Nama matlamat (cth: Surah Pilihan Ramadan)"
            className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-black px-3 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-[#d4af37]/50"
          />
          <div className="text-xs text-zinc-400">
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
                  className={`min-h-[36px] rounded-lg border px-2.5 text-xs font-medium cursor-pointer ${
                    active
                      ? 'border-[#d4af37]/50 bg-[#d4af37]/20 text-[#d4af37]'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-300'
                  }`}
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
                className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950 p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-zinc-100">{goal.title}</div>
                  <div className="text-xs text-zinc-400">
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
                  className="flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-300 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" /> Sambung
                </button>
                <button
                  type="button"
                  onClick={() => deleteHafazanGoal(goal.id)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-500 hover:text-red-400 cursor-pointer"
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

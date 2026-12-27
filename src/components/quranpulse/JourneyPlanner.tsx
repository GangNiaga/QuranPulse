'use client'

import React, { useState, useMemo } from 'react'
import {
  Calendar, BookOpen, Target, Clock, CheckCircle2,
  TrendingUp, MapPin, Save, Trash2,
} from 'lucide-react'
import { SURAH_LIST } from '@/lib/quran-data'

export const JOURNEY_PLAN_STORAGE_KEY = 'qp-journey-plan'

interface SavedJourneyPlan {
  surahId: number
  durationDays: number
  completedDays: number[]
  savedAt: string
}

const QUICK_SURAHS = [67, 36, 55, 56, 18, 32]

function loadSavedJourney(): SavedJourneyPlan | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(JOURNEY_PLAN_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<SavedJourneyPlan>
    if (typeof parsed.surahId !== 'number' || typeof parsed.durationDays !== 'number') return null
    return {
      surahId: parsed.surahId,
      durationDays: parsed.durationDays,
      completedDays: Array.isArray(parsed.completedDays) ? parsed.completedDays : [],
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
    }
  } catch {
    return null
  }
}

export const JourneyPlanner: React.FC = () => {
  const initialPlan = useMemo(() => loadSavedJourney(), [])
  const [selectedSurah, setSelectedSurah] = useState<number>(initialPlan?.surahId ?? 67)
  const [durationDays, setDurationDays] = useState<number>(initialPlan?.durationDays ?? 14)
  const [completedDays, setCompletedDays] = useState<number[]>(initialPlan?.completedDays ?? [])
  const [savedNotice, setSavedNotice] = useState<string | null>(
    initialPlan ? `Pelan disimpan (${new Date(initialPlan.savedAt).toLocaleDateString('ms-MY')})` : null
  )

  const surah = useMemo(
    () => SURAH_LIST.find(s => s.id === selectedSurah) ?? SURAH_LIST[0],
    [selectedSurah]
  )

  const schedule = useMemo(() => {
    if (!surah || durationDays <= 0) return []
    const totalAyat = surah.versesCount
    const baseAyatPerDay = Math.floor(totalAyat / durationDays)
    const remainder = totalAyat % durationDays

    const newSchedule: { day: number; startAyah: number; endAyah: number; count: number }[] = []
    let currentAyah = 1

    for (let day = 1; day <= durationDays; day++) {
      const ayatThisDay = baseAyatPerDay + (day <= remainder ? 1 : 0)
      if (ayatThisDay > 0) {
        newSchedule.push({
          day,
          startAyah: currentAyah,
          endAyah: currentAyah + ayatThisDay - 1,
          count: ayatThisDay,
        })
        currentAyah += ayatThisDay
      } else {
        newSchedule.push({ day, startAyah: 0, endAyah: 0, count: 0 })
      }
    }
    return newSchedule
  }, [surah, durationDays])

  const persistPlan = (nextSurah: number, nextDuration: number, nextCompleted: number[]) => {
    const payload: SavedJourneyPlan = {
      surahId: nextSurah,
      durationDays: nextDuration,
      completedDays: nextCompleted,
      savedAt: new Date().toISOString(),
    }
    try {
      window.localStorage.setItem(JOURNEY_PLAN_STORAGE_KEY, JSON.stringify(payload))
      setSavedNotice(`Pelan disimpan pada ${new Date().toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' })}`)
    } catch {
      setSavedNotice('Gagal menyimpan pelan ke localStorage.')
    }
  }

  const handleSaveJourney = () => {
    persistPlan(selectedSurah, durationDays, completedDays)
  }

  const handleToggleDay = (day: number) => {
    const nextCompleted = completedDays.includes(day)
      ? completedDays.filter(d => d !== day)
      : [...completedDays, day]
    setCompletedDays(nextCompleted)
    persistPlan(selectedSurah, durationDays, nextCompleted)
  }

  const handleClearSaved = () => {
    try {
      window.localStorage.removeItem(JOURNEY_PLAN_STORAGE_KEY)
    } catch {
      // ignore
    }
    setCompletedDays([])
    setSavedNotice('Pelan yang disimpan telah dipadam.')
  }

  const activeDaysCount = schedule.filter(s => s.count > 0).length
  const doneActiveCount = schedule.filter(s => s.count > 0 && completedDays.includes(s.day)).length
  const progressPct = activeDaysCount > 0 ? Math.round((doneActiveCount / activeDaysCount) * 100) : 0

  return (
    <div className="flex flex-col w-full bg-black text-zinc-300 font-sans p-4 rounded-2xl border border-zinc-800 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <h2 className="text-base font-bold tracking-tight text-white flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-400" />
            Perancang Perjalanan Hafazan
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Rancang sasaran hafazan mana-mana surah dan simpan kemajuan di peranti.
          </p>
        </div>
        {savedNotice && (
          <span className="text-[10px] px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
            {savedNotice}
          </span>
        )}
      </div>

      {/* Configuration */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="md:col-span-2 bg-[#0a0a0a] border border-zinc-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-white">
            <BookOpen className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-semibold">Pilih Surah</h3>
          </div>
          <select
            value={selectedSurah}
            onChange={e => {
              setSelectedSurah(parseInt(e.target.value, 10))
              setCompletedDays([])
            }}
            className="w-full rounded-lg border border-zinc-800 bg-black px-3 py-2 text-xs text-white outline-none focus:border-amber-500/40"
            aria-label="Pilih surah untuk perancangan"
          >
            {SURAH_LIST.map(s => (
              <option key={s.id} value={s.id}>
                {s.id}. {s.nameMs} ({s.versesCount} ayat)
              </option>
            ))}
          </select>
          <div className="grid grid-cols-3 gap-2">
            {QUICK_SURAHS.map(id => {
              const s = SURAH_LIST.find(x => x.id === id)
              if (!s) return null
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelectedSurah(s.id)
                    setCompletedDays([])
                  }}
                  className={`flex flex-col p-2 rounded-lg border text-left transition-all ${
                    selectedSurah === s.id
                      ? 'border-amber-500/50 bg-amber-500/10 text-amber-300'
                      : 'border-zinc-800 bg-black hover:border-zinc-700'
                  }`}
                >
                  <span className="text-xs font-medium text-white truncate">{s.nameMs}</span>
                  <span className="text-[10px] text-zinc-500">{s.versesCount} ayat</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="bg-[#0a0a0a] border border-zinc-800 rounded-xl p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-white mb-1">
              <Target className="w-4 h-4 text-amber-400" />
              <h3 className="text-xs font-semibold">Tempoh Sasaran</h3>
            </div>
            <p className="text-[11px] text-zinc-400">
              Berapa hari untuk hafaz {surah.nameMs}?
            </p>
          </div>
          <div className="flex items-center justify-between bg-black border border-zinc-800 rounded-lg p-1.5">
            <button
              type="button"
              onClick={() => setDurationDays(d => Math.max(1, d - 1))}
              className="px-3 py-1.5 hover:bg-zinc-900 rounded-md text-zinc-300"
            >
              -
            </button>
            <div className="text-center">
              <div className="text-xl font-bold text-white">{durationDays}</div>
              <div className="text-[9px] text-zinc-500 uppercase tracking-wider">Hari</div>
            </div>
            <button
              type="button"
              onClick={() => setDurationDays(d => Math.min(365, d + 1))}
              className="px-3 py-1.5 hover:bg-zinc-900 rounded-md text-zinc-300"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-[#0a0a0a] border border-zinc-800 rounded-xl p-3 flex items-center gap-2.5">
          <TrendingUp className="w-4 h-4 text-amber-400 shrink-0" />
          <div>
            <div className="text-[9px] text-zinc-500 uppercase">Kadar</div>
            <div className="text-sm font-bold text-white">
              {Math.ceil(surah.versesCount / Math.max(1, durationDays))} <span className="text-[10px] font-normal text-zinc-400">ayat/hari</span>
            </div>
          </div>
        </div>
        <div className="bg-[#0a0a0a] border border-zinc-800 rounded-xl p-3 flex items-center gap-2.5">
          <Clock className="w-4 h-4 text-blue-400 shrink-0" />
          <div>
            <div className="text-[9px] text-zinc-500 uppercase">Tempoh</div>
            <div className="text-sm font-bold text-white">{durationDays} hari</div>
          </div>
        </div>
        <div className="bg-[#0a0a0a] border border-zinc-800 rounded-xl p-3 flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <div>
            <div className="text-[9px] text-zinc-500 uppercase">Kemajuan</div>
            <div className="text-sm font-bold text-white">{progressPct}%</div>
          </div>
        </div>
      </div>

      {/* Schedule Timeline */}
      <div className="bg-[#0a0a0a] border border-zinc-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-white">
            <Calendar className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-semibold">Jadual Tindakan ({doneActiveCount}/{activeDaysCount} selesai)</h3>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleClearSaved}
              className="flex items-center gap-1 text-[11px] bg-zinc-900 hover:bg-red-500/15 text-zinc-400 hover:text-red-400 border border-zinc-800 px-2.5 py-1.5 rounded-lg transition-colors"
            >
              <Trash2 className="w-3 h-3" /> Padam
            </button>
            <button
              type="button"
              onClick={handleSaveJourney}
              className="flex items-center gap-1.5 text-[11px] bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 px-3 py-1.5 rounded-lg transition-colors font-medium"
            >
              <Save className="w-3.5 h-3.5" /> Simpan Pelan
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 max-h-[320px] overflow-y-auto pr-1">
          {schedule.map(entry => {
            const isDone = completedDays.includes(entry.day)
            return (
              <button
                key={entry.day}
                type="button"
                disabled={entry.count === 0}
                onClick={() => handleToggleDay(entry.day)}
                className={`text-left rounded-xl p-3 border transition-all ${
                  isDone
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : entry.count > 0
                      ? 'bg-black border-zinc-800 hover:border-amber-500/40'
                      : 'bg-zinc-950 border-zinc-900 opacity-60 cursor-default'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[11px] font-bold ${isDone ? 'text-emerald-300' : 'text-zinc-400'}`}>
                    Hari {entry.day}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-400">
                    {entry.count > 0 ? `${entry.count} ayat` : 'Rehat'}
                  </span>
                </div>
                {entry.count > 0 ? (
                  <>
                    <div className="text-sm font-bold text-white">
                      Ayat {entry.startAyah}{entry.count > 1 ? `–${entry.endAyah}` : ''}
                    </div>
                    <div className={`text-[10px] mt-1.5 flex items-center gap-1 ${isDone ? 'text-emerald-400' : 'text-zinc-500'}`}>
                      <CheckCircle2 className="w-3 h-3" /> {isDone ? 'Selesai' : 'Tanda selesai'}
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-zinc-600">Hari rehat</div>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default JourneyPlanner

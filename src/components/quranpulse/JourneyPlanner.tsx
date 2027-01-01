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
    <div
      className="flex flex-col w-full font-sans p-4 rounded-2xl border space-y-5 glass-v7"
      style={{
        background: 'var(--qp-card-bg, #0a0a0a)',
        borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
        color: 'var(--qp-text, #f4f4f5)',
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <h2 className="text-base font-bold tracking-tight flex items-center gap-2" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            <MapPin className="w-4 h-4" style={{ color: 'var(--qp-accent, #d4af37)' }} />
            Perancang Perjalanan Hafazan
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
            Rancang sasaran hafazan mana-mana surah dan simpan kemajuan di peranti.
          </p>
        </div>
        {savedNotice && (
          <span
            className="text-[10px] px-2.5 py-1 rounded-full border"
            style={{
              background: 'var(--qp-emerald-soft, rgba(16,185,129,0.1))',
              borderColor: 'var(--qp-emerald-border, rgba(16,185,129,0.3))',
              color: 'var(--qp-emerald-text, #34d399)',
            }}
          >
            {savedNotice}
          </span>
        )}
      </div>

      {/* Configuration */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div
          className="md:col-span-2 border rounded-xl p-4 space-y-3"
          style={{
            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
          }}
        >
          <div className="flex items-center gap-2" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            <BookOpen className="w-4 h-4" style={{ color: 'var(--qp-accent, #d4af37)' }} />
            <h3 className="text-xs font-semibold">Pilih Surah</h3>
          </div>
          <select
            value={selectedSurah}
            onChange={e => {
              setSelectedSurah(parseInt(e.target.value, 10))
              setCompletedDays([])
            }}
            className="min-h-[42px] w-full rounded-lg border px-3 py-2 text-xs outline-none"
            style={{
              borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
              background: 'var(--qp-bg-medium, #0a0a0a)',
              color: 'var(--qp-text, #f4f4f5)',
            }}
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
              const active = selectedSurah === s.id
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelectedSurah(s.id)
                    setCompletedDays([])
                  }}
                  className="flex min-h-[44px] flex-col justify-center p-2 rounded-lg border text-left qp-press cursor-pointer"
                  style={
                    active
                      ? {
                          borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 50%, transparent))',
                          background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 12%, transparent))',
                          color: 'var(--qp-accent, #d4af37)',
                        }
                      : {
                          borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                          background: 'var(--qp-bg-medium, #0a0a0a)',
                          color: 'var(--qp-text, #f4f4f5)',
                        }
                  }
                >
                  <span className="text-xs font-medium truncate" style={{ color: active ? 'var(--qp-accent, #d4af37)' : 'var(--qp-text, #f4f4f5)' }}>
                    {s.nameMs}
                  </span>
                  <span className="text-[10px]" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
                    {s.versesCount} ayat
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div
          className="border rounded-xl p-4 flex flex-col justify-between gap-3"
          style={{
            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
          }}
        >
          <div>
            <div className="flex items-center gap-2 mb-1" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              <Target className="w-4 h-4" style={{ color: 'var(--qp-accent, #d4af37)' }} />
              <h3 className="text-xs font-semibold">Tempoh Sasaran</h3>
            </div>
            <p className="text-[11px]" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
              Berapa hari untuk hafaz {surah.nameMs}?
            </p>
          </div>
          <div
            className="flex items-center justify-between border rounded-lg p-1.5"
            style={{
              background: 'var(--qp-bg-medium, #0a0a0a)',
              borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
            }}
          >
            <button
              type="button"
              onClick={() => setDurationDays(d => Math.max(1, d - 1))}
              className="min-h-[44px] min-w-[44px] rounded-md font-bold qp-press cursor-pointer"
              style={{ color: 'var(--qp-text, #f4f4f5)' }}
              aria-label="Kurangkan hari"
            >
              -
            </button>
            <div className="text-center">
              <div className="text-xl font-bold qp-tabular" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                {durationDays}
              </div>
              <div className="text-[9px] uppercase tracking-wider" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
                Hari
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDurationDays(d => Math.min(365, d + 1))}
              className="min-h-[44px] min-w-[44px] rounded-md font-bold qp-press cursor-pointer"
              style={{ color: 'var(--qp-text, #f4f4f5)' }}
              aria-label="Tambah hari"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-3 gap-2.5">
        <div
          className="border rounded-xl p-3 flex items-center gap-2.5"
          style={{
            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
          }}
        >
          <TrendingUp className="w-4 h-4 shrink-0" style={{ color: 'var(--qp-accent, #d4af37)' }} />
          <div>
            <div className="text-[9px] uppercase" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
              Kadar
            </div>
            <div className="text-sm font-bold qp-tabular" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              {Math.ceil(surah.versesCount / Math.max(1, durationDays))}{' '}
              <span className="text-[10px] font-normal" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                ayat/hari
              </span>
            </div>
          </div>
        </div>
        <div
          className="border rounded-xl p-3 flex items-center gap-2.5"
          style={{
            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
          }}
        >
          <Clock className="w-4 h-4 text-sky-500 shrink-0" />
          <div>
            <div className="text-[9px] uppercase" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
              Tempoh
            </div>
            <div className="text-sm font-bold qp-tabular" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              {durationDays} hari
            </div>
          </div>
        </div>
        <div
          className="border rounded-xl p-3 flex items-center gap-2.5"
          style={{
            background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
            borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
          }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--qp-emerald-text, #34d399)' }} />
          <div>
            <div className="text-[9px] uppercase" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
              Kemajuan
            </div>
            <div className="text-sm font-bold qp-tabular" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
              {progressPct}%
            </div>
          </div>
        </div>
      </div>

      {/* Schedule Timeline */}
      <div
        className="border rounded-xl p-4 space-y-3"
        style={{
          background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
          borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
        }}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            <Calendar className="w-4 h-4" style={{ color: 'var(--qp-accent, #d4af37)' }} />
            <h3 className="text-xs font-semibold">
              Jadual Tindakan ({doneActiveCount}/{activeDaysCount} selesai)
            </h3>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleClearSaved}
              className="flex min-h-[40px] items-center gap-1 text-[11px] border px-2.5 py-1.5 rounded-lg qp-press cursor-pointer"
              style={{
                background: 'var(--qp-bg-medium, #0a0a0a)',
                borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                color: 'var(--qp-text-secondary, #a1a1aa)',
              }}
            >
              <Trash2 className="w-3 h-3" /> Padam
            </button>
            <button
              type="button"
              onClick={handleSaveJourney}
              className="flex min-h-[40px] items-center gap-1.5 text-[11px] border px-3 py-1.5 rounded-lg font-medium qp-press cursor-pointer"
              style={{
                background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 18%, transparent))',
                borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 40%, transparent))',
                color: 'var(--qp-accent, #d4af37)',
              }}
            >
              <Save className="w-3.5 h-3.5" /> Simpan Pelan
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 max-h-[320px] overflow-y-auto pr-1 qp-scroll">
          {schedule.map(entry => {
            const isDone = completedDays.includes(entry.day)
            return (
              <button
                key={entry.day}
                type="button"
                disabled={entry.count === 0}
                onClick={() => handleToggleDay(entry.day)}
                className="text-left rounded-xl p-3 border qp-press disabled:opacity-60 cursor-pointer"
                style={
                  isDone
                    ? {
                        background: 'var(--qp-emerald-soft, rgba(16,185,129,0.1))',
                        borderColor: 'var(--qp-emerald-border, rgba(16,185,129,0.4))',
                      }
                    : {
                        background: 'var(--qp-bg-medium, #0a0a0a)',
                        borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                      }
                }
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="text-[11px] font-bold"
                    style={{ color: isDone ? 'var(--qp-emerald-text, #34d399)' : 'var(--qp-text-secondary, #a1a1aa)' }}
                  >
                    Hari {entry.day}
                  </span>
                  <span
                    className="text-[10px] px-1.5 py-0.5 rounded"
                    style={{
                      background: 'var(--qp-surface-subtle, rgba(255,255,255,0.05))',
                      color: 'var(--qp-text-secondary, #a1a1aa)',
                    }}
                  >
                    {entry.count > 0 ? `${entry.count} ayat` : 'Rehat'}
                  </span>
                </div>
                {entry.count > 0 ? (
                  <>
                    <div className="text-sm font-bold qp-tabular" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                      Ayat {entry.startAyah}{entry.count > 1 ? `–${entry.endAyah}` : ''}
                    </div>
                    <div
                      className="text-[10px] mt-1.5 flex items-center gap-1"
                      style={{ color: isDone ? 'var(--qp-emerald-text, #34d399)' : 'var(--qp-text-muted, #71717a)' }}
                    >
                      <CheckCircle2 className="w-3 h-3" /> {isDone ? 'Selesai' : 'Tanda selesai'}
                    </div>
                  </>
                ) : (
                  <div className="text-xs" style={{ color: 'var(--qp-text-muted, #71717a)' }}>
                    Hari rehat
                  </div>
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

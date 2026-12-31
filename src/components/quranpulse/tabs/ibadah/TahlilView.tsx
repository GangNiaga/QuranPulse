'use client'

import { useState, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  BookOpen,
  Plus,
  Trash2,
  CheckCircle2,
  RotateCcw,
  Share2,
  Sun,
  ShieldCheck,
  ExternalLink,
  Users,
  Sparkles,
  Calendar,
  Bell,
  MessageCircle,
  Image as ImageIcon,
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useWakeLock } from '@/hooks/useWakeLock'
import { VersePosterModal } from '@/components/quranpulse/VersePosterModal'
import { SokongBeradab } from './SokongBeradab'
import { EloquentDictatePanel } from './EloquentDictatePanel'
import {
  ARWAH_PRONOUN_OPTIONS,
  getTahlilStepsForMode,
  getStepTargetRepeat,
  buildDoaArwahArabic,
  buildDoaArwahRumi,
  buildDoaArwahTranslation,
  buildArwahPosterPayload,
  buildAlFatihahPosterPayload,
  buildWhatsAppDoaArwahMessage,
  buildWhatsAppDoaArwahUrl,
  computeArwahMilestones,
  formatMalaysiaDisplayDate,
  formatMilestoneCountdownMs,
  type TahlilMode,
  type ArwahPronoun,
  type ArwahEntry,
} from '@/lib/tahlil-data'

const ARWAH_STORAGE_KEY = 'qp-tahlil-arwah-list'
const PRONOUN_STORAGE_KEY = 'qp-tahlil-pronoun'

function loadArwahList(): ArwahEntry[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(ARWAH_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is ArwahEntry => Boolean(item && typeof item.name === 'string'))
  } catch {
    return []
  }
}

export function TahlilView() {
  const setActiveTab = useQuranPulseStore((s) => s.setActiveTab)
  const setLastRead = useQuranPulseStore((s) => s.setLastRead)
  const addXp = useQuranPulseStore((s) => s.addXp)
  const [keepAwake, setKeepAwake] = useState(false)
  const { isSupported: wakeLockSupported, isLocked: wakeLockActive } = useWakeLock(keepAwake)

  const [mode, setMode] = useState<TahlilMode>('ringkas')
  const [pronoun, setPronoun] = useState<ArwahPronoun>('male')
  const [arwahList, setArwahList] = useState<ArwahEntry[]>([])
  const [hydrated, setHydrated] = useState(false)
  const [newName, setNewName] = useState('')
  const [newRelation, setNewRelation] = useState('')
  const [newPassedAwayDate, setNewPassedAwayDate] = useState('')
  const [showRumi, setShowRumi] = useState(false)
  const [showTranslation, setShowTranslation] = useState(true)
  const [arabicSize, setArabicSize] = useState<'sm' | 'md' | 'lg'>('md')
  const [stepCounts, setStepCounts] = useState<Record<string, number>>({})
  const [showPosterModal, setShowPosterModal] = useState(false)
  const [posterKind, setPosterKind] = useState<'doa' | 'fatihah'>('doa')
  const [showEloquentPanel, setShowEloquentPanel] = useState(false)

  useEffect(() => {
    const storedNames = loadArwahList()
    const storedPronoun =
      typeof window !== 'undefined' ? window.localStorage.getItem(PRONOUN_STORAGE_KEY) : null
    const t = window.setTimeout(() => {
      if (storedNames.length > 0) setArwahList(storedNames)
      if (storedPronoun === 'male' || storedPronoun === 'female' || storedPronoun === 'plural') {
        setPronoun(storedPronoun)
      }
      setHydrated(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return
    try {
      window.localStorage.setItem(ARWAH_STORAGE_KEY, JSON.stringify(arwahList))
      window.localStorage.setItem(PRONOUN_STORAGE_KEY, pronoun)
    } catch {
      // Ignore storage quota errors
    }
  }, [arwahList, pronoun, hydrated])

  const steps = useMemo(() => getTahlilStepsForMode(mode), [mode])

  const completedStepsCount = useMemo(() => {
    return steps.filter((s) => (stepCounts[s.id] || 0) >= getStepTargetRepeat(s, mode)).length
  }, [steps, stepCounts, mode])

  const progressPct = steps.length > 0 ? Math.round((completedStepsCount / steps.length) * 100) : 0

  const arwahWithMilestones = useMemo(() => {
    const now = new Date()
    return arwahList.map((entry) => ({
      entry,
      summary: computeArwahMilestones(entry.passedAwayDate, now),
    }))
  }, [arwahList])

  const activeReminders = useMemo(() => {
    return arwahWithMilestones
      .filter(({ summary }) => summary?.nextUpcoming && summary.nextUpcoming.daysDelta <= 7)
      .map(({ entry, summary }) => ({
        entry,
        milestone: summary!.nextUpcoming!,
      }))
      .sort((a, b) => a.milestone.daysDelta - b.milestone.daysDelta)
  }, [arwahWithMilestones])

  const handleAddArwah = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newName.trim()
    if (!trimmed) return
    const nextEntry: ArwahEntry = {
      id: `${Date.now()}`,
      name: trimmed,
      ...(newRelation.trim() ? { relation: newRelation.trim() } : {}),
      ...(newPassedAwayDate.trim() ? { passedAwayDate: newPassedAwayDate.trim() } : {}),
    }
    const nextList: ArwahEntry[] = [...arwahList, nextEntry]
    setArwahList(nextList)
    setNewName('')
    setNewRelation('')
    setNewPassedAwayDate('')
    if (nextList.length > 1 && pronoun !== 'plural') {
      setPronoun('plural')
    }
  }

  const handleUpdateArwahDate = (id: string, dateVal: string) => {
    setArwahList((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, passedAwayDate: dateVal.trim() || undefined }
          : item
      )
    )
  }

  const handleRemoveArwah = (id: string) => {
    setArwahList((prev) => prev.filter((item) => item.id !== id))
  }

  const handleIncrementStep = (stepId: string, target: number) => {
    setStepCounts((prev) => {
      const current = prev[stepId] || 0
      const next = current >= target ? target : current + 1
      if (next === target && current < target) {
        addXp(5)
      }
      return { ...prev, [stepId]: next }
    })
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(4)
    }
  }

  const handleResetSession = () => {
    setStepCounts({})
  }

  const handleOpenYasin = () => {
    setLastRead(36, 1)
    setActiveTab('quran')
  }

  const handleOpenPoster = (kind: 'doa' | 'fatihah') => {
    setPosterKind(kind)
    setShowPosterModal(true)
  }

  const handleShareWhatsApp = async () => {
    const message = buildWhatsAppDoaArwahMessage(arwahList, pronoun)
    const waUrl = buildWhatsAppDoaArwahUrl(arwahList, pronoun)
    if (typeof window !== 'undefined') {
      const opened = window.open(waUrl, '_blank', 'noopener,noreferrer')
      if (!opened && typeof navigator !== 'undefined' && navigator.share) {
        try {
          await navigator.share({
            title: 'Doa Arwah & Al-Fatihah · QuranPulse',
            text: message,
          })
        } catch {
          // User cancelled share sheet
        }
      }
    }
  }

  const posterPayload = useMemo(
    () =>
      posterKind === 'fatihah'
        ? buildAlFatihahPosterPayload(arwahList)
        : buildArwahPosterPayload(arwahList, pronoun),
    [arwahList, pronoun, posterKind]
  )

  const arabicSizeClass =
    arabicSize === 'sm'
      ? 'text-lg leading-[2.1]'
      : arabicSize === 'lg'
        ? 'text-2xl leading-[2.3]'
        : 'text-xl leading-[2.2]'

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto overflow-x-hidden px-4 pb-12 space-y-4 w-full max-w-full"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Hero Banner */}
      <div className="rounded-2xl border border-[var(--qp-accent-border)] bg-[var(--qp-card-bg)] p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--qp-gold)]">
              <Sparkles className="h-3 w-3" /> Rumah Arwah Keluarga · ASWJ Malaysia
            </div>
            <h3 className="mt-1.5 text-base font-bold text-[var(--qp-text)]">Tahlil 13 Langkah &amp; Rumah Arwah</h3>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--qp-text-secondary)]">
              Susunan Tahlil ringkas &amp; lengkap, peringatan tempatan Hari ke-7, ke-40, ke-100 &amp; Haul, serta kongsi Doa Arwah atau Poster Al-Fatihah 1080p ke WhatsApp keluarga.
            </p>
          </div>
          {wakeLockSupported && (
            <button
              type="button"
              onClick={() => setKeepAwake((v) => !v)}
              className={`min-h-[44px] shrink-0 flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[10px] font-medium transition-colors cursor-pointer ${
                keepAwake || wakeLockActive
                  ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                  : 'border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
              }`}
              title="Kekalkan skrin menyala semasa majlis tahlil"
            >
              <Sun className="h-3.5 w-3.5" />
              {keepAwake || wakeLockActive ? 'Skrin Aktif' : 'Kekal Nyala'}
            </button>
          )}
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] p-1">
          <button
            type="button"
            onClick={() => setMode('ringkas')}
            className={`min-h-[44px] rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer ${
              mode === 'ringkas'
                ? 'bg-[var(--qp-gold-bright)] text-[#111111]'
                : 'text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
            }`}
          >
            Tahlil Ringkas ({getTahlilStepsForMode('ringkas').length} langkah)
          </button>
          <button
            type="button"
            onClick={() => setMode('lengkap')}
            className={`min-h-[44px] rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer ${
              mode === 'lengkap'
                ? 'bg-[var(--qp-gold-bright)] text-[#111111]'
                : 'text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
            }`}
          >
            Tahlil Lengkap ({getTahlilStepsForMode('lengkap').length} langkah)
          </button>
        </div>

        {/* 1-Click Actions: WhatsApp Doa Arwah, Poster Al-Fatihah, Poster Doa Arwah, Yasin */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl border border-[var(--qp-emerald-border)] bg-[var(--qp-emerald-soft)] px-3 py-2 text-[11px] font-semibold text-[var(--qp-emerald-text)] hover:brightness-105 cursor-pointer"
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">WhatsApp Doa</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenPoster('fatihah')}
            className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-3 py-2 text-[11px] font-semibold text-[var(--qp-gold)] hover:brightness-105 cursor-pointer"
          >
            <ImageIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Poster Al-Fatihah</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenPoster('doa')}
            className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-3 py-2 text-[11px] font-medium text-[var(--qp-text)] hover:border-[var(--qp-accent-border)] hover:text-[var(--qp-gold)] cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5 shrink-0 text-[var(--qp-gold)]" />
            <span className="truncate">Poster Doa Arwah</span>
          </button>
          <button
            type="button"
            onClick={handleOpenYasin}
            className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-3 py-2 text-[11px] font-medium text-[var(--qp-text)] hover:border-[var(--qp-accent-border)] hover:text-[var(--qp-gold)] cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0 text-[var(--qp-gold)]" />
            <span className="truncate">Baca Surah Yasin</span>
          </button>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-[var(--qp-text-secondary)]">
              Kemajuan Majlis: <strong className="text-[var(--qp-text)]">{completedStepsCount}/{steps.length}</strong> selesai
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[var(--qp-gold)]">{progressPct}%</span>
              {completedStepsCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetSession}
                  className="min-h-[40px] inline-flex items-center gap-1 rounded-lg px-2 text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" /> Mula Semula
                </button>
              )}
            </div>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--qp-surface-subtle)]">
            <div
              className="h-full rounded-full bg-[var(--qp-gold-bright)] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Collapsible Eloquent Voice Polish Panel */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => setShowEloquentPanel((prev) => !prev)}
          className="min-h-[44px] w-full flex items-center justify-between gap-2 rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-3.5 py-2.5 text-left text-xs font-semibold text-[var(--qp-text)] hover:border-[var(--qp-accent-border)] cursor-pointer"
          aria-expanded={showEloquentPanel}
        >
          <span className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--qp-gold)] shrink-0" />
            Dikte &amp; Kemas Nota / Nama Arwah
          </span>
          <span className="text-[11px] font-medium text-[var(--qp-gold)]">
            {showEloquentPanel ? 'Tutup' : 'Buka'}
          </span>
        </button>
        {showEloquentPanel && (
          <EloquentDictatePanel
            onUseText={(polished) => {
              setNewName(polished.replace(/\.$/, ''))
            }}
          />
        )}
      </div>

      {/* Upcoming / Today Local Milestone Reminder Alert */}
      {activeReminders.length > 0 && (
        <div className="rounded-2xl border border-[var(--qp-warn-border)] bg-[var(--qp-warn-bg)] p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--qp-warn-text)]">
            <Bell className="h-4 w-4 shrink-0" />
            <span>Peringatan Rumah Arwah (7 Hari Terdekat · Waktu Malaysia)</span>
          </div>
          <div className="space-y-1.5">
            {activeReminders.map(({ entry, milestone }) => (
              <div
                key={`${entry.id}-${milestone.kind}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--qp-warn-border)] bg-[var(--qp-card-bg)] px-3 py-2 text-[11px]"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[var(--qp-text)] truncate">{entry.name}</div>
                  <div className="text-[var(--qp-text-secondary)]">
                    {milestone.labelMs} · {formatMalaysiaDisplayDate(milestone.dateStr)}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                    milestone.status === 'today'
                      ? 'bg-[var(--qp-emerald-soft)] text-[var(--qp-emerald-text)] border-[var(--qp-emerald-border)]'
                      : 'bg-[var(--qp-warn-bg)] text-[var(--qp-warn-text)] border-[var(--qp-warn-border)]'
                  }`}
                >
                  {formatMilestoneCountdownMs(milestone)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Rumah Arwah Keluarga Card (Local Storage Only) */}
      <div className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Users className="h-4 w-4 text-[var(--qp-gold)] shrink-0" />
            <h4 className="text-xs font-bold text-[var(--qp-text)] truncate">
              Rumah Arwah Keluarga (Simpanan Peranti Sahaja)
            </h4>
          </div>
          <span className="shrink-0 text-[10px] text-[var(--qp-text-muted)]">{arwahList.length} rekod</span>
        </div>

        <form onSubmit={handleAddArwah} className="space-y-2">
          <div className="flex gap-1.5">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Cth: Allahyarham Ahmad bin Abdullah"
              maxLength={80}
              className="min-w-0 flex-1 min-h-[44px] rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 py-2 text-xs text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] outline-none focus:border-[var(--qp-accent-border)]"
            />
            <button
              type="submit"
              disabled={!newName.trim()}
              className="min-h-[44px] inline-flex shrink-0 items-center gap-1 rounded-xl bg-[var(--qp-gold-bright)] px-3.5 py-2 text-xs font-bold text-[#111111] disabled:opacity-40 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Tambah
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={newRelation}
              onChange={(e) => setNewRelation(e.target.value)}
              placeholder="Hubungan (opsyenal: Bapa / Ibu / Datuk)"
              maxLength={40}
              className="w-full min-h-[44px] rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 py-2 text-xs text-[var(--qp-text)] placeholder:text-[var(--qp-text-muted)] outline-none focus:border-[var(--qp-accent-border)]"
            />
            <label className="flex items-center gap-2 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-bg-medium)] px-3 min-h-[44px]">
              <Calendar className="h-3.5 w-3.5 text-[var(--qp-text-secondary)] shrink-0" />
              <span className="text-[10px] text-[var(--qp-text-secondary)] shrink-0">Pemergian:</span>
              <input
                type="date"
                aria-label="Tarikh Pemergian (Opsyenal)"
                value={newPassedAwayDate}
                onChange={(e) => setNewPassedAwayDate(e.target.value)}
                className="min-w-0 flex-1 bg-transparent text-xs text-[var(--qp-text)] outline-none"
              />
            </label>
          </div>
          <p className="text-[10px] text-[var(--qp-text-muted)]">
            Tarikh pemergian (opsyenal) disimpan lokal di peranti untuk mengira peringatan Hari ke-7, ke-40, ke-100 dan Haul tahunan.
          </p>
        </form>

        {/* Saved Arwah Records with Automatic Day-7 / Day-40 / Day-100 / Haul Milestones */}
        {arwahWithMilestones.length > 0 && (
          <div className="space-y-2">
            {arwahWithMilestones.map(({ entry, summary }) => (
              <div
                key={entry.id}
                className="rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-bg-medium)] p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-[var(--qp-gold)] break-words">
                        {entry.name}
                      </span>
                      {entry.relation && (
                        <span className="rounded-full border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] px-2 py-0.5 text-[10px] text-[var(--qp-text-secondary)]">
                          {entry.relation}
                        </span>
                      )}
                    </div>
                    {summary ? (
                      <div className="mt-0.5 text-[10px] text-[var(--qp-text-secondary)]">
                        Kembali ke rahmatullah: {formatMalaysiaDisplayDate(summary.passedAwayDate)}
                        {summary.daysSincePassing >= 0
                          ? ` (${summary.daysSincePassing} hari lalu)`
                          : ''}
                      </div>
                    ) : (
                      <label className="mt-1 inline-flex items-center gap-1.5 text-[10px] text-[var(--qp-text-muted)]">
                        <Calendar className="h-3 w-3" />
                        <span>Tambah tarikh pemergian:</span>
                        <input
                          type="date"
                          aria-label={`Tarikh pemergian ${entry.name}`}
                          value={entry.passedAwayDate || ''}
                          onChange={(e) => handleUpdateArwahDate(entry.id, e.target.value)}
                          className="rounded border border-[var(--qp-border)] bg-[var(--qp-card-bg)] px-1.5 py-0.5 text-[10px] text-[var(--qp-text)]"
                        />
                      </label>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveArwah(entry.id)}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] text-[var(--qp-text-secondary)] hover:border-rose-500/40 hover:text-rose-500 cursor-pointer shrink-0"
                    aria-label={`Padam ${entry.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {summary && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {summary.milestones.map((m) => (
                      <div
                        key={m.kind}
                        className={`rounded-lg border px-2 py-1.5 text-[10px] ${
                          m.status === 'today'
                            ? 'border-[var(--qp-emerald-border)] bg-[var(--qp-emerald-soft)] text-[var(--qp-emerald-text)]'
                            : m.status === 'upcoming'
                              ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                              : 'border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] text-[var(--qp-text-secondary)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 font-semibold">
                          <span className="truncate">{m.labelMs}</span>
                          <span className="shrink-0 font-mono text-[9px]">
                            {formatMilestoneCountdownMs(m)}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[9px] opacity-80">
                          {formatMalaysiaDisplayDate(m.dateStr)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Arabic Pronoun Selector */}
        <div>
          <span className="mb-1.5 block text-[10px] font-medium text-[var(--qp-text-secondary)]">
            Ganti Nama Doa Arwah (Bahasa Arab):
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {ARWAH_PRONOUN_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPronoun(opt.id)}
                className={`min-h-[44px] rounded-xl border px-2 py-1.5 text-center transition-all cursor-pointer ${
                  pronoun === opt.id
                    ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                    : 'border-[var(--qp-border)] bg-[var(--qp-bg-medium)] text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
                }`}
              >
                <div className="text-[10px] font-semibold">
                  {opt.id === 'male' ? 'Lelaki' : opt.id === 'female' ? 'Perempuan' : 'Jamak'}
                </div>
                <div className="font-arabic text-[11px] opacity-85" dir="rtl">
                  {opt.arabicHint}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Reading Display Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] px-3 py-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowRumi((v) => !v)}
            className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-[11px] font-medium cursor-pointer ${
              showRumi
                ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                : 'border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] text-[var(--qp-text-secondary)]'
            }`}
            title="Panduan Rumi bagi zikir, selawat dan doa sahaja (ayat Al-Quran kekal teks Arab selaras Perkara 6(d) Garis Panduan JAKIM 2024)"
          >
            Rumi (Zikir/Doa)
          </button>
          <button
            type="button"
            onClick={() => setShowTranslation((v) => !v)}
            className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-[11px] font-medium cursor-pointer ${
              showTranslation
                ? 'border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] text-[var(--qp-gold)]'
                : 'border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] text-[var(--qp-text-secondary)]'
            }`}
          >
            Terjemahan
          </button>
        </div>

        <div className="flex items-center gap-1">
          <span className="text-[10px] text-[var(--qp-text-muted)]">Saiz:</span>
          {(['sm', 'md', 'lg'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setArabicSize(s)}
              className={`h-10 w-10 rounded-lg border text-[11px] font-semibold uppercase cursor-pointer ${
                arabicSize === s
                  ? 'border-[var(--qp-accent-border)] bg-[var(--qp-gold-bright)] text-[#111111]'
                  : 'border-[var(--qp-border)] bg-[var(--qp-surface-subtle)] text-[var(--qp-text-secondary)] hover:text-[var(--qp-text)]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Tahlil Steps List */}
      <div className="space-y-3">
        {steps.map((step, index) => {
          const target = getStepTargetRepeat(step, mode)
          const count = stepCounts[step.id] || 0
          const isDone = count >= target
          const names = arwahList.map((a) => a.name)
          const arabicText = step.isDoaArwah ? buildDoaArwahArabic(pronoun) : step.arabic
          const rumiText = step.isDoaArwah ? buildDoaArwahRumi(pronoun) : step.rumi
          const translationText = step.isDoaArwah
            ? buildDoaArwahTranslation(pronoun, names)
            : step.translationMs

          return (
            <div
              key={step.id}
              className={`rounded-2xl border p-4 transition-colors ${
                isDone
                  ? 'border-[var(--qp-emerald-border)] bg-[var(--qp-emerald-soft)]'
                  : 'border-[var(--qp-border)] bg-[var(--qp-card-bg)]'
              }`}
            >
              <div className="mb-2.5 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] font-mono text-[11px] font-bold text-[var(--qp-gold)]">
                      {index + 1}
                    </span>
                    <h4 className="text-sm font-bold text-[var(--qp-text)]">{step.title}</h4>
                  </div>
                  {step.subtitle && (
                    <p className="mt-0.5 pl-8 text-[10px] text-[var(--qp-text-secondary)]">{step.subtitle}</p>
                  )}
                </div>

                <span className="shrink-0 rounded-full border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--qp-gold)]">
                  {target}×
                </span>
              </div>

              {step.isDoaArwah && names.length > 0 && (
                <div className="mb-2.5 rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-3 py-2 text-[11px] text-[var(--qp-text)]">
                  <strong className="text-[var(--qp-gold)]">Diniatkan khusus buat:</strong> {names.join(', ')}
                </div>
              )}

              <p
                dir="rtl"
                className={`font-arabic text-right text-[var(--qp-text)] ${arabicSizeClass}`}
              >
                {arabicText}
              </p>

              {showRumi && !step.isQuranVerse && (
                <p className="mt-2.5 border-t border-[var(--qp-border)] pt-2 text-[11px] italic leading-relaxed text-[var(--qp-gold)]">
                  {rumiText}
                </p>
              )}
              {showRumi && step.isQuranVerse && (
                <p className="mt-2 border-t border-[var(--qp-border)] pt-2 text-[10px] text-[var(--qp-text-muted)]">
                  Ayat Al-Quran dipaparkan dalam teks Arab Rasm Uthmani sahaja (selaras Perkara 6(d) Garis Panduan JAKIM 2024).
                </p>
              )}

              {showTranslation && (
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--qp-text-secondary)]">
                  {translationText}
                </p>
              )}

              {/* Interactive Repeat / Complete Counter */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--qp-border)] pt-3">
                <span className="font-mono text-[11px] text-[var(--qp-text-secondary)]">
                  Bacaan: <strong className={isDone ? 'text-[var(--qp-emerald-text)]' : 'text-[var(--qp-text)]'}>{count}</strong> / {target}
                </span>

                <div className="flex items-center gap-1.5">
                  {step.isDoaArwah && (
                    <button
                      type="button"
                      onClick={handleShareWhatsApp}
                      className="min-h-[44px] inline-flex items-center gap-1 rounded-xl border border-[var(--qp-emerald-border)] bg-[var(--qp-emerald-soft)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--qp-emerald-text)] hover:brightness-105 cursor-pointer"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </button>
                  )}

                  {step.isDoaArwah && (
                    <button
                      type="button"
                      onClick={() => handleOpenPoster('doa')}
                      className="min-h-[44px] inline-flex items-center gap-1 rounded-xl border border-[var(--qp-accent-border)] bg-[var(--qp-accent-soft)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--qp-gold)] hover:brightness-105 cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5" /> Poster
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleIncrementStep(step.id, target)}
                    className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      isDone
                        ? 'border border-[var(--qp-emerald-border)] bg-[var(--qp-emerald-soft)] text-[var(--qp-emerald-text)]'
                        : 'bg-[var(--qp-gold-bright)] text-[#111111] hover:brightness-105'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isDone ? 'Selesai' : target > 1 ? `Ketik +1 (${count}/${target})` : 'Tanda Selesai'}
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Momen Sokongan Beradab: Selepas Selesai Tahlil (non-intrusive, appears upon completion) */}
      {steps.length > 0 && completedStepsCount >= steps.length && (
        <SokongBeradab
          moment="tahlil"
          compact
          onOpenFullSupport={() => useQuranPulseStore.getState().setIbadahTargetView('wakaf')}
        />
      )}

      {/* Reference Note (Pejabat Mufti WP) */}
      <div className="rounded-2xl border border-[var(--qp-border)] bg-[var(--qp-card-bg)] p-4 space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--qp-text)]">
          <ShieldCheck className="h-4 w-4 text-[var(--qp-gold)]" />
          Panduan &amp; Rujukan Amalan Tahlil di Malaysia
        </div>
        <p className="text-[11px] leading-relaxed text-[var(--qp-text-secondary)]">
          Menurut panduan Pejabat Mufti Wilayah Persekutuan (ASWJ Mazhab Al-Syafi&apos;i), amalan membaca Al-Quran, tahlil, dan mendoakan arwah merupakan amalan yang harus sebagai sedekah pahala dan doa buat si mati selagi dijaga adab serta bebas daripada unsur yang menyalahi syarak.
        </p>
        <a
          href="https://muftiwp.gov.my"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] items-center gap-1 text-[11px] font-medium text-[var(--qp-gold)] hover:underline"
        >
          Rujuk Pejabat Mufti Wilayah Persekutuan <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {/* Share Poster Modal (Doa Arwah / Al-Fatihah 1080p with official QURAN PULSE Watermark) */}
      <VersePosterModal
        isOpen={showPosterModal}
        onClose={() => setShowPosterModal(false)}
        arabic={posterPayload.arabic}
        translationMs={posterPayload.translationMs}
        reference={posterPayload.reference}
        eyebrow={posterPayload.eyebrow}
        initialDedication={posterPayload.dedication}
      />
    </motion.div>
  )
}


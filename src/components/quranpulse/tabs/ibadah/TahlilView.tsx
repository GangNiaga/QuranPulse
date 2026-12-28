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
} from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { useWakeLock } from '@/hooks/useWakeLock'
import { VersePosterModal } from '@/components/quranpulse/VersePosterModal'
import {
  ARWAH_PRONOUN_OPTIONS,
  getTahlilStepsForMode,
  getStepTargetRepeat,
  buildDoaArwahArabic,
  buildDoaArwahRumi,
  buildDoaArwahTranslation,
  buildArwahPosterPayload,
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
  const { setActiveTab, setLastRead, addXp } = useQuranPulseStore()
  const [keepAwake, setKeepAwake] = useState(false)
  const { isSupported: wakeLockSupported, isLocked: wakeLockActive } = useWakeLock(keepAwake)

  const [mode, setMode] = useState<TahlilMode>('ringkas')
  const [pronoun, setPronoun] = useState<ArwahPronoun>('male')
  const [arwahList, setArwahList] = useState<ArwahEntry[]>([])
  const [hydrated, setHydrated] = useState(false)
  const [newName, setNewName] = useState('')
  const [showRumi, setShowRumi] = useState(false)
  const [showTranslation, setShowTranslation] = useState(true)
  const [arabicSize, setArabicSize] = useState<'sm' | 'md' | 'lg'>('md')
  const [stepCounts, setStepCounts] = useState<Record<string, number>>({})
  const [showPosterModal, setShowPosterModal] = useState(false)

  useEffect(() => {
    const storedNames = loadArwahList()
    const storedPronoun = typeof window !== 'undefined' ? window.localStorage.getItem(PRONOUN_STORAGE_KEY) : null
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

  const handleAddArwah = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newName.trim()
    if (!trimmed) return
    const nextList: ArwahEntry[] = [...arwahList, { id: `${Date.now()}`, name: trimmed }]
    setArwahList(nextList)
    setNewName('')
    if (nextList.length > 1 && pronoun !== 'plural') {
      setPronoun('plural')
    }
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

  const posterPayload = useMemo(
    () => buildArwahPosterPayload(arwahList, pronoun),
    [arwahList, pronoun]
  )

  const arabicSizeClass =
    arabicSize === 'sm'
      ? 'text-lg leading-[2.1]'
      : arabicSize === 'lg'
        ? 'text-2xl leading-[2.3]'
        : 'text-xl leading-[2.2]'

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto px-4 pb-8 space-y-4"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Hero Banner */}
      <div className="rounded-2xl border border-[#d4af37]/30 bg-[#0a0a0c] p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/35 bg-[#d4af37]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#d4af37]">
              <Sparkles className="h-3 w-3" /> Susunan Tahlil Malaysia
            </div>
            <h3 className="mt-1.5 text-base font-bold text-white">Tahlil &amp; Doa Arwah</h3>
            <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">
              Panduan bacaan tahlil ringkas &amp; lengkap berserta senarai nama arwah peribadi dan kongsi poster doa berwatermark QuranPulse.
            </p>
          </div>
          {wakeLockSupported && (
            <button
              type="button"
              onClick={() => setKeepAwake((v) => !v)}
              className={`shrink-0 flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[10px] font-medium transition-colors cursor-pointer ${
                keepAwake || wakeLockActive
                  ? 'border-[#d4af37]/60 bg-[#d4af37]/15 text-[#d4af37]'
                  : 'border-white/10 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
              }`}
              title="Kekalkan skrin menyala semasa majlis tahlil"
            >
              <Sun className="h-3.5 w-3.5" />
              {keepAwake || wakeLockActive ? 'Skrin Aktif' : 'Kekal Nyala'}
            </button>
          )}
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-zinc-950 p-1">
          <button
            type="button"
            onClick={() => setMode('ringkas')}
            className={`rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer ${
              mode === 'ringkas' ? 'bg-[#d4af37] text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Tahlil Ringkas ({getTahlilStepsForMode('ringkas').length} langkah)
          </button>
          <button
            type="button"
            onClick={() => setMode('lengkap')}
            className={`rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer ${
              mode === 'lengkap' ? 'bg-[#d4af37] text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Tahlil Lengkap ({getTahlilStepsForMode('lengkap').length} langkah)
          </button>
        </div>

        {/* Quick Actions: Surah Yasin + Share Poster Doa Arwah */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleOpenYasin}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-zinc-900 px-3 py-2 text-[11px] font-medium text-zinc-200 hover:border-[#d4af37]/40 hover:text-[#d4af37] cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#d4af37]" /> Baca Surah Yasin
          </button>
          <button
            type="button"
            onClick={() => setShowPosterModal(true)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/15 px-3 py-2 text-[11px] font-semibold text-[#d4af37] hover:bg-[#d4af37]/25 cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" /> Poster Doa Arwah
          </button>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-zinc-400">
              Kemajuan Majlis: <strong className="text-zinc-200">{completedStepsCount}/{steps.length}</strong> selesai
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[#d4af37]">{progressPct}%</span>
              {completedStepsCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetSession}
                  className="inline-flex items-center gap-1 text-zinc-400 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" /> Mula Semula
                </button>
              )}
            </div>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-900">
            <div
              className="h-full rounded-full bg-[#d4af37] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Personalized Arwah Names Card */}
      <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#d4af37]" />
            <h4 className="text-xs font-bold text-white">Senarai Nama Arwah (Simpan Lokal)</h4>
          </div>
          <span className="text-[10px] text-zinc-500">{arwahList.length} nama</span>
        </div>

        <form onSubmit={handleAddArwah} className="flex gap-1.5">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Cth: Allahyarham Ab Shukor bin Nawi"
            maxLength={80}
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#d4af37]/50"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#d4af37] px-3 py-2 text-xs font-bold text-black disabled:opacity-40 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Tambah
          </button>
        </form>

        {arwahList.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {arwahList.map((entry) => (
              <span
                key={entry.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-2.5 py-1 text-[11px] text-[#f3e5ab]"
              >
                <span>{entry.name}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveArwah(entry.id)}
                  className="text-zinc-400 hover:text-rose-400 cursor-pointer"
                  aria-label={`Padam ${entry.name}`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Arabic Pronoun Selector */}
        <div>
          <span className="mb-1.5 block text-[10px] font-medium text-zinc-400">
            Ganti Nama Doa Arwah (Bahasa Arab):
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {ARWAH_PRONOUN_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPronoun(opt.id)}
                className={`rounded-xl border px-2 py-1.5 text-center transition-all cursor-pointer ${
                  pronoun === opt.id
                    ? 'border-[#d4af37]/60 bg-[#d4af37]/15 text-[#d4af37]'
                    : 'border-white/10 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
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
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0a0a0c] px-3 py-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowRumi((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 text-[10px] font-medium cursor-pointer ${
              showRumi
                ? 'border-[#d4af37]/45 bg-[#d4af37]/15 text-[#d4af37]'
                : 'border-white/10 bg-zinc-900 text-zinc-400'
            }`}
            title="Panduan Rumi bagi zikir, selawat dan doa sahaja (ayat Al-Quran kekal teks Arab selaras Perkara 6(d) Garis Panduan JAKIM 2024)"
          >
            Rumi (Zikir/Doa)
          </button>
          <button
            type="button"
            onClick={() => setShowTranslation((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 text-[10px] font-medium cursor-pointer ${
              showTranslation
                ? 'border-[#d4af37]/45 bg-[#d4af37]/15 text-[#d4af37]'
                : 'border-white/10 bg-zinc-900 text-zinc-400'
            }`}
          >
            Terjemahan
          </button>
        </div>

        <div className="flex items-center gap-1">
          <span className="text-[10px] text-zinc-500">Saiz:</span>
          {(['sm', 'md', 'lg'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setArabicSize(s)}
              className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase cursor-pointer ${
                arabicSize === s ? 'bg-[#d4af37] text-black' : 'bg-zinc-900 text-zinc-400'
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
          const translationText = step.isDoaArwah ? buildDoaArwahTranslation(pronoun, names) : step.translationMs

          return (
            <div
              key={step.id}
              className={`rounded-2xl border p-4 transition-colors ${
                isDone
                  ? 'border-emerald-500/35 bg-emerald-950/15'
                  : 'border-white/10 bg-[#0a0a0c]'
              }`}
            >
              <div className="mb-2.5 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[#d4af37]/30 bg-[#d4af37]/10 font-mono text-[11px] font-bold text-[#d4af37]">
                      {index + 1}
                    </span>
                    <h4 className="text-sm font-bold text-white">{step.title}</h4>
                  </div>
                  {step.subtitle && (
                    <p className="mt-0.5 pl-8 text-[10px] text-zinc-400">{step.subtitle}</p>
                  )}
                </div>

                <span className="shrink-0 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#d4af37]">
                  {target}×
                </span>
              </div>

              {step.isDoaArwah && names.length > 0 && (
                <div className="mb-2.5 rounded-xl border border-[#d4af37]/25 bg-[#d4af37]/10 px-3 py-2 text-[11px] text-[#f3e5ab]">
                  <strong>Diniatkan khusus buat:</strong> {names.join(', ')}
                </div>
              )}

              <p
                dir="rtl"
                className={`font-arabic text-right text-zinc-100 ${arabicSizeClass}`}
              >
                {arabicText}
              </p>

              {showRumi && !step.isQuranVerse && (
                <p className="mt-2.5 border-t border-white/5 pt-2 text-[11px] italic leading-relaxed text-amber-200/80">
                  {rumiText}
                </p>
              )}
              {showRumi && step.isQuranVerse && (
                <p className="mt-2 border-t border-white/5 pt-2 text-[10px] text-zinc-500">
                  Ayat Al-Quran dipaparkan dalam teks Arab Rasm Uthmani sahaja (selaras Perkara 6(d) Garis Panduan JAKIM 2024).
                </p>
              )}

              {showTranslation && (
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                  {translationText}
                </p>
              )}

              {/* Interactive Repeat / Complete Counter */}
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                <span className="font-mono text-[11px] text-zinc-400">
                  Bacaan: <strong className={isDone ? 'text-emerald-400' : 'text-white'}>{count}</strong> / {target}
                </span>

                <div className="flex items-center gap-1.5">
                  {step.isDoaArwah && (
                    <button
                      type="button"
                      onClick={() => setShowPosterModal(true)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#d4af37] hover:bg-[#d4af37]/20 cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5" /> Kongsi Doa
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleIncrementStep(step.id, target)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      isDone
                        ? 'border border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                        : 'bg-[#d4af37] text-black hover:bg-[#e5c454]'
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

      {/* Reference Note (Pejabat Mufti WP) */}
      <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-4 space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
          <ShieldCheck className="h-4 w-4 text-[#d4af37]" />
          Panduan &amp; Rujukan Amalan Tahlil di Malaysia
        </div>
        <p className="text-[11px] leading-relaxed text-zinc-400">
          Menurut panduan Pejabat Mufti Wilayah Persekutuan, amalan membaca Al-Quran, tahlil, dan mendoakan arwah merupakan amalan khilafiah yang harus sebagai sedekah pahala dan doa buat si mati selagi dijaga adab serta bebas daripada unsur yang menyalahi syarak.
        </p>
        <a
          href="https://muftiwp.gov.my"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#d4af37] hover:underline"
        >
          Rujuk Pejabat Mufti Wilayah Persekutuan <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {/* Share Poster Modal (Doa Arwah with official QURANPULSE Watermark) */}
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

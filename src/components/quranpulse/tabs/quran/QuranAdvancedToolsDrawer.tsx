'use client'

import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  X, Sparkles, BookOpen, Eye, EyeOff, ChevronsDown, Maximize2,
  Repeat, GraduationCap, Download, Radio, Headphones, FileText,
  CheckCircle2, Link2,
} from 'lucide-react'
import { useQuranReaderStore, type AutoScrollSpeed } from '@/stores/quran-reader-store'

interface QuranAdvancedToolsDrawerProps {
  open: boolean
  onClose: () => void
  activeAyah: number
  showTranslation: boolean
  setShowTranslation: (v: boolean) => void
  showTajwid: boolean
  setShowTajwid: (v: boolean) => void
  showWordByWord: boolean
  setShowWordByWord: (v: boolean) => void
  isVoiceFollowing: boolean
  startVoiceFollowing: () => void
  stopVoiceFollowing: () => void
  onSwitchToMushaf?: () => void
  onMarkSurahRead?: () => void
  onShareStudyLink: (ayahNumber: number) => void
  onOpenAudioSettings: () => void
  onOpenOfflineAudio?: () => void
  hasVerses: boolean
}

const SCROLL_SPEEDS: Array<{ id: AutoScrollSpeed; label: string }> = [
  { id: 'perlahan', label: 'Perlahan' },
  { id: 'sederhana', label: 'Sederhana' },
  { id: 'laju', label: 'Laju' },
]
const REPEAT_QUICK = [1, 3, 5, 10, 20]

const GOLD_ACTIVE = { background: 'color-mix(in srgb, var(--qp-gold) 18%, transparent)', border: '1px solid color-mix(in srgb, var(--qp-gold) 50%, transparent)', color: 'var(--qp-gold, #d4af37)' }
const TEAL_ACTIVE = { background: 'rgba(27,107,90,0.18)', border: '1px solid rgba(27,107,90,0.45)', color: 'var(--qp-accent, #10b981)' }
const BASE_CARD = { background: 'var(--qp-bg-medium, #0a0a0a)', border: '1px solid var(--qp-border, rgba(255,255,255,0.1))', color: 'var(--qp-text, #f4f4f5)' }
const SUB_PILL = { background: 'var(--qp-bg-light, #141417)', border: '1px solid var(--qp-border, rgba(255,255,255,0.08))', color: 'var(--qp-text-secondary, #a1a1aa)' }

export function QuranAdvancedToolsDrawer({
  open, onClose, activeAyah, showTranslation, setShowTranslation, showTajwid, setShowTajwid,
  showWordByWord, setShowWordByWord, isVoiceFollowing, startVoiceFollowing, stopVoiceFollowing,
  onSwitchToMushaf, onMarkSurahRead, onShareStudyLink, onOpenAudioSettings, onOpenOfflineAudio, hasVerses,
}: QuranAdvancedToolsDrawerProps) {
  const autoScrollEnabled = useQuranReaderStore((s) => s.autoScrollEnabled)
  const autoScrollSpeed = useQuranReaderStore((s) => s.autoScrollSpeed)
  const setAutoScrollEnabled = useQuranReaderStore((s) => s.setAutoScrollEnabled)
  const setAutoScrollSpeed = useQuranReaderStore((s) => s.setAutoScrollSpeed)
  const setLandscapeFullscreen = useQuranReaderStore((s) => s.setLandscapeFullscreen)
  const muallimEnabled = useQuranReaderStore((s) => s.muallimEnabled)
  const muallimPauseMultiplier = useQuranReaderStore((s) => s.muallimPauseMultiplier)
  const setMuallimEnabled = useQuranReaderStore((s) => s.setMuallimEnabled)
  const setMuallimPauseMultiplier = useQuranReaderStore((s) => s.setMuallimPauseMultiplier)
  const ayahRepeatCount = useQuranReaderStore((s) => s.ayahRepeatCount)
  const setAyahRepeatCount = useQuranReaderStore((s) => s.setAyahRepeatCount)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          role="dialog" aria-modal="true" aria-label="Alat Bacaan Lanjutan Al-Quran"
        >
          <div className="absolute inset-0" onClick={onClose} />
          <motion.div
            className="glass-v7 relative z-10 flex max-h-[84dvh] w-full max-w-lg flex-col rounded-t-3xl p-4 shadow-2xl sm:max-w-xl"
            style={{ background: 'var(--qp-card-bg, #0a0a0a)', border: '1px solid var(--qp-border, rgba(255,255,255,0.12))', color: 'var(--qp-text, #f4f4f5)' }}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold" style={{ color: 'var(--qp-gold, #d4af37)' }}>Alat Bacaan Lanjutan</h4>
                <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                  Mu&apos;allim, ulangan hafazan, auto-scroll, landskap &amp; audio offline
                </p>
              </div>
              <button type="button" onClick={onClose} className="qp-press flex h-11 w-11 items-center justify-center rounded-xl cursor-pointer" style={SUB_PILL} aria-label="Tutup alat bacaan lanjutan">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="qp-scroll flex-1 space-y-3 overflow-y-auto pb-2" style={{ overscrollBehavior: 'contain' }}>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setShowWordByWord(!showWordByWord)} className="qp-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold cursor-pointer" style={showWordByWord ? GOLD_ACTIVE : BASE_CARD}>
                  <Sparkles className="h-4 w-4" /> Kata Demi Kata BM
                </button>
                <button type="button" onClick={() => setShowTajwid(!showTajwid)} className="qp-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold cursor-pointer" style={showTajwid ? TEAL_ACTIVE : BASE_CARD}>
                  <BookOpen className="h-4 w-4" /> Pewarnaan Tajwid
                </button>
                <button type="button" onClick={() => setShowTranslation(!showTranslation)} className="qp-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium cursor-pointer" style={BASE_CARD}>
                  {showTranslation ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  {showTranslation ? 'Sembunyi BM' : 'Tunjuk BM'}
                </button>
                <button type="button" onClick={() => { setLandscapeFullscreen(true); onClose() }} className="qp-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold cursor-pointer" style={{ ...BASE_CARD, color: 'var(--qp-gold, #d4af37)' }}>
                  <Maximize2 className="h-4 w-4" /> Mod Landskap
                </button>
              </div>

              <div className="rounded-2xl p-3 space-y-2" style={BASE_CARD}>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <ChevronsDown className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} /> Auto-Scroll Bacaan
                  </span>
                  <button type="button" role="switch" aria-checked={autoScrollEnabled} onClick={() => setAutoScrollEnabled(!autoScrollEnabled)} className="qp-press min-h-[44px] rounded-xl px-3 text-xs font-semibold cursor-pointer" style={autoScrollEnabled ? GOLD_ACTIVE : SUB_PILL}>
                    {autoScrollEnabled ? 'Aktif' : 'Mati'}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {SCROLL_SPEEDS.map((sp) => (
                    <button key={sp.id} type="button" onClick={() => setAutoScrollSpeed(sp.id)} className="qp-press min-h-[44px] rounded-xl text-xs font-medium cursor-pointer" style={autoScrollSpeed === sp.id ? GOLD_ACTIVE : SUB_PILL}>
                      {sp.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl p-3 space-y-2" style={BASE_CARD}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <GraduationCap className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">Mod Mu&apos;allim (1x / 1.5x)</div>
                      <div className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Qari baca 1 ayat → jeda automatik untuk anda ulang</div>
                    </div>
                  </div>
                  <button type="button" role="switch" aria-checked={muallimEnabled} onClick={() => setMuallimEnabled(!muallimEnabled)} className="qp-press min-h-[44px] shrink-0 rounded-xl px-3 text-xs font-semibold cursor-pointer" style={muallimEnabled ? TEAL_ACTIVE : SUB_PILL}>
                    {muallimEnabled ? 'Aktif' : 'Mati'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {([1, 1.5] as const).map((m) => (
                    <button key={m} type="button" onClick={() => { setMuallimEnabled(true); setMuallimPauseMultiplier(m) }} className="qp-press min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer" style={muallimEnabled && muallimPauseMultiplier === m ? GOLD_ACTIVE : SUB_PILL}>
                      Jeda {m}x tempoh ayat
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl p-3 space-y-2" style={BASE_CARD}>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="flex items-center gap-1.5">
                    <Repeat className="h-4 w-4" style={{ color: 'var(--qp-gold, #d4af37)' }} /> Ulangan Per Ayat (1x–20x)
                  </span>
                  <span className="qp-tabular" style={{ color: 'var(--qp-gold, #d4af37)' }}>{ayahRepeatCount}x</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {REPEAT_QUICK.map((n) => (
                    <button key={n} type="button" onClick={() => setAyahRepeatCount(n)} className="qp-press min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer" style={ayahRepeatCount === n ? GOLD_ACTIVE : SUB_PILL}>
                      {n}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => { onClose(); onOpenAudioSettings() }} className="qp-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium cursor-pointer" style={BASE_CARD}>
                  <Repeat className="h-4 w-4" /> Qari &amp; Gelung A–B
                </button>
                {onOpenOfflineAudio && (
                  <button type="button" onClick={() => { onClose(); onOpenOfflineAudio() }} className="qp-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold cursor-pointer" style={TEAL_ACTIVE}>
                    <Download className="h-4 w-4" /> Audio Offline
                  </button>
                )}
                <button type="button" onClick={isVoiceFollowing ? stopVoiceFollowing : startVoiceFollowing} className="qp-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium cursor-pointer" style={isVoiceFollowing ? GOLD_ACTIVE : BASE_CARD}>
                  {isVoiceFollowing ? <Radio className="h-4 w-4 animate-pulse" /> : <Headphones className="h-4 w-4" />}
                  {isVoiceFollowing ? 'Henti Ikut Suara' : 'Ikut Suara'}
                </button>
                <button type="button" onClick={() => { onShareStudyLink(activeAyah); onClose() }} className="qp-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold cursor-pointer" style={GOLD_ACTIVE}>
                  <Link2 className="h-4 w-4" /> Pautan Study Mode
                </button>
                {onSwitchToMushaf && (
                  <button type="button" onClick={() => { onClose(); onSwitchToMushaf() }} className="qp-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium cursor-pointer" style={BASE_CARD}>
                    <FileText className="h-4 w-4" /> Tukar ke Mushaf
                  </button>
                )}
                {onMarkSurahRead && hasVerses && (
                  <button type="button" onClick={() => { onMarkSurahRead(); onClose() }} className="qp-press flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold cursor-pointer" style={TEAL_ACTIVE}>
                    <CheckCircle2 className="h-4 w-4" /> Tanda Surah Dibaca
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

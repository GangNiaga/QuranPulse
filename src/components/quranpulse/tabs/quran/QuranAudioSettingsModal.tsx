'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Volume2, X, Repeat, GraduationCap } from 'lucide-react'
import type { SurahInfo } from '@/lib/quran-data'
import { useQuranReaderStore } from '@/stores/quran-reader-store'
import { RECITERS, type Reciter, type RepeatMode } from './types'

interface QuranAudioSettingsModalProps {
  open: boolean
  onClose: () => void
  surahInfo: SurahInfo | undefined
  reciter: Reciter
  setReciter: (r: Reciter) => void
  playbackSpeed: number
  setPlaybackSpeed: (s: number) => void
  repeatMode: RepeatMode
  setRepeatMode: (m: RepeatMode) => void
  abRepeatStart: number | null
  abRepeatEnd: number | null
  setAbRepeatRange: (s: number | null, e: number | null) => void
  clearAbRepeat: () => void
  showToast: (msg: string) => void
}

const REPEAT_PRESETS = [1, 2, 3, 5, 10, 15, 20]

const PANEL_STYLE = {
  background: 'var(--qp-bg-medium, #0e0e11)',
  border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
}

const CHIP_IDLE = {
  background: 'var(--qp-bg-light, #141417)',
  border: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
  color: 'var(--qp-text, #f4f4f5)',
}

const CHIP_GOLD = {
  background: 'color-mix(in srgb, var(--qp-gold) 18%, transparent)',
  border: '1px solid color-mix(in srgb, var(--qp-gold) 45%, transparent)',
  color: 'var(--qp-gold, #d4af37)',
}

export function QuranAudioSettingsModal({
  open,
  onClose,
  surahInfo,
  reciter,
  setReciter,
  playbackSpeed,
  setPlaybackSpeed,
  repeatMode,
  setRepeatMode,
  abRepeatStart,
  abRepeatEnd,
  setAbRepeatRange,
  clearAbRepeat,
  showToast,
}: QuranAudioSettingsModalProps) {
  const muallimEnabled = useQuranReaderStore((s) => s.muallimEnabled)
  const muallimPauseMultiplier = useQuranReaderStore((s) => s.muallimPauseMultiplier)
  const setMuallimEnabled = useQuranReaderStore((s) => s.setMuallimEnabled)
  const setMuallimPauseMultiplier = useQuranReaderStore((s) => s.setMuallimPauseMultiplier)
  const ayahRepeatCount = useQuranReaderStore((s) => s.ayahRepeatCount)
  const setAyahRepeatCount = useQuranReaderStore((s) => s.setAyahRepeatCount)

  const [abStartDraft, setAbStartDraft] = useState(abRepeatStart ?? 1)
  const [abEndDraft, setAbEndDraft] = useState(abRepeatEnd ?? Math.min(3, surahInfo?.versesCount || 1))

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/70" onClick={onClose} />
          <motion.div
            className="relative w-full max-w-lg sm:max-w-xl md:max-w-2xl max-h-[85vh] overflow-y-auto rounded-t-2xl p-5 pb-8 space-y-4"
            style={{
              background: 'var(--qp-card-bg, #0a0a0a)',
              borderTop: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
              borderLeft: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
              borderRight: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
            }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                Tetapan Audio, Mu&apos;allim &amp; Ulangan
              </h4>
              <button
                type="button"
                onClick={onClose}
                className="flex h-11 w-11 items-center justify-center rounded-xl cursor-pointer"
                style={CHIP_IDLE}
                aria-label="Tutup tetapan audio"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Mod Mu'allim */}
            <div className="rounded-xl p-3 space-y-2.5" style={PANEL_STYLE}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <GraduationCap className="h-4 w-4 shrink-0" style={{ color: 'var(--qp-gold, #d4af37)' }} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
                      Mod Mu&apos;allim (Ikut Qari)
                    </div>
                    <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                      Main 1 ayat → jeda automatik untuk anda ulang bacaan.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={muallimEnabled}
                  onClick={() => setMuallimEnabled(!muallimEnabled)}
                  className="min-h-[44px] px-3 rounded-xl text-xs font-semibold cursor-pointer"
                  style={
                    muallimEnabled
                      ? {
                          background: 'rgba(27, 107, 90, 0.18)',
                          border: '1px solid rgba(27, 107, 90, 0.45)',
                          color: 'var(--qp-accent, #10b981)',
                        }
                      : CHIP_IDLE
                  }
                >
                  {muallimEnabled ? 'Aktif' : 'Mati'}
                </button>
              </div>
              {muallimEnabled && (
                <div className="grid grid-cols-2 gap-2">
                  {([1, 1.5] as const).map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => setMuallimPauseMultiplier(mult)}
                      className="min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer"
                      style={muallimPauseMultiplier === mult ? CHIP_GOLD : CHIP_IDLE}
                    >
                      Jeda {mult}x tempoh ayat
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Revision Repeat per ayah up to 20x */}
            <div className="rounded-xl p-3 space-y-2" style={PANEL_STYLE}>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                  <Repeat className="h-4 w-4" /> Ulangan Hafazan Per Ayat (1x–20x)
                </span>
                <span className="text-xs font-bold" style={{ color: 'var(--qp-text, #f4f4f5)' }}>{ayahRepeatCount}x</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {REPEAT_PRESETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setAyahRepeatCount(n)}
                    className="min-h-[44px] min-w-[44px] rounded-xl px-2.5 text-xs font-semibold cursor-pointer"
                    style={ayahRepeatCount === n ? CHIP_GOLD : CHIP_IDLE}
                  >
                    {n}x
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={1}
                max={20}
                value={ayahRepeatCount}
                onChange={(e) => setAyahRepeatCount(parseInt(e.target.value, 10))}
                className="w-full accent-[var(--qp-gold)]"
                aria-label="Bilangan ulangan per ayat"
              />
            </div>

            {/* Qari */}
            <div>
              <div className="text-xs mb-1.5" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Qari</div>
              <div className="grid grid-cols-2 gap-2">
                {RECITERS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className="min-h-[48px] py-2 px-3 rounded-xl text-xs text-left flex items-center gap-2 cursor-pointer"
                    style={reciter === r.id ? CHIP_GOLD : PANEL_STYLE}
                    onClick={() => setReciter(r.id)}
                  >
                    <Volume2 className="h-4 w-4 shrink-0" />
                    <span className="font-medium truncate" style={reciter === r.id ? undefined : { color: 'var(--qp-text, #f4f4f5)' }}>
                      {r.nameMs}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Playback Speed */}
            <div>
              <div className="text-xs mb-1.5" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                Kelajuan: {playbackSpeed}x
              </div>
              <input
                type="range"
                min={0}
                max={5}
                value={Math.max(0, [0.5, 0.75, 1.0, 1.25, 1.5, 2.0].indexOf(playbackSpeed))}
                onChange={(e) =>
                  setPlaybackSpeed([0.5, 0.75, 1.0, 1.25, 1.5, 2.0][parseInt(e.target.value, 10)] || 1.0)
                }
                className="w-full accent-[var(--qp-gold)]"
              />
            </div>

            {/* Repeat Mode */}
            <div>
              <div className="text-xs mb-1.5" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>Mod Aliran Surah</div>
              <div className="grid grid-cols-4 gap-1.5">
                {(['none', 'single', 'surah', 'continuous'] as RepeatMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className="min-h-[44px] rounded-xl text-xs cursor-pointer"
                    style={repeatMode === mode ? CHIP_GOLD : { ...PANEL_STYLE, color: 'var(--qp-text, #f4f4f5)' }}
                    onClick={() => setRepeatMode(mode)}
                  >
                    {mode === 'none' ? 'Tiada' : mode === 'single' ? 'Satu' : mode === 'surah' ? 'Surah' : 'Terus'}
                  </button>
                ))}
              </div>
            </div>

            {/* A-B Loop */}
            <div className="rounded-xl p-3 space-y-2" style={PANEL_STYLE}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium" style={{ color: 'var(--qp-gold, #d4af37)' }}>
                  Ulangan Gelung Ayat A–B
                </span>
                {repeatMode === 'ab-repeat' && abRepeatStart !== null && abRepeatEnd !== null && (
                  <button type="button" onClick={clearAbRepeat} className="text-xs text-red-500 underline cursor-pointer">
                    Padam Gelung
                  </button>
                )}
              </div>
              <div className="flex items-end gap-2">
                <label className="flex-1 text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                  Mula (A)
                  <input
                    type="number"
                    min={1}
                    max={surahInfo?.versesCount || 286}
                    value={abStartDraft}
                    onChange={(e) => setAbStartDraft(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="mt-1 min-h-[44px] w-full rounded-xl px-2.5 text-xs"
                    style={CHIP_IDLE}
                  />
                </label>
                <label className="flex-1 text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
                  Tamat (B)
                  <input
                    type="number"
                    min={1}
                    max={surahInfo?.versesCount || 286}
                    value={abEndDraft}
                    onChange={(e) => setAbEndDraft(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="mt-1 min-h-[44px] w-full rounded-xl px-2.5 text-xs"
                    style={CHIP_IDLE}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const maxV = surahInfo?.versesCount || 286
                    const s = Math.max(1, Math.min(abStartDraft, maxV))
                    const e = Math.max(1, Math.min(abEndDraft, maxV))
                    setAbRepeatRange(Math.min(s, e), Math.max(s, e))
                    showToast(`Gelung A–B aktif: Ayat ${Math.min(s, e)}–${Math.max(s, e)}`)
                  }}
                  className="min-h-[44px] px-3 rounded-xl text-xs font-semibold cursor-pointer"
                  style={CHIP_GOLD}
                >
                  Aktifkan
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

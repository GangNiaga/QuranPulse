'use client'

import { motion } from 'framer-motion'
import { X, ChevronLeft, ChevronRight, Volume2 } from 'lucide-react'
import {
  type EnhancedLetter,
  MAKHRAJ_DATA,
  SIFAT_HURUF,
  TAFSIR_HURUF_FUNGSI,
  HARAKAT_COLORS,
} from '../types'

interface LetterDetailModalProps {
  letter: EnhancedLetter
  learningMode: 'kids' | 'adult'
  playingAudio: string | null
  playAudio: (text: string, id: string, speed?: number) => void
  onClose: () => void
  onPrev?: () => void
  onNext?: () => void
}

export function LetterDetailModal({
  letter,
  learningMode,
  playingAudio,
  playAudio,
  onClose,
  onPrev,
  onNext,
}: LetterDetailModalProps) {
  const makhraj = MAKHRAJ_DATA.find((m) => m.letter === letter.letter)
  const sifat = SIFAT_HURUF.find((s) => s.letter === letter.letter)
  const tafsir = TAFSIR_HURUF_FUNGSI.find((t) => t.letter === letter.letter)

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <motion.div
        className="relative w-[90%] max-w-[420px] rounded-2xl p-5 max-h-[85vh] overflow-y-auto qp-scroll shadow-2xl"
        style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
      >
        <button
          type="button"
          className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-xl cursor-pointer"
          style={{ background: 'var(--qp-surface-subtle)', color: 'var(--qp-text-secondary)' }}
          onClick={onClose}
          aria-label="Tutup"
        >
          <X className="h-4 w-4" />
        </button>
        {onPrev && (
          <button
            type="button"
            className="absolute top-3 left-3 flex h-10 w-10 items-center justify-center rounded-xl cursor-pointer"
            style={{ background: 'var(--qp-accent-soft)', color: 'var(--qp-accent)' }}
            onClick={onPrev}
            aria-label="Huruf sebelum"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
        {onNext && (
          <button
            type="button"
            className="absolute top-3 left-14 flex h-10 w-10 items-center justify-center rounded-xl cursor-pointer"
            style={{ background: 'var(--qp-accent-soft)', color: 'var(--qp-accent)' }}
            onClick={onNext}
            aria-label="Huruf seterusnya"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        {/* Letter display */}
        <div className="text-center mb-3 pt-4">
          <div
            className={`${learningMode === 'kids' ? 'text-7xl' : 'text-5xl'} font-arabic`}
            style={{ color: sifat?.thick ? 'var(--qp-gold)' : 'var(--qp-text)' }}
          >
            {letter.letter}
          </div>
          <div className="text-sm font-semibold mt-1" style={{ color: 'var(--qp-gold)' }}>
            {letter.name}
          </div>
          {tafsir && (
            <div className="flex flex-wrap gap-1 mt-1.5 justify-center">
              {tafsir.categories.map((cat, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 rounded-full text-xs font-bold"
                  style={{
                    background:
                      cat === 'Qalqalah'
                        ? 'rgba(239,68,68,0.12)'
                        : cat === 'Huruf Madd' || cat === 'Madd'
                        ? 'rgba(59,130,246,0.12)'
                        : cat === 'Syamsiyyah'
                        ? 'var(--qp-accent-soft)'
                        : cat === 'Qamariyyah'
                        ? 'rgba(106,106,182,0.12)'
                        : 'rgba(139,92,246,0.12)',
                    color:
                      cat === 'Qalqalah'
                        ? '#e11d48'
                        : cat === 'Huruf Madd' || cat === 'Madd'
                        ? '#2563eb'
                        : cat === 'Syamsiyyah'
                        ? 'var(--qp-gold)'
                        : cat === 'Qamariyyah'
                        ? 'var(--qp-accent)'
                        : '#7c3aed',
                    border: `1px solid ${
                      cat === 'Qalqalah'
                        ? 'rgba(239,68,68,0.25)'
                        : cat === 'Huruf Madd' || cat === 'Madd'
                        ? 'rgba(59,130,246,0.25)'
                        : 'var(--qp-border)'
                    }`,
                  }}
                >
                  {cat}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* All 4 Letter Forms */}
        <div
          className="rounded-xl p-3 mb-3"
          style={{ background: 'var(--qp-bg-medium)', border: '1px solid var(--qp-border)' }}
        >
          <div className="text-xs font-semibold mb-2" style={{ color: 'var(--qp-accent)' }}>
            Bentuk Huruf
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {(['isolated', 'initial', 'medial', 'final'] as const).map((form) => (
              <div
                key={form}
                className="rounded-lg p-2 text-center"
                style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}
              >
                <div className="text-2xl font-arabic" style={{ color: 'var(--qp-text)', direction: 'rtl' }}>
                  {letter.forms[form]}
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--qp-text-muted)' }}>
                  {form === 'isolated'
                    ? 'Tunggal'
                    : form === 'initial'
                    ? 'Depan'
                    : form === 'medial'
                    ? 'Tengah'
                    : 'Belakang'}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Color-Coded Harakat grid */}
        <div className="grid grid-cols-5 gap-1.5 mb-3">
          {Object.entries(letter.harakat).map(([key, val]) => {
            const hColor =
              key === 'fathah'
                ? HARAKAT_COLORS.fathah
                : key === 'kasrah'
                ? HARAKAT_COLORS.kasrah
                : key === 'dhammah'
                ? HARAKAT_COLORS.dhammah
                : key === 'shaddah'
                ? HARAKAT_COLORS.shaddah
                : HARAKAT_COLORS.sukun
            return (
              <button
                key={key}
                type="button"
                className="min-h-[56px] rounded-xl p-2 text-center cursor-pointer"
                style={{ background: `${hColor}14`, border: `1px solid ${hColor}35` }}
                onClick={() => playAudio(val, `${letter.id}-${key}`)}
              >
                <div className="text-2xl font-arabic" style={{ color: hColor }}>
                  {val}
                </div>
                <div className="text-xs capitalize" style={{ color: hColor }}>
                  {key === 'fathah'
                    ? 'Atas'
                    : key === 'kasrah'
                    ? 'Bawah'
                    : key === 'dhammah'
                    ? 'Depan'
                    : key === 'shaddah'
                    ? 'Ganda'
                    : 'Mati'}
                </div>
              </button>
            )
          })}
        </div>

        {/* Makhraj info */}
        {makhraj && (
          <div
            className="rounded-xl p-3 mb-3"
            style={{ background: 'var(--qp-bg-medium)', border: '1px solid var(--qp-border)' }}
          >
            <div className="text-xs font-semibold mb-1" style={{ color: 'var(--qp-accent)' }}>
              Makhraj
            </div>
            <div className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>
              {makhraj.makhraj}
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <span
                className="px-2 py-0.5 rounded-full text-xs font-bold"
                style={{
                  background:
                    makhraj.group === 'Halqi'
                      ? 'var(--qp-accent-soft)'
                      : makhraj.group === 'Syafawi'
                      ? 'var(--qp-emerald-soft)'
                      : 'var(--qp-surface-subtle)',
                  color:
                    makhraj.group === 'Halqi'
                      ? 'var(--qp-accent)'
                      : makhraj.group === 'Syafawi'
                      ? 'var(--qp-emerald-text)'
                      : 'var(--qp-gold)',
                }}
              >
                {makhraj.group}
              </span>
              <span className="text-xs font-arabic" style={{ color: 'var(--qp-text-muted)' }}>
                {makhraj.makhrajAr}
              </span>
            </div>
          </div>
        )}

        {/* Sifat info */}
        {sifat && (
          <div
            className="rounded-xl p-3 mb-3"
            style={{ background: 'var(--qp-accent-soft)', border: '1px solid var(--qp-accent-border)' }}
          >
            <div className="text-xs font-semibold mb-1" style={{ color: 'var(--qp-gold)' }}>
              Sifat
            </div>
            <div className="flex flex-wrap gap-1">
              {sifat.sifat.map((s, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 rounded-full text-xs"
                  style={{
                    background: 'var(--qp-card-bg)',
                    color: 'var(--qp-gold)',
                    border: '1px solid var(--qp-accent-border)',
                  }}
                >
                  {s}
                </span>
              ))}
              <span
                className="px-2 py-0.5 rounded-full text-xs font-bold"
                style={{
                  background: sifat.thick ? 'rgba(239,68,68,0.12)' : 'var(--qp-card-bg)',
                  color: sifat.thick ? '#e11d48' : 'var(--qp-accent)',
                  border: `1px solid ${sifat.thick ? 'rgba(239,68,68,0.25)' : 'var(--qp-border)'}`,
                }}
              >
                {sifat.thick ? 'Tebal (Tafkhim)' : 'Nipis (Tarqiq)'}
              </span>
            </div>
          </div>
        )}

        {/* Writing tip */}
        <div
          className="rounded-xl p-3 mb-3"
          style={{ background: 'var(--qp-bg-medium)', border: '1px solid var(--qp-border)' }}
        >
          <div className="text-xs font-semibold mb-1" style={{ color: 'var(--qp-text)' }}>
            Cara Menulis
          </div>
          <div className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>
            {letter.writingTip}
          </div>
        </div>

        {/* Play all button */}
        <button
          type="button"
          className="w-full min-h-[44px] py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
          style={{
            background: 'var(--qp-accent-soft)',
            color: 'var(--qp-gold)',
            border: '1px solid var(--qp-accent-border)',
          }}
          onClick={() => {
            const entries = Object.entries(letter.harakat)
            entries.forEach(([key, val], i) => {
              setTimeout(() => playAudio(val, `${letter.id}-all-${key}`), i * 1500)
            })
          }}
        >
          <Volume2 className="h-3.5 w-3.5" /> Mainkan Semua Baris
        </button>
      </motion.div>
    </motion.div>
  )
}

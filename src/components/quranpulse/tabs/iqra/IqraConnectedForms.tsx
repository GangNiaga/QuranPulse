'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Volume2, Link2, Unlink, ChevronDown, Info } from 'lucide-react'
import { ENHANCED_LETTERS } from './types'

interface IqraConnectedFormsProps {
  playingAudio: string | null
  playAudio: (text: string, id: string, speed?: number) => void
}

// Letters that do NOT connect to the left (right-only connectors)
const RIGHT_ONLY_LETTERS = new Set(['ا', 'د', 'ذ', 'ر', 'ز', 'و'])

// Form labels in Malay
type FormKey = 'isolated' | 'initial' | 'medial' | 'final'

const FORM_LABELS: { key: FormKey; label: string; labelAr: string }[] = [
  { key: 'isolated', label: 'Tunggal', labelAr: 'معزول' },
  { key: 'initial', label: 'Awal', labelAr: 'أول' },
  { key: 'medial', label: 'Tengah', labelAr: 'وسط' },
  { key: 'final', label: 'Akhir', labelAr: 'آخر' },
]

export function IqraConnectedForms({ playingAudio, playAudio }: IqraConnectedFormsProps) {
  const [expandedLetter, setExpandedLetter] = useState<number | null>(null)
  const [activeGroup, setActiveGroup] = useState<'all' | 'full' | 'right-only'>('all')

  // Filter the 28 standard letters (exclude Hamzah ء which is id 28)
  const letters = ENHANCED_LETTERS.filter(l => l.letter !== 'ء')

  const fullConnectors = letters.filter(l => !RIGHT_ONLY_LETTERS.has(l.letter))
  const rightOnlyConnectors = letters.filter(l => RIGHT_ONLY_LETTERS.has(l.letter))

  const displayedLetters = activeGroup === 'full'
    ? fullConnectors
    : activeGroup === 'right-only'
      ? rightOnlyConnectors
      : letters

  return (
    <div className="flex flex-col gap-3 pb-10">
      {/* Header */}
      <div className="rounded-xl p-3" style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}>
        <div className="flex items-center gap-2 mb-2">
          <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--qp-accent-soft)' }}>
            <Link2 className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} />
          </div>
          <div>
            <div className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>Bentuk Huruf Bersambung</div>
            <div className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>Bagaimana huruf berubah apabila disambung</div>
          </div>
        </div>
        <div className="flex gap-1.5">
          <div className="flex items-center gap-1 px-2 py-1 rounded-lg" style={{ background: 'var(--qp-accent-soft)', border: '1px solid var(--qp-accent-border)' }}>
            <div className="h-2 w-2 rounded-full" style={{ background: 'var(--qp-gold)' }} />
            <span className="text-xs" style={{ color: 'var(--qp-gold)' }}>Huruf = Emas</span>
          </div>
          <div className="flex items-center gap-1 px-2 py-1 rounded-lg" style={{ background: 'var(--qp-surface-subtle)', border: '1px solid var(--qp-border)' }}>
            <div className="h-2 w-2 rounded-full" style={{ background: 'var(--qp-accent)' }} />
            <span className="text-xs" style={{ color: 'var(--qp-accent)' }}>Sambung = Aksen</span>
          </div>
        </div>
      </div>

      {/* Group Filter */}
      <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'var(--qp-bg-medium)', border: '1px solid var(--qp-border)' }}>
        {([
          { key: 'all' as const, label: 'Semua', count: letters.length },
          { key: 'full' as const, label: 'Sambung Penuh', count: fullConnectors.length },
          { key: 'right-only' as const, label: 'Sambung Kanan', count: rightOnlyConnectors.length },
        ]).map(g => (
          <button
            key={g.key}
            type="button"
            className="flex-1 min-h-[44px] flex flex-col items-center justify-center py-2 rounded-lg text-xs font-medium transition-all cursor-pointer"
            style={{
              background: activeGroup === g.key ? 'var(--qp-accent-soft)' : 'transparent',
              color: activeGroup === g.key ? 'var(--qp-text)' : 'var(--qp-text-secondary)',
              border: activeGroup === g.key ? '1px solid var(--qp-accent-border)' : '1px solid transparent',
            }}
            onClick={() => setActiveGroup(g.key)}
          >
            <span>{g.label}</span>
            <span className="text-xs mt-0.5" style={{ color: activeGroup === g.key ? 'var(--qp-gold)' : 'var(--qp-text-muted)' }}>{g.count} huruf</span>
          </button>
        ))}
      </div>

      {/* Right-only connector note */}
      {activeGroup === 'right-only' && (
        <motion.div
          className="rounded-xl p-3 flex items-start gap-2"
          style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)' }}
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Unlink className="h-4 w-4 shrink-0 mt-0.5" style={{ color: '#e11d48' }} />
          <div>
            <div className="text-xs font-semibold" style={{ color: '#e11d48' }}>Tidak sambung ke kiri</div>
            <div className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>
              Huruf ا د ذ ر ز و hanya menyambung ke huruf sebelah kanan (sebelumnya). 
              Bentuk awal dan tengahnya sama dengan bentuk tunggal kerana ia tidak menyambung ke kiri.
            </div>
          </div>
        </motion.div>
      )}

      {/* Letters List */}
      <div className="max-h-96 overflow-y-auto space-y-2 pr-1 qp-scroll">
        {displayedLetters.map((letter, idx) => {
          const isRightOnly = RIGHT_ONLY_LETTERS.has(letter.letter)
          const isExpanded = expandedLetter === letter.id

          return (
            <motion.div
              key={letter.id}
              className="rounded-xl overflow-hidden"
              style={{
                background: 'var(--qp-card-bg)',
                border: `1px solid ${isRightOnly ? 'rgba(239,68,68,0.25)' : 'var(--qp-border)'}`,
              }}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.02 }}
            >
              {/* Letter Header */}
              <button
                type="button"
                className="w-full min-h-[56px] flex items-center justify-between p-3 cursor-pointer"
                onClick={() => setExpandedLetter(isExpanded ? null : letter.id)}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="h-10 w-10 rounded-lg flex items-center justify-center"
                    style={{
                      background: isRightOnly ? 'rgba(239,68,68,0.1)' : 'var(--qp-accent-soft)',
                      border: `1px solid ${isRightOnly ? 'rgba(239,68,68,0.25)' : 'var(--qp-accent-border)'}`,
                    }}
                  >
                    <span className="text-2xl font-arabic" style={{ color: 'var(--qp-gold)', direction: 'rtl' as const }}>
                      {letter.letter}
                    </span>
                  </div>
                  <div className="text-left">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>{letter.name}</span>
                      {isRightOnly && (
                        <span className="px-1.5 py-0.5 rounded-full text-xs font-medium" style={{ background: 'rgba(239,68,68,0.12)', color: '#e11d48', border: '1px solid rgba(239,68,68,0.25)' }}>
                          Tidak sambung ke kiri
                        </span>
                      )}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>
                      {isRightOnly ? 'Sambung kanan sahaja' : 'Sambung kedua-dua belah'}
                    </div>
                  </div>
                </div>
                <motion.div
                  animate={{ rotate: isExpanded ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <ChevronDown className="h-4 w-4" style={{ color: 'var(--qp-text-secondary)' }} />
                </motion.div>
              </button>

              {/* Expanded Forms */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <div className="px-3 pb-3">
                      {/* 4 Forms Grid */}
                      <div className="grid grid-cols-4 gap-1.5 mb-2">
                        {FORM_LABELS.map(form => {
                          const formText = letter.forms[form.key]
                          const audioId = `form-${letter.id}-${form.key}`
                          const isPlaying = playingAudio === audioId

                          return (
                            <motion.button
                              key={form.key}
                              type="button"
                              className="rounded-lg p-2 flex flex-col items-center justify-center gap-1 min-h-[72px] cursor-pointer"
                              style={{
                                background: isPlaying
                                  ? 'var(--qp-accent-soft)'
                                  : 'var(--qp-bg-medium)',
                                border: `1px solid ${isPlaying ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
                              }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => playAudio(letter.name, audioId, 0.8)}
                            >
                              <span
                                className="text-xl font-arabic leading-none"
                                style={{
                                  color: 'var(--qp-gold)',
                                  direction: 'rtl' as const,
                                }}
                              >
                                {formText}
                              </span>
                              <span className="text-xs font-medium" style={{ color: 'var(--qp-text-secondary)' }}>
                                {form.label}
                              </span>
                              {isPlaying && (
                                <Volume2 className="h-2.5 w-2.5" style={{ color: 'var(--qp-gold)' }} />
                              )}
                            </motion.button>
                          )
                        })}
                      </div>

                      {/* Connection Line Visualization */}
                      <div className="rounded-lg p-2.5" style={{ background: 'var(--qp-bg-medium)', border: '1px solid var(--qp-border)' }}>
                        <div className="text-xs font-medium mb-1.5" style={{ color: 'var(--qp-text-secondary)' }}>
                          Contoh sambungan:
                        </div>
                        {isRightOnly ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1">
                              <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'rgba(239,68,68,0.1)', color: '#e11d48' }}>Sebelum</span>
                              <div className="h-px flex-1" style={{ background: 'var(--qp-accent)' }} />
                              <span className="text-sm font-arabic" style={{ color: 'var(--qp-gold)', direction: 'rtl' as const }}>
                                {letter.forms.final}
                              </span>
                              <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--qp-accent-soft)', color: 'var(--qp-gold)' }}>Akhir</span>
                            </div>
                            <div className="text-xs" style={{ color: 'var(--qp-text-muted)' }}>
                              Huruf ini TIDAK menyambung ke huruf selepasnya (ke kiri)
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1">
                              <span className="text-sm font-arabic" style={{ color: 'var(--qp-gold)', direction: 'rtl' as const }}>
                                {letter.forms.initial}
                              </span>
                              <div className="h-px flex-1" style={{ background: 'var(--qp-border)' }} />
                              <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--qp-surface-subtle)', color: 'var(--qp-accent)' }}>Awal</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--qp-surface-subtle)', color: 'var(--qp-accent)' }}>Sebelum</span>
                              <div className="h-px flex-1" style={{ background: 'var(--qp-border)' }} />
                              <span className="text-sm font-arabic" style={{ color: 'var(--qp-gold)', direction: 'rtl' as const }}>
                                {letter.forms.medial}
                              </span>
                              <div className="h-px flex-1" style={{ background: 'var(--qp-border)' }} />
                              <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--qp-surface-subtle)', color: 'var(--qp-accent)' }}>Selepas</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--qp-surface-subtle)', color: 'var(--qp-accent)' }}>Sebelum</span>
                              <div className="h-px flex-1" style={{ background: 'var(--qp-border)' }} />
                              <span className="text-sm font-arabic" style={{ color: 'var(--qp-gold)', direction: 'rtl' as const }}>
                                {letter.forms.final}
                              </span>
                              <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--qp-accent-soft)', color: 'var(--qp-gold)' }}>Akhir</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Right-only warning */}
                      {isRightOnly && (
                        <div className="mt-2 flex items-center gap-1.5 px-2 py-1.5 rounded-lg" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                          <Info className="h-3 w-3 shrink-0" style={{ color: '#e11d48' }} />
                          <span className="text-xs" style={{ color: '#e11d48' }}>
                            Tidak sambung ke kiri — bentuk awal dan tengah sama seperti tunggal
                          </span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )
        })}
      </div>

      {/* Summary Card */}
      <div className="rounded-xl p-3" style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}>
        <div className="flex items-center gap-1.5 mb-2">
          <Info className="h-3.5 w-3.5" style={{ color: 'var(--qp-accent)' }} />
          <span className="text-xs font-semibold" style={{ color: 'var(--qp-accent)' }}>Ringkasan Sambungan</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg p-2.5" style={{ background: 'var(--qp-accent-soft)', border: '1px solid var(--qp-accent-border)' }}>
            <div className="text-xs font-semibold mb-1" style={{ color: 'var(--qp-gold)' }}>Sambung Penuh ({fullConnectors.length})</div>
            <div className="flex flex-wrap gap-0.5">
              {fullConnectors.map(l => (
                <span key={l.id} className="text-sm font-arabic" style={{ color: 'var(--qp-text)', direction: 'rtl' as const }}>{l.letter}</span>
              ))}
            </div>
            <div className="text-xs mt-1" style={{ color: 'var(--qp-text-muted)' }}>4 bentuk berbeza</div>
          </div>
          <div className="rounded-lg p-2.5" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
            <div className="text-xs font-semibold mb-1" style={{ color: '#e11d48' }}>Sambung Kanan ({rightOnlyConnectors.length})</div>
            <div className="flex flex-wrap gap-0.5">
              {rightOnlyConnectors.map(l => (
                <span key={l.id} className="text-sm font-arabic" style={{ color: 'var(--qp-text)', direction: 'rtl' as const }}>{l.letter}</span>
              ))}
            </div>
            <div className="text-xs mt-1" style={{ color: 'var(--qp-text-muted)' }}>Bentuk awal = tunggal</div>
          </div>
        </div>
      </div>
    </div>
  )
}

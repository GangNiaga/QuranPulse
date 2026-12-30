'use client'
import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Volume2, BookOpen, Eye, Palette, ChevronDown, ChevronUp, Star, CheckCircle, Zap, Mic } from 'lucide-react'
import { QURAN_VERSES_PER_BOOK, TAJWID_COLORS, IQRA_BOOKS } from './types'
import { VoiceTajweedEvaluator } from './VoiceTajweedEvaluator'

// === Props ===
interface IqraTajwidReadingViewProps {
  iqraBook: number
  playingAudio: string | null
  playAudio: (text: string, id: string, speed?: number) => void
  audioSpeed: number
  addXp: (amount: number) => void
}

// === Rule name mapping for tooltips ===
const RULE_LABELS: Record<string, string> = {
  fathah: 'Fathah (baris atas)',
  kasrah: 'Kasrah (baris bawah)',
  dhammah: 'Dhammah (baris hadapan)',
  lamJalalah: 'Lam Jalalah (الله)',
  mad: 'Mad (Elongasi)',
  qalqalah: 'Qalqalah (Pantulan)',
  syamsiyyah: 'As-Syamsiyyah (huruf matahari)',
  qamariyyah: 'Al-Qamariyyah (huruf bulan)',
  tasydid: 'Tasydid (Gandaan)',
  izhar: 'Izhar (Jelas)',
  dengung: 'Dengung (Ghunnah)',
  wakaf: 'Wakaf (Berhenti)',
}

// === Color legend items ===
const LEGEND_ITEMS = [
  { key: 'dengung', emoji: '', color: TAJWID_COLORS.dengung.color, label: 'Dengung (Ghunnah)', desc: 'Idgham, Ikhfa\', Iqlab' },
  { key: 'qalqalah', emoji: '', color: TAJWID_COLORS.qalqalah.color, label: 'Qalqalah', desc: 'Pantulan' },
  { key: 'mad', emoji: '', color: TAJWID_COLORS.mad.color, label: 'Mad (Elongasi)', desc: 'Panjang bacaan' },
  { key: 'tasydid', emoji: '', color: TAJWID_COLORS.tasydid.color, label: 'Tasydid (Gandaan)', desc: 'Shaddah' },
  { key: 'lamJalalah', emoji: '', color: TAJWID_COLORS.lamJalalah.color, label: 'Lam Jalalah', desc: 'اللّٰه' },
  { key: 'izhar', emoji: '', color: TAJWID_COLORS.izhar.color, label: 'Izhar (Jelas)', desc: 'Sebutan jelas' },
] as const

// === Render colored verse with individual character coloring ===
function renderColoredVerse(
  verse: string,
  highlights: Array<{ from: number; to: number; rule: string; color?: string }>,
  onCharTap: (rule: string) => void
) {
  const chars = [...verse]
  return chars.map((char, i) => {
    const highlight = highlights.find(h => i >= h.from && i < h.to)
    const color = highlight?.color || 'var(--qp-text, #ffffff)'
    const rule = highlight?.rule || ''
    return (
      <span
        key={i}
        style={{ color, transition: 'color 0.2s', cursor: highlight ? 'pointer' : 'default' }}
        onClick={() => highlight && onCharTap(rule)}
        title={highlight ? RULE_LABELS[rule] || rule : undefined}
      >
        {char}
      </span>
    )
  })
}

// === Main Component ===
export function IqraTajwidReadingView({
  iqraBook,
  playingAudio,
  playAudio,
  audioSpeed,
  addXp,
}: IqraTajwidReadingViewProps) {
  const [showLegend, setShowLegend] = useState(true)
  const [practicedVerses, setPracticedVerses] = useState<Set<string>>(new Set())
  const [tooltipRule, setTooltipRule] = useState<string | null>(null)
  const [evaluatorVerse, setEvaluatorVerse] = useState<{ text: string; surah: string } | null>(null)

  const verses = QURAN_VERSES_PER_BOOK[iqraBook] || []
  const bookInfo = IQRA_BOOKS.find(b => b.id === iqraBook)

  // Handle character tap for tooltip
  const handleCharTap = (rule: string) => {
    setTooltipRule(rule)
    setTimeout(() => setTooltipRule(null), 2000)
  }

  // Mark verse as practiced
  const togglePracticed = (verseKey: string) => {
    setPracticedVerses(prev => {
      const next = new Set(prev)
      if (next.has(verseKey)) {
        next.delete(verseKey)
      } else {
        next.add(verseKey)
        addXp(10)
      }
      return next
    })
  }

  return (
    <div className="flex flex-col gap-4 pb-10">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--qp-accent-soft)' }}>
            <Eye className="h-4 w-4" style={{ color: 'var(--qp-accent)' }} />
          </div>
          <div>
            <div className="text-xs font-semibold" style={{ color: 'var(--qp-text)' }}>Bacaan Tajwid Berwarna</div>
            <div className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>{bookInfo?.title} — {bookInfo?.desc}</div>
          </div>
        </div>
        <button
          type="button"
          className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer"
          style={{
            background: showLegend ? 'var(--qp-accent-soft)' : 'var(--qp-card-bg)',
            border: `1px solid ${showLegend ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
            color: showLegend ? 'var(--qp-gold)' : 'var(--qp-text-secondary)',
          }}
          onClick={() => setShowLegend(!showLegend)}
        >
          <Palette className="h-3.5 w-3.5" />
          Tajwid Legend
          {showLegend ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>
      </div>

      {/* Active Tooltip */}
      <AnimatePresence>
        {tooltipRule && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl text-xs font-medium shadow-lg"
            style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-accent-border)', color: 'var(--qp-text)' }}
          >
            <span style={{ color: 'var(--qp-gold)' }}>Hukum:</span> {RULE_LABELS[tooltipRule] || tooltipRule}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Color Legend */}
      <AnimatePresence>
        {showLegend && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="rounded-xl p-3" style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}>
              <div className="flex items-center gap-1.5 mb-2">
                <Palette className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} />
                <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>Panduan Warna Tajwid</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {LEGEND_ITEMS.map(item => (
                  <div key={item.key} className="flex items-center gap-2 px-2 py-1.5 rounded-lg" style={{ background: `${item.color}12`, border: `1px solid ${item.color}25` }}>
                    <div className="h-3 w-3 rounded-full shrink-0" style={{ background: item.color }} />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate" style={{ color: item.color }}>{item.label}</div>
                      <div className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-2 text-xs text-center" style={{ color: 'var(--qp-text-muted)' }}>
                Ketik huruf berwarna untuk lihat hukum tajwid
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Voice Text Matching Helper Section */}
      <div className="my-2">
        <VoiceTajweedEvaluator
          expectedText={evaluatorVerse?.text || verses[0]?.verse || 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'}
          title={
            evaluatorVerse
              ? `Semakan Padanan Teks Bacaan — ${evaluatorVerse.surah}`
              : 'Semakan Padanan Teks Bacaan (Bukan Penilaian Tajwid Akustik)'
          }
          subtitle="Bantuan semakan padanan teks suara (ASR) — bukan penilaian tajwid akustik. Sila bertalaqqi bersama guru bertauliah."
          onAddXp={addXp}
        />
      </div>

      {/* Verses */}
      <div className="space-y-3">
        {verses.map((v, idx) => {
          const verseKey = `${iqraBook}-${idx}`
          const isPracticed = practicedVerses.has(verseKey)
          const isPlaying = playingAudio === `tajwid-reading-${verseKey}`
          const isEvaluated = evaluatorVerse?.text === v.verse

          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08 }}
              className="rounded-xl p-4"
              style={{
                background: 'var(--qp-card-bg)',
                border: `1px solid ${isEvaluated ? 'rgba(168,85,247,0.45)' : isPracticed ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
              }}
            >
              {/* Verse number & Surah ref */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5">
                  <div className="h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: 'var(--qp-accent-soft)', color: 'var(--qp-accent)' }}>
                    {idx + 1}
                  </div>
                  <div className="flex items-center gap-1">
                    <BookOpen className="h-3 w-3" style={{ color: 'var(--qp-text-muted)' }} />
                    <span className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>{v.surah}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {/* Uji ASR button */}
                  <button
                    type="button"
                    className="min-h-[40px] flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer"
                    style={{
                      background: isEvaluated ? 'rgba(139,92,246,0.2)' : 'rgba(139,92,246,0.1)',
                      border: '1px solid rgba(139,92,246,0.35)',
                      color: '#7c3aed',
                    }}
                    onClick={() => {
                      setEvaluatorVerse({ text: v.verse, surah: v.surah })
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                  >
                    <Mic className="h-3.5 w-3.5" />
                    {isEvaluated ? 'Sedang Dinilai' : 'Nilaikan Suara (ASR)'}
                  </button>
                  {/* Practiced button */}
                  <button
                    type="button"
                    className="min-h-[40px] flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer"
                    style={{
                      background: isPracticed ? 'var(--qp-emerald-soft)' : 'var(--qp-bg-medium)',
                      border: `1px solid ${isPracticed ? 'var(--qp-emerald-border)' : 'var(--qp-border)'}`,
                      color: isPracticed ? 'var(--qp-emerald-text)' : 'var(--qp-text-secondary)',
                    }}
                    onClick={() => togglePracticed(verseKey)}
                  >
                    {isPracticed ? <CheckCircle className="h-3.5 w-3.5" /> : <Star className="h-3.5 w-3.5" />}
                    {isPracticed ? 'Dilatih' : 'Tandai Latih'}
                  </button>
                  {/* Listen button */}
                  <button
                    type="button"
                    className="min-h-[40px] flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer"
                    style={{
                      background: isPlaying ? 'var(--qp-accent-soft)' : 'var(--qp-bg-medium)',
                      border: `1px solid ${isPlaying ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
                      color: isPlaying ? 'var(--qp-gold)' : 'var(--qp-text-secondary)',
                    }}
                    onClick={() => playAudio(v.verse, `tajwid-reading-${verseKey}`, audioSpeed)}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Dengar
                  </button>
                </div>
              </div>

              {/* Arabic text with color-coded tajwid */}
              <div className="rounded-lg p-3 text-center mb-3" style={{ background: 'var(--qp-bg-medium)', border: '1px solid var(--qp-border)', direction: 'rtl' as const }}>
                <div className="text-2xl leading-loose font-arabic">
                  {v.tajwidHighlight
                    ? renderColoredVerse(v.verse, v.tajwidHighlight, handleCharTap)
                    : <span style={{ color: 'var(--qp-text)' }}>{v.verse}</span>
                  }
                </div>
              </div>

              {/* Translation */}
              <div className="px-1">
                <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-text-secondary)' }}>
                  {v.translation}
                </p>
              </div>

              {/* Tajwid rules found in this verse */}
              {v.tajwidHighlight && v.tajwidHighlight.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2.5 pt-2.5" style={{ borderTop: '1px solid var(--qp-border)' }}>
                  <span className="text-xs uppercase tracking-wide mr-1" style={{ color: 'var(--qp-text-muted)' }}>Hukum:</span>
                  {[...new Set(v.tajwidHighlight.map(h => h.rule))].map((rule, rIdx) => {
                    const ruleColor = v.tajwidHighlight?.find(h => h.rule === rule)?.color || 'var(--qp-accent)'
                    return (
                      <span
                        key={rIdx}
                        className="px-2 py-0.5 rounded-full text-xs font-medium"
                        style={{ background: `${ruleColor}15`, border: `1px solid ${ruleColor}30`, color: ruleColor }}
                      >
                        {RULE_LABELS[rule] || rule}
                      </span>
                    )
                  })}
                </div>
              )}

              {/* XP indicator for practiced */}
              {isPracticed && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center gap-1 mt-2"
                >
                  <Zap className="h-3 w-3" style={{ color: 'var(--qp-gold)' }} />
                  <span className="text-xs font-medium" style={{ color: 'var(--qp-gold)' }}>+10 XP</span>
                </motion.div>
              )}
            </motion.div>
          )
        })}
      </div>

      {/* Empty state */}
      {verses.length === 0 && (
        <div className="rounded-xl p-8 text-center" style={{ background: 'var(--qp-card-bg)', border: '1px solid var(--qp-border)' }}>
          <BookOpen className="h-8 w-8 mx-auto mb-2" style={{ color: 'var(--qp-text-muted)' }} />
          <p className="text-xs" style={{ color: 'var(--qp-text-secondary)' }}>Tiada ayat untuk buku ini</p>
        </div>
      )}
    </div>
  )
}



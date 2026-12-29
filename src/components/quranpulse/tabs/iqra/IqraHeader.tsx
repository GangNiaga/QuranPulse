'use client'
import React from 'react'
import { motion } from 'framer-motion'
import { BookOpen, Brain, Target, GraduationCap, Flame, Zap, User, Smile, Gauge } from 'lucide-react'
import type { IqraSubTab } from './types'

interface IqraHeaderProps {
  subTab: IqraSubTab
  setSubTab: (tab: IqraSubTab) => void
  learningMode: 'kids' | 'adult'
  setLearningMode: (mode: 'kids' | 'adult') => void
  streak: number
  xp: number
  playingAudio: string | null
  audioSpeed: number
  setAudioSpeed: (speed: number) => void
}

const SUB_TABS: { key: IqraSubTab; label: string; icon: React.ReactNode }[] = [
  { key: 'belajar', label: 'Belajar', icon: <BookOpen className="h-4 w-4" /> },
  { key: 'latihan', label: 'Latihan', icon: <Brain className="h-4 w-4" /> },
  { key: 'tajwid', label: 'Tajwid', icon: <Target className="h-4 w-4" /> },
  { key: 'hafazan', label: 'Hafazan', icon: <GraduationCap className="h-4 w-4" /> },
]

export function IqraHeader({
  subTab, setSubTab,
  learningMode, setLearningMode,
  streak, xp,
  playingAudio,
  audioSpeed, setAudioSpeed,
}: IqraHeaderProps) {
  return (
    <div className="px-4 pt-2.5 pb-2 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h2 className="text-lg font-bold" style={{ color: 'var(--qp-text, #ffffff)' }}>
              Belajar Iqra &amp; Tajwid
            </h2>
            {playingAudio && (
              <motion.span
                className="inline-block h-2 w-2 rounded-full bg-[#d4af37]"
                animate={{ opacity: [0.3, 1, 0.3], scale: [0.9, 1.2, 0.9] }}
                transition={{ type: 'tween', duration: 1.2, repeat: Infinity }}
              />
            )}
          </div>
          <p className="text-xs text-zinc-400">
            Siri Iqra 1–6, Makhraj huruf &amp; asas tajwid
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl border border-[#d4af37]/25 bg-[#d4af37]/10">
            <Flame className="h-3.5 w-3.5 text-[#d4af37]" />
            <span className="text-xs font-bold text-[#d4af37]">{streak}</span>
          </div>
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl border border-white/10 bg-zinc-900">
            <Zap className="h-3.5 w-3.5 text-amber-300" />
            <span className="text-xs font-bold text-zinc-200">{xp}</span>
          </div>
        </div>
      </div>

      {/* Mode & Audio Speed Row (>= 44px touch targets, SVG icons, zero emojis) */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex gap-1.5">
          <button
            type="button"
            className={`flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors cursor-pointer ${
              learningMode === 'kids'
                ? 'border-[#d4af37]/45 bg-[#d4af37]/15 text-[#d4af37]'
                : 'border-white/10 bg-[#0a0a0a] text-zinc-400 hover:text-zinc-200'
            }`}
            onClick={() => setLearningMode('kids')}
          >
            <Smile className="h-3.5 w-3.5" /> Kanak-kanak
          </button>
          <button
            type="button"
            className={`flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors cursor-pointer ${
              learningMode === 'adult'
                ? 'border-[#d4af37]/45 bg-[#d4af37]/15 text-[#d4af37]'
                : 'border-white/10 bg-[#0a0a0a] text-zinc-400 hover:text-zinc-200'
            }`}
            onClick={() => setLearningMode('adult')}
          >
            <User className="h-3.5 w-3.5" /> Dewasa
          </button>
        </div>

        <div className="flex items-center gap-1">
          <Gauge className="h-3.5 w-3.5 text-zinc-500 mr-0.5" aria-hidden="true" />
          {[
            { label: '0.6x', speed: 0.6, tip: 'Perlahan' },
            { label: '1.0x', speed: 1.0, tip: 'Biasa' },
            { label: '1.3x', speed: 1.3, tip: 'Pantas' },
          ].map((s) => {
            const active = Math.abs(audioSpeed - s.speed) < 0.01
            return (
              <button
                key={s.speed}
                type="button"
                className={`min-h-[44px] min-w-[44px] rounded-xl border px-2 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#d4af37]/45 bg-[#d4af37]/15 text-[#d4af37]'
                    : 'border-white/10 bg-[#0a0a0a] text-zinc-400 hover:text-zinc-200'
                }`}
                onClick={() => setAudioSpeed(s.speed)}
                title={s.tip}
              >
                {s.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Sub-tab Navigation (>= 44px touch targets) */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl border border-white/10 bg-[#0a0a0a] p-1">
        {SUB_TABS.map((tab) => {
          const active = subTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              className={`flex min-h-[44px] items-center justify-center gap-1 rounded-xl px-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border border-[#d4af37]/45 bg-[#d4af37]/15 text-[#d4af37]'
                  : 'border border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
              onClick={() => setSubTab(tab.key)}
            >
              {tab.icon}
              <span className="truncate">{tab.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

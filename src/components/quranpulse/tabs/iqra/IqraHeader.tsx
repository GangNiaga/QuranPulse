'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { BookOpen, Target, Users, Flame, Zap, User, Smile, Gauge } from 'lucide-react'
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

const PRIMARY_SUB_TABS: Array<{
  key: 'belajar' | 'tajwid' | 'kelas'
  label: string
  icon: React.ReactNode
  matches: IqraSubTab[]
}> = [
  {
    key: 'belajar',
    label: 'Buku Iqra',
    icon: <BookOpen className="h-4 w-4" />,
    matches: ['belajar', 'connected', 'stroke'],
  },
  {
    key: 'tajwid',
    label: 'Latihan Tajwid',
    icon: <Target className="h-4 w-4" />,
    matches: ['tajwid', 'latihan', 'hafazan'],
  },
  {
    key: 'kelas',
    label: 'Kelas Mengaji',
    icon: <Users className="h-4 w-4" />,
    matches: ['kelas'],
  },
]

export function IqraHeader({
  subTab,
  setSubTab,
  learningMode,
  setLearningMode,
  streak,
  xp,
  playingAudio,
  audioSpeed,
  setAudioSpeed,
}: IqraHeaderProps) {
  return (
    <div className="px-4 pt-2.5 pb-2 space-y-2.5">
      {/* Compact Header Row */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h2
              className="text-lg font-bold tracking-tight"
              style={{ color: 'var(--qp-text, #f4f4f5)' }}
            >
              Belajar Iqra &amp; Tajwid
            </h2>
            {playingAudio && (
              <motion.span
                className="inline-block h-2 w-2 rounded-full"
                style={{ background: 'var(--qp-gold, #d4af37)' }}
                animate={{ opacity: [0.3, 1, 0.3], scale: [0.9, 1.2, 0.9] }}
                transition={{ type: 'tween', duration: 1.2, repeat: Infinity }}
              />
            )}
          </div>
          <p
            className="text-xs leading-relaxed"
            style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
          >
            Siri Iqra 1–6, Makhraj huruf, asas tajwid &amp; kelas mengaji
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="qp-tabular flex items-center gap-1 px-2.5 py-1 rounded-xl border"
            style={{
              background: 'color-mix(in srgb, var(--qp-gold, #d4af37) 14%, var(--qp-card-bg, #0a0a0a))',
              borderColor: 'color-mix(in srgb, var(--qp-gold, #d4af37) 35%, transparent)',
              color: 'var(--qp-gold, #d4af37)',
            }}
          >
            <Flame className="h-3.5 w-3.5" />
            <span className="text-xs font-bold">{streak}</span>
          </div>
          <div
            className="qp-tabular flex items-center gap-1 px-2.5 py-1 rounded-xl border"
            style={{
              background: 'var(--qp-card-bg, #0a0a0a)',
              borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
              color: 'var(--qp-text, #f4f4f5)',
            }}
          >
            <Zap className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold, #d4af37)' }} />
            <span className="text-xs font-bold">{xp}</span>
          </div>
        </div>
      </div>

      {/* 3 Clean Primary Sub-Nav Pills: Buku Iqra · Latihan Tajwid · Kelas Mengaji */}
      <div
        role="tablist"
        aria-label="Bahagian Belajar"
        className="glass-v7 grid grid-cols-3 gap-1.5 rounded-2xl border p-1"
        style={{
          background: 'var(--qp-card-bg, #0a0a0a)',
          borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
        }}
      >
        {PRIMARY_SUB_TABS.map((tab) => {
          const active = tab.matches.includes(subTab)
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(tab.key)}
              className="qp-press flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-semibold cursor-pointer"
              style={{
                transition: 'all 180ms var(--ease-out, cubic-bezier(0.23, 1, 0.32, 1))',
                background: active
                  ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, transparent)'
                  : 'transparent',
                borderColor: active
                  ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 52%, transparent)'
                  : 'transparent',
                color: active
                  ? 'var(--qp-gold, #d4af37)'
                  : 'var(--qp-text-secondary, #a1a1aa)',
              }}
            >
              <span className="shrink-0">{tab.icon}</span>
              <span className="truncate">{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Mode & Audio Speed Row (>= 44px touch targets, >= 12px font, SVG icons only) */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex gap-1.5">
          {[
            { id: 'kids' as const, label: 'Kanak-kanak', icon: <Smile className="h-3.5 w-3.5" /> },
            { id: 'adult' as const, label: 'Dewasa', icon: <User className="h-3.5 w-3.5" /> },
          ].map((mode) => {
            const active = learningMode === mode.id
            return (
              <button
                key={mode.id}
                type="button"
                aria-pressed={active}
                className="qp-press flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium cursor-pointer"
                style={{
                  transition: 'all 180ms var(--ease-out, cubic-bezier(0.23, 1, 0.32, 1))',
                  background: active
                    ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, var(--qp-card-bg, #0a0a0a))'
                    : 'var(--qp-card-bg, #0a0a0a)',
                  borderColor: active
                    ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 50%, transparent)'
                    : 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                  color: active
                    ? 'var(--qp-gold, #d4af37)'
                    : 'var(--qp-text-secondary, #a1a1aa)',
                }}
                onClick={() => setLearningMode(mode.id)}
              >
                {mode.icon} {mode.label}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-1">
          <Gauge
            className="h-3.5 w-3.5 mr-0.5"
            style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
            aria-hidden="true"
          />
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
                aria-pressed={active}
                className="qp-press qp-tabular min-h-[44px] min-w-[44px] rounded-xl border px-2 text-xs font-medium cursor-pointer"
                style={{
                  transition: 'all 180ms var(--ease-out, cubic-bezier(0.23, 1, 0.32, 1))',
                  background: active
                    ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, var(--qp-card-bg, #0a0a0a))'
                    : 'var(--qp-card-bg, #0a0a0a)',
                  borderColor: active
                    ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 50%, transparent)'
                    : 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                  color: active
                    ? 'var(--qp-gold, #d4af37)'
                    : 'var(--qp-text-secondary, #a1a1aa)',
                }}
                onClick={() => setAudioSpeed(s.speed)}
                title={s.tip}
              >
                {s.label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

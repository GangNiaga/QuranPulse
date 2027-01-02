'use client'

import React, { useMemo } from 'react'
import {
  computePulseRingTimings,
  generateWaveformBars,
} from '@/lib/audio-waveform'

export type AudioWaveformSize = 'xs' | 'sm' | 'md' | 'lg'

export interface AudioWaveformProps {
  /** Whether audio is actively playing */
  active: boolean
  /** Gentle wave while buffering/fetching audio */
  loading?: boolean
  /** Number of vertical equalizer bars */
  bars?: number
  /** Visual scale preset */
  size?: AudioWaveformSize
  /** Primary bar color (defaults to Beta7 gold accent) */
  color?: string
  /** Muted color for unplayed bars when progress is provided */
  mutedColor?: string
  /** Playback speed multiplier (0.5 - 2.0) */
  speed?: number
  /** Stable seed so each verse or Iqra lesson has a unique organic silhouette */
  seed?: string
  /** Optional 0..1 playback progress to highlight played portion */
  progress?: number
  /** Accessible label for screen readers (hidden when purely decorative) */
  ariaLabel?: string
  className?: string
  testId?: string
}

const SIZE_CONFIG: Record<
  AudioWaveformSize,
  { heightClass: string; barWidthClass: string; gapClass: string }
> = {
  xs: { heightClass: 'h-3.5', barWidthClass: 'w-[2px]', gapClass: 'gap-[2px]' },
  sm: { heightClass: 'h-4', barWidthClass: 'w-[2.5px]', gapClass: 'gap-[2.5px]' },
  md: { heightClass: 'h-6', barWidthClass: 'w-[3px]', gapClass: 'gap-[3px]' },
  lg: { heightClass: 'h-7', barWidthClass: 'w-[3px]', gapClass: 'gap-[3px]' },
}

/**
 * Smooth, GPU-composited audio waveform equalizer for Quran recitation & Iqra' lessons.
 * Uses Beta7 `--qp-*` tokens and respects `prefers-reduced-motion`.
 */
export function AudioWaveform({
  active,
  loading = false,
  bars = 5,
  size = 'sm',
  color = 'var(--qp-gold, #d4af37)',
  mutedColor = 'var(--qp-border, rgba(255,255,255,0.16))',
  speed = 1.0,
  seed = 'quranpulse',
  progress,
  ariaLabel,
  className = '',
  testId = 'audio-waveform',
}: AudioWaveformProps) {
  const barSpecs = useMemo(
    () => generateWaveformBars(bars, seed, { speed, loading }),
    [bars, seed, speed, loading]
  )
  const dims = SIZE_CONFIG[size]
  const isAnimating = active || loading
  const hasProgress = typeof progress === 'number' && Number.isFinite(progress) && progress > 0

  return (
    <span
      data-testid={testId}
      data-active={active ? 'true' : 'false'}
      data-loading={loading ? 'true' : 'false'}
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      className={`inline-flex items-center justify-center ${dims.heightClass} ${dims.gapClass} select-none ${className}`}
    >
      {barSpecs.map((bar) => {
        const barRatio = barSpecs.length <= 1 ? 0 : bar.index / (barSpecs.length - 1)
        const isPlayed = hasProgress ? barRatio <= (progress ?? 0) : active || loading
        const barColor = isPlayed ? color : mutedColor
        const restingScale = active ? bar.maxScale : Math.max(0.22, bar.minScale)

        return (
          <span
            key={bar.index}
            className={`inline-block h-full ${dims.barWidthClass} rounded-full origin-center ${
              isAnimating ? 'animate-pulse motion-reduce:animate-none' : 'transition-transform duration-200'
            }`}
            style={{
              backgroundColor: barColor,
              transform: `scaleY(${isAnimating ? bar.maxScale : restingScale})`,
              opacity: isAnimating ? 0.92 : active ? 0.95 : 0.45,
              animationDuration: isAnimating ? `${bar.durationMs}ms` : undefined,
              animationDelay: isAnimating ? `${Math.abs(bar.delayMs)}ms` : undefined,
            }}
          />
        )
      })}
    </span>
  )
}

export interface AudioPulseRingProps {
  active: boolean
  color?: string
  speed?: number
  rounded?: 'full' | 'xl' | 'lg' | 'none'
  subtle?: boolean
  className?: string
  testId?: string
}

const ROUNDED_MAP: Record<NonNullable<AudioPulseRingProps['rounded']>, string> = {
  full: 'rounded-full',
  xl: 'rounded-xl',
  lg: 'rounded-lg',
  none: 'rounded-none',
}

/**
 * Dual concentric acoustic pulse rings for active play buttons and verse medallions.
 */
export function AudioPulseRing({
  active,
  color = 'var(--qp-gold, #d4af37)',
  speed = 1.0,
  rounded = 'full',
  subtle = false,
  className = '',
  testId = 'audio-pulse-ring',
}: AudioPulseRingProps) {
  const timings = useMemo(() => computePulseRingTimings(speed), [speed])

  if (!active) return null

  const radiusClass = ROUNDED_MAP[rounded]

  return (
    <span
      data-testid={testId}
      data-active="true"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 ${radiusClass} ${className}`}
    >
      <span
        className={`absolute inset-0 ${radiusClass} animate-ping motion-reduce:animate-none`}
        style={{
          border: `1.5px solid ${color}`,
          opacity: subtle ? 0.35 : 0.55,
          animationDuration: `${timings.durationMs}ms`,
        }}
      />
      <span
        className={`absolute inset-0 ${radiusClass} animate-pulse motion-reduce:animate-none`}
        style={{
          border: `1.5px solid ${color}`,
          opacity: subtle ? 0.4 : 0.65,
          animationDuration: `${timings.durationMs}ms`,
          animationDelay: `${timings.secondRingDelayMs}ms`,
        }}
      />
    </span>
  )
}

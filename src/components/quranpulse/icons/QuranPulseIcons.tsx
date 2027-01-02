'use client'

import React from 'react'
import type { QpActiveTab, QpIbadahToolKey, QpIconId } from '@/lib/icon-system'

export interface QpIconProps {
  size?: number
  className?: string
  active?: boolean
  style?: React.CSSProperties
}

const STROKE = 1.75

/**
 * Logo QuranPulse: Oktagram Rub el Hizb membingkai sayap Mushaf terbuka & gelombang nadi 5-puncak.
 */
export function QpLogoIcon({ size = 24, className = '', active = false, style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" fillOpacity={active ? 0.18 : 0.08} stroke="currentColor" strokeWidth={STROKE} />
      <rect x="5" y="5" width="14" height="14" rx="2" transform="rotate(45 12 12)" fill="currentColor" fillOpacity={active ? 0.14 : 0.06} stroke="currentColor" strokeWidth={STROKE} />
      <path d="M6.5 12H8.8L10.2 9.2L12 15.2L13.8 10L15.1 12H17.5" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    </svg>
  )
}

/**
 * Utama (Home): Pointed Mihrab arch with a subtle horizon pulse-wave across the base.
 */
export function QpHomeIcon({ size = 20, className = '', active = false, style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <path
        d="M4.5 19.5V11.2C4.5 7.4 8.2 4.6 12 2.8C15.8 4.6 19.5 7.4 19.5 11.2V19.5"
        fill="currentColor"
        fillOpacity={active ? 0.18 : 0.06}
        stroke="currentColor"
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 6.6L12.7 8.3L14.4 9L12.7 9.7L12 11.4L11.3 9.7L9.6 9L11.3 8.3L12 6.6Z"
        fill="currentColor"
        fillOpacity={active ? 0.9 : 0.55}
      />
      <path
        d="M3 16.5H7.6L9.5 13.8L12 19L14.3 14.8L16 16.5H21"
        stroke="currentColor"
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * Quran: Open Mushaf pages with a 3-bar tilawah pulse-wave rising from the spine.
 */
export function QpQuranIcon({ size = 20, className = '', active = false, style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <path
        d="M2.8 8.2C5.6 7.2 8.9 7.8 12 9.8C15.1 7.8 18.4 7.2 21.2 8.2V19C18.4 18 15.1 18.6 12 20.5C8.9 18.6 5.6 18 2.8 19V8.2Z"
        fill="currentColor"
        fillOpacity={active ? 0.18 : 0.06}
        stroke="currentColor"
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M12 9.8V20.5" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
      <path d="M5.8 12.2H8.8M15.2 12.2H18.2" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.6" strokeLinecap="round" />
      <path d="M9.4 5.8V4.2M12 6.2V2.6M14.6 5.8V4.2" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
    </svg>
  )
}

/**
 * Ustaz AI: 5-bar harmonic voice pulse-wave crowned with a 4-point Rub el Hizb wisdom star.
 */
export function QpUstazAiIcon({ size = 20, className = '', active = false, style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      {active && <circle cx="11.5" cy="13" r="8.5" fill="currentColor" fillOpacity="0.14" />}
      <path
        d="M3.8 11.2V14.8M7.6 8.2V17.8M11.4 5.6V20.4M15.2 8.8V17.2M19 11.4V14.6"
        stroke="currentColor"
        strokeWidth={STROKE + 0.15}
        strokeLinecap="round"
      />
      <path
        d="M18.6 2.8L19.4 4.8L21.4 5.6L19.4 6.4L18.6 8.4L17.8 6.4L15.8 5.6L17.8 4.8L18.6 2.8Z"
        fill="currentColor"
      />
    </svg>
  )
}

/**
 * Ibadah: Crescent moon cradling a 4-point star above a prayer-time pulse arc.
 */
export function QpIbadahIcon({ size = 20, className = '', active = false, style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <path
        d="M14.8 14.4A6.1 6.1 0 0 1 9.6 4.4A6.9 6.9 0 1 0 18.6 13.6A6.2 6.2 0 0 1 14.8 14.4Z"
        fill="currentColor"
        fillOpacity={active ? 0.2 : 0.07}
        stroke="currentColor"
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16.8 4.5L17.5 6.2L19.2 6.9L17.5 7.6L16.8 9.3L16.1 7.6L14.4 6.9L16.1 6.2L16.8 4.5Z"
        fill="currentColor"
      />
      <path
        d="M4.2 20H9.2L10.8 18.1L12.6 21.1L14.2 19.3L15.5 20H19.8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * Iqra: Open Iqra primer tablet featuring stylized Alif-Ba calligraphic strokes and makhraj wave.
 */
export function QpIqraIcon({ size = 20, className = '', active = false, style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <rect
        x="3.5"
        y="3.8"
        width="17"
        height="13.4"
        rx="2.8"
        fill="currentColor"
        fillOpacity={active ? 0.18 : 0.06}
        stroke="currentColor"
        strokeWidth={STROKE}
      />
      <path d="M16.2 7.2V13.4" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
      <path d="M7.4 10.6C7.4 12.6 9.1 13.4 11 13.4C12.3 13.4 13.2 12.7 13.2 11.4" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
      <circle cx="10.4" cy="15.1" r="0.95" fill="currentColor" />
      <path d="M5.5 20.4C7.5 19 9.5 21.6 12 20.2C14.5 18.8 16.5 21.6 18.5 20.2" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
    </svg>
  )
}

/* ──────────────── 12 Ibadah Hub Icons ──────────────── */

export function QpPrayerIcon({ size = 20, className = '', style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <path d="M5 18.5V11C5 7.4 8.5 4.8 12 3C15.5 4.8 19 7.4 19 11V18.5" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="11.5" r="2.6" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={STROKE} />
      <path d="M12 6.5V7.3M15.8 8.2L15.1 8.8M8.2 8.2L8.9 8.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M3.5 18.5H8.8L10.4 16.5L12 20L13.6 17.2L15 18.5H20.5" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function QpTrackerIcon({ size = 20, className = '', style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <rect x="3.5" y="4" width="17" height="16" rx="3" fill="currentColor" fillOpacity="0.07" stroke="currentColor" strokeWidth={STROKE} />
      <path d="M7 16V13.5M9.5 16V12M12 16V10.5M14.5 16V12.5M17 16V11.5" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
      <path d="M8.5 8.3L10.8 10.3L15.8 6.4" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function QpQiblaIcon({ size = 20, className = '', style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <circle cx="12" cy="12" r="8.8" fill="currentColor" fillOpacity="0.07" stroke="currentColor" strokeWidth={STROKE} />
      <path d="M15.8 8.2L13.5 13.5L8.2 15.8L10.5 10.5L15.8 8.2Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth={STROKE} strokeLinejoin="round" />
      <circle cx="12" cy="12" r="1.15" fill="currentColor" />
      <path d="M12 3.2V4.8M12 19.2V20.8M3.2 12H4.8M19.2 12H20.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

export function QpTasbihIcon({ size = 20, className = '', style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <path d="M12 2.8V5.6" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
      <circle cx="12" cy="6.6" r="1.5" fill="currentColor" />
      <circle cx="16.2" cy="8.4" r="1.35" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="18" cy="12.6" r="1.35" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="16.2" cy="16.8" r="1.35" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="18.6" r="1.5" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="7.8" cy="16.8" r="1.35" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="6" cy="12.6" r="1.35" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="7.8" cy="8.4" r="1.35" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9.6 12.6H10.8L11.7 10.9L12.7 14.2L13.5 12.6H14.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function QpAmalanIcon({ size = 20, className = '', style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <rect x="6.5" y="6.5" width="11" height="11" rx="1.6" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth={STROKE} />
      <rect x="6.5" y="6.5" width="11" height="11" rx="1.6" transform="rotate(45 12 12)" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth={STROKE} />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
    </svg>
  )
}

export function QpTahlilIcon({ size = 20, className = '', style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <path d="M12 20.2C12 20.2 4.2 15.2 4.2 9.4C4.2 6.7 6.3 4.8 8.8 4.8C10.3 4.8 11.4 5.6 12 6.6C12.6 5.6 13.7 4.8 15.2 4.8C17.7 4.8 19.8 6.7 19.8 9.4C19.8 15.2 12 20.2 12 20.2Z" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7.6 11.8H9.8L11.1 9.5L12.7 14.1L14 11.8H16.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function QpHadithIcon({ size = 20, className = '', style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <path d="M5.5 4.2H17.2C18.3 4.2 19.2 5.1 19.2 6.2V19.6H7.2C6.2 19.6 5.5 18.9 5.5 17.9V4.2Z" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth={STROKE} strokeLinejoin="round" />
      <path d="M5.5 17.2C5.5 16.3 6.2 15.6 7.2 15.6H19.2" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
      <path d="M12.4 7.6L13.1 9.2L14.7 9.9L13.1 10.6L12.4 12.2L11.7 10.6L10.1 9.9L11.7 9.2L12.4 7.6Z" fill="currentColor" />
      <path d="M9.5 13.4H15.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

export function QpKhutbahIcon({ size = 20, className = '', style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <path d="M7.5 6.8C8.8 5.4 10.3 4.8 12 4.8C13.7 4.8 15.2 5.4 16.5 6.8" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" />
      <path d="M9.5 9C10.2 8.2 11 7.8 12 7.8C13 7.8 13.8 8.2 14.5 9" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" />
      <path d="M7.5 20V13.2L12 10.5L16.5 13.2V20H7.5Z" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth={STROKE} strokeLinejoin="round" />
      <path d="M4.5 20H19.5M10.2 16.2H13.8" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
    </svg>
  )
}

export function QpMusafirIcon({ size = 20, className = '', style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <circle cx="6" cy="17.5" r="2.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth={STROKE} />
      <circle cx="18" cy="7" r="2.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth={STROKE} />
      <path d="M8 16.5C11.5 16.5 9.5 10.2 13.2 9.2L15.8 7.8" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
      <path d="M8.8 7.8A3.2 3.2 0 0 1 6.2 4A3.5 3.5 0 1 0 10.6 8.2A3.2 3.2 0 0 1 8.8 7.8Z" fill="currentColor" fillOpacity="0.85" />
    </svg>
  )
}

export function QpQadhaIcon({ size = 20, className = '', style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <rect x="3.8" y="5.2" width="16.4" height="14.8" rx="3" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth={STROKE} />
      <path d="M8 3.2V6.2M16 3.2V6.2M4 9.5H20" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
      <path d="M8.8 14.5L11 16.6L15.4 12.2" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function QpWakafIcon({ size = 20, className = '', style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <path d="M12 3.8L15 7.4L12 11L9 7.4L12 3.8Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth={STROKE} strokeLinejoin="round" />
      <path d="M4.2 15.8L7.2 13.8C8.1 13.3 9.2 13.5 10 14.1L11.5 15.2H14.5C15.5 15.2 16.2 16 16.2 16.9L19.6 15.5C20.2 15.3 20.8 15.8 20.6 16.5C20.2 17.8 18.8 18.8 17.1 19.2L11.2 20C9.4 20.2 7.6 19.6 6.2 18.6L4.2 17.4" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function QpCalendarIcon({ size = 20, className = '', style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <rect x="3.8" y="5.2" width="16.4" height="14.8" rx="3" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth={STROKE} />
      <path d="M8 3.2V6.2M16 3.2V6.2M4 9.5H20" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
      <path d="M13.6 16.2A3.3 3.3 0 0 1 10.6 11.4A3.7 3.7 0 1 0 15.6 15.8A3.3 3.3 0 0 1 13.6 16.2Z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/* ──────────────── 3 Core Feature Shortcut Icons ──────────────── */

export function QpKhatamIcon({ size = 20, className = '', style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeOpacity="0.25" strokeWidth={STROKE} />
      <path d="M12 3.5A8.5 8.5 0 1 1 5.2 17.1" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
      <path d="M12 7.5L13.2 10.8L16.5 12L13.2 13.2L12 16.5L10.8 13.2L7.5 12L10.8 10.8L12 7.5Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round" />
    </svg>
  )
}

export function QpFahamiIcon({ size = 20, className = '', style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <path d="M8.8 16.2C6.8 14.9 5.6 12.8 5.6 10.3C5.6 6.7 8.5 3.8 12 3.8C15.5 3.8 18.4 6.7 18.4 10.3C18.4 12.8 17.2 14.9 15.2 16.2V17.4C15.2 18.2 14.5 18.8 13.7 18.8H10.3C9.5 18.8 8.8 18.2 8.8 17.4V16.2Z" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth={STROKE} strokeLinejoin="round" />
      <path d="M9.8 21H14.2" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
      <path d="M8.5 11H10.1L11.2 8.6L12.7 13.2L13.8 11H15.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function QpEdgeAiIcon({ size = 20, className = '', style }: QpIconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} style={style}>
      <rect x="6" y="6" width="12" height="12" rx="2.6" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth={STROKE} />
      <path d="M9.5 3.2V5.8M14.5 3.2V5.8M9.5 18.2V20.8M14.5 18.2V20.8M3.2 9.5H5.8M3.2 14.5H5.8M18.2 9.5H20.8M18.2 14.5H20.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9.4 10.6V13.4M12 9V15M14.6 10.6V13.4" stroke="currentColor" strokeWidth={STROKE} strokeLinecap="round" />
    </svg>
  )
}

export function renderQpNavIcon(tab: QpActiveTab, props?: QpIconProps): React.ReactNode {
  switch (tab) {
    case 'home':
      return <QpHomeIcon {...props} />
    case 'quran':
      return <QpQuranIcon {...props} />
    case 'ustaz-ai':
      return <QpUstazAiIcon {...props} />
    case 'ibadah':
      return <QpIbadahIcon {...props} />
    case 'iqra':
      return <QpIqraIcon {...props} />
  }
}

export function renderQpIbadahIcon(tool: QpIbadahToolKey, props?: QpIconProps): React.ReactNode {
  switch (tool) {
    case 'prayer':
      return <QpPrayerIcon {...props} />
    case 'tracker':
      return <QpTrackerIcon {...props} />
    case 'qibla':
      return <QpQiblaIcon {...props} />
    case 'tasbih':
      return <QpTasbihIcon {...props} />
    case 'amalan':
      return <QpAmalanIcon {...props} />
    case 'tahlil':
      return <QpTahlilIcon {...props} />
    case 'hadith':
      return <QpHadithIcon {...props} />
    case 'khutbah':
      return <QpKhutbahIcon {...props} />
    case 'musafir':
      return <QpMusafirIcon {...props} />
    case 'qadha':
      return <QpQadhaIcon {...props} />
    case 'wakaf':
      return <QpWakafIcon {...props} />
    case 'kalendar':
      return <QpCalendarIcon {...props} />
  }
}

export function renderQpIconById(id: QpIconId, props?: QpIconProps): React.ReactNode {
  switch (id) {
    case 'logo':
      return <QpLogoIcon {...props} />
    case 'khatam':
      return <QpKhatamIcon {...props} />
    case 'fahami':
      return <QpFahamiIcon {...props} />
    case 'edge-ai':
      return <QpEdgeAiIcon {...props} />
    case 'home':
    case 'quran':
    case 'ustaz-ai':
    case 'ibadah':
    case 'iqra':
      return renderQpNavIcon(id, props)
    default:
      return renderQpIbadahIcon(id, props)
  }
}

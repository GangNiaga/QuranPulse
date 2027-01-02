import type { IqraPaperTheme, IqraProgressStatus } from '@/lib/iqra-book-data'

export interface PaperPalette {
  label: string
  pageBg: string
  border: string
  outerFrame: string
  ink: string
  mutedInk: string
  boxBg: string
  cellDivider: string
  pointerBg: string
  pointerRing: string
  noteBg: string
  stuckBg: string
}

export const IQRA_PAPER_PALETTES: Record<IqraPaperTheme, PaperPalette> = {
  sepia: {
    label: 'Sepia',
    pageBg: '#FBF5E6',
    border: '#DECBA4',
    outerFrame: '#CBB183',
    ink: '#1E160D',
    mutedInk: '#5C4A33',
    boxBg: '#F4E9CE',
    cellDivider: 'rgba(139, 108, 62, 0.22)',
    pointerBg: '#FEF3C7',
    pointerRing: '#B45309',
    noteBg: '#F3E7CC',
    stuckBg: 'rgba(217, 119, 6, 0.16)',
  },
  white: {
    label: 'Putih',
    pageBg: '#FFFFFF',
    border: '#CBD5E1',
    outerFrame: '#94A3B8',
    ink: '#0F172A',
    mutedInk: '#475569',
    boxBg: '#F8FAFC',
    cellDivider: 'rgba(15, 23, 42, 0.12)',
    pointerBg: '#EFF6FF',
    pointerRing: '#1D4ED8',
    noteBg: '#F8FAFC',
    stuckBg: 'rgba(217, 119, 6, 0.14)',
  },
  dark: {
    label: 'Gelap',
    pageBg: 'var(--qp-card-bg)',
    border: 'var(--qp-border)',
    outerFrame: 'var(--qp-border)',
    ink: 'var(--qp-text)',
    mutedInk: 'var(--qp-text-secondary)',
    boxBg: 'var(--qp-bg-medium)',
    cellDivider: 'var(--qp-border)',
    pointerBg: 'var(--qp-accent-soft)',
    pointerRing: 'var(--qp-gold)',
    noteBg: 'var(--qp-bg-medium)',
    stuckBg: 'var(--qp-warn-bg)',
  },
}

export const IQRA_STATUS_META: Record<
  IqraProgressStatus,
  { label: string; shortLabel: string; color: string; bg: string; border: string }
> = {
  lancar: {
    label: 'Lancar · Naik Muka',
    shortLabel: 'Lancar',
    color: 'var(--qp-emerald-text)',
    bg: 'var(--qp-emerald-soft)',
    border: 'var(--qp-emerald-border)',
  },
  ulang: {
    label: 'Perlu Ulang',
    shortLabel: 'Ulang',
    color: 'var(--qp-warn-text)',
    bg: 'var(--qp-warn-bg)',
    border: 'var(--qp-warn-border)',
  },
  'lulus-ebta': {
    label: 'Lulus Evaluasi (EBTA)',
    shortLabel: 'EBTA',
    color: 'var(--qp-gold)',
    bg: 'var(--qp-accent-soft)',
    border: 'var(--qp-accent-border)',
  },
}

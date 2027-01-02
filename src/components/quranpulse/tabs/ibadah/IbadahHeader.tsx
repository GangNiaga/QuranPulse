'use client'

import { ChevronLeft } from 'lucide-react'
import { IBADAH_MODULES, IBADAH_VIEW_LABELS, getGroupForView, type IbadahView } from './types'

export { IBADAH_VIEW_LABELS }

const COMPACT_SWITCH_LABELS: Record<IbadahView, string> = {
  prayer: 'Solat',
  qibla: 'Kiblat',
  tracker: 'Jejak',
  qadha: 'Qadha',
  tasbih: 'Tasbih',
  doa: 'Doa',
  tahlil: 'Tahlil',
  hadith: 'Hadis',
  khutbah: 'e-Khutbah',
  kalendar: 'Kalendar',
  wakaf: 'Sokong',
}

interface IbadahHeaderProps {
  activeView: IbadahView
  onViewChange: (view: IbadahView) => void
  onBackToHub?: () => void
}

/**
 * Single-row focused top bar (~52px) shown when user opens any of the Ibadah modules.
 * Replaces the old 2-tier 7-button header (~220px) for a calm, spacious reading/worship canvas.
 */
export function IbadahHeader({ activeView, onViewChange, onBackToHub }: IbadahHeaderProps) {
  const activeGroup = getGroupForView(activeView)
  const siblingViews = IBADAH_MODULES.filter((t) => t.group === activeGroup)
  const currentTab = IBADAH_MODULES.find((t) => t.key === activeView)
  const title = IBADAH_VIEW_LABELS[activeView] || currentTab?.label || 'Ibadah'

  return (
    <div
      className="flex items-center justify-between gap-1.5 px-3 py-2 border-b"
      style={{
        background: 'var(--qp-bg-medium, rgba(10, 10, 10, 0.92))',
        borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
      }}
    >
      <button
        type="button"
        onClick={onBackToHub}
        className="qp-press inline-flex min-h-[44px] shrink-0 items-center gap-0.5 rounded-xl px-1.5 text-xs font-semibold cursor-pointer"
        style={{ color: 'var(--qp-gold, #d4af37)' }}
        aria-label="Kembali ke Hab Ibadah"
      >
        <ChevronLeft className="h-4 w-4 shrink-0" />
        <span>Ibadah</span>
      </button>

      <h2
        className="min-w-0 flex-1 whitespace-normal text-center text-[13px] sm:text-sm font-bold leading-tight tracking-tight"
        style={{ color: 'var(--qp-text, #f4f4f5)' }}
      >
        {title}
      </h2>

      {/* Compact inline quick-switcher for sibling modules within the same group */}
      <div className="shrink-0">
        <label className="sr-only" htmlFor="ibadah-quick-switch">
          Tukar modul pantas
        </label>
        <select
          id="ibadah-quick-switch"
          aria-label="Tukar modul pantas"
          value={activeView}
          onChange={(e) => onViewChange(e.target.value as IbadahView)}
          className="min-h-[44px] rounded-xl border px-2 text-xs font-medium outline-none cursor-pointer"
          style={{
            background: 'var(--qp-card-bg, #0a0a0a)',
            borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.1))',
            color: 'var(--qp-text, #f4f4f5)',
          }}
        >
          {siblingViews.map((tab) => (
            <option key={tab.key} value={tab.key}>
              {COMPACT_SWITCH_LABELS[tab.key] || IBADAH_VIEW_LABELS[tab.key] || tab.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

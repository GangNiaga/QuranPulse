'use client'

import { IBADAH_GROUPS, SUB_TABS, getGroupForView, type IbadahGroupId, type IbadahView } from './types'

interface IbadahHeaderProps {
  activeView: IbadahView
  onViewChange: (view: IbadahView) => void
}

const GROUP_DISPLAY_LABELS: Record<IbadahGroupId, string> = {
  solat: 'Solat',
  zikir: 'Zikir & Doa',
  ilmu: 'Ilmu & Sokong',
}

const SUB_TAB_COMPACT_LABELS: Record<IbadahView, string> = {
  prayer: 'Jadual & Musafir',
  qibla: 'Kiblat',
  tracker: 'Jejak & Uzur',
  qadha: 'Qadha Puasa',
  tasbih: 'Tasbih & Playlist',
  tahlil: 'Rumah Arwah',
  hadith: 'Hadis & Tabayyun',
  khutbah: 'e-Khutbah',
  kalendar: 'Kalendar',
  wakaf: 'Sokong Pembangun',
}

export function IbadahHeader({ activeView, onViewChange }: IbadahHeaderProps) {
  const activeGroup = getGroupForView(activeView)
  const groupItems = SUB_TABS.filter((t) => t.group === activeGroup)

  return (
    <div className="px-4 pt-2.5 pb-3 space-y-2.5">
      <div>
        <h2
          className="text-lg font-bold tracking-tight"
          style={{ color: 'var(--qp-text, #f4f4f5)' }}
        >
          Ibadah
        </h2>
        <p
          className="text-xs leading-relaxed"
          style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
        >
          Solat, Zikir &amp; Doa, serta Rujukan Ilmu ASWJ Malaysia
        </p>
      </div>

      {/* 3 Consolidated Groups: Solat · Zikir & Doa · Ilmu & Sokong */}
      <div
        role="tablist"
        aria-label="Kumpulan Ibadah"
        className="glass-v7 grid grid-cols-3 gap-1.5 rounded-2xl border p-1"
        style={{
          background: 'var(--qp-card-bg, #0a0a0a)',
          borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
        }}
      >
        {IBADAH_GROUPS.map((group) => {
          const isActive = activeGroup === group.id
          return (
            <button
              key={group.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                if (!isActive) onViewChange(group.defaultView)
              }}
              className="qp-press flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-semibold cursor-pointer"
              style={{
                transition: 'all 180ms var(--ease-out, cubic-bezier(0.23, 1, 0.32, 1))',
                background: isActive
                  ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, transparent)'
                  : 'transparent',
                borderColor: isActive
                  ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 52%, transparent)'
                  : 'transparent',
                color: isActive
                  ? 'var(--qp-gold, #d4af37)'
                  : 'var(--qp-text-secondary, #a1a1aa)',
              }}
            >
              <span className="shrink-0">{group.icon}</span>
              <span className="truncate">{GROUP_DISPLAY_LABELS[group.id]}</span>
            </button>
          )
        })}
      </div>

      {/* Sub-pills within the selected group (clean, >= 44px touch targets, zero overflow at 360px) */}
      <div
        className={`grid gap-1.5 ${
          groupItems.length === 2 ? 'grid-cols-2' : 'grid-cols-2'
        }`}
      >
        {groupItems.map((tab) => {
          const active = activeView === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              aria-pressed={active}
              onClick={() => onViewChange(tab.key)}
              className="qp-press flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium cursor-pointer"
              style={{
                transition: 'all 180ms var(--ease-out, cubic-bezier(0.23, 1, 0.32, 1))',
                background: active
                  ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 16%, var(--qp-card-bg, #0a0a0a))'
                  : 'var(--qp-card-bg, #0a0a0a)',
                borderColor: active
                  ? 'color-mix(in srgb, var(--qp-gold, #d4af37) 55%, transparent)'
                  : 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                color: active
                  ? 'var(--qp-gold, #d4af37)'
                  : 'var(--qp-text, #f4f4f5)',
              }}
            >
              <span className="shrink-0">{tab.icon}</span>
              <span className="truncate">{SUB_TAB_COMPACT_LABELS[tab.key] || tab.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

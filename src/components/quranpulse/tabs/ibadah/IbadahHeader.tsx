'use client'

import { IBADAH_GROUPS, SUB_TABS, getGroupForView, type IbadahView } from './types'

interface IbadahHeaderProps {
  activeView: IbadahView
  onViewChange: (view: IbadahView) => void
}

export function IbadahHeader({ activeView, onViewChange }: IbadahHeaderProps) {
  const activeGroup = getGroupForView(activeView)
  const groupItems = SUB_TABS.filter((t) => t.group === activeGroup)

  return (
    <div className="px-4 pt-2.5 pb-3 space-y-2.5">
      <div>
        <h2 className="text-lg font-bold" style={{ color: 'var(--qp-text, #ffffff)' }}>
          Ibadah
        </h2>
        <p className="text-xs" style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}>
          Solat, Zikir &amp; Doa, serta Rujukan Ilmu ASWJ Malaysia
        </p>
      </div>

      {/* 3 Consolidated Groups: Solat · Zikir & Doa · Ilmu */}
      <div
        role="tablist"
        aria-label="Kumpulan Ibadah"
        className="grid grid-cols-3 gap-1.5 rounded-2xl border border-white/10 bg-[#0a0a0a] p-1"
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
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-all cursor-pointer ${
                isActive
                  ? 'border border-[#d4af37]/50 bg-[#d4af37]/15 text-[#d4af37]'
                  : 'border border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {group.icon}
              <span className="truncate">{group.label}</span>
            </button>
          )
        })}
      </div>

      {/* Sub-views within the selected group (clean, zero clutter) */}
      <div className="flex flex-wrap gap-1.5">
        {groupItems.map((tab) => {
          const active = activeView === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onViewChange(tab.key)}
              className={`flex min-h-[40px] flex-1 min-w-[96px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-[#d4af37]/45 bg-[#d4af37]/15 text-[#d4af37]'
                  : 'border-white/10 bg-[#0a0a0a] text-zinc-400 hover:text-zinc-200'
              }`}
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

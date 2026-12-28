'use client'

import { SUB_TABS, type IbadahView } from './types'

interface IbadahHeaderProps {
  activeView: IbadahView
  onViewChange: (view: IbadahView) => void
}

export function IbadahHeader({ activeView, onViewChange }: IbadahHeaderProps) {
  return (
    <>
      {/* Header */}
      <div className="px-4 pt-2 pb-2">
        <h2 className="text-lg font-bold" style={{ color: 'var(--qp-text, #ffffff)' }}>Ibadah</h2>
        <p className="text-xs" style={{ color: 'var(--qp-text-secondary, rgba(204,204,204,0.6))' }}>
          Solat, Tahlil, Kiblat, Tasbih, Khutbah &amp; Wakaf
        </p>
      </div>

      {/* Sub-tab navigation - scrollable */}
      <div className="px-4 mb-3">
        <div className="flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
          {SUB_TABS.map(tab => {
            const active = activeView === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                className="flex-shrink-0 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium transition-all"
                style={{
                  background: active ? 'rgba(212,175,55,0.16)' : 'rgba(17,17,20,0.85)',
                  color: active ? '#d4af37' : 'rgba(212,212,216,0.7)',
                  border: `1px solid ${active ? 'rgba(212,175,55,0.4)' : 'rgba(255,255,255,0.08)'}`,
                }}
                onClick={() => onViewChange(tab.key)}
              >
                {tab.icon} {tab.label}
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}

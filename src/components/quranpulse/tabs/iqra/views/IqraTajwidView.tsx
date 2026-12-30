'use client'

import { useState } from 'react'
import { IqraTajwidExplorer } from '../IqraTajwidExplorer'
import { IqraTajwidReadingView } from '../IqraTajwidReadingView'
import { IqraWeakAreaDashboard } from '../IqraWeakAreaDashboard'

interface IqraTajwidViewProps {
  iqraBook: number
  tajwidMastered: Set<string>
  toggleTajwidRuleMastered: (ruleId: string) => void
  playingAudio: string | null
  playAudio: (text: string, id: string, speed?: number) => void
  addXp: (amount: number) => void
  audioSpeed: number
  completedPages: Set<string>
  hafazanProgress?: Record<number, number>
  bookProgress: (bookId: number) => number
  xp: number
  streak: number
}

export function IqraTajwidView({
  iqraBook,
  tajwidMastered,
  toggleTajwidRuleMastered,
  playingAudio,
  playAudio,
  addXp,
  audioSpeed,
  completedPages,
  hafazanProgress,
  bookProgress,
  xp,
  streak,
}: IqraTajwidViewProps) {
  const [tajwidSubView, setTajwidSubView] = useState<'explorer' | 'tajwid-reading' | 'weak-area'>('explorer')

  return (
    <div className="pb-10">
      <div className="flex gap-2 mb-3 overflow-x-auto pb-1">
        {([
          { key: 'explorer', label: 'Hukum' },
          { key: 'tajwid-reading', label: 'Bacaan' },
          { key: 'weak-area', label: 'Analisis' },
        ] as const).map(tab => (
          <button
            key={tab.key}
            type="button"
            className="min-h-[44px] px-4 py-2 rounded-full text-xs whitespace-nowrap font-semibold transition-all cursor-pointer"
            style={{
              background: tajwidSubView === tab.key ? 'var(--qp-accent-soft)' : 'var(--qp-card-bg)',
              color: tajwidSubView === tab.key ? 'var(--qp-gold)' : 'var(--qp-text-secondary)',
              border: `1px solid ${tajwidSubView === tab.key ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
            }}
            onClick={() => setTajwidSubView(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {tajwidSubView === 'explorer' && (
        <IqraTajwidExplorer
          tajwidMastered={tajwidMastered}
          toggleTajwidMastery={toggleTajwidRuleMastered}
          playingAudio={playingAudio}
          playAudio={playAudio}
          addXp={addXp}
        />
      )}
      {tajwidSubView === 'tajwid-reading' && (
        <IqraTajwidReadingView
          iqraBook={iqraBook}
          playingAudio={playingAudio}
          playAudio={playAudio}
          audioSpeed={audioSpeed}
          addXp={addXp}
        />
      )}
      {tajwidSubView === 'weak-area' && (
        <IqraWeakAreaDashboard
          completedPages={completedPages}
          tajwidMastered={tajwidMastered}
          hafazanProgress={hafazanProgress}
          bookProgress={bookProgress}
          xp={xp}
          streak={streak}
        />
      )}
    </div>
  )
}

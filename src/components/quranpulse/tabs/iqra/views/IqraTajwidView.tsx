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
    <div>
      <div className="flex gap-1 mb-3 overflow-x-auto pb-1">
        {([
          { key: 'explorer', label: '🧭 Hukum' },
          { key: 'tajwid-reading', label: '🎨 Bacaan' },
          { key: 'weak-area', label: '📊 Analisis' },
        ] as const).map(tab => (
          <button
            key={tab.key}
            className="px-3 py-1.5 rounded-full text-[10px] whitespace-nowrap font-medium transition-all"
            style={{
              background: tajwidSubView === tab.key ? 'rgba(212,175,55,0.18)' : 'rgba(24,24,27,0.8)',
              color: tajwidSubView === tab.key ? '#d4af37' : '#a1a1aa',
              border: `1px solid ${tajwidSubView === tab.key ? 'rgba(212,175,55,0.35)' : 'rgba(255,255,255,0.06)'}`,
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

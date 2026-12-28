'use client'

import { useState, useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import { IbadahHeader } from './ibadah/IbadahHeader'
import { PrayerTimesView } from './ibadah/PrayerTimesView'
import { QiblaView } from './ibadah/QiblaView'
import { TasbihView } from './ibadah/TasbihView'
import { KalendarView } from './ibadah/KalendarView'
import { HadithView } from './ibadah/HadithView'
import { TrackerView } from './ibadah/TrackerView'
import { KhutbahView } from './ibadah/KhutbahView'
import { WakafView } from './ibadah/WakafView'
import { TahlilView } from './ibadah/TahlilView'
import type { IbadahView as IbadahViewType } from './ibadah/types'

const VALID_VIEWS: ReadonlySet<string> = new Set<IbadahViewType>([
  'prayer',
  'tahlil',
  'qibla',
  'tracker',
  'tasbih',
  'kalendar',
  'hadith',
  'khutbah',
  'wakaf',
])

export function IbadahTab() {
  const [activeView, setActiveView] = useState<IbadahViewType>('prayer')

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const viewParam = params.get('view')
    if (viewParam && VALID_VIEWS.has(viewParam)) {
      const t = setTimeout(() => {
        setActiveView(viewParam as IbadahViewType)
      }, 0)
      return () => clearTimeout(t)
    }
  }, [])

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <IbadahHeader activeView={activeView} onViewChange={setActiveView} />

      <AnimatePresence mode="wait">
        {activeView === 'prayer' && <PrayerTimesView key="prayer" />}
        {activeView === 'tahlil' && <TahlilView key="tahlil" />}
        {activeView === 'qibla' && <QiblaView key="qibla" />}
        {activeView === 'tracker' && <TrackerView key="tracker" />}
        {activeView === 'tasbih' && <TasbihView key="tasbih" />}
        {activeView === 'kalendar' && <KalendarView key="kalendar" />}
        {activeView === 'hadith' && <HadithView key="hadith" />}
        {activeView === 'khutbah' && <KhutbahView key="khutbah" />}
        {activeView === 'wakaf' && <WakafView key="wakaf" />}
      </AnimatePresence>
    </div>
  )
}

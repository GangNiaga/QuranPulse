'use client'

import { useEffect } from 'react'
import dynamic from 'next/dynamic'
import { AnimatePresence } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { IbadahHeader } from './ibadah/IbadahHeader'
import { PrayerTimesView } from './ibadah/PrayerTimesView'
import type { IbadahView as IbadahViewType } from './ibadah/types'

function SubViewLoader() {
  return (
    <div
      className="flex flex-1 items-center justify-center py-12 text-xs"
      style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
    >
      <Loader2
        className="mr-2 h-4 w-4 animate-spin"
        style={{ color: 'var(--qp-gold, #d4af37)' }}
      />
      Memuatkan modul...
    </div>
  )
}

const QiblaView = dynamic(() => import('./ibadah/QiblaView').then((m) => m.QiblaView), {
  ssr: false,
  loading: () => <SubViewLoader />,
})
const TasbihView = dynamic(() => import('./ibadah/TasbihView').then((m) => m.TasbihView), {
  ssr: false,
  loading: () => <SubViewLoader />,
})
const KalendarView = dynamic(() => import('./ibadah/KalendarView').then((m) => m.KalendarView), {
  ssr: false,
  loading: () => <SubViewLoader />,
})
const HadithView = dynamic(() => import('./ibadah/HadithView').then((m) => m.HadithView), {
  ssr: false,
  loading: () => <SubViewLoader />,
})
const TrackerView = dynamic(() => import('./ibadah/TrackerView').then((m) => m.TrackerView), {
  ssr: false,
  loading: () => <SubViewLoader />,
})
const QadhaPuasaView = dynamic(
  () => import('./ibadah/QadhaPuasaView').then((m) => m.QadhaPuasaView),
  {
    ssr: false,
    loading: () => <SubViewLoader />,
  }
)
const KhutbahView = dynamic(() => import('./ibadah/KhutbahView').then((m) => m.KhutbahView), {
  ssr: false,
  loading: () => <SubViewLoader />,
})
const WakafView = dynamic(() => import('./ibadah/WakafView').then((m) => m.WakafView), {
  ssr: false,
  loading: () => <SubViewLoader />,
})
const TahlilView = dynamic(() => import('./ibadah/TahlilView').then((m) => m.TahlilView), {
  ssr: false,
  loading: () => <SubViewLoader />,
})

const VALID_VIEWS: ReadonlySet<string> = new Set<IbadahViewType>([
  'prayer',
  'tahlil',
  'qibla',
  'tracker',
  'qadha',
  'tasbih',
  'kalendar',
  'hadith',
  'khutbah',
  'wakaf',
])

export function IbadahTab() {
  const activeView = useQuranPulseStore((s) => s.ibadahTargetView)
  const setActiveView = useQuranPulseStore((s) => s.setIbadahTargetView)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const viewParam = params.get('view')
    if (viewParam && VALID_VIEWS.has(viewParam)) {
      setActiveView(viewParam as IbadahViewType)
    }
  }, [setActiveView])

  return (
    <div
      className="flex flex-1 flex-col overflow-hidden"
      style={{ color: 'var(--qp-text, #f4f4f5)' }}
    >
      <IbadahHeader activeView={activeView} onViewChange={setActiveView} />

      <AnimatePresence mode="wait">
        {activeView === 'prayer' && <PrayerTimesView key="prayer" />}
        {activeView === 'tahlil' && <TahlilView key="tahlil" />}
        {activeView === 'qibla' && <QiblaView key="qibla" />}
        {activeView === 'tracker' && <TrackerView key="tracker" />}
        {activeView === 'qadha' && <QadhaPuasaView key="qadha" />}
        {activeView === 'tasbih' && <TasbihView key="tasbih" />}
        {activeView === 'kalendar' && <KalendarView key="kalendar" />}
        {activeView === 'hadith' && <HadithView key="hadith" />}
        {activeView === 'khutbah' && <KhutbahView key="khutbah" />}
        {activeView === 'wakaf' && <WakafView key="wakaf" />}
      </AnimatePresence>
    </div>
  )
}

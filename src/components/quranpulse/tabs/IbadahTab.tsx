'use client'

import { useState, useEffect, useRef } from 'react'
import dynamic from 'next/dynamic'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronRight, Loader2 } from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { IbadahHeader, IBADAH_VIEW_LABELS } from './ibadah/IbadahHeader'
import {
  IBADAH_GROUPS,
  SUB_TABS,
  type IbadahGroupId,
  type IbadahView as IbadahViewType,
} from './ibadah/types'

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

const PrayerTimesView = dynamic(
  () => import('./ibadah/PrayerTimesView').then((m) => m.PrayerTimesView),
  {
    ssr: false,
    loading: () => <SubViewLoader />,
  }
)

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

const HUB_GROUP_TITLES: Record<IbadahGroupId, string> = {
  solat: 'Solat',
  zikir: 'Zikir & Doa',
  ilmu: 'Ilmu & Sokong',
}

const HUB_MODULE_HINTS: Record<IbadahViewType, string> = {
  prayer: 'Waktu solat JAKIM, Dhuha & Panduan Musafir Syafi\'i',
  qibla: 'Kompas arah kiblat tepat',
  tracker: 'Rekod solat harian & Mod Uzur / Haid',
  qadha: 'Baki & catatan ganti puasa',
  tasbih: 'Tasbih digital, wirid & audio playlist doa',
  tahlil: 'Tahlil 13 langkah & peringatan arwah keluarga',
  hadith: 'Semak hadis MyHadith & Tabayyun',
  khutbah: 'Arkib teks e-Khutbah rasmi JAKIM',
  kalendar: 'Takwim Hijriah & hari kebesaran Islam',
  wakaf: 'DuitNow/TNG sokongan pembangun & info wakaf',
}

function getInitialIbadahDisplayMode(storeView: IbadahViewType): 'hub' | 'module' {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search)
    const viewParam = params.get('view')
    if (viewParam && VALID_VIEWS.has(viewParam)) {
      return 'module'
    }
  }
  // If user arrived via navigateToIbadah(non-default-view) from Home/Tetapan, open directly in focus mode
  if (storeView !== 'prayer') {
    return 'module'
  }
  return 'hub'
}

export function IbadahTab() {
  const activeView = useQuranPulseStore((s) => s.ibadahTargetView)
  const setActiveView = useQuranPulseStore((s) => s.setIbadahTargetView)

  const [displayMode, setDisplayMode] = useState<'hub' | 'module'>(() =>
    getInitialIbadahDisplayMode(activeView)
  )
  const prevStoreViewRef = useRef<IbadahViewType>(activeView)

  // Deep-link URL (?view=...) support
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const viewParam = params.get('view')
    if (viewParam && VALID_VIEWS.has(viewParam)) {
      setActiveView(viewParam as IbadahViewType)
      const t = window.setTimeout(() => setDisplayMode('module'), 0)
      return () => window.clearTimeout(t)
    }
  }, [setActiveView])

  // If external caller (e.g. Home quick link) updates ibadahTargetView while mounted, enter focus view
  useEffect(() => {
    if (prevStoreViewRef.current !== activeView) {
      prevStoreViewRef.current = activeView
      const t = window.setTimeout(() => setDisplayMode('module'), 0)
      return () => window.clearTimeout(t)
    }
  }, [activeView])

  const handleOpenModule = (view: IbadahViewType) => {
    prevStoreViewRef.current = view
    setActiveView(view)
    setDisplayMode('module')
  }

  const handleBackToHub = () => {
    prevStoreViewRef.current = 'prayer'
    setActiveView('prayer')
    setDisplayMode('hub')
  }

  if (displayMode === 'hub') {
    return (
      <div
        className="qp-scroll flex flex-1 flex-col overflow-y-auto px-4 pt-3 pb-12 space-y-4"
        style={{ color: 'var(--qp-text, #f4f4f5)' }}
      >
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
            Pilih modul ibadah harian · ASWJ Mazhab Al-Syafi&apos;i
          </p>
        </div>

        {/* Clean 1-Screen Ibadah Hub: 3 calm borderless groups listing all 10 modules */}
        <div className="space-y-4">
          {IBADAH_GROUPS.map((group) => {
            const items = SUB_TABS.filter((t) => t.group === group.id)
            return (
              <section key={group.id} aria-label={HUB_GROUP_TITLES[group.id]} className="space-y-1.5">
                <div className="flex items-center gap-1.5 px-1">
                  <span style={{ color: 'var(--qp-gold, #d4af37)' }}>{group.icon}</span>
                  <h3
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                  >
                    {HUB_GROUP_TITLES[group.id]}
                  </h3>
                </div>

                <div
                  className="glass-v7 overflow-hidden rounded-2xl border divide-y"
                  style={{
                    background: 'var(--qp-card-bg, #0a0a0a)',
                    borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                  }}
                >
                  {items.map((tab) => {
                    const label = IBADAH_VIEW_LABELS[tab.key] || tab.label
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        data-ibadah-module={tab.key}
                        aria-label={label}
                        onClick={() => handleOpenModule(tab.key)}
                        className="qp-press flex min-h-[52px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left cursor-pointer"
                        style={{
                          borderColor: 'var(--qp-border, rgba(255, 255, 255, 0.08))',
                          color: 'var(--qp-text, #f4f4f5)',
                        }}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                            style={{
                              background:
                                'color-mix(in srgb, var(--qp-gold, #d4af37) 14%, transparent)',
                              color: 'var(--qp-gold, #d4af37)',
                            }}
                          >
                            {tab.icon}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold leading-tight">
                              {label}
                            </div>
                            <div
                              className="truncate text-xs leading-snug"
                              style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                            >
                              {HUB_MODULE_HINTS[tab.key]}
                            </div>
                          </div>
                        </div>
                        <ChevronRight
                          className="h-4 w-4 shrink-0"
                          style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                        />
                      </button>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div
      className="flex flex-1 flex-col overflow-hidden"
      style={{ color: 'var(--qp-text, #f4f4f5)' }}
    >
      <IbadahHeader
        activeView={activeView}
        onViewChange={handleOpenModule}
        onBackToHub={handleBackToHub}
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={activeView}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -8 }}
          transition={{ duration: 0.15 }}
        >
          {activeView === 'prayer' && <PrayerTimesView />}
          {activeView === 'tahlil' && <TahlilView />}
          {activeView === 'qibla' && <QiblaView />}
          {activeView === 'tracker' && <TrackerView />}
          {activeView === 'qadha' && <QadhaPuasaView />}
          {activeView === 'tasbih' && <TasbihView />}
          {activeView === 'kalendar' && <KalendarView />}
          {activeView === 'hadith' && <HadithView />}
          {activeView === 'khutbah' && <KhutbahView />}
          {activeView === 'wakaf' && <WakafView />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

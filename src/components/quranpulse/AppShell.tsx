'use client'

import { useState, useEffect, useSyncExternalStore } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Palette, Maximize2, Minimize2 } from 'lucide-react'
import { useQuranPulseStore, type ActiveTab } from '@/stores/quranpulse-store'
import { HomeTab } from '@/components/quranpulse/tabs/HomeTab'
import { QuranTab } from '@/components/quranpulse/tabs/QuranTab'
import { UstazAITab } from '@/components/quranpulse/tabs/UstazAITab'
import { IbadahTab } from '@/components/quranpulse/tabs/IbadahTab'
import { IqraTab } from '@/components/quranpulse/tabs/IqraTab'
import { useSupabaseSync } from '@/lib/supabase/useSupabaseSync'
import { ThemeSwitcherModal, applyTheme, AppThemeId } from '@/components/quranpulse/ThemeSwitcherModal'
import { AzanNotifier } from '@/components/quranpulse/AzanNotifier'
import { PwaInstallBanner } from '@/components/quranpulse/PwaInstallBanner'
import { BrandMark } from '@/components/quranpulse/BrandMark'

const emptySubscribe = () => () => {}
function useIsClient(): boolean {
  return useSyncExternalStore(emptySubscribe, () => true, () => false)
}

interface TabConfig {
  key: ActiveTab
  label: string
  icon: React.ReactNode
  isCenter?: boolean
}

const TABS: TabConfig[] = [
  { key: 'home', label: 'Home', icon: <img src="/icons/icon_home_3d_1785022975281.jpg" alt="Home" className="h-6 w-6 rounded-lg object-cover" /> },
  { key: 'quran', label: 'Quran', icon: <img src="/icons/icon_quran_3d_1785022904144.jpg" alt="Quran" className="h-6 w-6 rounded-lg object-cover" /> },
  { key: 'ustaz-ai', label: 'Ustaz AI', icon: <img src="/icons/icon_tazkirah_3d_1785022929328.jpg" alt="Ustaz AI" className="h-8 w-8 rounded-xl object-cover shadow-lg" />, isCenter: true },
  { key: 'ibadah', label: 'Ibadah', icon: <img src="/icons/icon_ibadah_3d_1785022912558.jpg" alt="Ibadah" className="h-6 w-6 rounded-lg object-cover" /> },
  { key: 'iqra', label: 'Iqra', icon: <img src="/icons/icon_iqra_3d_1785022983510.jpg" alt="Iqra" className="h-6 w-6 rounded-lg object-cover" /> },
]

function parseDeepLinkTab(raw: string | null): ActiveTab | null {
  if (!raw) return null
  const val = raw.toLowerCase().trim()
  if (val === 'home') return 'home'
  if (val === 'quran') return 'quran'
  if (val === 'iqra') return 'iqra'
  if (val === 'ibadah' || val === 'solat') return 'ibadah'
  if (val === 'ustaz' || val === 'ustaz-ai' || val === 'smart-deen') return 'ustaz-ai'
  return null
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

function FloatingParticles() {
  const isClient = useIsClient()
  const [particles] = useState(() =>
    Array.from({ length: 10 }).map((_, i) => ({
      id: i,
      x: seededRandom(i * 7 + 1) * 100,
      y: seededRandom(i * 7 + 2) * 100,
      size: 2 + seededRandom(i * 7 + 3) * 2.5,
      duration: 16 + seededRandom(i * 7 + 4) * 20,
      delay: seededRandom(i * 7 + 5) * 10,
    }))
  )

  if (!isClient) return <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ zIndex: 0 }} />

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ zIndex: 0 }}>
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full"
          style={{
            width: `${p.size}px`,
            height: `${p.size}px`,
            left: `${p.x}%`,
            top: `${p.y}%`,
            background: 'rgba(212,175,55,0.12)',
          }}
          animate={{ y: [0, -24, 0], opacity: [0.08, 0.22, 0.08] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, type: 'tween', ease: 'easeInOut' }}
        />
      ))}
    </div>
  )
}

export function AppShell() {
  const activeTab = useQuranPulseStore((s) => s.activeTab)
  const setActiveTab = useQuranPulseStore((s) => s.setActiveTab)
  const focusMode = useQuranPulseStore((s) => s.focusMode)
  const toggleFocusMode = useQuranPulseStore((s) => s.toggleFocusMode)

  const [showThemeModal, setShowThemeModal] = useState(false)

  // Background Supabase sync (no-op when unconfigured)
  useSupabaseSync()

  // Apply saved theme & handle PWA manifest shortcut deep-link (?tab=...)
  useEffect(() => {
    const saved = localStorage.getItem('quranpulse_theme') as AppThemeId | null
    applyTheme(saved || 'oled')

    const params = new URLSearchParams(window.location.search)
    const linkedTab = parseDeepLinkTab(params.get('tab'))
    if (linkedTab) {
      useQuranPulseStore.getState().setActiveTab(linkedTab)
    }
  }, [])

  const isViewportLockedTab = activeTab === 'ustaz-ai'

  const renderTab = () => {
    switch (activeTab) {
      case 'home': return <HomeTab />
      case 'quran': return <QuranTab />
      case 'ustaz-ai': return <UstazAITab />
      case 'ibadah': return <IbadahTab />
      case 'iqra': return <IqraTab />
      default: return <HomeTab />
    }
  }

  return (
    <div
      className={`relative mx-auto flex w-full max-w-lg flex-col transition-colors duration-300 sm:max-w-xl md:max-w-2xl ${
        isViewportLockedTab ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh]'
      }`}
      style={{ background: 'var(--qp-bg-deep, #000000)' }}
    >
      {!focusMode && <FloatingParticles />}

      {/* ═══ Sticky Mobile-First Top Bar (Zero Overlap with Tab Headers) ═══ */}
      <header
        className="sticky top-0 z-40 flex items-center justify-between gap-2 px-4 pb-2 backdrop-blur-xl"
        style={{
          paddingTop: 'max(8px, env(safe-area-inset-top, 0px))',
          background: 'var(--qp-bg-medium, rgba(10, 10, 10, 0.9))',
          borderBottom: '1px solid var(--qp-border, rgba(255, 255, 255, 0.08))',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-2 min-w-0 cursor-pointer"
          aria-label="Ke laman utama QuranPulse"
        >
          <BrandMark size={24} className="shrink-0" />
          <span className="font-logo text-xs font-bold tracking-tight truncate" style={{ color: 'var(--qp-text, #f4f4f5)' }}>
            QURAN <span style={{ color: 'var(--qp-gold, #d4af37)' }}>PULSE</span>
          </span>
          {focusMode && (
            <span className="rounded-full border border-[#d4af37]/35 bg-[#d4af37]/10 px-2 py-0.5 text-[10px] font-medium text-[#d4af37]">
              Fokus
            </span>
          )}
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <AzanNotifier inlineTrigger />

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={toggleFocusMode}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all cursor-pointer ${
              focusMode
                ? 'border-[#d4af37]/60 bg-[#d4af37]/15 text-[#d4af37]'
                : 'border-white/10 bg-[#0a0a0a]/90 text-zinc-300 hover:border-[#d4af37]/40 hover:text-[#d4af37]'
            }`}
            title={focusMode ? 'Keluar Mod Fokus' : 'Mod Fokus (Bacaan Tenang)'}
            aria-label={focusMode ? 'Keluar Mod Fokus' : 'Mod Fokus'}
          >
            {focusMode ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </motion.button>

          {!focusMode && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setShowThemeModal(true)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#0a0a0a]/90 text-[#d4af37] transition-all hover:border-[#d4af37]/50 cursor-pointer"
              title="Tukar Tema QuranPulse (5 Pilihan)"
              aria-label="Tukar Tema"
            >
              <Palette className="h-4 w-4" />
            </motion.button>
          )}
        </div>
      </header>

      <ThemeSwitcherModal isOpen={showThemeModal} onClose={() => setShowThemeModal(false)} />
      <PwaInstallBanner />

      {/* Main Content */}
      <main
        className={`relative z-[1] flex flex-1 flex-col min-h-0 ${
          isViewportLockedTab ? 'overflow-hidden' : ''
        }`}
        style={{
          paddingBottom: focusMode
            ? 'max(1.25rem, env(safe-area-inset-bottom, 0px))'
            : isViewportLockedTab
              ? 'calc(4.6rem + env(safe-area-inset-bottom, 0px))'
              : 'calc(5.75rem + env(safe-area-inset-bottom, 0px))',
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            className={`flex flex-1 flex-col min-h-0 ${isViewportLockedTab ? 'overflow-hidden' : ''}`}
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32, mass: 0.7 }}
          >
            {renderTab()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ═══ Bottom Navigation (Calm OLED, Single Safe-Area Padding) ═══ */}
      {!focusMode && (
        <nav
          className="fixed bottom-0 left-0 right-0 z-40"
          style={{
            background: 'var(--qp-bg-medium, rgba(10, 10, 10, 0.94))',
            backdropFilter: 'blur(24px) saturate(1.4)',
            WebkitBackdropFilter: 'blur(24px) saturate(1.4)',
            borderTop: '1px solid var(--qp-border, rgba(255, 255, 255, 0.08))',
            paddingBottom: 'max(6px, env(safe-area-inset-bottom, 0px))',
          }}
        >
          <div className="mx-auto flex max-w-lg items-end justify-around px-2 pt-1 sm:max-w-xl md:max-w-2xl">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key

              if (tab.isCenter) {
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.key)
                      if (navigator.vibrate) navigator.vibrate(3)
                    }}
                    className="relative -mt-3.5 flex flex-col items-center pb-0.5 cursor-pointer"
                    aria-label={tab.label}
                  >
                    <motion.div
                      className="flex h-12 w-12 items-center justify-center rounded-2xl border"
                      style={{
                        background: isActive ? '#141417' : '#0a0a0a',
                        borderColor: isActive ? 'rgba(212,175,55,0.65)' : 'rgba(255,255,255,0.12)',
                        boxShadow: isActive ? '0 0 20px rgba(212,175,55,0.22)' : 'none',
                      }}
                      whileTap={{ scale: 0.92 }}
                    >
                      {tab.icon}
                    </motion.div>
                    <span
                      className="mt-1 text-[10px] font-semibold"
                      style={{ color: isActive ? '#d4af37' : 'var(--qp-text-muted, #71717a)' }}
                    >
                      {tab.label}
                    </span>
                  </button>
                )
              }

              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.key)
                    if (navigator.vibrate) navigator.vibrate(3)
                  }}
                  className="relative flex flex-col items-center gap-0.5 py-1 transition-colors cursor-pointer"
                  aria-label={tab.label}
                >
                  <motion.div
                    className="relative flex h-9 w-9 items-center justify-center rounded-xl border"
                    style={{
                      background: isActive ? 'rgba(212, 175, 55, 0.12)' : 'transparent',
                      borderColor: isActive ? 'rgba(212, 175, 55, 0.35)' : 'transparent',
                    }}
                    whileTap={{ scale: 0.92 }}
                  >
                    {tab.icon}
                  </motion.div>
                  <span
                    className="text-[10px] font-medium"
                    style={{ color: isActive ? '#d4af37' : 'var(--qp-text-muted, #71717a)' }}
                  >
                    {tab.label}
                  </span>
                  {isActive && (
                    <motion.div
                      className="h-0.5 w-4 rounded-full"
                      style={{ background: '#d4af37' }}
                      layoutId="activeTabIndicator"
                      transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                    />
                  )}
                </button>
              )
            })}
          </div>
        </nav>
      )}
    </div>
  )
}

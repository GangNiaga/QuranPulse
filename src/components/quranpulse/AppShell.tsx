'use client'

import { useState, useEffect, useMemo, useSyncExternalStore } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, Palette, Maximize2, Minimize2 } from 'lucide-react'
import { useQuranPulseStore, type ActiveTab } from '@/stores/quranpulse-store'
import { HomeTab } from '@/components/quranpulse/tabs/HomeTab'
import { QuranTab } from '@/components/quranpulse/tabs/QuranTab'
import { UstazAITab } from '@/components/quranpulse/tabs/UstazAITab'
import { IbadahTab } from '@/components/quranpulse/tabs/IbadahTab'
import { IqraTab } from '@/components/quranpulse/tabs/IqraTab'
import { useSupabaseSync } from '@/lib/supabase/useSupabaseSync'
import { getDailyVerse } from '@/lib/quran-data'
import { ThemeSwitcherModal, applyTheme, AppThemeId } from '@/components/quranpulse/ThemeSwitcherModal'
import { AzanNotifier } from '@/components/quranpulse/AzanNotifier'
import { PwaInstallBanner } from '@/components/quranpulse/PwaInstallBanner'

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
  { key: 'ustaz-ai', label: 'Ustaz AI', icon: <img src="/icons/icon_tazkirah_3d_1785022929328.jpg" alt="Ustaz AI" className="h-10 w-10 rounded-xl object-cover shadow-lg" />, isCenter: true },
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

function BismillahGoldenParticles() {
  const isClient = useIsClient()
  const [goldParticles] = useState(() =>
    Array.from({ length: 18 }).map((_, i) => ({
      id: i,
      x: 30 + seededRandom(i * 7 + 10) * 40,
      y: 30 + seededRandom(i * 7 + 11) * 40,
      size: 1 + seededRandom(i * 7 + 12) * 2,
      duration: 2 + seededRandom(i * 7 + 13) * 2.5,
      delay: seededRandom(i * 7 + 14) * 1.2,
      xDrift: (seededRandom(i * 7 + 15) - 0.5) * 56,
      yDrift: -20 - seededRandom(i * 7 + 16) * 36,
    }))
  )

  if (!isClient) return <div className="pointer-events-none absolute inset-0 overflow-hidden" />

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {goldParticles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full"
          style={{
            width: `${p.size}px`,
            height: `${p.size}px`,
            left: `${p.x}%`,
            top: `${p.y}%`,
            background: '#d4af37',
            boxShadow: '0 0 4px rgba(212,175,55,0.5)',
          }}
          initial={{ opacity: 0, x: 0, y: 0 }}
          animate={{
            opacity: [0, 0.8, 0.5, 0],
            x: [0, p.xDrift * 0.5, p.xDrift],
            y: [0, p.yDrift * 0.4, p.yDrift],
          }}
          transition={{ duration: p.duration, delay: p.delay, type: 'tween', ease: 'easeOut' }}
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

  const [showBismillah, setShowBismillah] = useState(true)
  const [showFAB, setShowFAB] = useState(false)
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

  // Bismillah launch fade
  useEffect(() => {
    const timer = window.setTimeout(() => setShowBismillah(false), 1800)
    return () => window.clearTimeout(timer)
  }, [])

  // Daily verse FAB reveal
  useEffect(() => {
    const timer = window.setTimeout(() => setShowFAB(true), 2400)
    return () => window.clearTimeout(timer)
  }, [])

  const dailyVersePreview = useMemo(() => {
    const verse = getDailyVerse(new Date().getDate())
    return verse?.translationMs ?? null
  }, [])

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
      className="relative mx-auto flex min-h-screen max-w-lg flex-col transition-colors duration-300 sm:max-w-xl md:max-w-2xl"
      style={{ background: 'var(--qp-bg-deep, #000000)' }}
    >
      <AzanNotifier />

      {/* ═══ Floating Controls: Mod Fokus + Theme Switcher ═══ */}
      <div
        className="fixed right-4 z-[50] flex items-center gap-2"
        style={{ top: 'max(16px, env(safe-area-inset-top, 0px))' }}
      >
        <motion.button
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.92 }}
          onClick={toggleFocusMode}
          className={`flex h-10 w-10 items-center justify-center rounded-xl border backdrop-blur-xl transition-all cursor-pointer ${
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
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.92 }}
            onClick={() => setShowThemeModal(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#0a0a0a]/90 text-[#d4af37] backdrop-blur-xl transition-all hover:border-[#d4af37]/50 cursor-pointer"
            title="Tukar Tema QuranPulse (5 Pilihan)"
            aria-label="Tukar Tema"
          >
            <Palette className="h-4 w-4" />
          </motion.button>
        )}
      </div>

      {/* Extra spacer for Azan bell button positioning — handled inside AzanNotifier */}
      <ThemeSwitcherModal isOpen={showThemeModal} onClose={() => setShowThemeModal(false)} />
      <PwaInstallBanner />

      {/* ═══ Bismillah Launch Overlay (Calm OLED) ═══ */}
      <AnimatePresence>
        {showBismillah && !focusMode && (
          <motion.div
            className="fixed inset-0 z-[60] flex items-center justify-center"
            style={{ background: '#000000' }}
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <BismillahGoldenParticles />
            <motion.div
              className="absolute rounded-full"
              style={{
                width: 'min(260px, 70vw)',
                height: 'min(260px, 70vw)',
                background: 'radial-gradient(circle, rgba(212,175,55,0.08) 0%, transparent 70%)',
              }}
              animate={{ scale: [1, 1.12, 1], opacity: [0.4, 0.7, 0.4] }}
              transition={{ duration: 2.2, repeat: Infinity, type: 'tween', ease: 'easeInOut' }}
            />
            <motion.div
              className="relative z-10 text-center"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.04, opacity: 0 }}
              transition={{ duration: 0.45, type: 'spring', stiffness: 220, damping: 22 }}
            >
              <div
                className="font-arabic mb-3 text-3xl"
                style={{ color: '#d4af37', direction: 'rtl' }}
              >
                بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ
              </div>
              <div className="text-xs tracking-[0.22em] uppercase text-zinc-500">QuranPulse</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {!focusMode && <FloatingParticles />}

      {/* Top safe spacer */}
      <div style={{ minHeight: 'max(8px, env(safe-area-inset-top, 0px))', position: 'relative', zIndex: 1 }} />

      {/* Main Content */}
      <main
        className={`flex flex-1 flex-col overflow-hidden ${focusMode ? 'pb-6 pt-12' : 'pb-20'}`}
        style={{ position: 'relative', zIndex: 1 }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            className="flex flex-1 flex-col"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30, mass: 0.75 }}
          >
            {renderTab()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ═══ Daily Verse Quick Access FAB ═══ */}
      <AnimatePresence>
        {showFAB && !focusMode && activeTab !== 'quran' && activeTab !== 'ustaz-ai' && (
          <motion.button
            className="fixed z-30 flex items-center gap-2 rounded-full border border-[#d4af37]/30 bg-[#0a0a0a]/95 px-4 py-2.5 shadow-xl backdrop-blur-xl transition-colors hover:border-[#d4af37]/60"
            style={{
              bottom: '88px',
              right: 'max(calc((100vw - 512px) / 2 + 16px), 16px)',
              maxWidth: '200px',
            }}
            initial={{ scale: 0, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0, opacity: 0, y: 16 }}
            transition={{ type: 'spring', stiffness: 300, damping: 22 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => {
              setActiveTab('quran')
              if (navigator.vibrate) navigator.vibrate(5)
            }}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#d4af37]" />
            <span className="truncate text-[11px] font-medium text-zinc-100">
              {dailyVersePreview ? `${dailyVersePreview.slice(0, 22)}...` : 'Ayat Hari Ini'}
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* ═══ Bottom Navigation (Calm OLED, no hardcoded badges) ═══ */}
      {!focusMode && (
        <nav
          className="fixed bottom-0 left-0 right-0 z-40"
          style={{
            background: 'var(--qp-bg-medium, rgba(10, 10, 10, 0.92))',
            backdropFilter: 'blur(24px) saturate(1.4)',
            WebkitBackdropFilter: 'blur(24px) saturate(1.4)',
            borderTop: '1px solid var(--qp-border, rgba(255, 255, 255, 0.08))',
          }}
        >
          <div
            className="mx-auto flex max-w-lg items-center justify-around px-2 py-1 sm:max-w-xl md:max-w-2xl"
            style={{ paddingBottom: 'max(4px, env(safe-area-inset-bottom))' }}
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key

              if (tab.isCenter) {
                return (
                  <button
                    key={tab.key}
                    onClick={() => {
                      setActiveTab(tab.key)
                      if (navigator.vibrate) navigator.vibrate(3)
                    }}
                    className="relative -mt-6 flex flex-col items-center"
                    aria-label={tab.label}
                  >
                    <motion.div
                      className="flex h-14 w-14 items-center justify-center rounded-2xl border"
                      style={{
                        background: isActive ? '#141417' : '#0a0a0a',
                        borderColor: isActive ? 'rgba(212,175,55,0.65)' : 'rgba(255,255,255,0.12)',
                        boxShadow: isActive ? '0 0 24px rgba(212,175,55,0.22)' : 'none',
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
                  onClick={() => {
                    setActiveTab(tab.key)
                    if (navigator.vibrate) navigator.vibrate(3)
                  }}
                  className="relative flex flex-col items-center gap-0.5 py-2 transition-colors"
                  aria-label={tab.label}
                >
                  <motion.div
                    className="relative flex h-10 w-10 items-center justify-center rounded-xl border"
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
          <div style={{ minHeight: 'env(safe-area-inset-bottom, 0px)' }} />
        </nav>
      )}
    </div>
  )
}

'use client'

import { useState, useEffect, useSyncExternalStore } from 'react'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
  Palette, Maximize2, Minimize2, X, Loader2, Sparkles,
} from 'lucide-react'
import {
  useQuranPulseStore,
  type ActiveTab,
  type IbadahTargetView,
} from '@/stores/quranpulse-store'
import { HomeTab } from '@/components/quranpulse/tabs/HomeTab'
import { useSupabaseSync } from '@/lib/supabase/useSupabaseSync'
import { ThemeSwitcherModal, applyTheme, type AppThemeId } from '@/components/quranpulse/ThemeSwitcherModal'
import { AzanNotifier } from '@/components/quranpulse/AzanNotifier'
import { PwaInstallBanner } from '@/components/quranpulse/PwaInstallBanner'
import { BrandMark } from '@/components/quranpulse/BrandMark'
import { OnboardingFlow } from '@/components/quranpulse/OnboardingFlow'
import { parseStudyLinkSearch } from '@/lib/quran/study-link'
import { inspectOfflineSolatCache } from '@/lib/prayer-times-client'

function TabLoadingFallback() {
  return (
    <div
      className="flex flex-1 items-center justify-center py-16 text-xs"
      style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
    >
      <Loader2 className="mr-2 h-4 w-4 animate-spin" style={{ color: 'var(--qp-gold, #d4af37)' }} />
      Memuatkan paparan...
    </div>
  )
}

// Dynamic client-only imports for non-home tabs to slash initial JS bundle chunk
const QuranTab = dynamic(
  () => import('@/components/quranpulse/tabs/QuranTab').then((m) => m.QuranTab),
  { ssr: false, loading: () => <TabLoadingFallback /> }
)
const IbadahTab = dynamic(
  () => import('@/components/quranpulse/tabs/IbadahTab').then((m) => m.IbadahTab),
  { ssr: false, loading: () => <TabLoadingFallback /> }
)
const IqraTab = dynamic(
  () => import('@/components/quranpulse/tabs/IqraTab').then((m) => m.IqraTab),
  { ssr: false, loading: () => <TabLoadingFallback /> }
)
const TetapanTab = dynamic(
  () => import('@/components/quranpulse/tabs/TetapanTab').then((m) => m.TetapanTab),
  { ssr: false, loading: () => <TabLoadingFallback /> }
)
const UstazAIChat = dynamic(
  () => import('@/components/quranpulse/tabs/ustaz/UstazAIChat').then((m) => m.UstazAIChat),
  { ssr: false, loading: () => <TabLoadingFallback /> }
)
const QuickActionsBar = dynamic(
  () => import('@/components/quranpulse/QuickActionsBar').then((m) => m.QuickActionsBar),
  { ssr: false }
)
const CommandSearchModal = dynamic(
  () => import('@/components/quranpulse/CommandSearchModal').then((m) => m.CommandSearchModal),
  { ssr: false }
)

const emptySubscribe = () => () => {}
function useIsClient(): boolean {
  return useSyncExternalStore(emptySubscribe, () => true, () => false)
}

interface TabConfig {
  key: ActiveTab
  label: string
  iconSrc: string
}

const TABS: TabConfig[] = [
  { key: 'home', label: 'Utama', iconSrc: '/icons/nav-utama.webp' },
  { key: 'quran', label: 'Quran', iconSrc: '/icons/nav-quran.webp' },
  { key: 'ibadah', label: 'Ibadah', iconSrc: '/icons/nav-ibadah.webp' },
  { key: 'iqra', label: 'Belajar', iconSrc: '/icons/nav-belajar.webp' },
  { key: 'tetapan', label: 'Tetapan', iconSrc: '/icons/nav-tetapan.webp' },
]

const VALID_IBADAH_VIEWS: ReadonlySet<string> = new Set<IbadahTargetView>([
  'prayer', 'qibla', 'tracker', 'qadha', 'tasbih', 'tahlil', 'doa', 'hadith', 'khutbah', 'kalendar', 'wakaf',
])

function parseDeepLinkTab(raw: string | null): ActiveTab | 'ustaz-modal' | null {
  if (!raw) return null
  const val = raw.toLowerCase().trim()
  if (val === 'home' || val === 'utama') return 'home'
  if (val === 'quran') return 'quran'
  if (val === 'iqra' || val === 'belajar') return 'iqra'
  if (val === 'ibadah' || val === 'solat' || val === 'tasbih' || val === 'kiblat') return 'ibadah'
  if (val === 'tetapan' || val === 'settings' || val === 'more') return 'tetapan'
  if (val === 'ustaz' || val === 'ustaz-ai' || val === 'smart-deen') return 'ustaz-modal'
  return null
}

export function AppShell() {
  const isClient = useIsClient()
  const activeTab = useQuranPulseStore((s) => s.activeTab)
  const setActiveTab = useQuranPulseStore((s) => s.setActiveTab)
  const focusMode = useQuranPulseStore((s) => s.focusMode)
  const toggleFocusMode = useQuranPulseStore((s) => s.toggleFocusMode)
  const elderlyMode = useQuranPulseStore((s) => s.elderlyMode)
  const ustazModalOpen = useQuranPulseStore((s) => s.ustazModalOpen)
  const ustazContextPrompt = useQuranPulseStore((s) => s.ustazContextPrompt)
  const closeUstazModal = useQuranPulseStore((s) => s.closeUstazModal)

  const [mounted, setMounted] = useState(false)
  const [showThemeModal, setShowThemeModal] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [showQuickActions, setShowQuickActions] = useState(false)
  const [showCommandSearch, setShowCommandSearch] = useState(false)

  // Respect OS-level prefers-reduced-motion; disables entrance/exit motion for vestibular safety
  const prefersReducedMotion = useReducedMotion()

  useEffect(() => {
    const t = window.setTimeout(() => setMounted(true), 0)
    return () => window.clearTimeout(t)
  }, [])

  // SSR-safe values: keep initial client render identical to server HTML (prevents React error #418 on persisted Zustand reload)
  const effectiveActiveTab: ActiveTab = mounted ? activeTab : 'home'
  const effectiveFocusMode = mounted ? focusMode : false
  const effectiveElderlyMode = mounted ? elderlyMode : false

  // Background Supabase sync (no-op when unconfigured)
  useSupabaseSync()

  // Apply saved theme (incl. 'auto-solat' MYT prayer-window theme), persist language & handle deep-links (?tab=quran&surah=X&ayah=Y&study=1)
  useEffect(() => {
    const storeState = useQuranPulseStore.getState()

    // Ensure Bahasa Melayu / selected language stays synchronized across reloads
    try {
      const savedLang = localStorage.getItem('quranpulse_language')
      if (savedLang === 'ms' || savedLang === 'en') {
        if (storeState.language !== savedLang) {
          storeState.setLanguage(savedLang)
        }
        document.documentElement.lang = savedLang
      } else {
        localStorage.setItem('quranpulse_language', storeState.language || 'ms')
        document.documentElement.lang = storeState.language || 'ms'
      }
    } catch {
      // Ignore storage errors
    }

    const applySavedThemeNow = () => {
      const saved = (localStorage.getItem('quranpulse_theme') as AppThemeId | null) || 'oled'
      const cachedSolat = inspectOfflineSolatCache(useQuranPulseStore.getState().selectedZone)
      const prayerWindow = cachedSolat.kind === 'fresh'
        ? {
            subuh: cachedSolat.data.fajr,
            syuruk: cachedSolat.data.syuruk,
            maghrib: cachedSolat.data.maghrib,
          }
        : undefined
      applyTheme(saved, prayerWindow)
    }

    applySavedThemeNow()
    const themeTimer = window.setInterval(applySavedThemeNow, 5 * 60 * 1000)

    // 1. Check Study Mode deep-link first (?tab=quran&surah=X&ayah=Y&study=1 or ?surah=X&ayah=Y)
    const studyLink = parseStudyLinkSearch(window.location.search)
    if (studyLink) {
      storeState.setLastRead(studyLink.surah, studyLink.ayah)
      storeState.setActiveTab('quran')
      return () => window.clearInterval(themeTimer)
    }

    // 2. Fallback to standard ?tab=...&view=... shortcut deep-link
    const params = new URLSearchParams(window.location.search)
    const rawTab = params.get('tab')
    const rawView = params.get('view')
    const linkedTab = parseDeepLinkTab(rawTab)

    if (linkedTab === 'ustaz-modal') {
      storeState.openUstazWithPrompt(null)
    } else if (linkedTab) {
      if (linkedTab === 'ibadah') {
        if (rawView && VALID_IBADAH_VIEWS.has(rawView)) {
          storeState.setIbadahTargetView(rawView as IbadahTargetView)
        } else if (rawTab?.toLowerCase() === 'tasbih') {
          storeState.setIbadahTargetView('tasbih')
        } else if (rawTab?.toLowerCase() === 'kiblat') {
          storeState.setIbadahTargetView('qibla')
        }
      }
      storeState.setActiveTab(linkedTab)
    }

    return () => window.clearInterval(themeTimer)
  }, [])

  // Close Ustaz AI sheet on Escape key
  useEffect(() => {
    if (!ustazModalOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeUstazModal()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [ustazModalOpen, closeUstazModal])

  // Global Ctrl+K / Cmd+K shortcut for CommandSearchModal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setShowCommandSearch((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const renderTab = () => {
    switch (effectiveActiveTab) {
      case 'home':
        return <HomeTab onOpenOnboarding={() => setShowOnboarding(true)} />
      case 'quran':
        return <QuranTab />
      case 'ibadah':
        return <IbadahTab />
      case 'iqra':
        return <IqraTab />
      case 'tetapan':
      case 'more':
        return <TetapanTab />
      case 'ustaz-ai':
        return <HomeTab onOpenOnboarding={() => setShowOnboarding(true)} />
      default:
        return <HomeTab onOpenOnboarding={() => setShowOnboarding(true)} />
    }
  }

  return (
    <div
      className={`relative mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col overflow-x-hidden bg-pattern-dots-raudhah transition-colors duration-300 sm:max-w-xl md:max-w-2xl ${
        effectiveElderlyMode ? 'text-[17px]' : ''
      }`}
      style={{
        backgroundColor: 'var(--qp-bg-deep, #000000)',
        color: 'var(--qp-text, #f4f4f5)',
      }}
    >
      {/* ═══ Compact Single-Row Sticky Header (52px) ═══ */}
      <header
        className="sticky top-0 z-40 flex min-h-[52px] items-center justify-between gap-2 px-4 pb-1.5 backdrop-blur-xl"
        style={{
          paddingTop: 'max(6px, env(safe-area-inset-top, 0px))',
          background: 'var(--qp-surface-glass, rgba(14, 14, 18, 0.88))',
          borderBottom: '1px solid var(--qp-border, rgba(255, 255, 255, 0.08))',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="flex min-h-[44px] min-w-0 items-center gap-2 qp-press cursor-pointer"
          aria-label="Ke laman utama QuranPulse"
        >
          <BrandMark size={24} className="shrink-0" />
          <span
            className="font-logo truncate text-xs font-bold tracking-tight"
            style={{ color: 'var(--qp-text, #f4f4f5)' }}
          >
            QURAN <span style={{ color: 'var(--qp-gold, #d4af37)' }}>PULSE</span>
          </span>
          {effectiveFocusMode && (
            <span
              className="rounded-full border px-2 py-0.5 text-[10px] font-semibold"
              style={{
                borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 38%, transparent))',
                background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 14%, transparent))',
                color: 'var(--qp-gold, #d4af37)',
              }}
            >
              Fokus
            </span>
          )}
          {effectiveElderlyMode && !effectiveFocusMode && (
            <span
              className="rounded-full border px-2 py-0.5 text-[10px] font-semibold"
              style={{
                borderColor: 'var(--qp-emerald-border, rgba(16,185,129,0.35))',
                background: 'var(--qp-emerald-soft, rgba(16,185,129,0.12))',
                color: 'var(--qp-emerald-text, #34d399)',
              }}
            >
              Warga Emas
            </span>
          )}
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          <AzanNotifier inlineTrigger />

          <button
            type="button"
            onClick={() => setShowQuickActions(true)}
            className="flex min-h-[40px] min-w-[40px] h-11 w-11 items-center justify-center rounded-xl border qp-press cursor-pointer qp-focus-ring"
            style={{
              background: showQuickActions
                ? 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 15%, transparent))'
                : 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
              borderColor: showQuickActions
                ? 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 55%, transparent))'
                : 'var(--qp-border, rgba(255,255,255,0.10))',
              color: 'var(--qp-gold, #d4af37)',
            }}
            title="Aksi Pantas (Ctrl+K)"
            aria-label="Aksi Pantas"
          >
            <Sparkles className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleFocusMode}
            className="flex h-11 w-11 items-center justify-center rounded-xl border qp-press cursor-pointer qp-focus-ring"
            style={{
              background: effectiveFocusMode
                ? 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 15%, transparent))'
                : 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
              borderColor: effectiveFocusMode
                ? 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 55%, transparent))'
                : 'var(--qp-border, rgba(255,255,255,0.10))',
              color: effectiveFocusMode
                ? 'var(--qp-gold, #d4af37)'
                : 'var(--qp-text-secondary, #a1a1aa)',
            }}
            title={effectiveFocusMode ? 'Keluar Mod Fokus' : 'Mod Fokus (Bacaan Tenang)'}
            aria-label={effectiveFocusMode ? 'Keluar Mod Fokus' : 'Mod Fokus'}
          >
            {effectiveFocusMode ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          {!effectiveFocusMode && (
            <button
              type="button"
              onClick={() => setShowThemeModal(true)}
              className="flex h-11 w-11 items-center justify-center rounded-xl border qp-press cursor-pointer qp-focus-ring"
              style={{
                background: 'var(--qp-surface-subtle, rgba(255,255,255,0.04))',
                borderColor: 'var(--qp-border, rgba(255,255,255,0.10))',
                color: 'var(--qp-gold, #d4af37)',
              }}
              title="Tukar Tema QuranPulse (Raudhah V2027, Calm OLED & Auto Solat)"
              aria-label="Tukar Tema"
            >
              <Palette className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      <ThemeSwitcherModal isOpen={showThemeModal} onClose={() => setShowThemeModal(false)} />
      <OnboardingFlow isOpen={showOnboarding} onClose={() => setShowOnboarding(false)} />
      {showQuickActions && (
        <QuickActionsBar isOpen={showQuickActions} onClose={() => setShowQuickActions(false)} />
      )}
      <CommandSearchModal
        open={showCommandSearch}
        onClose={() => setShowCommandSearch(false)}
        onOpenOnboarding={() => setShowOnboarding(true)}
      />

      {/* Main Content — no z-index here so in-tab fixed modals can layer above sticky header/nav (z-40) */}
      <main
        className="relative flex min-h-0 flex-1 flex-col"
        style={{
          paddingBottom: effectiveFocusMode
            ? 'max(1.25rem, env(safe-area-inset-bottom, 0px))'
            : 'calc(7rem + env(safe-area-inset-bottom, 0px))',
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={effectiveActiveTab}
            className="flex min-h-0 flex-1 flex-col"
            // Deterministic initial: useReducedMotion() is null on the server
            // but a boolean on the client, so branching here diverges from the
            // server HTML (React #418). Reduced motion is honored via the
            // duration-0 transition instead. Avoid y/transform so fixed modals
            // inside tabs are never trapped in a transform containing block.
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.16, ease: [0.23, 1, 0.32, 1] }
            }
          >
            {renderTab()}
          </motion.div>
        </AnimatePresence>
        {!effectiveFocusMode && <PwaInstallBanner />}
      </main>

      {/* ═══ Contextual Ustaz AI Sheet (Escape + overscroll-contain) ═══ */}
      <AnimatePresence>
        {isClient && ustazModalOpen && (
          <motion.div
            className="fixed inset-0 z-[90] flex flex-col backdrop-blur-md overscroll-contain"
            style={{ background: 'var(--qp-bg-deep, #000000)' }}
            initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.2, ease: [0.32, 0.72, 0, 1] }
            }
            role="dialog"
            aria-modal="true"
            aria-label="Pembantu Rujukan Ustaz AI"
          >
            <div className="mx-auto flex h-full w-full max-w-lg flex-col overscroll-contain sm:max-w-xl md:max-w-2xl">
              <div
                className="flex items-center justify-between px-4 py-2.5"
                style={{
                  background: 'var(--qp-bg-medium, #0a0a0a)',
                  borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.1))',
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl border"
                    style={{
                      borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 40%, transparent))',
                      background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 12%, transparent))',
                    }}
                  >
                    <img
                      src="/icons/nav-ustaz.webp"
                      alt=""
                      width={28}
                      height={28}
                      decoding="async"
                      className="h-7 w-7 rounded-lg object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div
                      className="truncate text-xs font-bold"
                      style={{ color: 'var(--qp-text, #f4f4f5)' }}
                    >
                      Ustaz AI · Bantuan Ayat &amp; Fiqh
                    </div>
                    <div
                      className="truncate text-[10px]"
                      style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                    >
                      Rujukan ASWJ Malaysia &amp; Mazhab Al-Syafi&apos;i
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeUstazModal}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border qp-press cursor-pointer"
                  style={{
                    borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                    background: 'var(--qp-surface-subtle, rgba(255,255,255,0.05))',
                    color: 'var(--qp-text, #f4f4f5)',
                  }}
                  aria-label="Tutup Ustaz AI"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden overscroll-contain">
                <UstazAIChat key={ustazContextPrompt ?? 'default'} initialPrompt={ustazContextPrompt} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══ Floating Raudhah Dock — 5 Balanced Tabs (17KB 3D WebP Icons, >= 44px Targets) ═══ */}
      {!effectiveFocusMode && !(isClient && ustazModalOpen) && (
        <nav
          aria-label="Navigasi Utama"
          className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-2.5"
          style={{
            paddingBottom: 'max(8px, env(safe-area-inset-bottom, 0px))',
          }}
        >
          <div
            className="pointer-events-auto mx-auto grid max-w-lg grid-cols-5 items-center rounded-[2rem] glass-v7 px-1.5 py-1 sm:max-w-xl md:max-w-2xl"
            style={{
              boxShadow: 'var(--qp-shadow-dock)',
            }}
          >
            {TABS.map((tab) => {
              const isActive = effectiveActiveTab === tab.key || (tab.key === 'tetapan' && effectiveActiveTab === 'more')
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.key)
                    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(3)
                  }}
                  className="relative flex min-h-[54px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-[1.5rem] px-1 py-1 qp-press cursor-pointer qp-focus-ring"
                  aria-label={tab.label}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeTabIndicator"
                      className="pointer-events-none absolute inset-0.5 rounded-[1.35rem] border"
                      style={{
                        background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 14%, transparent))',
                        borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 42%, transparent))',
                      }}
                      transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                    />
                  )}
                  <span
                    className={`relative z-[1] flex h-7 w-9 items-center justify-center rounded-xl transition-transform duration-200 ${
                      isActive ? 'scale-105' : ''
                    }`}
                  >
                    <img
                      src={tab.iconSrc}
                      alt=""
                      width={26}
                      height={26}
                      decoding="async"
                      className={`h-[26px] w-[26px] rounded-lg object-cover transition-opacity duration-200 ${
                        isActive ? 'opacity-100' : 'opacity-75'
                      }`}
                    />
                  </span>
                  <span
                    className="relative z-[1] truncate text-[11px] font-semibold leading-tight"
                    style={{
                      color: isActive
                        ? 'var(--qp-accent, #d4af37)'
                        : 'var(--qp-text-secondary, #a1a1aa)',
                    }}
                  >
                    {tab.label}
                  </span>
                </button>
              )
            })}
          </div>
        </nav>
      )}
    </div>
  )
}

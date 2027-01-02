'use client'

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Target, Users, WifiOff, X } from 'lucide-react'
import {
  buildDailySolatKhatamPlan,
  formatHalaqahWhatsAppSummary,
  summarizeHalaqahCircle,
  type HalaqahCircle,
} from '@/lib/smart-khatam'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { KhatamPlanPanel, TARGET_DAY_OPTIONS } from './KhatamPlanPanel'
import { KhatamHalaqahPanel } from './KhatamHalaqahPanel'
import { KhatamOfflinePanel } from './KhatamOfflinePanel'

export type KhatamStudioPanel = 'solat' | 'offline' | 'halaqah'

interface KhatamStudioModalProps {
  open: boolean
  onClose: () => void
  initialPanel?: KhatamStudioPanel
  onOpenSurah?: (surahId: number, ayahNumber?: number) => void
  onOpenOfflineAudio?: () => void
}

const HALAQAH_STORAGE_KEY = 'qp-halaqah-circle-v1'
const TARGET_DAYS_STORAGE_KEY = 'qp-khatam-target-days-v1'
const emptySubscribe = () => () => {}

function loadStoredHalaqah(): HalaqahCircle | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(HALAQAH_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<HalaqahCircle>
    if (typeof parsed.id === 'string' && typeof parsed.name === 'string' && typeof parsed.claims === 'object' && parsed.claims) {
      return parsed as HalaqahCircle
    }
    return null
  } catch {
    return null
  }
}

function loadStoredTargetDays(): number {
  if (typeof window === 'undefined') return 30
  try {
    const raw = Number(window.localStorage.getItem(TARGET_DAYS_STORAGE_KEY))
    return TARGET_DAY_OPTIONS.includes(raw) ? raw : 30
  } catch {
    return 30
  }
}

export function KhatamStudioModal({
  open,
  onClose,
  initialPanel = 'solat',
  onOpenSurah,
  onOpenOfflineAudio,
}: KhatamStudioModalProps) {
  const khatamPages = useQuranPulseStore((s) => s.khatamPages)
  const markPageRead = useQuranPulseStore((s) => s.markPageRead)
  const uzurActive = useQuranPulseStore((s) => s.uzurMode.active)
  const setUzurModeActive = useQuranPulseStore((s) => s.setUzurModeActive)
  const userName = useQuranPulseStore((s) => s.userName)

  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false)
  const [panel, setPanel] = useState<KhatamStudioPanel>(initialPanel)
  const [targetDays, setTargetDays] = useState(30)
  const [halaqahCircle, setHalaqahCircle] = useState<HalaqahCircle | null>(null)
  const [hydrated, setHydrated] = useState(false)

  const [circleNameInput, setCircleNameInput] = useState('Tadarus Keluarga & Surau')
  const [memberNameInput, setMemberNameInput] = useState('Saya')
  const [copiedReport, setCopiedReport] = useState(false)

  useEffect(() => {
    const t = window.setTimeout(() => {
      setTargetDays(loadStoredTargetDays())
      setHalaqahCircle(loadStoredHalaqah())
      setMemberNameInput(userName && userName !== 'Pengguna' ? userName : 'Saya')
      setHydrated(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [userName])

  useEffect(() => {
    if (open) {
      const t = window.setTimeout(() => setPanel(initialPanel), 0)
      return () => window.clearTimeout(t)
    }
  }, [open, initialPanel])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(TARGET_DAYS_STORAGE_KEY, String(targetDays))
    } catch {
      // Ignore storage errors
    }
  }, [targetDays, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      if (halaqahCircle) {
        window.localStorage.setItem(HALAQAH_STORAGE_KEY, JSON.stringify(halaqahCircle))
      } else {
        window.localStorage.removeItem(HALAQAH_STORAGE_KEY)
      }
    } catch {
      // Ignore storage errors
    }
  }, [halaqahCircle, hydrated])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const plan = useMemo(
    () =>
      buildDailySolatKhatamPlan({
        khatamPages,
        khatamTargetDays: targetDays,
        menstruationPause: uzurActive,
      }),
    [khatamPages, targetDays, uzurActive]
  )

  const halaqahStats = useMemo(
    () => (halaqahCircle ? summarizeHalaqahCircle(halaqahCircle) : null),
    [halaqahCircle]
  )

  const handleCompleteSlot = (pages: number[]) => {
    for (const p of pages) {
      markPageRead(p)
    }
  }

  const handleCopyWhatsApp = async () => {
    if (!halaqahCircle) return
    const text = formatHalaqahWhatsAppSummary(halaqahCircle)
    try {
      await navigator.clipboard.writeText(text)
      setCopiedReport(true)
      window.setTimeout(() => setCopiedReport(false), 2500)
    } catch {
      setCopiedReport(false)
    }
  }

  if (!isClient) return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="khatam-studio-title"
            data-testid="khatam-studio-modal"
            className="w-full max-w-2xl rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[88dvh]"
            style={{
              background: 'var(--qp-card-bg, #0a0a0a)',
              border: '1px solid var(--qp-border, rgba(255,255,255,0.14))',
              color: 'var(--qp-text, #f4f4f5)',
            }}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden shrink-0" aria-hidden="true">
              <div
                className="h-1.5 w-10 rounded-full"
                style={{ background: 'var(--qp-border, rgba(255,255,255,0.2))' }}
              />
            </div>

            <div
              className="flex items-center justify-between gap-2 px-4 py-3 shrink-0"
              style={{ borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.1))' }}
            >
              <div className="min-w-0">
                <h2
                  id="khatam-studio-title"
                  className="text-sm sm:text-base font-bold truncate"
                  style={{ color: 'var(--qp-gold, #d4af37)' }}
                >
                  Studio Khatam &amp; Halaqah 30 Juzuk
                </h2>
                <p
                  className="text-[11px] truncate"
                  style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
                >
                  Agihan 5 waktu solat, tadarus keluarga, dan panduan Surah Lazim luar talian.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup Studio Khatam"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border qp-press cursor-pointer"
                style={{
                  borderColor: 'var(--qp-border, rgba(255,255,255,0.1))',
                  background: 'var(--qp-surface-subtle, rgba(255,255,255,0.05))',
                  color: 'var(--qp-text-secondary, #a1a1aa)',
                }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div
              className="grid grid-cols-3 gap-1.5 px-4 py-2.5 shrink-0"
              style={{
                background: 'var(--qp-bg-medium, #0a0a0a)',
                borderBottom: '1px solid var(--qp-border, rgba(255,255,255,0.08))',
              }}
              role="tablist"
            >
              {(
                [
                  { id: 'solat', shortLabel: 'Jadual', label: 'Jadual Solat', icon: Target },
                  { id: 'halaqah', shortLabel: 'Halaqah', label: 'Halaqah 30', icon: Users },
                  { id: 'offline', shortLabel: 'Lazim', label: 'Surah Lazim', icon: WifiOff },
                ] as const
              ).map((tab) => {
                const active = panel === tab.id
                const Icon = tab.icon
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={tab.label}
                    data-testid={`khatam-tab-${tab.id}`}
                    onClick={() => setPanel(tab.id)}
                    className="min-h-[42px] rounded-xl border px-1.5 sm:px-2 text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 sm:gap-1.5 transition-colors qp-press cursor-pointer"
                    style={{
                      background: active ? 'var(--qp-gold-bright, #d4af37)' : 'var(--qp-card-bg, #0a0a0a)',
                      color: active ? '#09090b' : 'var(--qp-text-secondary, #a1a1aa)',
                      borderColor: active ? 'var(--qp-gold-bright, #d4af37)' : 'var(--qp-border, rgba(255,255,255,0.1))',
                    }}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="whitespace-nowrap sm:hidden">{tab.shortLabel}</span>
                    <span className="hidden sm:inline whitespace-nowrap">{tab.label}</span>
                  </button>
                )
              })}
            </div>

            <div
              className="flex-1 overflow-y-auto p-4 space-y-3.5 qp-scroll overscroll-contain"
              style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom, 0px))' }}
            >
              {panel === 'solat' && (
                <KhatamPlanPanel
                  plan={plan}
                  targetDays={targetDays}
                  uzurActive={uzurActive}
                  onSelectTargetDays={setTargetDays}
                  onToggleUzur={() => setUzurModeActive(!uzurActive)}
                  onCompleteSlot={handleCompleteSlot}
                  onOpenRead={() => {
                    onClose()
                    onOpenSurah?.(1, 1)
                  }}
                />
              )}

              {panel === 'halaqah' && (
                <KhatamHalaqahPanel
                  halaqahCircle={halaqahCircle}
                  halaqahStats={halaqahStats}
                  circleNameInput={circleNameInput}
                  memberNameInput={memberNameInput}
                  copiedReport={copiedReport}
                  onCircleNameChange={setCircleNameInput}
                  onMemberNameChange={setMemberNameInput}
                  onSetCircle={setHalaqahCircle}
                  onCopyWhatsApp={() => void handleCopyWhatsApp()}
                />
              )}

              {panel === 'offline' && (
                <KhatamOfflinePanel
                  onClose={onClose}
                  onOpenSurah={onOpenSurah}
                  onOpenOfflineAudio={onOpenOfflineAudio}
                />
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}

'use client'

import { useEffect, useState, useCallback, useSyncExternalStore } from 'react'
import { Download, Share, PlusSquare, X } from 'lucide-react'

const DISMISS_KEY = 'qp-pwa-install-dismissed'
const DISMISS_DURATION_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const emptySubscribe = () => () => {}

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false
  const iosStandalone = Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
  const displayStandalone = window.matchMedia?.('(display-mode: standalone)').matches ?? false
  return iosStandalone || displayStandalone
}

function isDismissedRecently(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY)
    if (!raw) return false
    const ts = Number(raw)
    if (!Number.isFinite(ts)) return false
    return Date.now() - ts < DISMISS_DURATION_MS
  } catch {
    return false
  }
}

function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (!isIOS) return false
  // Exclude Chrome/Firefox/Edge on iOS where Share -> Add to Home Screen differs or isn't primary
  const isOtherIosBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)
  return !isOtherIosBrowser
}

export function PwaInstallBanner() {
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false)
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [installed, setInstalled] = useState(false)

  const handleDismiss = useCallback(() => {
    setDismissed(true)
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()))
    } catch {
      // Ignore storage errors
    }
  }, [])

  useEffect(() => {
    if (!isClient) return

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }

    const onAppInstalled = () => {
      setInstalled(true)
      setDeferredPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', onAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
      window.removeEventListener('appinstalled', onAppInstalled)
    }
  }, [isClient])

  const handleInstallClick = useCallback(async () => {
    if (!deferredPrompt) return
    try {
      await deferredPrompt.prompt()
      const choice = await deferredPrompt.userChoice
      if (choice.outcome === 'accepted') {
        setInstalled(true)
      }
    } catch {
      // Ignore cancelled prompt errors
    } finally {
      setDeferredPrompt(null)
    }
  }, [deferredPrompt])

  if (!isClient || installed || dismissed || isStandaloneMode() || isDismissedRecently()) {
    return null
  }

  const showIosGuide = !deferredPrompt && isIosSafari()
  if (!deferredPrompt && !showIosGuide) {
    return null
  }

  return (
    <div
      className="fixed left-1/2 z-[45] w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 rounded-2xl border border-[#d4af37]/30 bg-[#0a0a0c]/95 p-3 shadow-2xl backdrop-blur-xl"
      style={{ bottom: 'calc(5.25rem + env(safe-area-inset-bottom, 0px))' }}
      role="region"
      aria-label="Pasang aplikasi QuranPulse"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/10 text-[#d4af37]">
          <Download className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-xs font-semibold text-white">Pasang QuranPulse</p>
          {deferredPrompt ? (
            <>
              <p className="text-[11px] leading-relaxed text-zinc-400">
                Akses pantas skrin penuh untuk bacaan Al-Quran, Iqra &amp; waktu solat.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4af37] px-3 py-1.5 text-[11px] font-semibold text-black transition-colors hover:bg-[#e5c158] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Pasang App
                </button>
              </div>
            </>
          ) : (
            <p className="text-[11px] leading-relaxed text-zinc-300">
              Tekan <Share className="mx-0.5 inline h-3.5 w-3.5 text-[#d4af37]" />{' '}
              <strong className="text-white">Kongsi</strong> →{' '}
              <PlusSquare className="mx-0.5 inline h-3.5 w-3.5 text-[#d4af37]" />{' '}
              <strong className="text-white">Add to Home Screen</strong> untuk aktifkan Azan &amp; simpanan lokal kekal di iPhone.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          className="shrink-0 rounded-lg p-1 text-zinc-500 transition-colors hover:bg-white/5 hover:text-zinc-200 cursor-pointer"
          aria-label="Tutup panduan pasang"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

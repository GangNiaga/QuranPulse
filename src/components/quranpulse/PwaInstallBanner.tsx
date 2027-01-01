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
      className="mx-4 mt-2 rounded-2xl border px-3 py-2 glass-v7"
      style={{
        borderColor: 'var(--qp-accent-border, color-mix(in srgb, var(--qp-gold) 32%, transparent))',
      }}
      role="region"
      aria-label="Pasang aplikasi QuranPulse"
    >
      <div className="flex items-center gap-2.5">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
          style={{
            background: 'var(--qp-accent-soft, color-mix(in srgb, var(--qp-gold) 14%, transparent))',
            color: 'var(--qp-accent, #d4af37)',
          }}
        >
          <Download className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1">
          {deferredPrompt ? (
            <div className="flex items-center justify-between gap-2">
              <p
                className="truncate text-xs font-medium"
                style={{ color: 'var(--qp-text, #f4f4f5)' }}
              >
                Pasang QuranPulse untuk akses luar talian penuh
              </p>
              <button
                type="button"
                onClick={handleInstallClick}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold qp-press cursor-pointer"
                style={{
                  background: 'var(--qp-accent, #d4af37)',
                  color: '#000000',
                }}
              >
                Pasang
              </button>
            </div>
          ) : (
            <p
              className="text-[11px] leading-snug"
              style={{ color: 'var(--qp-text-secondary, #a1a1aa)' }}
            >
              Tekan <Share className="mx-0.5 inline h-3 w-3" style={{ color: 'var(--qp-accent, #d4af37)' }} />{' '}
              <strong style={{ color: 'var(--qp-text, #f4f4f5)' }}>Kongsi</strong> →{' '}
              <PlusSquare className="mx-0.5 inline h-3 w-3" style={{ color: 'var(--qp-accent, #d4af37)' }} />{' '}
              <strong style={{ color: 'var(--qp-text, #f4f4f5)' }}>Add to Home Screen</strong>{' '}
              untuk aktifkan Azan &amp; simpanan lokal kekal di iPhone.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl qp-press cursor-pointer"
          style={{ color: 'var(--qp-text-muted, #71717a)' }}
          aria-label="Tutup panduan pasang"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'

interface WakeLockSentinelLike {
  released?: boolean
  release: () => Promise<void>
  addEventListener?: (type: 'release', listener: () => void) => void
}

interface NavigatorWithWakeLock extends Omit<Navigator, 'wakeLock'> {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>
  }
}

export function useWakeLock(active: boolean): { isSupported: boolean; isLocked: boolean } {
  const isSupported =
    typeof navigator !== 'undefined' &&
    typeof (navigator as NavigatorWithWakeLock).wakeLock?.request === 'function'

  const [isLocked, setIsLocked] = useState(false)
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null)

  useEffect(() => {
    if (!active || !isSupported) {
      if (sentinelRef.current) {
        const prev = sentinelRef.current
        sentinelRef.current = null
        void prev.release().catch(() => undefined)
      }
      return
    }

    let cancelled = false

    const acquire = async () => {
      try {
        if (document.visibilityState !== 'visible') return
        if (sentinelRef.current && !sentinelRef.current.released) return

        const nav = navigator as NavigatorWithWakeLock
        const sentinel = await nav.wakeLock?.request('screen')
        if (!sentinel) return

        if (cancelled) {
          void sentinel.release().catch(() => undefined)
          return
        }

        sentinelRef.current = sentinel
        setIsLocked(true)

        sentinel.addEventListener?.('release', () => {
          if (sentinelRef.current === sentinel) {
            sentinelRef.current = null
          }
          if (!cancelled) {
            setIsLocked(false)
          }
        })
      } catch {
        // Fails gracefully on iOS low-power mode or unsupported contexts
        if (!cancelled) {
          setIsLocked(false)
        }
      }
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !cancelled) {
        void acquire()
      }
    }

    void acquire()
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      if (sentinelRef.current) {
        const current = sentinelRef.current
        sentinelRef.current = null
        void current.release().catch(() => undefined)
      }
      setIsLocked(false)
    }
  }, [active, isSupported])

  return { isSupported, isLocked: active && isSupported ? isLocked : false }
}

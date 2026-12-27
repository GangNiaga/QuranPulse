'use client'

import { useEffect, useState } from 'react'
import { AppShell } from '@/components/quranpulse/AppShell'
import { SplashScreen } from '@/components/quranpulse/SplashScreen'

export default function Home() {
  const [showSplash, setShowSplash] = useState(true)
  const [appReady, setAppReady] = useState(false)

  useEffect(() => {
    // Splash auto-dismisses cleanly; avoid long blocking waits or double splash
    const timer = setTimeout(() => {
      setShowSplash(false)
      setAppReady(true)
    }, 1400)
    return () => clearTimeout(timer)
  }, [])

  const handleSkipSplash = () => {
    setShowSplash(false)
    setAppReady(true)
  }

  return (
    <div className="qp-shell qp-geometric-bg" style={{ background: 'var(--qp-bg-deep, #000000)', minHeight: '100dvh' }}>
      <div onClick={showSplash ? handleSkipSplash : undefined}>
        <SplashScreen isVisible={showSplash} />
      </div>
      {appReady && <AppShell />}
    </div>
  )
}

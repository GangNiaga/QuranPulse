'use client'

import { useEffect, useState } from 'react'
import { AppShell } from '@/components/quranpulse/AppShell'
import { SplashScreen } from '@/components/quranpulse/SplashScreen'

export default function Home() {
  const [showSplash, setShowSplash] = useState(true)

  useEffect(() => {
    // Brief splash; AppShell is mounted immediately so navigation & above-the-fold UI are ready
    const timer = setTimeout(() => {
      setShowSplash(false)
    }, 650)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="qp-shell qp-geometric-bg" style={{ background: 'var(--qp-bg-deep, #000000)', minHeight: '100dvh' }}>
      <div onClick={showSplash ? () => setShowSplash(false) : undefined}>
        <SplashScreen isVisible={showSplash} />
      </div>
      <AppShell />
    </div>
  )
}

'use client'

import { useEffect } from 'react'
import { applyTheme, THEMES, type AppThemeId } from '@/components/quranpulse/ThemeSwitcherModal'

/**
 * Keeps standalone routes (e.g. /privacy) synchronized with the user's saved
 * QuranPulse theme (raudhah, oled, auto-solat, parchment, navy, sapphire)
 * even on direct loads or hard reloads without AppShell mounted.
 */
export function PrivacyThemeSync() {
  useEffect(() => {
    try {
      const saved = localStorage.getItem('quranpulse_theme') as AppThemeId | null
      const resolved: AppThemeId =
        saved && THEMES.some((t) => t.id === saved) ? saved : 'oled'
      applyTheme(resolved)
    } catch {
      // Ignore storage access errors in restricted browsing modes
    }
  }, [])

  return null
}

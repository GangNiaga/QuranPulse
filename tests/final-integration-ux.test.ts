import { describe, test, expect } from 'bun:test'
import fs from 'node:fs'
import path from 'node:path'
import { resolveEffectiveTheme } from '@/components/quranpulse/ThemeSwitcherModal'

describe('Final Integration — Raudhah V2027 + Calm OLED, Auto-Solat, Deep-Link, Tetapan Wiring & Iqra Polish', () => {
  test('resolveEffectiveTheme switches raudhah V2027 during daytime (Syuruk-Maghrib MYT) and oled at night', () => {
    const windowTimes = { subuh: '05:55', syuruk: '07:10', maghrib: '19:15' }
    // 10:00 MYT === 02:00 UTC
    const morning = new Date('2026-12-29T02:00:00Z')
    expect(resolveEffectiveTheme('auto-solat', windowTimes, morning)).toBe('raudhah')

    // 20:30 MYT === 12:30 UTC
    const night = new Date('2026-12-29T12:30:00Z')
    expect(resolveEffectiveTheme('auto-solat', windowTimes, night)).toBe('oled')

    // Non-auto themes pass through unchanged
    expect(resolveEffectiveTheme('raudhah', windowTimes, morning)).toBe('raudhah')
    expect(resolveEffectiveTheme('parchment', windowTimes, night)).toBe('parchment')
  })

  test('globals.css defines Raudhah V2027 light palette, glass-v7, dot pattern & emil-design-eng tokens', () => {
    const css = fs.readFileSync(
      path.join(process.cwd(), 'src', 'app', 'globals.css'),
      'utf8'
    )
    expect(css).toContain('#FAFAF5')
    expect(css).toContain('#1B6B5A')
    expect(css).toContain('#C4972A')
    expect(css).toContain('#2D2A26')
    expect(css).toContain('.glass-v7')
    expect(css).toContain('.bg-pattern-dots-raudhah')
    expect(css).toContain('--ease-out: cubic-bezier(0.23, 1, 0.32, 1)')
    expect(css).toContain('--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)')
    expect(css).toContain('.qp-tabular')
    expect(css).toContain('.qp-press')
    expect(css).toContain('@media (hover: hover) and (pointer: fine)')
  })

  test('AppShell Floating Raudhah Dock, PwaInstallBanner non-overlap & HomeTab Calm 1-Screen Dashboard', () => {
    const shellSrc = fs.readFileSync(
      path.join(process.cwd(), 'src', 'components', 'quranpulse', 'AppShell.tsx'),
      'utf8'
    )
    expect(shellSrc).toContain('rounded-[2rem] glass-v7')
    expect(shellSrc).toContain('/icons/nav-utama.webp')
    expect(shellSrc).toContain('/icons/nav-tetapan.webp')
    expect(shellSrc).toContain("e.key === 'Escape'")
    expect(shellSrc).toContain('overscroll-contain')

    const pwaSrc = fs.readFileSync(
      path.join(process.cwd(), 'src', 'components', 'quranpulse', 'PwaInstallBanner.tsx'),
      'utf8'
    )
    expect(pwaSrc).not.toContain('fixed left-1/2')
    expect(pwaSrc).not.toContain('Screenuntuk')
    expect(pwaSrc).toContain('Add to Home Screen</strong>{\' \'}')

    const tabsDir = path.join(process.cwd(), 'src', 'components', 'quranpulse', 'tabs')
    const homeSrc = [
      path.join(tabsDir, 'HomeTab.tsx'),
      path.join(tabsDir, 'home', 'HomePrayerHero.tsx'),
      path.join(tabsDir, 'home', 'HomeQuickCards.tsx'),
      path.join(tabsDir, 'home', 'HomeDailyInspiration.tsx'),
    ]
      .map((fp) => fs.readFileSync(fp, 'utf8'))
      .join('\n')
    expect(homeSrc).toContain('rounded-[1.75rem] glass-v7')
    expect(homeSrc).toContain('strokeDashoffset={ringOffset}')
    expect(homeSrc).toContain('grid-cols-7')
    expect(homeSrc).not.toContain('h-[140px] overflow-hidden')
    expect(homeSrc).toContain('Jadual penuh')
    expect(homeSrc).toContain('openUstazWithPrompt(null)')
    expect(homeSrc).toContain("seasonalContext.kind !== 'daily'")
  })

  test('TetapanTab integrates SokongBeradab, quran-reader JSON export/import, 2027 zone confirmation & language persistence', () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), 'src', 'components', 'quranpulse', 'tabs', 'TetapanTab.tsx'),
      'utf8'
    )
    expect(src).toContain('SokongBeradab')
    expect(src).toContain('moment="tetapan"')
    expect(src).toContain('exportQuranReaderData')
    expect(src).toContain('importQuranReaderData')
    expect(src).toContain('getZoneSplit2027Notice')
    expect(src).toContain('markZoneSplit2027Confirmed')
    expect(src).toContain('quranpulse_language')
  })

  test('AppShell wires parseStudyLinkSearch deep-link and IqraTab wires KuizMiniSurah daily revision', () => {
    const shellSrc = fs.readFileSync(
      path.join(process.cwd(), 'src', 'components', 'quranpulse', 'AppShell.tsx'),
      'utf8'
    )
    expect(shellSrc).toContain('parseStudyLinkSearch')
    expect(shellSrc).toContain('quranpulse_language')

    const iqraSrc = fs.readFileSync(
      path.join(process.cwd(), 'src', 'components', 'quranpulse', 'tabs', 'IqraTab.tsx'),
      'utf8'
    )
    expect(iqraSrc).toContain('KuizMiniSurah')
    expect(iqraSrc).toContain('mode="daily-revision"')
  })

  test('IqraTab and tabs/iqra/** have ZERO <12px text classes and ZERO decorative emojis', () => {
    const base = path.join(process.cwd(), 'src', 'components', 'quranpulse', 'tabs')
    const files: string[] = [path.join(base, 'IqraTab.tsx')]
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fp = path.join(dir, entry.name)
        if (entry.isDirectory()) walk(fp)
        else if (/\.(ts|tsx)$/.test(entry.name)) files.push(fp)
      }
    }
    walk(path.join(base, 'iqra'))

    const smallRe = /text-\[(?:[0-9]|10|11)px\]/g
    const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu

    for (const fp of files) {
      const content = fs.readFileSync(fp, 'utf8')
      expect(content.match(smallRe)).toBeNull()
      expect(content.match(emojiRe)).toBeNull()
    }
  })
})

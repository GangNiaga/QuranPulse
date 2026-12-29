import { describe, test, expect } from 'bun:test'
import fs from 'node:fs'
import path from 'node:path'
import { resolveEffectiveTheme } from '@/components/quranpulse/ThemeSwitcherModal'

describe('Final Integration — Auto-Solat Theme, Deep-Link, Tetapan Wiring & Iqra Polish', () => {
  test('resolveEffectiveTheme switches parchment during daytime (Syuruk-Maghrib MYT) and oled at night', () => {
    const windowTimes = { subuh: '05:55', syuruk: '07:10', maghrib: '19:15' }
    // 10:00 MYT === 02:00 UTC
    const morning = new Date('2026-12-29T02:00:00Z')
    expect(resolveEffectiveTheme('auto-solat', windowTimes, morning)).toBe('parchment')

    // 20:30 MYT === 12:30 UTC
    const night = new Date('2026-12-29T12:30:00Z')
    expect(resolveEffectiveTheme('auto-solat', windowTimes, night)).toBe('oled')

    // Non-auto themes pass through unchanged
    expect(resolveEffectiveTheme('raudhah', windowTimes, morning)).toBe('raudhah')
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

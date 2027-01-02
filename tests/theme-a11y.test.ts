import { describe, expect, test } from 'bun:test'
import {
  cyclePrayerPreviewPhase,
  getContrastRatio,
  getPrayerAtmosphere,
  getPrayerSlotVisual,
  getTasbihMilestoneAnnouncement,
  resolveActivePrayerSchedule,
  THEME_CONTRAST_TOKENS,
  THEME_IDENTITIES,
  type ThemeId,
} from '@/lib/theme-a11y'

describe('theme-a11y', () => {
  test('all 4 QuranPulse themes satisfy WCAG AA (>= 4.5:1) across core foreground/background pairs', () => {
    const themeIds: ThemeId[] = ['dark', 'sepia', 'light', 'contrast']

    for (const id of themeIds) {
      const t = THEME_CONTRAST_TOKENS[id]
      expect(getContrastRatio(t.ink, t.canvas)).toBeGreaterThanOrEqual(7.0)
      expect(getContrastRatio(t.ink, t.surface)).toBeGreaterThanOrEqual(7.0)
      expect(getContrastRatio(t.inkSecondary, t.surface)).toBeGreaterThanOrEqual(4.5)
      expect(getContrastRatio(t.inkMuted, t.surface)).toBeGreaterThanOrEqual(4.5)
      expect(getContrastRatio(t.accent, t.surface)).toBeGreaterThanOrEqual(4.5)
      expect(getContrastRatio(t.goldInk, t.goldSolid)).toBeGreaterThanOrEqual(4.5)
      expect(getContrastRatio(t.terracottaInk, t.terracotta)).toBeGreaterThanOrEqual(4.5)

      const hero = getPrayerAtmosphere('Asar', id)
      expect(getContrastRatio(hero.primaryText, t.heroBgSample)).toBeGreaterThanOrEqual(7.0)
      expect(getContrastRatio(hero.goldText, t.heroBgSample)).toBeGreaterThanOrEqual(4.5)
    }

    const hc = THEME_CONTRAST_TOKENS.contrast
    expect(getContrastRatio(hc.ink, hc.surface)).toBeGreaterThanOrEqual(15)
    expect(getContrastRatio(hc.inkMuted, hc.surface)).toBeGreaterThanOrEqual(10)
  })

  test('all 4 themes define distinct display, body, and Arabic typography identities', () => {
    const themeIds: ThemeId[] = ['dark', 'sepia', 'light', 'contrast']
    expect(new Set(themeIds.map((id) => THEME_IDENTITIES[id].displayFontName)).size).toBe(4)
    expect(new Set(themeIds.map((id) => THEME_IDENTITIES[id].bodyFontName)).size).toBe(4)
    expect(new Set(themeIds.map((id) => THEME_IDENTITIES[id].arabicFontName)).size).toBe(4)
  })

  test('getPrayerAtmosphere maps all 6 Malay prayer phases with distinct skies per theme', () => {
    expect(getPrayerAtmosphere('Subuh').phaseId).toBe('fajr')
    expect(getPrayerAtmosphere('Subuh').isNight).toBe(true)
    expect(getPrayerAtmosphere('Syuruk').phaseId).toBe('syuruk')
    expect(getPrayerAtmosphere('Zohor').phaseId).toBe('dhuhr')
    expect(getPrayerAtmosphere('Asar').phaseId).toBe('asr')
    expect(getPrayerAtmosphere('Maghrib').phaseId).toBe('maghrib')
    expect(getPrayerAtmosphere('Maghrib').isNight).toBe(false)
    expect(getPrayerAtmosphere('Isyak').phaseId).toBe('isha')
    expect(getPrayerAtmosphere('Isyak').isNight).toBe(true)

    const allPrayers = ['Subuh', 'Syuruk', 'Zohor', 'Asar', 'Maghrib', 'Isyak']
    for (const theme of ['dark', 'sepia', 'light', 'contrast'] as ThemeId[]) {
      const atmospheres = allPrayers.map((p) => getPrayerAtmosphere(p, theme))
      expect(new Set(atmospheres.map((a) => a.gradient)).size).toBe(6)
      for (const a of atmospheres) {
        expect(a.hillBackColor).toMatch(/^#[0-9a-fA-F]{6}$/)
        expect(a.hillFrontColor).toMatch(/^#[0-9a-fA-F]{6}$/)
      }
    }
  })

  test('getPrayerSlotVisual provides 5 distinct atmospheric micro-sky tiles per theme', () => {
    const fivePrayers = ['Subuh', 'Zohor', 'Asar', 'Maghrib', 'Isyak']
    for (const theme of ['dark', 'sepia', 'light', 'contrast'] as ThemeId[]) {
      expect(new Set(fivePrayers.map((p) => getPrayerSlotVisual(p, theme, 'default').background)).size).toBe(5)
      expect(new Set(fivePrayers.map((p) => getPrayerSlotVisual(p, theme, 'next').background)).size).toBe(5)
    }
  })

  test('resolveActivePrayerSchedule, cyclePrayerPreviewPhase and Tasbih announcements work accurately', () => {
    const sample = [
      { name: 'Subuh', time: '05:55' },
      { name: 'Syuruk', time: '07:10' },
      { name: 'Zohor', time: '13:15' },
      { name: 'Asar', time: '16:30' },
      { name: 'Maghrib', time: '19:20' },
      { name: 'Isyak', time: '20:30' },
    ]

    const night = resolveActivePrayerSchedule(2 * 60, sample)
    expect(night.currentPrayer.name).toBe('Isyak')
    expect(night.nextPrayer.name).toBe('Subuh')
    expect(night.phaseProgress).toBeGreaterThanOrEqual(4)
    expect(night.phaseProgress).toBeLessThanOrEqual(96)

    const midday = resolveActivePrayerSchedule(14 * 60 + 30, sample)
    expect(midday.currentPrayer.name).toBe('Zohor')
    expect(midday.nextPrayer.name).toBe('Asar')

    let phase = cyclePrayerPreviewPhase(null)
    const visited: Array<string | null> = [phase]
    for (let i = 0; i < 6; i++) {
      phase = cyclePrayerPreviewPhase(phase)
      visited.push(phase)
    }
    expect(visited).toEqual(['fajr', 'syuruk', 'dhuhr', 'asr', 'maghrib', 'isha', null])

    expect(getTasbihMilestoneAnnouncement(0, 33)).toBeNull()
    expect(getTasbihMilestoneAnnouncement(10, 33)).toBe('Kiraan zikir 10 daripada 33.')
    expect(getTasbihMilestoneAnnouncement(33, 33)).toBe('Alhamdulillah, sasaran 33 zikir selesai.')
  })
})

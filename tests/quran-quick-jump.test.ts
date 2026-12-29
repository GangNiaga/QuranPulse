import { describe, expect, test } from 'bun:test'
import fs from 'node:fs'
import path from 'node:path'
import { resolveQuickJumpCommands } from '@/components/quranpulse/tabs/quran/quick-jump-utils'

describe('Celestial Library V2027 — Quick-Jump Command Palette & Quran Modularity', () => {
  test('resolves exact surah:ayah references (e.g. 2:255, 36:58, 18:10) and clamps out-of-range ayah', () => {
    const kursi = resolveQuickJumpCommands('2:255')
    expect(kursi[0]).toMatchObject({ kind: 'ayah', surahId: 2, ayahNumber: 255 })

    const yasin58 = resolveQuickJumpCommands('36:58')
    expect(yasin58[0]).toMatchObject({ kind: 'ayah', surahId: 36, ayahNumber: 58 })

    const clamped = resolveQuickJumpCommands('1:99')
    expect(clamped[0]).toMatchObject({ kind: 'ayah', surahId: 1, ayahNumber: 7 })
  })

  test('resolves Juz (1-30) and Mushaf pages (1-604) accurately', () => {
    const juz30 = resolveQuickJumpCommands('Juz 30')
    expect(juz30[0]).toMatchObject({ kind: 'juz', juzNumber: 30 })

    const muka604 = resolveQuickJumpCommands('muka 604')
    expect(muka604[0]).toMatchObject({ kind: 'mushaf', pageNumber: 604 })

    const page1 = resolveQuickJumpCommands('page 1')
    expect(page1[0]).toMatchObject({ kind: 'mushaf', pageNumber: 1 })

    expect(resolveQuickJumpCommands('Juz 31').some((r) => r.kind === 'juz')).toBe(false)
    expect(resolveQuickJumpCommands('muka 605').some((r) => r.kind === 'mushaf')).toBe(false)
  })

  test('matches Latin-tolerant surah names (Yasin, Maryam, Al-Kahfi)', () => {
    const yasin = resolveQuickJumpCommands('Yasin')
    expect(yasin[0]?.kind).toBe('surah')
    if (yasin[0]?.kind === 'surah') expect(yasin[0].surah.id).toBe(36)

    const maryam = resolveQuickJumpCommands('Maryam')
    expect(maryam[0]?.kind).toBe('surah')
    if (maryam[0]?.kind === 'surah') expect(maryam[0].surah.id).toBe(19)

    const kahfi = resolveQuickJumpCommands('Al-Kahfi')
    expect(kahfi[0]?.kind).toBe('surah')
    if (kahfi[0]?.kind === 'surah') expect(kahfi[0].surah.id).toBe(18)
  })

  test('provides default curated quick jumps when query is empty', () => {
    const defaults = resolveQuickJumpCommands('')
    expect(defaults.length).toBeGreaterThanOrEqual(5)
    expect(defaults.some((d) => d.kind === 'ayah' && d.surahId === 2 && d.ayahNumber === 255)).toBe(true)
    expect(defaults.some((d) => d.kind === 'juz' && d.juzNumber === 30)).toBe(true)
    expect(defaults.some((d) => d.kind === 'mushaf' && d.pageNumber === 1)).toBe(true)
  })

  test('every QuranTab.tsx and tabs/quran/** file stays strictly under 400 lines', () => {
    const root = process.cwd()
    const quranTabPath = path.join(root, 'src', 'components', 'quranpulse', 'tabs', 'QuranTab.tsx')
    const quranDir = path.join(root, 'src', 'components', 'quranpulse', 'tabs', 'quran')
    const targets = [
      quranTabPath,
      ...fs.readdirSync(quranDir)
        .filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'))
        .map((f) => path.join(quranDir, f)),
    ]

    for (const filePath of targets) {
      const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/).length
      expect(lines).toBeLessThan(400)
    }
  })
})

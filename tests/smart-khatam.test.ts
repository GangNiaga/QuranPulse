import { describe, expect, test } from 'bun:test'
import {
  buildDailySolatKhatamPlan,
  claimHalaqahJuz,
  compareRecitedArabicWords,
  createHalaqahCircle,
  formatHalaqahWhatsAppSummary,
  normalizeArabicForCheck,
  OFFLINE_SURAH_PACKS,
  searchGlobalCommandPalette,
  summarizeHalaqahCircle,
  toggleHalaqahJuzComplete,
} from '@/lib/smart-khatam'

describe('smart-khatam', () => {
  test('buildDailySolatKhatamPlan distributes 30-day Khatam pages evenly across 5 daily prayers', () => {
    const plan = buildDailySolatKhatamPlan({
      khatamPages: [],
      khatamTargetDays: 30,
      menstruationPause: false,
    })

    expect(plan.pagesPerDay).toBe(21)
    expect(plan.slots).toHaveLength(5)
    expect(plan.slots[0].id).toBe('subuh')
    expect(plan.slots[0].pages).toHaveLength(5)
    expect(plan.slots[1].pages).toHaveLength(4)
    expect(plan.slots[4].id).toBe('isyak')
    expect(plan.slots[0].startPage).toBe(1)
    expect(plan.slots[4].endPage).toBe(21)
    expect(plan.pausedForUzur).toBe(false)
  })

  test('buildDailySolatKhatamPlan respects Mod Uzur pause and shifts remaining pages cleanly', () => {
    const readPages = Array.from({ length: 100 }, (_, i) => i + 1)
    const plan = buildDailySolatKhatamPlan({
      khatamPages: readPages,
      khatamTargetDays: 30,
      menstruationPause: true,
    })

    expect(plan.pagesReadCount).toBe(100)
    expect(plan.remainingPages).toBe(504)
    expect(plan.pausedForUzur).toBe(true)
    expect(plan.todayTargetPages).toBe(0)
    expect(plan.slots[0].startPage).toBe(101)
  })

  test('Halaqah 30-Juzuk Circle supports create, claim, unclaim, completion toggle, and WhatsApp report', () => {
    let circle = createHalaqahCircle('Tadarus Keluarga Ahmad', 'QP-AHMD-2026')
    expect(circle.inviteCode).toBe('QP-AHMD-2026')

    circle = claimHalaqahJuz(circle, 1, 'Aiman')
    circle = claimHalaqahJuz(circle, 2, 'Siti')
    circle = toggleHalaqahJuzComplete(circle, 1, 'Aiman')

    const stats = summarizeHalaqahCircle(circle)
    expect(stats.claimedCount).toBe(2)
    expect(stats.completedCount).toBe(1)
    expect(stats.openCount).toBe(28)

    const report = formatHalaqahWhatsAppSummary(circle)
    expect(report).toContain('Tadarus Keluarga Ahmad')
    expect(report).toContain('Juzuk 01: [Selesai] Aiman')
    expect(report).toContain('Juzuk 02: [Ditempah] Siti')

    circle = claimHalaqahJuz(circle, 2, 'Siti')
    expect(circle.claims[2]).toBeUndefined()
  })

  test('compareRecitedArabicWords ignores diacritics and handles minor skipped words accurately', () => {
    const expected = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ'
    const spoken = 'بسم الله الرحمن الرحيم'
    const result = compareRecitedArabicWords(expected, spoken)
    expect(result.accuracy).toBe(100)
    expect(result.matchedCount).toBe(4)

    const partial = compareRecitedArabicWords(expected, 'بسم الله الرحيم')
    expect(partial.matchedCount).toBe(3)
    expect(partial.words[2].matched).toBe(false)
    expect(partial.words[3].matched).toBe(true)
    expect(normalizeArabicForCheck('ٱلْحَمْدُ')).toBe('الحمد')
  })

  test('searchGlobalCommandPalette finds Surahs, direct surah:ayah jumps, Ibadah tools, and Iqra books', () => {
    const kahfi = searchGlobalCommandPalette('kahfi')
    expect(kahfi.some((i) => i.action.type === 'surah' && i.action.surahId === 18)).toBe(true)

    const tahlil = searchGlobalCommandPalette('tahlil')
    expect(tahlil.some((i) => i.action.type === 'ibadah' && i.action.view === 'tahlil')).toBe(true)

    const iqra3 = searchGlobalCommandPalette('iqra 3')
    expect(iqra3.some((i) => i.action.type === 'iqra' && i.action.book === 3)).toBe(true)

    const directJump = searchGlobalCommandPalette('2:255')
    expect(directJump).toHaveLength(1)
    expect(directJump[0].action).toEqual({ type: 'surah', surahId: 2, ayahNumber: 255 })

    expect(OFFLINE_SURAH_PACKS.length).toBeGreaterThanOrEqual(6)
  })
})

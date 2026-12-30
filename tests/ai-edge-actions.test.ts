import { describe, expect, test } from 'bun:test'
import {
  FUNCTION_GEMMA_TOOL_SCHEMAS,
  parseQuickAction,
} from '@/lib/ai-edge/quick-actions'

describe('FunctionGemma tool schemas', () => {
  test('exports standard tool declarations', () => {
    expect(FUNCTION_GEMMA_TOOL_SCHEMAS.length).toBeGreaterThanOrEqual(6)
    const names = FUNCTION_GEMMA_TOOL_SCHEMAS.map((t) => t.name)
    expect(names).toContain('open_surah')
    expect(names).toContain('set_theme')
    expect(names).toContain('navigate_ibadah')
    expect(names).toContain('navigate_tab')
    expect(names).toContain('set_accessibility')
    expect(names).toContain('open_ustaz_ai')
  })
})

describe('parseQuickAction', () => {
  test('opens surah with ayah in Malay', () => {
    const res = parseQuickAction('buka surah al-kahfi ayat 10')
    expect(res).toEqual({
      kind: 'open-surah',
      surahId: 18,
      surahName: 'Al-Kahf',
      ayah: 10,
      label: 'Buka Al-Kahf ayat 10',
      confidence: expect.any(Number),
    })
  })

  test('opens surah yasin without ayah', () => {
    const res = parseQuickAction('surah yasin')
    expect(res?.kind).toBe('open-surah')
    if (res?.kind === 'open-surah') {
      expect(res.surahId).toBe(36)
      expect(res.ayah).toBe(1)
    }
  })

  test('opens surah in English', () => {
    const res = parseQuickAction('go to al-mulk 1')
    expect(res?.kind).toBe('open-surah')
    if (res?.kind === 'open-surah') {
      expect(res.surahId).toBe(67)
      expect(res.ayah).toBe(1)
    }
  })

  test('opens surah:ayah shorthand', () => {
    const res = parseQuickAction('buka 2:255')
    expect(res?.kind).toBe('open-surah')
    if (res?.kind === 'open-surah') {
      expect(res.surahId).toBe(2)
      expect(res.ayah).toBe(255)
    }
  })

  test('opens direct surah name al-fatihah', () => {
    const res = parseQuickAction('al-fatihah')
    expect(res?.kind).toBe('open-surah')
    if (res?.kind === 'open-surah') {
      expect(res.surahId).toBe(1)
    }
  })

  test('switches themes (raudhah, oled, auto-solat, parchment)', () => {
    expect(parseQuickAction('pasang mod raudhah')).toMatchObject({ kind: 'set-theme', theme: 'raudhah' })
    expect(parseQuickAction('mod gelap')).toMatchObject({ kind: 'set-theme', theme: 'oled' })
    expect(parseQuickAction('theme oled')).toMatchObject({ kind: 'set-theme', theme: 'oled' })
    expect(parseQuickAction('auto solat')).toMatchObject({ kind: 'set-theme', theme: 'auto-solat' })
    expect(parseQuickAction('tema parchment')).toMatchObject({ kind: 'set-theme', theme: 'parchment' })
  })

  test('navigates Ibadah modules', () => {
    expect(parseQuickAction('kiblat')).toMatchObject({ kind: 'navigate-ibadah', view: 'qibla' })
    expect(parseQuickAction('tasbih')).toMatchObject({ kind: 'navigate-ibadah', view: 'tasbih' })
    expect(parseQuickAction('qadha puasa')).toMatchObject({ kind: 'navigate-ibadah', view: 'qadha' })
    expect(parseQuickAction('rumah arwah')).toMatchObject({ kind: 'navigate-ibadah', view: 'tahlil' })
    expect(parseQuickAction('hadis')).toMatchObject({ kind: 'navigate-ibadah', view: 'hadith' })
    expect(parseQuickAction('khutbah')).toMatchObject({ kind: 'navigate-ibadah', view: 'khutbah' })
    expect(parseQuickAction('kalendar')).toMatchObject({ kind: 'navigate-ibadah', view: 'kalendar' })
    expect(parseQuickAction('wakaf')).toMatchObject({ kind: 'navigate-ibadah', view: 'wakaf' })
    expect(parseQuickAction('waktu solat')).toMatchObject({ kind: 'navigate-ibadah', view: 'prayer' })
  })

  test('navigates main tabs', () => {
    expect(parseQuickAction('belajar')).toMatchObject({ kind: 'navigate-tab', tab: 'iqra' })
    expect(parseQuickAction('tajwid')).toMatchObject({ kind: 'navigate-tab', tab: 'iqra' })
    expect(parseQuickAction('tetapan')).toMatchObject({ kind: 'navigate-tab', tab: 'tetapan' })
    expect(parseQuickAction('utama')).toMatchObject({ kind: 'navigate-tab', tab: 'home' })
    expect(parseQuickAction('mushaf')).toMatchObject({ kind: 'navigate-tab', tab: 'quran' })
  })

  test('parses accessibility toggles', () => {
    expect(parseQuickAction('mod warga emas')).toMatchObject({ kind: 'accessibility', action: 'elderly-toggle' })
    expect(parseQuickAction('besarkan tulisan')).toMatchObject({ kind: 'accessibility', action: 'font-larger' })
    expect(parseQuickAction('mod fokus')).toMatchObject({ kind: 'accessibility', action: 'focus-toggle' })
  })

  test('parses qadha puasa days', () => {
    const res = parseQuickAction('kira qadha puasa 4 hari')
    expect(res).toMatchObject({
      kind: 'navigate-ibadah',
      view: 'qadha',
      meta: { days: 4 },
    })
  })

  test('hands off to Ustaz AI', () => {
    const res = parseQuickAction('tanya ustaz hukum solat jamak')
    expect(res).toMatchObject({
      kind: 'open-ustaz',
      prompt: 'hukum solat jamak',
    })
  })

  test('returns null for gibberish or empty input', () => {
    expect(parseQuickAction('')).toBeNull()
    expect(parseQuickAction('   ')).toBeNull()
    expect(parseQuickAction('zxqvbnm 987654 foo bar')).toBeNull()
  })
})

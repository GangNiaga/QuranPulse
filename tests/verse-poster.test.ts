import { describe, expect, test } from 'bun:test'
import {
  POSTER_ASPECTS,
  POSTER_THEMES,
  DEFAULT_WATERMARK_DOMAIN,
  getPosterTheme,
  wrapTextByChars,
  buildPosterShareCaption,
  buildWhatsAppShareUrl,
} from '@/lib/verse-poster-canvas'

describe('QuranPulse Verse Poster Engine', () => {
  test('defines 3 social/WhatsApp aspect ratios with safe zones', () => {
    expect(POSTER_ASPECTS.story.width).toBe(1080)
    expect(POSTER_ASPECTS.story.height).toBe(1920)
    expect(POSTER_ASPECTS.story.topSafePx).toBeGreaterThanOrEqual(200)
    expect(POSTER_ASPECTS.story.bottomSafePx).toBeGreaterThanOrEqual(250)

    expect(POSTER_ASPECTS.square.width).toBe(1080)
    expect(POSTER_ASPECTS.square.height).toBe(1080)

    expect(POSTER_ASPECTS.portrait.width).toBe(1080)
    expect(POSTER_ASPECTS.portrait.height).toBe(1350)
  })

  test('provides 6 curated poster themes with obsidian-gold Calm OLED default', () => {
    expect(POSTER_THEMES.length).toBe(6)
    expect(getPosterTheme('obsidian-gold').bgStart).toBe('#000000')
    expect(getPosterTheme('obsidian-gold').accent).toBe('#D4AF37')
    expect(getPosterTheme('makkah-parchment').isLight).toBe(true)
  })

  test('wraps long Malay and Arabic strings cleanly without dropping words', () => {
    const sample = 'Dengan nama Allah Yang Maha Pemurah lagi Maha Mengasihani segala puji bagi Allah Tuhan sekalian alam'
    const lines = wrapTextByChars(sample, 28)
    expect(lines.length).toBeGreaterThan(2)
    expect(lines.join(' ')).toBe(sample)
  })

  test('always includes QuranPulse watermark credit & domain in share caption and WhatsApp URL', () => {
    const caption = buildPosterShareCaption({
      arabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
      translationMs: 'Dengan nama Allah Yang Maha Pemurah lagi Maha Mengasihani.',
      reference: 'Surah Al-Fatihah (1:1)',
      dedication: 'Al-Fatihah buat ibu bapa',
    })
    expect(caption).toContain('QuranPulse')
    expect(caption).toContain(DEFAULT_WATERMARK_DOMAIN)
    expect(caption).toContain('Surah Al-Fatihah (1:1)')
    expect(caption).toContain('Al-Fatihah buat ibu bapa')

    const waUrl = buildWhatsAppShareUrl(caption)
    expect(waUrl.startsWith('https://wa.me/?text=')).toBe(true)
    expect(decodeURIComponent(waUrl.split('?text=')[1])).toContain('QuranPulse')
  })
})

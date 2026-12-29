import { describe, expect, test } from 'bun:test'
import {
  lookupMalayWordGloss,
  splitAyahWordsWithGloss,
  WORD_GLOSS_UNAVAILABLE_MS,
} from '@/lib/quran/word-by-word'

describe('Word-by-Word Bahasa Melayu Gloss (KDN Akta 326 Zero-Rumi)', () => {
  test('returns verified Bahasa Melayu gloss for bundled Quranic words', () => {
    const allah = lookupMalayWordGloss('ٱللَّهِ')
    expect(allah.hasGloss).toBe(true)
    expect(allah.glossMs).toContain('Allah')
    expect(allah.unavailableMessageMs).toBeNull()

    const rahman = lookupMalayWordGloss('ٱلرَّحْمَـٰنِ')
    expect(rahman.hasGloss).toBe(true)
    expect(rahman.glossMs).toBe('Yang Maha Pemurah')

    const qul = lookupMalayWordGloss('قُلْ')
    expect(qul.hasGloss).toBe(true)
    expect(qul.glossMs).toBe('Katakanlah')
  })

  test('honestly reports unavailable state for words outside bundled offline lexicon (never fabricates)', () => {
    const unknown = lookupMalayWordGloss('مُدْهَامَّتَانِ')
    expect(unknown.hasGloss).toBe(false)
    expect(unknown.glossMs).toBeNull()
    expect(unknown.unavailableMessageMs).toBe(WORD_GLOSS_UNAVAILABLE_MS)
  })

  test('splits full ayah cleanly without emitting Rumi transliteration', () => {
    const words = splitAyahWordsWithGloss('قُلْ هُوَ ٱللَّهُ أَحَدٌ')
    expect(words.length).toBe(4)
    expect(words.every((w) => w.hasGloss)).toBe(true)
    // Ensure glosses are semantic Malay translations, not phonetic Rumi ("qul huwa allahu ahad")
    expect(words[0].glossMs).toBe('Katakanlah')
    expect(words[3].glossMs).toContain('Esa')
  })
})

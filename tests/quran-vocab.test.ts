import { describe, expect, test } from 'bun:test'
import {
  QURAN_VOCAB_LIST,
  buildVocabQuizOptions,
  lookupQuranWord,
  normalizeArabicKey,
} from '@/lib/quran-vocab'
import {
  HIJAIYAH_MISSING_AUDIO_LETTERS,
  hasHijaiyahAudio,
  resolveHijaiyahAudioUrl,
} from '@/lib/hijaiyah-audio'
import {
  clampPlaybackSpeed,
  computeProgressRatio,
  computePulseRingTimings,
  formatAudioTime,
  generateWaveformBars,
} from '@/lib/audio-waveform'
import {
  QP_ICON_CATALOG,
  getQpIconMeta,
  getQpIconsByCategory,
  validateQpIconCatalog,
} from '@/lib/icon-system'

describe('quran-vocab', () => {
  test('contains curated Al-Fatihah, Surah Lazim, and high-frequency Arabic words with pure Arabic script', () => {
    expect(QURAN_VOCAB_LIST.length).toBeGreaterThanOrEqual(40)
    const ids = new Set<string>()
    for (const item of QURAN_VOCAB_LIST) {
      expect(ids.has(item.id)).toBe(false)
      ids.add(item.id)
      expect(/[\u0600-\u06FF]/.test(item.arabic)).toBe(true)
      expect(/[A-Za-z]/.test(item.arabic)).toBe(false)
      expect(item.meaningMs.trim().length).toBeGreaterThan(0)
    }
  })

  test('normalizeArabicKey and lookupQuranWord resolve exact and prefixed words', () => {
    expect(normalizeArabicKey('ٱلْحَمْدُ')).toBe('الحمد')
    expect(lookupQuranWord('بِسْمِ')?.id).toBe('v-bismi')
    expect(lookupQuranWord('والحمد')?.id).toBe('v-hamdu')
    expect(lookupQuranWord('   ')).toBeNull()
  })

  test('buildVocabQuizOptions returns 4 unique deterministic options including the target meaning', () => {
    const target = QURAN_VOCAB_LIST[0]
    const options = buildVocabQuizOptions(target)
    expect(options).toHaveLength(4)
    expect(new Set(options).size).toBe(4)
    expect(options).toContain(target.meaningMs)
    expect(buildVocabQuizOptions(target)).toEqual(options)
  })
})

describe('hijaiyah-audio, audio-waveform & icon-system', () => {
  test('hijaiyah-audio resolves available letters and explicitly flags missing sin.mp3', () => {
    expect(resolveHijaiyahAudioUrl('alif')).toBe('/audio/hijaiyah/alif.mp3')
    expect(resolveHijaiyahAudioUrl('ش')).toBe('/audio/hijaiyah/syin.mp3')
    expect(hasHijaiyahAudio('ب')).toBe(true)
    expect(HIJAIYAH_MISSING_AUDIO_LETTERS).toContain('sin')
    expect(resolveHijaiyahAudioUrl('sin')).toBeNull()
    expect(resolveHijaiyahAudioUrl('س')).toBeNull()
    expect(hasHijaiyahAudio('sin')).toBe(false)
  })

  test('audio-waveform helpers generate deterministic specs and format time safely', () => {
    const barsA = generateWaveformBars(7, '1:1', { speed: 1.0 })
    const barsB = generateWaveformBars(7, '1:1', { speed: 1.0 })
    expect(barsA).toHaveLength(7)
    expect(barsA).toEqual(barsB)
    expect(clampPlaybackSpeed(5)).toBe(2.0)
    expect(clampPlaybackSpeed(0.1)).toBe(0.5)
    expect(computePulseRingTimings(1.0).durationMs).toBeGreaterThan(1000)
    expect(formatAudioTime(125)).toBe('2:05')
    expect(formatAudioTime(-5)).toBe('0:00')
    expect(computeProgressRatio(30, 120)).toBe(0.25)
    expect(computeProgressRatio(50, 0)).toBe(0)
  })

  test('icon-system catalog covers 21 unique required icons with Nadi Wahyu metadata', () => {
    const audit = validateQpIconCatalog()
    expect(audit.valid).toBe(true)
    expect(audit.totalCount).toBe(21)
    expect(audit.duplicateIds).toHaveLength(0)
    expect(audit.missingRequiredIds).toHaveLength(0)
    expect(QP_ICON_CATALOG).toHaveLength(21)
    expect(getQpIconsByCategory('nav')).toHaveLength(5)
    expect(getQpIconsByCategory('ibadah')).toHaveLength(12)
    expect(getQpIconMeta('qibla').labelMs).toBe('Arah Kiblat')
  })
})

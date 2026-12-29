import { describe, expect, test } from 'bun:test'
import {
  buildStudyModeUrl,
  parseStudyLinkSearch,
  buildStudyShareText,
  clampSurahAndAyah,
} from '@/lib/quran/study-link'

describe('Deep-Link Study Mode (?tab=quran&surah=X&ayah=Y&study=1)', () => {
  test('builds canonical relative and absolute Study Mode URLs', () => {
    expect(buildStudyModeUrl(36, 58)).toBe('/?tab=quran&surah=36&ayah=58&study=1')
    expect(buildStudyModeUrl(2, 255, 'https://quranpulse.gangniaga.my')).toBe(
      'https://quranpulse.gangniaga.my/?tab=quran&surah=2&ayah=255&study=1'
    )
  })

  test('clamps out-of-range surah and ayah safely', () => {
    expect(clampSurahAndAyah(1, 999)).toEqual({ surah: 1, ayah: 7 })
    expect(clampSurahAndAyah(999, 10)).toEqual({ surah: 114, ayah: 6 })
    expect(clampSurahAndAyah(-5, 0)).toEqual({ surah: 1, ayah: 1 })
  })

  test('parses valid Study Mode query strings accurately', () => {
    const parsed = parseStudyLinkSearch('?tab=quran&surah=19&ayah=30&study=1')
    expect(parsed).toEqual({ surah: 19, ayah: 30, studyMode: true })

    const parsedWithoutStudy = parseStudyLinkSearch('?tab=quran&surah=18&ayah=10')
    expect(parsedWithoutStudy).toEqual({ surah: 18, ayah: 10, studyMode: false })

    const parsedClampedAyah = parseStudyLinkSearch('?tab=quran&surah=112&ayah=99&study=true')
    expect(parsedClampedAyah).toEqual({ surah: 112, ayah: 4, studyMode: true })
  })

  test('ignores non-quran tabs or invalid surah parameters', () => {
    expect(parseStudyLinkSearch('?tab=ibadah&surah=1&ayah=1&study=1')).toBeNull()
    expect(parseStudyLinkSearch('?tab=quran')).toBeNull()
    expect(parseStudyLinkSearch('?tab=quran&surah=0&ayah=1')).toBeNull()
    expect(parseStudyLinkSearch('?tab=quran&surah=115&ayah=1')).toBeNull()
    expect(parseStudyLinkSearch('')).toBeNull()
  })

  test('formats Malay share text with surah name and URL', () => {
    const url = buildStudyModeUrl(19, 1, 'https://quranpulse.gangniaga.my')
    const caption = buildStudyShareText(19, 1, url)
    expect(caption).toContain('Maryam')
    expect(caption).toContain('19:1')
    expect(caption).toContain(url)
  })
})

import { SURAH_LIST } from './data'

export interface StudyLinkParams {
  surah: number
  ayah: number
  studyMode: boolean
}

export function clampSurahAndAyah(surah: number, ayah: number): { surah: number; ayah: number } {
  const safeSurah = Number.isFinite(surah) ? Math.max(1, Math.min(114, Math.floor(surah))) : 1
  const meta = SURAH_LIST.find((s) => s.id === safeSurah)
  const maxAyah = meta?.versesCount ?? 7
  const safeAyah = Number.isFinite(ayah) ? Math.max(1, Math.min(maxAyah, Math.floor(ayah))) : 1
  return { surah: safeSurah, ayah: safeAyah }
}

/**
 * Builds a canonical Study Mode deep-link:
 * `?tab=quran&surah=X&ayah=Y&study=1`
 */
export function buildStudyModeUrl(
  surah: number,
  ayah: number,
  origin?: string,
  pathname: string = '/'
): string {
  const clamped = clampSurahAndAyah(surah, ayah)
  const params = new URLSearchParams({
    tab: 'quran',
    surah: String(clamped.surah),
    ayah: String(clamped.ayah),
    study: '1',
  })
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`
  const base = origin ? `${origin.replace(/\/$/, '')}${cleanPath}` : cleanPath
  return `${base}?${params.toString()}`
}

/**
 * Parses URL search params for Quran deep-link Study Mode.
 * Returns null if no valid `surah` parameter is present.
 */
export function parseStudyLinkSearch(search: string): StudyLinkParams | null {
  if (!search) return null
  const normalized = search.startsWith('?') ? search.slice(1) : search
  const params = new URLSearchParams(normalized)

  const rawTab = params.get('tab')?.toLowerCase().trim()
  if (rawTab && rawTab !== 'quran') return null

  const rawSurah = params.get('surah')
  if (!rawSurah) return null

  const parsedSurah = Number.parseInt(rawSurah, 10)
  if (!Number.isFinite(parsedSurah) || parsedSurah < 1 || parsedSurah > 114) {
    return null
  }

  const rawAyah = params.get('ayah')
  const parsedAyah = rawAyah ? Number.parseInt(rawAyah, 10) : 1
  const clamped = clampSurahAndAyah(parsedSurah, Number.isFinite(parsedAyah) ? parsedAyah : 1)

  const rawStudy = params.get('study')?.toLowerCase().trim()
  const studyMode = rawStudy === '1' || rawStudy === 'true'

  return {
    surah: clamped.surah,
    ayah: clamped.ayah,
    studyMode,
  }
}

export function buildStudyShareText(surah: number, ayah: number, url: string): string {
  const clamped = clampSurahAndAyah(surah, ayah)
  const meta = SURAH_LIST.find((s) => s.id === clamped.surah)
  const label = meta ? `${meta.nameMs} (${clamped.surah}:${clamped.ayah})` : `Surah ${clamped.surah}:${clamped.ayah}`
  return `Mari tadabbur ${label} dalam Mod Study QuranPulse Malaysia: ${url}`
}

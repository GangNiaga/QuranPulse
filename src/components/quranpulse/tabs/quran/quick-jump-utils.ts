import { SURAH_LIST, type SurahInfo } from '@/lib/quran/data'
import { matchSurahsTolerant } from '@/lib/quran/quran-search'

export type QuickJumpCommandResult =
  | {
      kind: 'ayah'
      surahId: number
      ayahNumber: number
      label: string
      sublabel: string
      arabic?: string
    }
  | {
      kind: 'surah'
      surah: SurahInfo
      label: string
      sublabel: string
      arabic: string
    }
  | {
      kind: 'juz'
      juzNumber: number
      label: string
      sublabel: string
    }
  | {
      kind: 'mushaf'
      pageNumber: number
      label: string
      sublabel: string
    }

const POPULAR_SURAH_IDS = [1, 18, 36, 55, 56, 67, 78, 112]

/**
 * Parses a Quick-Jump query into prioritized Quran navigation commands:
 * - Exact `surah:ayah` (e.g. `2:255`, `36:58`, `18:10`)
 * - Juz (`juz 30`, `juzuk 1`, `j30`)
 * - Mushaf page (`muka 604`, `page 1`, `hal 604`, `m604`)
 * - Tolerant Latin/Arabic surah names (`Yasin`, `Maryam`, `Al-Kahfi`, `يس`)
 */
export function resolveQuickJumpCommands(query: string): QuickJumpCommandResult[] {
  const trimmed = query.trim()

  if (!trimmed) {
    const defaults: QuickJumpCommandResult[] = [
      {
        kind: 'ayah',
        surahId: 2,
        ayahNumber: 255,
        label: 'Ayat Kursi · Al-Baqarah 2:255',
        sublabel: 'Lompat terus ke ayat pilihan',
        arabic: 'آيَةُ الْكُرْسِيِّ',
      },
      {
        kind: 'juz',
        juzNumber: 30,
        label: 'Juz 30 (Juz Amma)',
        sublabel: 'Surah An-Naba hingga An-Nas',
      },
      {
        kind: 'mushaf',
        pageNumber: 1,
        label: 'Mushaf Muka 1',
        sublabel: 'Buka paparan Mushaf 604 halaman',
      },
    ]

    for (const id of POPULAR_SURAH_IDS) {
      const s = SURAH_LIST.find((item) => item.id === id)
      if (!s) continue
      defaults.push({
        kind: 'surah',
        surah: s,
        label: `${s.id}. ${s.nameMs}`,
        sublabel: `${s.versesCount} ayat · ${s.revelationType === 'Meccan' ? 'Makkiyah' : 'Madaniyyah'} · Juz ${s.juz[0]}`,
        arabic: s.name,
      })
    }
    return defaults
  }

  const results: QuickJumpCommandResult[] = []

  // 1. Exact surah:ayah reference (e.g. "2:255", "36:58", "18 10")
  const ayahRef = /^(\d{1,3})\s*[:./\s]\s*(\d{1,3})$/.exec(trimmed)
  if (ayahRef) {
    const sId = Number(ayahRef[1])
    const aNum = Number(ayahRef[2])
    const surah = SURAH_LIST.find((s) => s.id === sId)
    if (surah && aNum >= 1) {
      const clampedAyah = Math.min(surah.versesCount, aNum)
      results.push({
        kind: 'ayah',
        surahId: surah.id,
        ayahNumber: clampedAyah,
        label: `${surah.nameMs} (${surah.id}:${clampedAyah})`,
        sublabel: `Lompat tepat ke Ayat ${clampedAyah} daripada ${surah.versesCount} ayat`,
        arabic: surah.name,
      })
    }
  }

  // 2. Juz reference (e.g. "juz 30", "juzuk 1", "j30")
  const juzMatch = /^(?:juzuk|juz|j)\s*(\d{1,2})$/i.exec(trimmed)
  if (juzMatch) {
    const juzNum = Number(juzMatch[1])
    if (juzNum >= 1 && juzNum <= 30) {
      const surahsInJuz = SURAH_LIST.filter((s) => s.juz.includes(juzNum))
      results.push({
        kind: 'juz',
        juzNumber: juzNum,
        label: `Juz ${juzNum}`,
        sublabel: surahsInJuz.slice(0, 3).map((s) => s.nameMs).join(' · ') || `Buka Juz ${juzNum}`,
      })
    }
  }

  // 3. Mushaf page reference (e.g. "muka 604", "m/s 1", "page 50", "hal 604", "m604", "p12")
  const pageMatch = /^(?:muka\s*surat|muka|m\/s|halaman|hal|page|mushaf|p|m)\s*(\d{1,3})$/i.exec(trimmed)
  if (pageMatch) {
    const pageNum = Number(pageMatch[1])
    if (pageNum >= 1 && pageNum <= 604) {
      results.push({
        kind: 'mushaf',
        pageNumber: pageNum,
        label: `Mushaf Muka ${pageNum}`,
        sublabel: 'Buka teks Rasm Uthmani (604 muka surat)',
      })
    }
  }

  // 4. Bare number (1..604): offer Surah (if 1..114), Juz (if 1..30), and Mushaf Page (1..604)
  if (/^\d{1,3}$/.test(trimmed)) {
    const num = Number(trimmed)
    if (num >= 1 && num <= 114) {
      const surah = SURAH_LIST.find((s) => s.id === num)
      if (surah) {
        results.push({
          kind: 'surah',
          surah,
          label: `${surah.id}. ${surah.nameMs}`,
          sublabel: `${surah.versesCount} ayat · Juz ${surah.juz.join(', ')}`,
          arabic: surah.name,
        })
      }
    }
    if (num >= 1 && num <= 30) {
      results.push({
        kind: 'juz',
        juzNumber: num,
        label: `Juz ${num}`,
        sublabel: `Buka senarai surah dalam Juz ${num}`,
      })
    }
    if (num >= 1 && num <= 604) {
      results.push({
        kind: 'mushaf',
        pageNumber: num,
        label: `Mushaf Muka ${num}`,
        sublabel: 'Lompat ke muka surat Mushaf',
      })
    }
    return results
  }

  // 5. Tolerant Latin / Arabic surah name matches
  const matchedSurahs = matchSurahsTolerant(trimmed)
  for (const s of matchedSurahs.slice(0, 10)) {
    results.push({
      kind: 'surah',
      surah: s,
      label: `${s.id}. ${s.nameMs}`,
      sublabel: `${s.versesCount} ayat · ${s.revelationType === 'Meccan' ? 'Makkiyah' : 'Madaniyyah'} · Juz ${s.juz[0]}`,
      arabic: s.name,
    })
  }

  return results
}

import { describe, expect, test } from 'bun:test'
import {
  DEFAULT_ISLAMIC_VOCABULARY,
  UMRAH_OFFLINE_PACKS,
  USTAZ_AGENT_SKILLS,
  buildDefaultLocalKnowledgeDocs,
  evaluateIqraDecision,
  synthesizeKuliahNotes,
} from '@/lib/quranpulse-edge-studio'

describe('quranpulse-edge-studio', () => {
  test('synthesizeKuliahNotes fuses shorthand bullets with polished transcript and extracts Surah references', () => {
    const note = synthesizeKuliahNotes({
      title: 'Kuliah Maghrib Fiqh Musafir',
      speaker: 'Ustaz Ahmad',
      shorthandBullets: '- syarat jamak qasar\n- Surah Al-Insyirah ayat 5-6',
      transcript:
        'err dalam mazhab syafi perjalanan melebihi 81 km membolehkan jamak kasar. Ingat pesan Surah Al-Insyirah ayat 5-6 bahawa bersama kesusahan ada kemudahan.',
    })

    expect(note.title).toBe('Kuliah Maghrib Fiqh Musafir')
    expect(note.keyTakeaways.length).toBeGreaterThanOrEqual(2)
    expect(note.detectedReferences.some((r) => r.toLowerCase().includes('al-insyirah'))).toBe(true)
    expect(note.actionItems.length).toBeGreaterThanOrEqual(1)
    expect(note.markdownExport).toContain('# Kuliah Maghrib Fiqh Musafir')
    expect(note.markdownExport).toContain("Mazhab Syafi'i")
  })

  test('evaluateIqraDecision classifies exact, near, and weak recitation deterministically', () => {
    const exact = evaluateIqraDecision({ expected: 'بَ تَ ثَ', heard: 'ب ت ث', tajwidRule: 'Fathah Asas' })
    expect(exact.verdict).toBe('lancar')
    expect(exact.pass).toBe(true)
    expect(exact.score).toBeGreaterThanOrEqual(90)

    const weak = evaluateIqraDecision({ expected: 'قَلْقَلَة', heard: 'س', tajwidRule: 'Qalqalah Kubra' })
    expect(weak.pass).toBe(false)
    expect(weak.score).toBeLessThan(52)
    expect(weak.verdict).toBe('perlu-ulang')
  })

  test('DEFAULT_ISLAMIC_VOCABULARY, USTAZ_AGENT_SKILLS and UMRAH_OFFLINE_PACKS satisfy Malaysia compliance', () => {
    expect(DEFAULT_ISLAMIC_VOCABULARY.length).toBeGreaterThanOrEqual(14)
    expect(USTAZ_AGENT_SKILLS.length).toBeGreaterThanOrEqual(5)
    expect(UMRAH_OFFLINE_PACKS).toHaveLength(4)

    const surahPack = UMRAH_OFFLINE_PACKS.find((p) => p.id === 'surah-lazim-ringkas')
    expect(surahPack).toBeDefined()
    for (const entry of surahPack!.entries) {
      expect(entry.arabic).toBeDefined()
      expect(/[\u0600-\u06FF]/.test(entry.arabic!)).toBe(true)
      expect(/[A-Za-z]/.test(entry.arabic!)).toBe(false)
    }

    const docs = buildDefaultLocalKnowledgeDocs(
      [{ id: 'j1', date: '2 Jan 2027', verseRef: 'Al-Insyirah: 5-6', note: 'Bersama kesusahan ada kemudahan.' }],
      [],
      DEFAULT_ISLAMIC_VOCABULARY
    )
    expect(docs.some((d) => d.id === 'journal-j1')).toBe(true)
    expect(docs.some((d) => d.category === 'kamus')).toBe(true)
    expect(docs.some((d) => d.category === 'fiqh')).toBe(true)
  })
})

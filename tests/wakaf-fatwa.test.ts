import { describe, expect, test } from 'bun:test'
import { searchFatwaDB, getAllFatwas } from '../src/lib/fatwa-db'

describe('Wakaf & Fatwa RAG database matching', () => {
  test('matches wakaf al-Quran for late father to ILMIAH-ZUL-2023-1542', () => {
    const matches = searchFatwaDB('wakaf al-quran untuk arwah bapa')
    expect(matches.length).toBeGreaterThanOrEqual(1)
    expect(matches[0].id).toBe('ILMIAH-ZUL-2023-1542')
    expect(matches[0].status).toBe('Panduan Ilmiah (Bukan Fatwa Rasmi Negeri)')
  })

  test('matches digital IP software wakaf to IRSYAD-MWP-2017-647', () => {
    const matches = searchFatwaDB('wakaf aplikasi digital harta intelek')
    expect(matches.length).toBeGreaterThanOrEqual(1)
    expect(matches[0].id).toBe('IRSYAD-MWP-2017-647')
    expect(matches[0].citation_badge).toBe('[Al-Kafi #647]')
  })

  test('keeps unrelated generic query returning empty array', () => {
    const matches = searchFatwaDB('Apa hukum solat jamak?')
    expect(matches).toEqual([])
  })

  test('contains 12 total entries including both wakaf references', () => {
    const all = getAllFatwas()
    expect(all.length).toBe(12)
    expect(all.some((f) => f.id === 'ILMIAH-ZUL-2023-1542')).toBe(true)
    expect(all.some((f) => f.id === 'IRSYAD-MWP-2017-647')).toBe(true)
  })
})

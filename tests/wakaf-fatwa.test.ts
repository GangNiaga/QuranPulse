import { describe, expect, test } from 'bun:test'
import { searchFatwaDB, getAllFatwas, formatFatwaContext } from '../src/lib/fatwa-db'

const APPROVED_OFFICIAL_HOSTS = new Set([
  'muftiwp.gov.my',
  'www.muftiwp.gov.my',
  'e-smaf.islam.gov.my',
  'myhadith.islam.gov.my',
  'islam.gov.my',
  'www.islam.gov.my',
  'muftins.gov.my',
  'emusykil.muftiselangor.gov.my',
  'muftiselangor.gov.my',
])

const BANNED_SOURCES = ['islamhouse.com', 'quranenc.com', 'hadeethenc.com']

describe('Wakaf & Fatwa RAG database matching & official HTTPS verification', () => {
  test('matches wakaf al-Quran for late father to official e-Musykil Mufti Selangor entry', () => {
    const matches = searchFatwaDB('wakaf al-quran untuk arwah bapa')
    expect(matches.length).toBeGreaterThanOrEqual(1)
    expect(matches[0].id).toBe('EMUSYKIL-MNS-5798')
    expect(matches[0].sourceUrl).toMatch(/^https:\/\/emusykil\.muftiselangor\.gov\.my\//)
  })

  test('matches digital IP software wakaf to IRSYAD-MWP-2017-647 with official Mufti WP URL', () => {
    const matches = searchFatwaDB('wakaf aplikasi digital harta intelek')
    expect(matches.length).toBeGreaterThanOrEqual(1)
    expect(matches[0].id).toBe('IRSYAD-MWP-2017-647')
    expect(matches[0].citation_badge).toBe('[Al-Kafi #647]')
    expect(matches[0].sourceUrl).toMatch(/^https:\/\/(www\.)?muftiwp\.gov\.my\//)
  })

  test('keeps unrelated generic query returning empty array', () => {
    const matches = searchFatwaDB('Apa hukum solat jamak?')
    expect(matches).toEqual([])
  })

  test('removes unverifiable AI Ijtihad entry and forbids unauthorized "Fatwa JAKIM" badges', () => {
    const all = getAllFatwas()
    expect(all.length).toBeGreaterThanOrEqual(10)
    expect(all.some((f) => f.id === 'FATWA-JAKIM-2024-04')).toBe(false)
    expect(all.some((f) => /algoritma ai dalam ijtihad/i.test(f.title))).toBe(false)

    for (const entry of all) {
      expect(entry.citation_badge.toLowerCase()).not.toContain('fatwa jakim')
      expect(entry.title.toLowerCase()).not.toContain('fatwa jakim 2024')
    }
  })

  test('every entry has a valid official Malaysian HTTPS sourceUrl and zero banned domains', () => {
    const all = getAllFatwas()
    for (const entry of all) {
      expect(typeof entry.sourceUrl).toBe('string')
      const parsed = new URL(entry.sourceUrl)
      expect(parsed.protocol).toBe('https:')
      expect(APPROVED_OFFICIAL_HOSTS.has(parsed.hostname)).toBe(true)

      const serialized = JSON.stringify(entry).toLowerCase()
      for (const banned of BANNED_SOURCES) {
        expect(serialized).not.toContain(banned)
      }
    }
  })

  test('formatFatwaContext includes official HTTPS sourceUrl and never defaults to [Fatwa JAKIM 2024]', () => {
    const matches = searchFatwaDB('wakaf aplikasi digital harta intelek')
    const ctx = formatFatwaContext(matches)
    expect(ctx).toContain('https://www.muftiwp.gov.my/')
    expect(ctx).not.toContain('[Fatwa JAKIM 2024]')
  })
})

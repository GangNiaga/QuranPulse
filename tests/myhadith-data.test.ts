import { describe, expect, test } from 'bun:test'
import {
  MYHADITH_COLLECTION,
  VIRAL_TABAYYUN_ISSUES,
  HADITH_TYPES_GLOSSARY,
  MYHADITH_OFFICIAL_URL,
  MUFTIWP_OFFICIAL_URL,
  searchMyHadith,
  checkViralTabayyun,
  getHadithStatusMeta,
} from '@/lib/myhadith-data'

describe('MyHadith 4-Layer Dataset & Search Engine', () => {
  test('provides at least 20 authentic 4-layer curated Malay/Arabic hadiths with required fields', () => {
    expect(MYHADITH_COLLECTION.length).toBeGreaterThanOrEqual(20)

    const collections = new Set(MYHADITH_COLLECTION.map((h) => h.collectionId))
    expect(collections.has('bukhari')).toBe(true)
    expect(collections.has('muslim')).toBe(true)
    expect(collections.has('tirmidzi')).toBe(true)
    expect(collections.has('abu-dawud')).toBe(true)
    expect(collections.has('nawawi-40')).toBe(true)
    expect(collections.has('sunnah-jumaat')).toBe(true)

    for (const hadith of MYHADITH_COLLECTION) {
      expect(hadith.id.length).toBeGreaterThan(0)
      expect(hadith.title.length).toBeGreaterThan(0)
      expect(hadith.arabic.length).toBeGreaterThan(10)
      expect(hadith.takhrij.length).toBeGreaterThan(5)
      expect(hadith.translationMs.length).toBeGreaterThan(10)
      expect(hadith.penghayatan.length).toBeGreaterThanOrEqual(2)
      expect(hadith.penghayatan.length).toBeLessThanOrEqual(3)
      expect(hadith.narrator.length).toBeGreaterThan(0)
      expect(hadith.topicTags.length).toBeGreaterThan(0)
      expect(hadith.myhadithRefUrl).toBe(MYHADITH_OFFICIAL_URL)
    }
  })

  test('searchMyHadith filters by keyword, collection, and status accurately', () => {
    expect(searchMyHadith('', 'all', 'all').length).toBe(MYHADITH_COLLECTION.length)

    const niatResults = searchMyHadith('niat', 'all', 'all')
    expect(niatResults.some((h) => h.id === 'hadis-niat')).toBe(true)

    const jumaatResults = searchMyHadith('', 'sunnah-jumaat', 'all')
    expect(jumaatResults.length).toBeGreaterThanOrEqual(3)
    expect(jumaatResults.every((h) => h.collectionId === 'sunnah-jumaat')).toBe(true)

    const bukhariByName = searchMyHadith('', 'Sahih al-Bukhari', 'all')
    expect(bukhariByName.length).toBeGreaterThanOrEqual(4)
    expect(bukhariByName.every((h) => h.collectionId === 'bukhari')).toBe(true)

    const hasanResults = searchMyHadith('', 'all', 'hasan')
    expect(hasanResults.length).toBeGreaterThanOrEqual(2)
    expect(hasanResults.every((h) => h.status === 'hasan')).toBe(true)

    const multiToken = searchMyHadith('sedekah senyum', 'tirmidzi', 'hasan')
    expect(multiToken.map((h) => h.id)).toContain('hadis-senyum-sedekah')

    const noMatch = searchMyHadith('xyz-tidak-wujud-999', 'all', 'all')
    expect(noMatch.length).toBe(0)
  })
})

describe('Tabayyun Viral Malaysian WhatsApp Checker', () => {
  test('contains at least 8 curated Malaysian viral issues with official references', () => {
    expect(VIRAL_TABAYYUN_ISSUES.length).toBeGreaterThanOrEqual(8)

    const ids = new Set(VIRAL_TABAYYUN_ISSUES.map((i) => i.id))
    expect(ids.has('viral-puasa-rejab')).toBe(true)
    expect(ids.has('viral-azan-solat-rumah')).toBe(true)
    expect(ids.has('viral-karim-lailatul-qadar')).toBe(true)
    expect(ids.has('viral-tuntut-ilmu-china')).toBe(true)
    expect(ids.has('viral-syurga-tapak-kaki-ibu')).toBe(true)
    expect(ids.has('viral-kebersihan-sebahagian-iman')).toBe(true)
    expect(ids.has('viral-malam-jumaat-yasin')).toBe(true)
    expect(ids.has('viral-puasa-6-syawal')).toBe(true)
  })

  test('matches pasted WhatsApp forwards across spelling variations and provides honest disclaimer', () => {
    const empty = checkViralTabayyun('   ')
    expect(empty.hasInput).toBe(false)
    expect(empty.matchedIssues.length).toBe(0)
    expect(empty.officialLinks.myhadith).toBe(MYHADITH_OFFICIAL_URL)
    expect(empty.officialLinks.muftiWp).toBe(MUFTIWP_OFFICIAL_URL)

    const rejab = checkViralTabayyun('Tolong share: Kelebihan puasa bulan Rajab sehari dapat pahala besar!')
    expect(rejab.hasInput).toBe(true)
    expect(rejab.matchedIssues[0]?.issue.id).toBe('viral-puasa-rejab')
    expect(rejab.matchedIssues[0]?.issue.verdict).toBe('dhaif')

    const china = checkViralTabayyun('Nabi bersabda tuntutlah ilmu sampai ke negeri Cina.')
    expect(china.matchedIssues[0]?.issue.id).toBe('viral-tuntut-ilmu-china')

    const karim = checkViralTabayyun('Jangan lupa baca Allahumma innaka afuwwun karim malam Lailatulqadar')
    expect(karim.matchedIssues[0]?.issue.id).toBe('viral-karim-lailatul-qadar')
    expect(karim.matchedIssues[0]?.issue.verdict).toBe('perlu-semakan')

    const azan = checkViralTabayyun('Betul ke tukar lafaz azan sollu fi rihalikum masa hujan lebat?')
    expect(azan.matchedIssues[0]?.issue.id).toBe('viral-azan-solat-rumah')
    expect(azan.matchedIssues[0]?.issue.verdict).toBe('sahih')

    const syawal = checkViralTabayyun('Hukum puasa sunat 6 Syawal dan gabung puasa qadha')
    expect(syawal.matchedIssues[0]?.issue.id).toBe('viral-puasa-6-syawal')
    expect(syawal.matchedIssues[0]?.issue.verdict).toBe('sahih')

    const unknown = checkViralTabayyun('Mesej rawak tidak berkaitan isu hadis tular hari ini')
    expect(unknown.hasInput).toBe(true)
    expect(unknown.matchedIssues.length).toBe(0)
    expect(unknown.disclaimerMs.length).toBeGreaterThan(20)
  })
})

describe('Hadith Types Glossary & Status Metadata', () => {
  test('includes all 6 required Hadith types with concise Malay definitions', () => {
    const ids = HADITH_TYPES_GLOSSARY.map((g) => g.id)
    expect(ids).toEqual(['sahih', 'hasan', 'dhaif', 'maudhu', 'qudsi', 'mursal'])

    for (const entry of HADITH_TYPES_GLOSSARY) {
      expect(entry.name.length).toBeGreaterThan(0)
      expect(entry.arabicTerm.length).toBeGreaterThan(0)
      expect(entry.shortDef.length).toBeGreaterThan(20)
      expect(entry.rulingMs.length).toBeGreaterThan(10)
    }
  })

  test('returns color-coded status metadata and poster eyebrow labels', () => {
    const sahih = getHadithStatusMeta('sahih')
    expect(sahih.posterEyebrow).toBe('HADIS SAHIH')
    expect(sahih.badgeTextClass).toContain('emerald')

    const hasan = getHadithStatusMeta('hasan')
    expect(hasan.posterEyebrow).toBe('HADIS HASAN')
    expect(hasan.badgeTextClass).toContain('sky')

    const dhaif = getHadithStatusMeta('dhaif')
    expect(dhaif.badgeTextClass).toContain('amber')

    const maudhu = getHadithStatusMeta('maudhu')
    expect(maudhu.badgeTextClass).toContain('rose')
    expect(maudhu.label).toBe("Maudhu'")
  })
})

import { describe, expect, test } from 'bun:test'
import {
  buildLocalCorpusDocuments,
  scoreSemanticSimilarity,
  searchQuranSemantic,
  type SemanticDocument,
  type VectorEmbeddingProvider,
} from '@/lib/ai-edge/semantic-search'
import {
  classifyIslamicQuery,
  screenViralHadith,
} from '@/lib/ai-edge/decision-guard'

const MOCK_QURAN_DOCS: SemanticDocument[] = [
  {
    id: 'quran:13:28',
    sourceType: 'quran',
    title: "Surah Ar-Ra'd (13:28)",
    textMs:
      '(Iaitu) orang-orang yang beriman dan tenang tenteram hati mereka dengan zikrullah. Ketahuilah dengan zikrullah itu, tenang tenteramlah hati manusia.',
    arabicText: 'ٱلَّذِينَ ءَامَنُوا۟ وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ ٱللَّهِ ۗ أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ',
    reference: "[Ar-Ra'd 13:28]",
  },
  {
    id: 'quran:94:5',
    sourceType: 'quran',
    title: 'Surah Ash-Sharh (94:5)',
    textMs: 'Oleh itu, maka (tetapkanlah kepercayaanmu) bahawa sesungguhnya tiap-tiap kesukaran disertai kemudahan.',
    arabicText: 'فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا',
    reference: '[Ash-Sharh 94:5]',
  },
  {
    id: 'fatwa:musafir-solat',
    sourceType: 'fatwa',
    title: 'Panduan Solat Jamak dan Qasar bagi Musafir',
    textMs:
      'Musafir yang menempuh perjalanan jauh termasuk menaiki kapal terbang dibenarkan melaksanakan rukhsah solat jamak dan qasar mengikut syarat fiqh.',
    reference: '[Panduan Musafir]',
    keywords: ['solat', 'musafir', 'qasar', 'jamak', 'kapal terbang'],
  },
]

describe('ai-edge semantic-search', () => {
  test('expands Malay concept query "doa bila hati resah" to match Ar-Ra\'d 13:28', async () => {
    const results = await searchQuranSemantic('doa bila hati resah', {
      documents: MOCK_QURAN_DOCS,
      limit: 5,
    })

    expect(results.length).toBeGreaterThan(0)
    expect(results[0].document.id).toBe('quran:13:28')
    expect(results[0].expandedConcepts).toContain('resah')
    expect(results[0].rankingMethod).toBe('bm25-lexical')
  })

  test('expands travel query "solat dalam kapal terbang" to match musafir/qasar/jamak', async () => {
    const results = await searchQuranSemantic('solat dalam kapal terbang', {
      documents: MOCK_QURAN_DOCS,
      limit: 5,
    })

    expect(results.length).toBeGreaterThan(0)
    expect(results[0].document.id).toBe('fatwa:musafir-solat')
    expect(results[0].matchedTerms.length).toBeGreaterThan(0)
  })

  test('supports optional VectorEmbeddingProvider hybrid ranking', async () => {
    const docsWithVec: SemanticDocument[] = MOCK_QURAN_DOCS.map((doc) => ({
      ...doc,
      embedding: doc.id === 'quran:94:5' ? [1, 0] : [0, 1],
    }))
    const provider: VectorEmbeddingProvider = {
      modelId: 'embeddinggemma-2-mock',
      async embedQuery() {
        return [1, 0]
      },
    }

    const results = await searchQuranSemantic('susah', {
      documents: docsWithVec,
      embeddingProvider: provider,
      vectorWeight: 0.9,
      limit: 3,
    })

    expect(results[0].document.id).toBe('quran:94:5')
    expect(results[0].rankingMethod).toBe('hybrid-vector')
    expect(results[0].vectorScore).toBe(1)
  })

  test('scoreSemanticSimilarity returns 0 for empty input', () => {
    expect(scoreSemanticSimilarity([], 'tenang hati').score).toBe(0)
    expect(scoreSemanticSimilarity(['hati'], '').score).toBe(0)
  })

  test('buildLocalCorpusDocuments enforces zero Rumi transliteration field (KDN Akta 326)', async () => {
    const docs = await buildLocalCorpusDocuments({
      includeQuran: true,
      quranIndex: {
        surahs: [
          {
            n: 1,
            ar: 'سُورَةُ ٱلْفَاتِحَةِ',
            en: 'Al-Faatiha',
            c: 1,
            t: 'Meccan',
            s: 1,
            j: [1],
          },
        ],
      },
      quranVerses: [['بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', 'Dengan nama Allah, Yang Maha Pemurah, lagi Maha Mengasihani.']],
    })

    const quranDoc = docs.find((d) => d.sourceType === 'quran')
    expect(quranDoc).toBeDefined()
    expect(quranDoc?.id).toBe('quran:1:1')
    expect('rumi' in (quranDoc as object)).toBe(false)
    expect('transliteration' in (quranDoc as object)).toBe(false)
  })
})

describe('ai-edge decision-guard', () => {
  test('flags talak and faraid queries as high sensitivity with Mufti referral', () => {
    const talak = classifyIslamicQuery('Adakah jatuh talak jika suami melafazkan cerai?')
    expect(talak.sensitivity).toBe('high')
    expect(talak.category).toBe('high-stakes-munakahat')
    expect(talak.requiresOfficialMuftiReferral).toBe(true)
    expect(talak.suggestedPortals.length).toBeGreaterThan(0)
    expect(talak.matchedSignals.length).toBeGreaterThan(0)

    const faraid = classifyIslamicQuery('Bagaimana pembahagian harta pusaka mengikut faraid?')
    expect(faraid.sensitivity).toBe('high')
    expect(faraid.category).toBe('high-stakes-faraid')
    expect(faraid.requiresOfficialMuftiReferral).toBe(true)
  })

  test('screens suspicious viral WhatsApp hadith patterns as high-viral-risk', () => {
    const viral = screenViralHadith(
      'Sebarkan kepada 10 orang! Share jika sayang Nabi, ganjaran 1000 kali ganda dan azab jika tidak sebarkan.'
    )
    expect(viral.riskLevel).toBe('high-viral-risk')
    expect(viral.flags.length).toBeGreaterThanOrEqual(2)
    expect(viral.officialCheckUrl).toBe('https://myhadith.islam.gov.my/')
  })

  test('returns low risk when no suspicious viral pattern is present', () => {
    const clean = screenViralHadith('Sesungguhnya setiap amalan itu bergantung kepada niat. (Sahih al-Bukhari)')
    expect(clean.riskLevel).toBe('low')
    expect(clean.officialCheckUrl).toBe('https://myhadith.islam.gov.my/')
  })
})

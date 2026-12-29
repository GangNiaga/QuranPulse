import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import {
  MYHADITH_COLLECTION,
  VIRAL_TABAYYUN_ISSUES,
  TABAYYUN_NOT_FOUND_STATUS_MS,
  checkViralTabayyun,
} from '../src/lib/myhadith-data'

const APPROVED_GOV_HOSTS = new Set([
  'myhadith.islam.gov.my',
  'muftiwp.gov.my',
  'www.muftiwp.gov.my',
  'e-smaf.islam.gov.my',
  'islam.gov.my',
  'www.islam.gov.my',
])

describe('Sprint A.2 — MyHadith/Tabayyun Governance, ASR Honesty, JAWHAR 2026 & PDPA 2024', () => {
  test('every MyHadith entry carries mandatory governance metadata with verified official HTTPS .gov.my sourceUrl', () => {
    expect(MYHADITH_COLLECTION.length).toBeGreaterThanOrEqual(20)
    for (const entry of MYHADITH_COLLECTION) {
      const url = new URL(entry.sourceUrl)
      expect(url.protocol).toBe('https:')
      expect(APPROVED_GOV_HOSTS.has(url.hostname)).toBe(true)
      expect(entry.authority.length).toBeGreaterThan(3)
      expect(entry.referenceId).toMatch(/^QP-MYH-\d{3}$/)
      expect(entry.jurisdiction).toContain('Malaysia')
      expect(entry.verificationStatus).toBe('disahkan-rujukan-rasmi')
      expect(entry.lastReviewed).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  test('every Viral Tabayyun entry carries mandatory governance metadata with verified official HTTPS .gov.my sourceUrl', () => {
    expect(VIRAL_TABAYYUN_ISSUES.length).toBeGreaterThanOrEqual(8)
    for (const issue of VIRAL_TABAYYUN_ISSUES) {
      const url = new URL(issue.sourceUrl)
      expect(url.protocol).toBe('https:')
      expect(APPROVED_GOV_HOSTS.has(url.hostname)).toBe(true)
      expect(issue.authority.length).toBeGreaterThan(3)
      expect(issue.referenceId).toMatch(/^QP-TBY-\d{3}$/)
      expect(issue.jurisdiction).toContain('Malaysia')
      expect(['disahkan-rujukan-rasmi', 'perlu-semakan-mufti']).toContain(issue.verificationStatus)
      expect(issue.lastReviewed).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  test('unfound Tabayyun message NEVER labels as "palsu" and returns official portal status', () => {
    const res = checkViralTabayyun('Ini mesej rawak yang tiada dalam rekod kurasi tempatan 12345')
    expect(res.hasInput).toBe(true)
    expect(res.status).toBe('unverified-not-in-local-records')
    expect(res.statusLabelMs).toBe(
      'Tiada dalam rekod kurasi tempatan — sila semak di MyHadith JAKIM / Mufti WP'
    )
    expect(TABAYYUN_NOT_FOUND_STATUS_MS).toBe(res.statusLabelMs)
    expect(res.statusLabelMs.toLowerCase()).not.toContain('palsu')
    expect(res.matchedIssues).toEqual([])
    expect(res.officialLinks.myhadith).toMatch(/^https:\/\/myhadith\.islam\.gov\.my/)
    expect(res.officialLinks.muftiWp).toMatch(/^https:\/\/muftiwp\.gov\.my/)
    expect(res.officialLinks.esmaf).toMatch(/^https:\/\/e-smaf\.islam\.gov\.my/)
  })

  test('ASR voice UI components display honest "Semakan Padanan Teks Bacaan (Bukan Penilaian Tajwid Akustik)" and talaqqi guidance', () => {
    const detector = readFileSync(
      path.join(process.cwd(), 'src/components/quranpulse/RealTimeMistakeDetector.tsx'),
      'utf8'
    )
    const evaluator = readFileSync(
      path.join(process.cwd(), 'src/components/quranpulse/tabs/iqra/VoiceTajweedEvaluator.tsx'),
      'utf8'
    )

    for (const src of [detector, evaluator]) {
      expect(src).toContain('Semakan Padanan Teks Bacaan (Bukan Penilaian Tajwid Akustik)')
      expect(src).toContain('guru bertauliah')
      expect(src).not.toContain('GROQ_API_KEY')
    }
  })

  test('WAQF.md enforces JAWHAR 2026 separation and /privacy documents PDPA 2024 (Akta A1727) shield', () => {
    const waqf = readFileSync(path.join(process.cwd(), 'WAQF.md'), 'utf8')
    expect(waqf).toContain('JAWHAR 2026')
    expect(waqf).toContain('upah kejuruteraan halal')
    expect(waqf).toContain('Majlis Agama Islam Negeri (MAIN)')

    const privacy = readFileSync(path.join(process.cwd(), 'src/app/privacy/page.tsx'), 'utf8')
    expect(privacy).toContain('PDPA 2024')
    expect(privacy).toContain('Akta A1727')
    expect(privacy).toContain('biometrik suara')
    expect(privacy).toContain('AD_ID')
    expect(privacy).toContain('heatmap')
  })

  test('README.md is free of stale markers and unverified superlatives', () => {
    const readme = readFileSync(path.join(process.cwd(), 'README.md'), 'utf8')
    expect(readme).not.toMatch(/e083dfe|16\.2\.11|48_Pass|Pertama Malaysia/)
    expect(readme).toContain('^16.1.1')
    expect(readme).toContain('125+')
    expect(readme).toContain('20+')
  })
})
